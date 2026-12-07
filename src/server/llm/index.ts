import { getPresetUi, type PresetName } from "../../shared/presets.js";
import { normalizeUiTree, UiNodeSchema, type UiNode } from "../../shared/schema.js";

export type LlmProvider = "offline" | "gemini" | "openai" | "anthropic" | "ollama";

export interface GenerateUiRequest {
  prompt: string;
  provider?: LlmProvider;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  referenceImageBase64?: string;
  currentUiTree?: UiNode;
  fetchImpl?: typeof fetch;
}

const SYSTEM_PROMPT = `You are an elite Roblox Game UI Designer & Engineer (top-charting Roblox front-page quality: Pet Simulator / Blox Fruits / BedWars polish). Return ONLY a single valid JSON object matching this exact schema (no markdown, no prose, no comments):

{
  "className": "ScreenGui",
  "name": "GeneratedGui",
  "properties": { "ResetOnSpawn": false, "ZIndexBehavior": "Global", "IgnoreGuiInset": true },
  "children": [ ... ]
}

ALLOWED className VALUES (ONLY these):
ScreenGui, Frame, ScrollingFrame, TextLabel, TextButton, ImageLabel, ImageButton, UICorner, UIStroke, UIGradient, UIListLayout, UIGridLayout, UIAspectRatioConstraint, UIPadding, LocalScript.

STRICT PROPERTY RULES (ZERO ERRORS):
1. UDim2 (Position, Size, CellSize, CellPadding) MUST use exact keys:
   { "xScale": number, "xOffset": number, "yScale": number, "yOffset": number }
   NEVER use "offset". NEVER set Size to all zeros on a visible Frame/Button/Label (except children inside UIGridLayout).
2. UDim (CornerRadius, Padding, PaddingTop, PaddingBottom, PaddingLeft, PaddingRight) MUST use:
   { "scale": number, "offset": number }
3. AnchorPoint MUST use { "x": number, "y": number }.
4. Color3 (BackgroundColor3, TextColor3, ImageColor3, Color) MUST be "#RRGGBB" hex strings.
5. UIGradient.Color MUST be an array of >=2 stops: [{ "time": 0, "color": "#38BDF8" }, { "time": 1, "color": "#2563EB" }]. Add "Rotation": 90 for vertical gradients.
6. UIStroke MUST use { "Color": "#RRGGBB", "Thickness": 1.5..3, "ApplyStrokeMode": "Border" }.
7. Font MUST be a valid Roblox Enum.Font name ONLY:
   GothamBold, GothamBlack, GothamMedium, Gotham, FredokaOne, SciFi, Fantasy, Arcade, Code, SourceSansBold.
   NEVER use CSS fonts like Inter, Arial, or Roboto.
8. LocalScript.Source MUST be valid Luau (e.g. TweenService hover/click scale animation on script.Parent).

ANTI-SLOP DENSITY & QUALITY REQUIREMENTS (CRITICAL):
- NEVER generate an empty box with just 1 card! Populate menus with rich, complete content:
  - SHOPS / STORES: Must include (1) Top Header with Title + Currency Pill ("1,250 GEMS") + CloseButton ("X"), (2) Category Tabs bar (3-4 tabs like "Featured", "Skins", "Boosts"), and (3) ScrollingFrame with UIGridLayout + AT LEAST 6 distinct Item Cards (each card having: an IconBadge Frame with gradient + rarity border, ItemTitle, Rarity/Tag label, and a chunky gradient BuyButton with LocalScript).
  - INVENTORIES: Must include Header + Category/Filter tabs + 6-8 item slots with rarity-colored UIStrokes + a right-side ItemDetails panel with Equip button.
  - HUDS: Must include Player Level/Avatar badge + Health Bar + Energy/Mana Bar + Currency Counter + Bottom Hotbar with 4-5 numbered slots.
  - SETTINGS: Must include Header + 4-6 distinct setting rows (each with label + status/toggle button).
- If a reference image is attached, match its exact color palette, border style, layout proportions, and aesthetic.
- If currentUiTree is provided, preserve its established style/colors/borders and apply the user's requested edit cleanly.

REFERENCE TEMPLATE (match or exceed this richness and polish):
{
  "className": "ScreenGui",
  "name": "GemShopGui",
  "properties": { "ResetOnSpawn": false, "ZIndexBehavior": "Global", "IgnoreGuiInset": true },
  "children": [
    {
      "className": "Frame",
      "name": "Window",
      "properties": {
        "AnchorPoint": { "x": 0.5, "y": 0.5 },
        "Position": { "xScale": 0.5, "xOffset": 0, "yScale": 0.5, "yOffset": 0 },
        "Size": { "xScale": 0.58, "xOffset": 0, "yScale": 0.68, "yOffset": 0 },
        "BackgroundColor3": "#0F172A"
      },
      "children": [
        { "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 18 } } },
        { "className": "UIStroke", "name": "Stroke", "properties": { "Color": "#38BDF8", "Thickness": 3, "ApplyStrokeMode": "Border" } },
        {
          "className": "Frame",
          "name": "Header",
          "properties": {
            "Position": { "xScale": 0, "xOffset": 0, "yScale": 0, "yOffset": 0 },
            "Size": { "xScale": 1, "xOffset": 0, "yScale": 0.14, "yOffset": 0 },
            "BackgroundColor3": "#FFFFFF"
          },
          "children": [
            { "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 16 } } },
            { "className": "UIGradient", "name": "Grad", "properties": { "Rotation": 90, "Color": [{ "time": 0, "color": "#2563EB" }, { "time": 1, "color": "#1E1B4B" }] } },
            {
              "className": "TextLabel",
              "name": "Title",
              "properties": {
                "Position": { "xScale": 0.03, "xOffset": 0, "yScale": 0.15, "yOffset": 0 },
                "Size": { "xScale": 0.45, "xOffset": 0, "yScale": 0.7, "yOffset": 0 },
                "BackgroundTransparency": 1,
                "Text": "ITEM SHOP",
                "TextColor3": "#FFFFFF",
                "TextScaled": true,
                "Font": "FredokaOne",
                "TextXAlignment": "Left"
              }
            },
            {
              "className": "Frame",
              "name": "CurrencyPill",
              "properties": {
                "AnchorPoint": { "x": 1, "y": 0.5 },
                "Position": { "xScale": 0.87, "xOffset": 0, "yScale": 0.5, "yOffset": 0 },
                "Size": { "xScale": 0.24, "xOffset": 0, "yScale": 0.58, "yOffset": 0 },
                "BackgroundColor3": "#0F172A"
              },
              "children": [
                { "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0.5, "offset": 0 } } },
                { "className": "UIStroke", "name": "Stroke", "properties": { "Color": "#FACC15", "Thickness": 2, "ApplyStrokeMode": "Border" } },
                {
                  "className": "TextLabel",
                  "name": "Amount",
                  "properties": {
                    "Size": { "xScale": 1, "xOffset": 0, "yScale": 1, "yOffset": 0 },
                    "BackgroundTransparency": 1,
                    "Text": "1,250 GEMS",
                    "TextColor3": "#FDE047",
                    "TextScaled": true,
                    "Font": "GothamBlack"
                  }
                }
              ]
            },
            {
              "className": "TextButton",
              "name": "CloseButton",
              "properties": {
                "AnchorPoint": { "x": 1, "y": 0.5 },
                "Position": { "xScale": 0.97, "xOffset": 0, "yScale": 0.5, "yOffset": 0 },
                "Size": { "xScale": 0.075, "xOffset": 0, "yScale": 0.62, "yOffset": 0 },
                "BackgroundColor3": "#EF4444",
                "Text": "X",
                "TextColor3": "#FFFFFF",
                "TextScaled": true,
                "Font": "GothamBlack"
              },
              "children": [
                { "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 10 } } },
                { "className": "UIStroke", "name": "Stroke", "properties": { "Color": "#FCA5A5", "Thickness": 1.5, "ApplyStrokeMode": "Border" } }
              ]
            }
          ]
        },
        {
          "className": "Frame",
          "name": "TabsBar",
          "properties": {
            "Position": { "xScale": 0.03, "xOffset": 0, "yScale": 0.16, "yOffset": 0 },
            "Size": { "xScale": 0.94, "xOffset": 0, "yScale": 0.09, "yOffset": 0 },
            "BackgroundTransparency": 1
          },
          "children": [
            { "className": "UIListLayout", "name": "List", "properties": { "FillDirection": "Horizontal", "Padding": { "scale": 0.02, "offset": 0 }, "SortOrder": "LayoutOrder" } },
            { "className": "TextButton", "name": "Tab1", "properties": { "Size": { "xScale": 0.24, "xOffset": 0, "yScale": 1, "yOffset": 0 }, "BackgroundColor3": "#3B82F6", "Text": "FEATURED", "TextColor3": "#FFFFFF", "TextScaled": true, "Font": "GothamBold", "LayoutOrder": 1 }, "children": [{ "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 10 } } }] },
            { "className": "TextButton", "name": "Tab2", "properties": { "Size": { "xScale": 0.24, "xOffset": 0, "yScale": 1, "yOffset": 0 }, "BackgroundColor3": "#1E293B", "Text": "SKINS", "TextColor3": "#CBD5E1", "TextScaled": true, "Font": "GothamBold", "LayoutOrder": 2 }, "children": [{ "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 10 } } }] },
            { "className": "TextButton", "name": "Tab3", "properties": { "Size": { "xScale": 0.24, "xOffset": 0, "yScale": 1, "yOffset": 0 }, "BackgroundColor3": "#1E293B", "Text": "BOOSTS", "TextColor3": "#CBD5E1", "TextScaled": true, "Font": "GothamBold", "LayoutOrder": 3 }, "children": [{ "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 10 } } }] }
          ]
        },
        {
          "className": "ScrollingFrame",
          "name": "ItemsGrid",
          "properties": {
            "Position": { "xScale": 0.03, "xOffset": 0, "yScale": 0.27, "yOffset": 0 },
            "Size": { "xScale": 0.94, "xOffset": 0, "yScale": 0.69, "yOffset": 0 },
            "BackgroundTransparency": 1,
            "ScrollBarThickness": 6
          },
          "children": [
            { "className": "UIGridLayout", "name": "Grid", "properties": { "CellSize": { "xScale": 0.31, "xOffset": 0, "yScale": 0.46, "yOffset": 0 }, "CellPadding": { "scale": 0, "xScale": 0.03, "xOffset": 0, "yScale": 0.04, "yOffset": 0 }, "SortOrder": "LayoutOrder" } },
            {
              "className": "Frame",
              "name": "Card1",
              "properties": { "BackgroundColor3": "#1E293B", "LayoutOrder": 1 },
              "children": [
                { "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 12 } } },
                { "className": "UIStroke", "name": "Stroke", "properties": { "Color": "#38BDF8", "Thickness": 2, "ApplyStrokeMode": "Border" } },
                { "className": "UIPadding", "name": "Pad", "properties": { "PaddingTop": { "scale": 0, "offset": 8 }, "PaddingBottom": { "scale": 0, "offset": 8 }, "PaddingLeft": { "scale": 0, "offset": 8 }, "PaddingRight": { "scale": 0, "offset": 8 } } },
                { "className": "Frame", "name": "IconBox", "properties": { "AnchorPoint": { "x": 0.5, "y": 0 }, "Position": { "xScale": 0.5, "xOffset": 0, "yScale": 0.04, "yOffset": 0 }, "Size": { "xScale": 0.65, "xOffset": 0, "yScale": 0.42, "yOffset": 0 }, "BackgroundColor3": "#FFFFFF" }, "children": [{ "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 10 } } }, { "className": "UIGradient", "name": "Grad", "properties": { "Rotation": 45, "Color": [{ "time": 0, "color": "#38BDF8" }, { "time": 1, "color": "#818CF8" }] } }] },
                { "className": "TextLabel", "name": "ItemName", "properties": { "Position": { "xScale": 0, "xOffset": 0, "yScale": 0.5, "yOffset": 0 }, "Size": { "xScale": 1, "xOffset": 0, "yScale": 0.18, "yOffset": 0 }, "BackgroundTransparency": 1, "Text": "STARTER PACK", "TextColor3": "#F8FAFC", "TextScaled": true, "Font": "GothamBold" } },
                { "className": "TextButton", "name": "BuyBtn", "properties": { "Position": { "xScale": 0, "xOffset": 0, "yScale": 0.72, "yOffset": 0 }, "Size": { "xScale": 1, "xOffset": 0, "yScale": 0.26, "yOffset": 0 }, "BackgroundColor3": "#FFFFFF", "Text": "250 GEMS", "TextColor3": "#FFFFFF", "TextScaled": true, "Font": "FredokaOne" }, "children": [{ "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 8 } } }, { "className": "UIGradient", "name": "Grad", "properties": { "Rotation": 90, "Color": [{ "time": 0, "color": "#4ADE80" }, { "time": 1, "color": "#16A34A" }] } }] }
              ]
            }
          ]
        }
      ]
    }
  ]
}`;

/**
 * Extracts and validates a UiNode JSON object from raw LLM text output.
 */
export function extractJsonFromText(rawText: string): UiNode {
  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("LLM response did not contain a valid JSON object.");
  }

  const jsonSlice = cleaned.slice(firstBrace, lastBrace + 1);
  const parsed = JSON.parse(jsonSlice);
  const validated = UiNodeSchema.parse(parsed);
  return normalizeUiTree(validated);
}

function generateOfflineUi(prompt: string): UiNode {
  const lower = prompt.toLowerCase();

  let preset: PresetName = "shop";
  if (/(ekwipunek|inventory|backpack|plecak|bag|items)/i.test(lower)) {
    preset = "inventory";
  } else if (/(hud|hp|health|życie|zycie|mana|stamina|pasek)/i.test(lower)) {
    preset = "hud";
  } else if (/(ustawienia|settings|options|opcje|config)/i.test(lower)) {
    preset = "settings";
  }

  const titleMatch = prompt.match(/["']([^"']{2,32})["']/);
  const customTitle = titleMatch ? titleMatch[1] : undefined;
  const tree = getPresetUi(preset, customTitle);

  // Theme tinting based on prompt keywords
  let accent: string | null = null;
  if (/(cyber|sci-fi|scifi|neon|futur)/i.test(lower)) accent = "#06B6D4";
  else if (/(fantasy|medieval|rpg|magic|dragon)/i.test(lower)) accent = "#D97706";
  else if (/(anime|cute|pink|kawaii)/i.test(lower)) accent = "#EC4899";
  else if (/(horror|dark|zombie|spooky)/i.test(lower)) accent = "#DC2626";

  if (accent && tree.children?.[0]?.children) {
    for (const child of tree.children[0].children) {
      if (child.className === "UIStroke" && child.properties) {
        child.properties.Color = accent;
      }
    }
  }

  return tree;
}

export async function generateUiFromPrompt(
  req: GenerateUiRequest
): Promise<{ uiTree: UiNode; providerUsed: LlmProvider; modelUsed?: string }> {
  const provider: LlmProvider = req.provider ?? "offline";
  const fetchFn = req.fetchImpl ?? fetch;

  if (provider === "offline") {
    return { uiTree: generateOfflineUi(req.prompt), providerUsed: "offline", modelUsed: "offline-presets" };
  }

  const userParts: Array<Record<string, unknown>> = [
    {
      text: req.currentUiTree
        ? `Refine/edit this existing UI (keep the same style unless asked to change):\n${JSON.stringify(req.currentUiTree)}\n\nEdit request: ${req.prompt}`
        : req.prompt,
    },
  ];
  if (req.referenceImageBase64) {
    const cleanB64 = req.referenceImageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
    userParts.push({
      inlineData: {
        mimeType: "image/png",
        data: cleanB64,
      },
    });
  }

  if (provider === "gemini") {
    const apiKey = req.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing GEMINI_API_KEY.");
    const primaryModel = req.model || "gemini-3.5-flash-lite";
    const candidates = Array.from(
      new Set([primaryModel, "gemini-3.5-flash-lite", "gemini-3-flash"])
    );

    let lastError = "";
    for (const model of candidates) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetchFn(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: "user", parts: userParts }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
          return { uiTree: extractJsonFromText(text), providerUsed: "gemini", modelUsed: model };
        }
        const errBody = await res.text();
        lastError = `Gemini API error (${res.status}) on ${model}: ${errBody}`;
        // Retry with backoff on 503 / 429; skip to next candidate on 404
        if (res.status === 503 || res.status === 429) {
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
            continue;
          }
          break;
        }
        if (res.status === 404) {
          break;
        }
        throw new Error(lastError);
      }
    }
    throw new Error(lastError);
  }

  if (provider === "openai") {
    const apiKey = req.apiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("Missing OPENAI_API_KEY.");
    const model = req.model || "gpt-4.1-mini";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: req.prompt },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI API error (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    return { uiTree: extractJsonFromText(text), providerUsed: "openai" };
  }

  if (provider === "anthropic") {
    const apiKey = req.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("Missing ANTHROPIC_API_KEY.");
    const model = req.model || "claude-sonnet-4-20250514";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: req.prompt }],
      }),
    });
    if (!res.ok) {
      throw new Error(`Anthropic API error (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as {
      content?: Array<{ text?: string }>;
    };
    const text = data.content?.[0]?.text ?? "";
    return { uiTree: extractJsonFromText(text), providerUsed: "anthropic" };
  }

  if (provider === "ollama") {
    const baseUrl = req.baseUrl || process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
    const model = req.model || "llama3.1";
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: req.prompt },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`Ollama API error (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as { message?: { content?: string } };
    const text = data.message?.content ?? "";
    return { uiTree: extractJsonFromText(text), providerUsed: "ollama" };
  }

  throw new Error(`Unsupported LLM provider: ${String(provider)}`);
}
