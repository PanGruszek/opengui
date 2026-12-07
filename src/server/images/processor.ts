import { PNG } from "pngjs";
import { normalizeUiTree, type UiNode } from "../../shared/schema.js";

export interface SliceCenter {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface SegmentedComponent {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  xScale: number;
  yScale: number;
  wScale: number;
  hScale: number;
  sliceCenter: SliceCenter;
  pngBase64: string;
}

/**
 * Computes an automatic Roblox 9-Slice SliceCenter rect by finding
 * the inner uniform/stretchable region inside a bordered UI panel PNG.
 */
export function analyzeNineSlice(pngBuffer: Buffer): SliceCenter {
  const png = PNG.sync.read(pngBuffer);
  const { width, height, data } = png;

  if (width < 6 || height < 6) {
    return { minX: 1, minY: 1, maxX: Math.max(1, width - 1), maxY: Math.max(1, height - 1) };
  }

  const midX = Math.floor(width / 2);
  const midY = Math.floor(height / 2);
  const centerIdx = (midY * width + midX) * 4;
  const cr = data[centerIdx];
  const cg = data[centerIdx + 1];
  const cb = data[centerIdx + 2];
  const ca = data[centerIdx + 3];

  const isCloseToCenter = (x: number, y: number): boolean => {
    const idx = (y * width + x) * 4;
    return (
      Math.abs(data[idx] - cr) <= 12 &&
      Math.abs(data[idx + 1] - cg) <= 12 &&
      Math.abs(data[idx + 2] - cb) <= 12 &&
      Math.abs(data[idx + 3] - ca) <= 12
    );
  };

  let minX = Math.floor(width * 0.25);
  let maxX = Math.ceil(width * 0.75);
  let minY = Math.floor(height * 0.25);
  let maxY = Math.ceil(height * 0.75);

  // Scan along center row/col to find where border transitions into uniform center
  for (let x = 0; x < midX; x++) {
    if (isCloseToCenter(x, midY)) {
      minX = Math.max(1, x);
      break;
    }
  }
  for (let x = width - 1; x > midX; x--) {
    if (isCloseToCenter(x, midY)) {
      maxX = Math.min(width - 1, x);
      break;
    }
  }
  for (let y = 0; y < midY; y++) {
    if (isCloseToCenter(midX, y)) {
      minY = Math.max(1, y);
      break;
    }
  }
  for (let y = height - 1; y > midY; y--) {
    if (isCloseToCenter(midX, y)) {
      maxY = Math.min(height - 1, y);
      break;
    }
  }

  if (maxX <= minX) {
    minX = Math.floor(width * 0.3);
    maxX = Math.ceil(width * 0.7);
  }
  if (maxY <= minY) {
    minY = Math.floor(height * 0.3);
    maxY = Math.ceil(height * 0.7);
  }

  return { minX, minY, maxX, maxY };
}

/**
 * Segments non-transparent RGBA islands from a UI mockup PNG into
 * individual cropped PNGs with normalized Scale bounds and 9-Slice rects.
 */
export function segmentUiComponents(
  pngBuffer: Buffer,
  options: { alphaThreshold?: number; minArea?: number } = {}
): { width: number; height: number; components: SegmentedComponent[]; uiTree: UiNode } {
  const alphaThreshold = options.alphaThreshold ?? 15;
  const minArea = options.minArea ?? 36;

  const src = PNG.sync.read(pngBuffer);
  const { width, height, data } = src;
  const visited = new Uint8Array(width * height);
  const components: SegmentedComponent[] = [];

  const isOpaque = (x: number, y: number): boolean =>
    data[(y * width + x) * 4 + 3] > alphaThreshold;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const startPos = y * width + x;
      if (visited[startPos] || !isOpaque(x, y)) continue;

      // BFS flood-fill to find connected component bounding box
      const stack: number[] = [x, y];
      visited[startPos] = 1;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let pixelCount = 0;

      while (stack.length > 0) {
        const cy = stack.pop()!;
        const cx = stack.pop()!;
        pixelCount++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const neighbors = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nPos = ny * width + nx;
          if (!visited[nPos] && isOpaque(nx, ny)) {
            visited[nPos] = 1;
            stack.push(nx, ny);
          }
        }
      }

      const compW = maxX - minX + 1;
      const compH = maxY - minY + 1;
      if (pixelCount < minArea || compW < 4 || compH < 4) continue;

      const cropped = new PNG({ width: compW, height: compH });
      PNG.bitblt(src, cropped, minX, minY, compW, compH, 0, 0);
      const croppedBuf = PNG.sync.write(cropped);
      const sliceCenter = analyzeNineSlice(croppedBuf);

      components.push({
        name: `Component_${components.length + 1}`,
        x: minX,
        y: minY,
        width: compW,
        height: compH,
        xScale: Number((minX / width).toFixed(4)),
        yScale: Number((minY / height).toFixed(4)),
        wScale: Number((compW / width).toFixed(4)),
        hScale: Number((compH / height).toFixed(4)),
        sliceCenter,
        pngBase64: croppedBuf.toString("base64"),
      });
    }
  }

  const uiTree = normalizeUiTree({
    className: "ScreenGui",
    name: "SegmentedGui",
    children: components.map((comp, idx) => ({
      className: "ImageLabel",
      name: comp.name,
      properties: {
        Position: { xScale: comp.xScale, xOffset: 0, yScale: comp.yScale, yOffset: 0 },
        Size: { xScale: comp.wScale, xOffset: 0, yScale: comp.hScale, yOffset: 0 },
        BackgroundTransparency: 1,
        Image: `rbxassetid://0`,
        ScaleType: "Slice",
        SliceCenter: comp.sliceCenter,
        ZIndex: idx + 1,
      },
    })),
  });

  return { width, height, components, uiTree };
}
