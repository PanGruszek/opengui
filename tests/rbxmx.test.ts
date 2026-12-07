import { describe, expect, it } from "vitest";
import { compileToRbxmx } from "../src/shared/rbxmx.js";
import { getPresetUi } from "../src/shared/presets.js";
import { normalizeUiTree } from "../src/shared/schema.js";

describe("RBXMX Compiler", () => {
  it("compiles a preset UI into valid Roblox XML with referents, UDim2, Color3 and LocalScript CDATA", () => {
    const shop = getPresetUi("shop", "WEAPON SHOP");
    const xml = compileToRbxmx(shop);

    expect(xml.startsWith("<roblox ")).toBe(true);
    expect(xml.trim().endsWith("</roblox>")).toBe(true);
    expect(xml).toContain('<Item class="ScreenGui" referent="RBX00000001">');
    expect(xml).toContain('<string name="Name">ShopGui</string>');
    expect(xml).toContain('<string name="Text">WEAPON SHOP</string>');
    expect(xml).toContain('<ProtectedString name="Source"><![CDATA[');
    expect(xml).toContain("TweenService");
    expect(xml).toContain('<Item class="UIAspectRatioConstraint"');
  });

  it("serializes 9-Slice ImageLabel with SliceCenter Rect2D and Content url", () => {
    const tree = normalizeUiTree({
      className: "ImageLabel",
      name: "NineSlicePanel",
      properties: {
        Size: { xScale: 0.4, xOffset: 0, yScale: 0.4, yOffset: 0 },
        Image: "rbxassetid://123456789",
        ScaleType: "Slice",
        SliceCenter: { minX: 16, minY: 16, maxX: 112, maxY: 112 },
        SliceScale: 1,
      },
    });

    const xml = compileToRbxmx(tree);
    expect(xml).toContain('<Content name="Image"><url>rbxassetid://123456789</url></Content>');
    expect(xml).toContain('<token name="ScaleType">1</token>');
    expect(xml).toContain('<Rect2D name="SliceCenter">');
    expect(xml).toContain("<min><X>16</X><Y>16</Y></min>");
    expect(xml).toContain("<max><X>112</X><Y>112</Y></max>");
  });

  it("escapes XML special characters and CDATA terminators safely", () => {
    const tree = normalizeUiTree({
      className: "TextLabel",
      name: 'Label & "Test"',
      properties: {
        Text: "5 < 10 & > 2",
      },
      children: [
        {
          className: "LocalScript",
          name: "Script",
          properties: {
            Source: 'local s = "]]>"',
          },
        },
      ],
    });

    const xml = compileToRbxmx(tree);
    expect(xml).toContain("Label &amp; &quot;Test&quot;");
    expect(xml).toContain("5 &lt; 10 &amp; &gt; 2");
    expect(xml).toContain("]]]]><![CDATA[>");
  });
});
