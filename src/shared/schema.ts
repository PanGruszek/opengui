import { z } from "zod";

export const Color3Schema = z.union([
  z.string().regex(/^#?[0-9A-Fa-f]{6}$/),
  z.object({
    r: z.number().min(0).max(255),
    g: z.number().min(0).max(255),
    b: z.number().min(0).max(255),
  }),
]);

export type Color3Input = z.infer<typeof Color3Schema>;

export const UDimSchema = z.object({
  scale: z.number().default(0),
  offset: z.number().default(0),
});

export const UDim2Schema = z.object({
  xScale: z.number().default(0),
  xOffset: z.number().default(0),
  yScale: z.number().default(0),
  yOffset: z.number().default(0),
});

export const Vector2Schema = z.object({
  x: z.number().default(0),
  y: z.number().default(0),
});

export const RectSchema = z.object({
  minX: z.number().min(0),
  minY: z.number().min(0),
  maxX: z.number().min(0),
  maxY: z.number().min(0),
});

export const GradientStopSchema = z.object({
  time: z.number().min(0).max(1),
  color: Color3Schema,
});

export const UiClassNameSchema = z.enum([
  "ScreenGui",
  "Frame",
  "ScrollingFrame",
  "TextLabel",
  "TextButton",
  "ImageLabel",
  "ImageButton",
  "UICorner",
  "UIStroke",
  "UIGradient",
  "UIListLayout",
  "UIGridLayout",
  "UIAspectRatioConstraint",
  "UIPadding",
  "LocalScript",
]);

export type UiClassName = z.infer<typeof UiClassNameSchema>;

export interface UiNode {
  className: UiClassName;
  name: string;
  properties?: Record<string, unknown>;
  children?: UiNode[];
}

export const UiNodeSchema: z.ZodType<UiNode> = z.lazy(() =>
  z.object({
    className: UiClassNameSchema,
    name: z.string().min(1).max(100),
    properties: z.record(z.unknown()).optional(),
    children: z.array(UiNodeSchema).optional(),
  })
);

export interface NormalizedColor3 {
  r: number; // 0..1
  g: number; // 0..1
  b: number; // 0..1
}

export function parseColor3(input: unknown): NormalizedColor3 {
  if (typeof input === "string") {
    const hex = input.startsWith("#") ? input.slice(1) : input;
    if (/^[0-9A-Fa-f]{6}$/.test(hex)) {
      const n = parseInt(hex, 16);
      return {
        r: ((n >> 16) & 255) / 255,
        g: ((n >> 8) & 255) / 255,
        b: (n & 255) / 255,
      };
    }
  }
  if (input && typeof input === "object") {
    const obj = input as { r?: number; g?: number; b?: number };
    if (
      typeof obj.r === "number" &&
      typeof obj.g === "number" &&
      typeof obj.b === "number"
    ) {
      const scale = obj.r > 1 || obj.g > 1 || obj.b > 1 ? 255 : 1;
      return {
        r: Math.max(0, Math.min(1, obj.r / scale)),
        g: Math.max(0, Math.min(1, obj.g / scale)),
        b: Math.max(0, Math.min(1, obj.b / scale)),
      };
    }
  }
  return { r: 1, g: 1, b: 1 };
}

const GUI_OBJECT_CLASSES = new Set<UiClassName>([
  "Frame",
  "ScrollingFrame",
  "TextLabel",
  "TextButton",
  "ImageLabel",
  "ImageButton",
]);

export interface NormalizeOptions {
  enforceZIndex?: boolean;
  autoAspectRatio?: boolean;
  ensureRootScreenGui?: boolean;
}

/**
 * Normalizes a UI tree so it is responsive, properly layered (ZIndex),
 * and ready for Roblox Studio import without overlapping/distortion bugs.
 */
export function normalizeUiTree(
  input: UiNode,
  options: NormalizeOptions = {}
): UiNode {
  const {
    enforceZIndex = true,
    autoAspectRatio = true,
    ensureRootScreenGui = true,
  } = options;

  let root = structuredClone(input);

  if (ensureRootScreenGui && root.className !== "ScreenGui") {
    root = {
      className: "ScreenGui",
      name: root.name || "OpenGuiRoot",
      properties: {
        ResetOnSpawn: false,
        ZIndexBehavior: "Global",
        IgnoreGuiInset: true,
      },
      children: [root],
    };
  } else if (root.className === "ScreenGui") {
    root.properties = {
      ResetOnSpawn: false,
      ZIndexBehavior: "Global",
      IgnoreGuiInset: true,
      ...root.properties,
    };
  }

  let zCounter = 1;

  function normalizeUDim2Prop(val: unknown): Record<string, number> | undefined {
    if (!val || typeof val !== "object") return undefined;
    const u = val as Record<string, unknown>;
    const fallbackOffset = typeof u.offset === "number" ? u.offset : 0;
    return {
      xScale: typeof u.xScale === "number" ? u.xScale : 0,
      xOffset: typeof u.xOffset === "number" ? u.xOffset : fallbackOffset,
      yScale: typeof u.yScale === "number" ? u.yScale : 0,
      yOffset: typeof u.yOffset === "number" ? u.yOffset : fallbackOffset,
    };
  }

  function visit(node: UiNode, depth: number): void {
    const props = { ...(node.properties ?? {}) };

    for (const k of ["Position", "Size", "CellSize", "CellPadding"]) {
      if (props[k] !== undefined) {
        const norm = normalizeUDim2Prop(props[k]);
        if (norm) props[k] = norm;
      }
    }

    if (GUI_OBJECT_CLASSES.has(node.className)) {
      if (enforceZIndex && typeof props.ZIndex !== "number") {
        props.ZIndex = zCounter++;
      } else if (enforceZIndex && typeof props.ZIndex === "number") {
        zCounter = Math.max(zCounter, (props.ZIndex as number) + 1);
      }

      if (props.BorderSizePixel === undefined) {
        props.BorderSizePixel = 0;
      }

      // Auto-inject UIAspectRatioConstraint on top-level containers under ScreenGui
      if (
        autoAspectRatio &&
        depth === 1 &&
        (node.className === "Frame" || node.className === "ImageLabel")
      ) {
        const children = node.children ?? [];
        const hasAspect = children.some(
          (c) => c.className === "UIAspectRatioConstraint"
        );
        if (!hasAspect && props.Size && typeof props.Size === "object") {
          const sz = props.Size as { xScale?: number; yScale?: number };
          if (
            typeof sz.xScale === "number" &&
            typeof sz.yScale === "number" &&
            sz.xScale > 0 &&
            sz.yScale > 0
          ) {
            const ratio = Number(((sz.xScale * 16) / (sz.yScale * 9)).toFixed(3));
            node.children = [
              ...children,
              {
                className: "UIAspectRatioConstraint",
                name: "UIAspectRatioConstraint",
                properties: {
                  AspectRatio: ratio,
                  DominantAxis: "Width",
                },
              },
            ];
          }
        }
      }
    }

    node.properties = props;

    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        visit(child, depth + 1);
      }
    }
  }

  visit(root, 0);
  return root;
}
