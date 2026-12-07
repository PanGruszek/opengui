import { describe, expect, it } from "vitest";
import { normalizeUiTree, parseColor3, UiNodeSchema } from "../src/shared/schema.js";
import { getPresetUi, PRESET_NAMES } from "../src/shared/presets.js";

describe("UI Schema & Normalization", () => {
  it("parses hex and RGB colors into 0..1 normalized Color3", () => {
    expect(parseColor3("#FF0080")).toEqual({
      r: 1,
      g: 0,
      b: 128 / 255,
    });
    expect(parseColor3({ r: 255, g: 128, b: 0 })).toEqual({
      r: 1,
      g: 128 / 255,
      b: 0,
    });
  });

  it("wraps non-ScreenGui root in a ScreenGui with Global ZIndexBehavior", () => {
    const raw = {
      className: "Frame" as const,
      name: "Card",
      properties: {
        Size: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 },
        BackgroundColor3: "#112233",
      },
      children: [
        {
          className: "TextButton" as const,
          name: "ActionBtn",
          properties: { Text: "Click" },
        },
      ],
    };

    expect(() => UiNodeSchema.parse(raw)).not.toThrow();
    const normalized = normalizeUiTree(raw);
    expect(normalized.className).toBe("ScreenGui");
    expect(normalized.properties?.ZIndexBehavior).toBe("Global");

    const card = normalized.children?.[0];
    expect(card?.properties?.ZIndex).toBe(1);
    expect(card?.children?.some((c) => c.className === "UIAspectRatioConstraint")).toBe(true);

    const btn = card?.children?.find((c) => c.className === "TextButton");
    expect(btn?.properties?.ZIndex).toBe(2);
  });

  it("normalizes shorthand UDim2 { offset } into xOffset and yOffset", () => {
    const raw = {
      className: "Frame" as const,
      name: "Card",
      properties: {
        Size: { xScale: 0, offset: 300, yScale: 0 },
      },
    };
    const normalized = normalizeUiTree(raw);
    const card = normalized.children?.[0];
    expect(card?.properties?.Size).toEqual({
      xScale: 0,
      xOffset: 300,
      yScale: 0,
      yOffset: 300,
    });
  });

  it("validates all 4 built-in presets", () => {
    for (const preset of PRESET_NAMES) {
      const ui = getPresetUi(preset);
      expect(() => UiNodeSchema.parse(ui)).not.toThrow();
      expect(ui.className).toBe("ScreenGui");
    }
  });
});
