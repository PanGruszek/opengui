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
});
