import { parseColor3, type UiNode } from "./schema.js";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeCdata(str: string): string {
  return str.replace(/]]>/g, "]]]]><![CDATA[>");
}

const ENUM_TOKENS: Record<string, Record<string, number>> = {
  ZIndexBehavior: { Global: 1, Sibling: 0 },
  ScaleType: { Stretch: 0, Slice: 1, Tile: 2, Fit: 3, Crop: 4 },
  TextXAlignment: { Left: 0, Right: 1, Center: 2 },
  TextYAlignment: { Top: 0, Center: 1, Bottom: 2 },
  FillDirection: { Horizontal: 0, Vertical: 1 },
  HorizontalAlignment: { Center: 0, Left: 1, Right: 2 },
  VerticalAlignment: { Center: 0, Top: 1, Bottom: 2 },
  SortOrder: { Name: 0, Custom: 1, LayoutOrder: 2 },
  DominantAxis: { Width: 0, Height: 1 },
  ApplyStrokeMode: { Contextual: 0, Border: 1 },
  Font: {
    Legacy: 0,
    Arial: 1,
    ArialBold: 2,
    SourceSans: 3,
    SourceSansBold: 4,
    SourceSansSemibold: 16,
    SourceSansLight: 5,
    SourceSansItalic: 6,
    Bodoni: 7,
    Garamond: 8,
    Cartoon: 9,
    Code: 10,
    Highway: 11,
    SciFi: 12,
    Arcade: 13,
    Fantasy: 14,
    Antique: 15,
    Gotham: 17,
    GothamMedium: 18,
    GothamBold: 19,
    GothamBlack: 20,
    FredokaOne: 31,
  },
};

const COLOR3_PROPS = new Set([
  "BackgroundColor3",
  "TextColor3",
  "ImageColor3",
  "Color",
  "BorderColor3",
  "ScrollBarImageColor3",
]);

const UDIM2_PROPS = new Set(["Position", "Size", "CellSize", "CellPadding"]);
const VECTOR2_PROPS = new Set(["AnchorPoint"]);
const UDIM_PROPS = new Set([
  "CornerRadius",
  "Padding",
  "PaddingTop",
  "PaddingBottom",
  "PaddingLeft",
  "PaddingRight",
]);

function serializeProperty(
  className: string,
  key: string,
  value: unknown,
  indent: string
): string {
  if (value === undefined || value === null) return "";

  if (key === "Source" && className === "LocalScript") {
    return `${indent}<ProtectedString name="Source"><![CDATA[${escapeCdata(String(value))}]]></ProtectedString>`;
  }

  if (key === "Image" && typeof value === "string") {
    return `${indent}<Content name="Image"><url>${escapeXml(value)}</url></Content>`;
  }

  if (key === "SliceCenter" && typeof value === "object") {
    const r = value as { minX?: number; minY?: number; maxX?: number; maxY?: number };
    return [
      `${indent}<Rect2D name="SliceCenter">`,
      `${indent}  <min><X>${r.minX ?? 0}</X><Y>${r.minY ?? 0}</Y></min>`,
      `${indent}  <max><X>${r.maxX ?? 0}</X><Y>${r.maxY ?? 0}</Y></max>`,
      `${indent}</Rect2D>`,
    ].join("\n");
  }

  if (key === "Color" && className === "UIGradient" && Array.isArray(value)) {
    const stops = value
      .map((s: { time?: number; color?: unknown }) => {
        const c = parseColor3(s.color);
        return `${s.time ?? 0} ${c.r.toFixed(4)} ${c.g.toFixed(4)} ${c.b.toFixed(4)} 0`;
      })
      .join(" ");
    return `${indent}<ColorSequence name="Color">${stops} </ColorSequence>`;
  }

  if (key === "Transparency" && className === "UIGradient" && Array.isArray(value)) {
    const stops = value
      .map((s: { time?: number; value?: number }) => `${s.time ?? 0} ${s.value ?? 0} 0`)
      .join(" ");
    return `${indent}<NumberSequence name="Transparency">${stops} </NumberSequence>`;
  }

  if (COLOR3_PROPS.has(key)) {
    const c = parseColor3(value);
    return [
      `${indent}<Color3 name="${escapeXml(key)}">`,
      `${indent}  <R>${c.r.toFixed(5)}</R>`,
      `${indent}  <G>${c.g.toFixed(5)}</G>`,
      `${indent}  <B>${c.b.toFixed(5)}</B>`,
      `${indent}</Color3>`,
    ].join("\n");
  }

  if (UDIM2_PROPS.has(key) && typeof value === "object") {
    const u = value as {
      xScale?: number;
      xOffset?: number;
      yScale?: number;
      yOffset?: number;
    };
    return [
      `${indent}<UDim2 name="${escapeXml(key)}">`,
      `${indent}  <XS>${u.xScale ?? 0}</XS>`,
      `${indent}  <XO>${Math.round(u.xOffset ?? 0)}</XO>`,
      `${indent}  <YS>${u.yScale ?? 0}</YS>`,
      `${indent}  <YO>${Math.round(u.yOffset ?? 0)}</YO>`,
      `${indent}</UDim2>`,
    ].join("\n");
  }

  if (VECTOR2_PROPS.has(key) && typeof value === "object") {
    const v = value as { x?: number; y?: number };
    return [
      `${indent}<Vector2 name="${escapeXml(key)}">`,
      `${indent}  <X>${v.x ?? 0}</X>`,
      `${indent}  <Y>${v.y ?? 0}</Y>`,
      `${indent}</Vector2>`,
    ].join("\n");
  }

  if (UDIM_PROPS.has(key)) {
    const u =
      typeof value === "object"
        ? (value as { scale?: number; offset?: number })
        : { scale: 0, offset: Number(value) || 0 };
    return [
      `${indent}<UDim name="${escapeXml(key)}">`,
      `${indent}  <S>${u.scale ?? 0}</S>`,
      `${indent}  <O>${Math.round(u.offset ?? 0)}</O>`,
      `${indent}</UDim>`,
    ].join("\n");
  }

  if (ENUM_TOKENS[key]) {
    const tokenVal =
      typeof value === "number"
        ? value
        : ENUM_TOKENS[key][String(value)] ?? 0;
    return `${indent}<token name="${escapeXml(key)}">${tokenVal}</token>`;
  }

  if (typeof value === "boolean") {
    return `${indent}<bool name="${escapeXml(key)}">${value ? "true" : "false"}</bool>`;
  }

  if (typeof value === "number") {
    const isInt =
      key === "ZIndex" ||
      key === "BorderSizePixel" ||
      key === "LayoutOrder" ||
      key === "TextSize" ||
      key === "ScrollBarThickness";
    if (isInt) {
      return `${indent}<int name="${escapeXml(key)}">${Math.round(value)}</int>`;
    }
    return `${indent}<float name="${escapeXml(key)}">${value}</float>`;
  }

  if (typeof value === "string") {
    return `${indent}<string name="${escapeXml(key)}">${escapeXml(value)}</string>`;
  }

  return "";
}

/**
 * Compiles a validated/normalized UiNode tree into a Roblox Studio .rbxmx XML string.
 */
export function compileToRbxmx(root: UiNode): string {
  let refCounter = 1;

  function renderNode(node: UiNode, indent: string): string {
    const refId = `RBX${String(refCounter++).padStart(8, "0")}`;
    const propsIndent = `${indent}  `;
    const propValIndent = `${indent}    `;

    const propLines: string[] = [
      `${propValIndent}<string name="Name">${escapeXml(node.name)}</string>`,
    ];

    const props = node.properties ?? {};
    for (const [k, v] of Object.entries(props)) {
      if (k === "Name") continue;
      const serialized = serializeProperty(node.className, k, v, propValIndent);
      if (serialized) propLines.push(serialized);
    }

    const childrenXml = (node.children ?? [])
      .map((child) => renderNode(child, `${indent}  `))
      .join("\n");

    return [
      `${indent}<Item class="${escapeXml(node.className)}" referent="${refId}">`,
      `${propsIndent}<Properties>`,
      ...propLines,
      `${propsIndent}</Properties>`,
      ...(childrenXml ? [childrenXml] : []),
      `${indent}</Item>`,
    ].join("\n");
  }

  return [
    `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">`,
    `  <External>null</External>`,
    `  <External>nil</External>`,
    renderNode(root, "  "),
    `</roblox>`,
  ].join("\n");
}
