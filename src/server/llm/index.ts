import { getPresetUi, type PresetName } from "../../shared/presets.js";
import { normalizeUiTree, UiNodeSchema, type UiNode } from "../../shared/schema.js";

export type LlmProvider = "offline" | "gemini" | "openai" | "anthropic" | "ollama";

export interface GenerateUiRequest {
  prompt: string;
  provider?: LlmProvider;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

const SYSTEM_PROMPT = `You are a senior Roblox UI engineer. Return ONLY a single valid JSON object matching this schema (no markdown, no explanation):
{
  "className": "ScreenGui",
  "name": "GeneratedGui",
  "properties": { "ResetOnSpawn": false, "ZIndexBehavior": "Global", "IgnoreGuiInset": true },
  "children": [ ... ]
}
Allowed className values: ScreenGui, Frame, ScrollingFrame, TextLabel, TextButton, ImageLabel, ImageButton, UICorner, UIStroke, UIGradient, UIListLayout, UIGridLayout, UIAspectRatioConstraint, UIPadding, LocalScript.
Rules:
- Position, Size, CellSize, CellPadding MUST use exact keys: { "xScale": number, "xOffset": number, "yScale": number, "yOffset": number } (NEVER use "offset").
- Use Scale (xScale, yScale) for Position and Size on containers/cards/buttons (e.g. xScale: 0.45, yScale: 0.55), NEVER 0 for both scale and offset.
- Use AnchorPoint { "x": 0.5, "y": 0.5 } when centering panels.
- Use hex strings like "#1E293B" for Color3 properties (BackgroundColor3, TextColor3, Color).
- Add UICorner and UIStroke for polished modern Roblox UI.`;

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
): Promise<{ uiTree: UiNode; providerUsed: LlmProvider }> {
  const provider: LlmProvider = req.provider ?? "offline";

  if (provider === "offline") {
    return { uiTree: generateOfflineUi(req.prompt), providerUsed: "offline" };
  }

  if (provider === "gemini") {
    const apiKey = req.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing GEMINI_API_KEY.");
    const model = req.model || "gemini-3.5-flash-lite";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: req.prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini API error (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    return { uiTree: extractJsonFromText(text), providerUsed: "gemini" };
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
