import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildPluginRbxmx } from "../plugin/build-plugin.js";

describe("Roblox Studio Plugin (FreeGUI.luau & .rbxmx)", () => {
  const luauPath = path.resolve(process.cwd(), "plugin/FreeGUI.luau");
  const luauSource = fs.readFileSync(luauPath, "utf8");

  it("packages FreeGUI.luau into a valid Script .rbxmx plugin file", () => {
    const xml = buildPluginRbxmx(luauSource);
    expect(xml).toContain('<Item class="Script" referent="RBXFREEGUI01">');
    expect(xml).toContain('<string name="Name">FreeGUI</string>');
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
