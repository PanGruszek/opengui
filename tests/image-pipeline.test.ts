import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PNG } from "pngjs";
import { analyzeNineSlice, segmentUiComponents } from "../src/server/images/processor.js";
import { generateImageUi } from "../src/server/images/generator.js";
import { uploadAssetToRobloxOpenCloud } from "../src/server/opencloud.js";
import { createOpenGuiServer, type OpenGuiServer } from "../src/server/index.js";

function createBorderedBoxPng(width: number, height: number, border: number): Buffer {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const isBorder = x < border || x >= width - border || y < border || y >= height - border;
      png.data[idx] = isBorder ? 59 : 30;
      png.data[idx + 1] = isBorder ? 130 : 41;
      png.data[idx + 2] = isBorder ? 246 : 59;
      png.data[idx + 3] = 255;
    }
  }
  return PNG.sync.write(png);
}

function createTwoComponentSheetPng(): Buffer {
  const png = new PNG({ width: 100, height: 60 });
  const fillRect = (rx: number, ry: number, rw: number, rh: number, r: number, g: number, b: number) => {
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        const idx = (y * 100 + x) * 4;
        png.data[idx] = r;
        png.data[idx + 1] = g;
        png.data[idx + 2] = b;
        png.data[idx + 3] = 255;
      }
    }
  };
  fillRect(10, 10, 30, 20, 255, 80, 80);
  fillRect(55, 20, 35, 25, 80, 220, 120);
  return PNG.sync.write(png);
}

describe("Image Pipeline: 9-Slice, RGBA Segmentation & Open Cloud", () => {
  let app: OpenGuiServer;
  let baseUrl: string;

  beforeAll(async () => {
    app = createOpenGuiServer();
    const { port, host } = await app.listen(0, "127.0.0.1");
    baseUrl = `http://${host}:${port}`;
  });

  afterAll(async () => {
    await app.close();
  });

  it("detects SliceCenter accurately on a bordered 9-slice panel PNG", () => {
    const buf = createBorderedBoxPng(64, 64, 10);
    const slice = analyzeNineSlice(buf);
    expect(slice.minX).toBe(10);
    expect(slice.minY).toBe(10);
    expect(slice.maxX).toBe(53);
    expect(slice.maxY).toBe(53);
  });

  it("segments multiple RGBA islands and builds a normalized ScreenGui tree", async () => {
    const sheet = createTwoComponentSheetPng();
    const result = segmentUiComponents(sheet);
    expect(result.components).toHaveLength(2);
    expect(result.components[0].width).toBe(30);
    expect(result.components[0].height).toBe(20);
    expect(result.components[1].width).toBe(35);
    expect(result.components[1].height).toBe(25);
    expect(result.uiTree.className).toBe("ScreenGui");
    expect(result.uiTree.children).toHaveLength(2);

    // Also test via HTTP endpoint
    const res = await fetch(`${baseUrl}/api/images/segment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pngBase64: sheet.toString("base64") }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { components: unknown[] };
    expect(json.components).toHaveLength(2);
  });

  it("uploads PNG to Roblox Open Cloud v1 and polls operationId to rbxassetid://", async () => {
    const calls: string[] = [];
    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      calls.push(url);
      if (url === "https://apis.roblox.com/assets/v1/assets") {
        expect(init?.method).toBe("POST");
        expect((init?.headers as Record<string, string>)["x-api-key"]).toBe("test-oc-key");
        return new Response(JSON.stringify({ operationId: "op-123" }), { status: 200 });
      }
      if (url === "https://apis.roblox.com/assets/v1/operations/op-123") {
        return new Response(
          JSON.stringify({ done: true, response: { assetId: "987654321" } }),
          { status: 200 }
        );
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const buf = createBorderedBoxPng(16, 16, 2);
    const out = await uploadAssetToRobloxOpenCloud({
      pngBuffer: buf,
      displayName: "ShopPanel",
      apiKey: "test-oc-key",
      userId: "123456",
      fetchImpl: mockFetch,
      pollIntervalMs: 0,
    });

    expect(out.assetId).toBe("987654321");
    expect(out.assetUrl).toBe("rbxassetid://987654321");
    expect(calls).toHaveLength(2);
  });

  it("generates AI Art UI via Gemini Image and returns previewable ImageLabel tree", async () => {
    const pngBuf = createBorderedBoxPng(32, 32, 4);
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: "image/png",
                      data: pngBuf.toString("base64"),
                    },
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      );

    const res = await generateImageUi({
      prompt: "Fantasy shop window",
      provider: "gemini",
      apiKey: "fake-key",
      fetchImpl: mockFetch,
    });

    expect(res.uiTree.className).toBe("ScreenGui");
    expect(res.uiTree.children?.[0]?.className).toBe("ImageLabel");
    expect(res.components.length).toBeGreaterThanOrEqual(1);
  });

  it("falls back to free flux-free (pollinations) when Gemini Image returns 429 free-tier limit:0", async () => {
    const pngBuf = createBorderedBoxPng(24, 24, 3);
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response(JSON.stringify({ error: { code: 429, status: "RESOURCE_EXHAUSTED" } }), {
          status: 429,
        });
      }
      if (url.includes("image.pollinations.ai")) {
        return new Response(new Uint8Array(pngBuf), {
          status: 200,
          headers: { "Content-Type": "image/png" },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const res = await generateImageUi({
      prompt: "Sharp aggressive cyberpunk UI",
      provider: "gemini",
      apiKey: "free-tier-key",
      fetchImpl: mockFetch,
    });

    expect(res.modelUsed).toBe("flux-free (pollinations)");
    expect(res.uiTree.children?.[0]?.className).toBe("ImageLabel");
  });
});
