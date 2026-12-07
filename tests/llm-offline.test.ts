import { describe, expect, it } from "vitest";
import { extractJsonFromText, generateUiFromPrompt } from "../src/server/llm/index.js";

describe("LLM Parser & Offline Generator", () => {
  it("extracts and normalizes UI JSON wrapped in markdown code fences", () => {
    const raw = `Here is your Roblox UI:\n\`\`\`json\n{"className":"Frame","name":"Panel","properties":{"Size":{"xScale":0.4,"yScale":0.4},"BackgroundColor3":"#223344"}}\n\`\`\`\nEnjoy!`;
    const tree = extractJsonFromText(raw);
    expect(tree.className).toBe("ScreenGui");
    expect(tree.children?.[0]?.name).toBe("Panel");
    expect(tree.children?.[0]?.properties?.ZIndex).toBe(1);
  });

  it("throws clear error when LLM output has no JSON", () => {
    expect(() => extractJsonFromText("Sorry, I cannot do that.")).toThrow(
      /valid JSON object/i
    );
  });

  it("generates themed offline presets for Polish and English prompts", async () => {
    const inv = await generateUiFromPrompt({
      prompt: "Zrób cyberpunkowy ekwipunek gracza",
      provider: "offline",
    });
    expect(inv.uiTree.name).toBe("InventoryGui");
    const stroke = inv.uiTree.children?.[0]?.children?.find(
      (c) => c.className === "UIStroke"
    );
    expect(stroke?.properties?.Color).toBe("#06B6D4");

    const hud = await generateUiFromPrompt({
      prompt: "Minimalistyczny pasek HP HUD",
      provider: "offline",
    });
    expect(hud.uiTree.name).toBe("PlayerHudGui");
  });

  it("retries gemini-3.5-flash-lite on 503 and succeeds without falling back to deprecated 2.5 models", async () => {
    let attempts = 0;
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      expect(url).toContain("gemini-3.5-flash-lite");
      attempts++;
      if (attempts === 1) {
        return new Response(JSON.stringify({ error: { code: 503, status: "UNAVAILABLE" } }), {
          status: 503,
        });
      }
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      className: "Frame",
                      name: "RetryCard",
                      properties: { Size: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 } },
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      );
    };

    const res = await generateUiFromPrompt({
      prompt: "Shop UI",
      provider: "gemini",
      apiKey: "fake-key",
      fetchImpl: mockFetch,
    });

    expect(attempts).toBe(2);
    expect(res.modelUsed).toBe("gemini-3.5-flash-lite");
    expect(res.uiTree.children?.[0]?.name).toBe("RetryCard");
  });
});
