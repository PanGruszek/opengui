import { getPresetUi, type PresetName } from "../../shared/presets.js";
import { normalizeUiTree, UiNodeSchema, type UiNode } from "../../shared/schema.js";

export type LlmProvider = "offline" | "gemini" | "openai" | "anthropic" | "ollama";

export interface GenerateUiRequest {
  prompt: string;
  provider?: LlmProvider;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

const SYSTEM_PROMPT = `You are an elite Roblox Game UI Designer & Engineer (ForgeGUI-quality). Return ONLY a single valid JSON object matching this exact schema (no markdown, no prose, no comments):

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
   NEVER use "offset". NEVER set Size to all zeros on a visible Frame/Button/Label.
2. UDim (CornerRadius, Padding, PaddingTop, PaddingBottom, PaddingLeft, PaddingRight) MUST use:
   { "scale": number, "offset": number }
3. AnchorPoint MUST use { "x": number, "y": number }.
4. Color3 (BackgroundColor3, TextColor3, ImageColor3, Color) MUST be "#RRGGBB" hex strings.
5. UIGradient.Color MUST be an array of >=2 stops: [{ "time": 0, "color": "#38BDF8" }, { "time": 1, "color": "#2563EB" }]. Add "Rotation": 90 for vertical gradients.
6. UIStroke MUST use { "Color": "#RRGGBB", "Thickness": 1.5..3, "ApplyStrokeMode": "Border" }.
7. Font MUST be a valid Roblox Enum.Font name ONLY:
   GothamBold, GothamBlack, GothamMedium, Gotham, FredokaOne, SciFi, Fantasy, Arcade, Code, SourceSansBold.
   NEVER use CSS fonts like Inter, Arial, or Roboto.
8. LocalScript.Source MUST be valid Luau (e.g. TweenService hover/click scale or pulse animation on script.Parent).

GAME UI VISUAL DESIGN SYSTEM (NO GENERIC AI SLOP):
- Modal / Menu windows (Shop, Inventory, Settings, Crates): center a main Frame with AnchorPoint { "x": 0.5, "y": 0.5 }, Position { "xScale": 0.5, "xOffset": 0, "yScale": 0.5, "yOffset": 0 }, Size { "xScale": 0.54, "xOffset": 0, "yScale": 0.64, "yOffset": 0 }. Do NOT wrap the screen in a 1x1 opaque box.
- HUD elements (HP, Cash, Level, Abilities): anchor cleanly to screen edges (bottom-left, top-center, top-right) with compact proportions (e.g. xScale: 0.24, yScale: 0.11).
- Layering & Depth:
  - Outer panel: rich dark slate/navy ("#0F172A" or "#161B2E"), CornerRadius 16, bold accent UIStroke (Thickness 2.5).
  - Top Header bar: distinct accent/header Frame with UIGradient, bold uppercase title (GothamBlack/FredokaOne, TextScaled: true, TextXAlignment: "Left"), and a vibrant CloseButton ("#EF4444", "X", CornerRadius 10, UIStroke).
  - Body/Cards: use ScrollingFrame + UIGridLayout (or UIListLayout) with CellPadding/Padding, inset card Frames ("#1E293B") with UICorner (12), UIStroke (1.5), UIPadding (8px), item title, badge/price tag, and a chunky stylized CTA TextButton (vibrant green/gold/cyan UIGradient + UIStroke + LocalScript hover tween).
- Contrast & Spacing: high-contrast text ("#F8FAFC" on dark, "#FFFFFF" with strong button fill), TextScaled: true on all labels/buttons, and UIPadding so text never touches edges.

REFERENCE EXAMPLE (match this level of structure and polish):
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
        "Size": { "xScale": 0.54, "xOffset": 0, "yScale": 0.64, "yOffset": 0 },
        "BackgroundColor3": "#0F172A"
      },
      "children": [
        { "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 16 } } },
        { "className": "UIStroke", "name": "Stroke", "properties": { "Color": "#38BDF8", "Thickness": 2.5, "ApplyStrokeMode": "Border" } },
        {
          "className": "Frame",
          "name": "Header",
          "properties": {
            "Position": { "xScale": 0, "xOffset": 0, "yScale": 0, "yOffset": 0 },
            "Size": { "xScale": 1, "xOffset": 0, "yScale": 0.15, "yOffset": 0 },
            "BackgroundColor3": "#FFFFFF"
          },
          "children": [
            { "className": "UICorner", "name": "Corner", "properties": { "CornerRadius": { "scale": 0, "offset": 14 } } },
            { "className": "UIGradient", "name": "Grad", "properties": { "Rotation": 90, "Color": [{ "time": 0, "color": "#1D4ED8" }, { "time": 1, "color": "#1E293B" }] } },
            {
              "className": "TextLabel",
              "name": "Title",
              "properties": {
                "Position": { "xScale": 0.04, "xOffset": 0, "yScale": 0.15, "yOffset": 0 },
                "Size": { "xScale": 0.72, "xOffset": 0, "yScale": 0.7, "yOffset": 0 },
                "BackgroundTransparency": 1,
                "Text": "GEM SHOP",
                "TextColor3": "#F8FAFC",
                "TextScaled": true,
                "Font": "FredokaOne",
                "TextXAlignment": "Left"
              }
            },
            {
              "className": "TextButton",
              "name": "CloseButton",
              "properties": {
                "AnchorPoint": { "x": 1, "y": 0.5 },
                "Position": { "xScale": 0.97, "xOffset": 0, "yScale": 0.5, "yOffset": 0 },
                "Size": { "xScale": 0.08, "xOffset": 0, "yScale": 0.65, "yOffset": 0 },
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

  if (provider === "gemini") {
    const apiKey = req.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing GEMINI_API_KEY.");
    const primaryModel = req.model || "gemini-3.5-flash-lite";
    const candidates = Array.from(
      new Set([primaryModel, "gemini-2.5-flash", "gemini-2.5-flash-lite"])
    );

    let lastError = "";
    for (const model of candidates) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetchFn(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: "user", parts: [{ text: req.prompt }] }],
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
        // Retry once or fall back to next model on 503 / 429
        if (res.status === 503 || res.status === 429) {
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 700));
            continue;
          }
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
