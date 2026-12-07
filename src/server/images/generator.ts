import { segmentUiComponents, type SegmentedComponent } from "./processor.js";
import type { UiNode } from "../../shared/schema.js";

export interface GenerateImageUiRequest {
  prompt: string;
  provider: "gemini" | "openai" | "pollinations";
  apiKey?: string;
  model?: string;
  style?: string;
  referenceImageBase64?: string;
  fetchImpl?: typeof fetch;
}

export interface GenerateImageUiResult {
  imageBase64: string;
  mimeType: string;
  modelUsed: string;
  components: SegmentedComponent[];
  uiTree: UiNode;
}

function buildArtPrompt(userPrompt: string, style?: string): string {
  const styleDesc = style || "vibrant modern Roblox front-page game UI, glossy 3D stylized vector art, crisp vector borders, subtle inner glow, clean drop shadows";
  return [
    `Create a clean, professional 2D game user interface (GUI) asset sheet / panel design for a Roblox game.`,
    `Style: ${styleDesc}.`,
    `Layout & Composition: ${userPrompt}.`,
    `Requirements: flat front-facing orthographic 2D UI view, crisp readable layout, high-contrast buttons and cards, rich color harmony, centered on a solid dark or transparent-friendly background, no 3D perspective tilt, no blurry text.`,
  ].join(" ");
}

function buildArtTree(imageBase64: string, mimeType: string): UiNode {
  return {
    className: "ScreenGui",
    name: "ArtUiGui",
    properties: { ResetOnSpawn: false, ZIndexBehavior: "Global", IgnoreGuiInset: true },
    children: [
      {
        className: "ImageLabel",
        name: "GeneratedArtPanel",
        properties: {
          AnchorPoint: { x: 0.5, y: 0.5 },
          Position: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 },
          Size: { xScale: 0.65, xOffset: 0, yScale: 0.72, yOffset: 0 },
          BackgroundTransparency: 1,
          Image: `data:${mimeType};base64,${imageBase64}`,
          ScaleType: "Fit",
          ZIndex: 1,
        },
      },
    ],
  };
}

async function generateViaPollinations(
  fullPrompt: string,
  fetchFn: typeof fetch
): Promise<GenerateImageUiResult> {
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=1024&height=1024&nologo=true&seed=${seed}`;
  const res = await fetchFn(url);
  if (!res.ok) {
    throw new Error(`Free Image API error (${res.status}): ${await res.text()}`);
  }
  const mimeType = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  const buf = Buffer.from(await res.arrayBuffer());
  const imageBase64 = buf.toString("base64");
  let components: SegmentedComponent[] = [];
  if (mimeType === "image/png") {
    try {
      components = segmentUiComponents(buf).components;
    } catch {
      // Ignore segmentation errors
    }
  }
  return {
    imageBase64,
    mimeType,
    modelUsed: "flux-free (pollinations)",
    components,
    uiTree: buildArtTree(imageBase64, mimeType),
  };
}

export async function generateImageUi(
  req: GenerateImageUiRequest
): Promise<GenerateImageUiResult> {
  const fetchFn = req.fetchImpl ?? fetch;
  const fullPrompt = buildArtPrompt(req.prompt, req.style);

  if (req.provider === "pollinations") {
    return generateViaPollinations(fullPrompt, fetchFn);
  }

  if (req.provider === "gemini") {
    const apiKey = req.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing GEMINI_API_KEY.");
    const candidates = Array.from(
      new Set([
        req.model || "gemini-3.1-flash-image",
        "gemini-3.1-flash-image",
        "gemini-3.1-flash-lite-image",
        "gemini-2.5-flash-image",
      ])
    );

    const parts: Array<Record<string, unknown>> = [{ text: fullPrompt }];
    if (req.referenceImageBase64) {
      const cleanRef = req.referenceImageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
      parts.push({ inlineData: { mimeType: "image/png", data: cleanRef } });
    }

    let lastError = "";
    for (const model of candidates) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetchFn(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
          }),
        });
        if (!res.ok) {
          lastError = `Gemini Image error (${res.status}) on ${model}: ${await res.text()}`;
          if ((res.status === 503 || res.status === 429) && attempt === 0) {
            await new Promise((r) => setTimeout(r, 700));
            continue;
          }
          if (res.status === 404 || res.status === 503 || res.status === 429) break;
          throw new Error(lastError);
        }
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }>;
          };
        }>;
      };
      const imgPart = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (!imgPart?.inlineData?.data) {
        lastError = `Model ${model} did not return an image.`;
        continue;
      }
      const imageBase64 = imgPart.inlineData.data;
      const mimeType = imgPart.inlineData.mimeType || "image/png";
      let components: SegmentedComponent[] = [];
      let uiTree: UiNode = {
        className: "ScreenGui",
        name: "ArtUiGui",
        properties: { ResetOnSpawn: false, ZIndexBehavior: "Global", IgnoreGuiInset: true },
        children: [
          {
            className: "ImageLabel",
            name: "GeneratedArtPanel",
            properties: {
              AnchorPoint: { x: 0.5, y: 0.5 },
              Position: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 },
              Size: { xScale: 0.65, xOffset: 0, yScale: 0.72, yOffset: 0 },
              BackgroundTransparency: 1,
              Image: `data:${mimeType};base64,${imageBase64}`,
              ScaleType: "Fit",
              ZIndex: 1,
            },
          },
        ],
      };

      if (mimeType === "image/png") {
        try {
          const seg = segmentUiComponents(Buffer.from(imageBase64, "base64"));
          if (seg.components.length > 0) {
            components = seg.components;
          }
        } catch {
          // Keep full art panel fallback if segmentation fails
        }
      }

      return { imageBase64, mimeType, modelUsed: model, components, uiTree };
      }
    }
    // Free-tier Gemini keys have limit:0 on image models -> auto-fallback to free Flux
    return generateViaPollinations(fullPrompt, fetchFn);
  }

  if (req.provider === "openai") {
    const apiKey = req.apiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("Missing OPENAI_API_KEY.");
    const model = req.model || "gpt-image-1";
    const res = await fetchFn("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        prompt: fullPrompt,
        size: "1024x1024",
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI Image error (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as { data?: Array<{ b64_json?: string }> };
    const imageBase64 = data.data?.[0]?.b64_json;
    if (!imageBase64) throw new Error("OpenAI did not return b64_json image.");
    const seg = segmentUiComponents(Buffer.from(imageBase64, "base64"));
    return {
      imageBase64,
      mimeType: "image/png",
      modelUsed: model,
      components: seg.components,
      uiTree: {
        className: "ScreenGui",
        name: "ArtUiGui",
        properties: { ResetOnSpawn: false, ZIndexBehavior: "Global", IgnoreGuiInset: true },
        children: [
          {
            className: "ImageLabel",
            name: "GeneratedArtPanel",
            properties: {
              AnchorPoint: { x: 0.5, y: 0.5 },
              Position: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 },
              Size: { xScale: 0.65, xOffset: 0, yScale: 0.72, yOffset: 0 },
              BackgroundTransparency: 1,
              Image: `data:image/png;base64,${imageBase64}`,
              ScaleType: "Fit",
              ZIndex: 1,
            },
          },
        ],
      },
    };
  }

  throw new Error(`Image generation is supported for gemini and openai, got: ${req.provider}`);
}
