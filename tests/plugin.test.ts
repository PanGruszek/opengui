import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildPluginRbxmx } from "../plugin/build-plugin.js";

describe("Roblox Studio Plugin (OpenGUI.luau & .rbxmx)", () => {
  const luauPath = path.resolve(process.cwd(), "plugin/OpenGUI.luau");
  const luauSource = fs.readFileSync(luauPath, "utf8");

  it("packages OpenGUI.luau into a valid Script .rbxmx plugin file without UTF-8 BOM", () => {
    expect(luauSource.charCodeAt(0)).not.toBe(0xfeff);
    const xml = buildPluginRbxmx(luauSource);
    expect(xml).not.toContain("\uFEFF");
    expect(xml).toContain('<Item class="Script" referent="RBXOPENGUI01">');
    expect(xml).toContain('<string name="Name">OpenGUI</string>');
    expect(xml).toContain("DockWidgetPluginGui");
    expect(xml).toContain("/api/studio/poll");
    expect(xml).toContain("/api/studio/ack");
  });

  it("implements all schema enum mappings, SliceCenter, UIGradient, and ChangeHistoryService", () => {
    const requiredTokens = [
      "ChangeHistoryService:SetWaypoint",
      "ZIndexBehavior",
      "ScaleType",
      "SliceCenter",
      "ColorSequence",
      "NumberSequence",
      "TextXAlignment",
      "TextYAlignment",
      "UIGradient",
      "CornerRadius",
    ];
    for (const token of requiredTokens) {
      expect(luauSource).toContain(token);
    }
  });
});
