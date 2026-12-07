import { normalizeUiTree, type UiNode } from "./schema.js";

const BUTTON_HOVER_SCRIPT = `local TweenService = game:GetService("TweenService")
local button = script.Parent
if not button:IsA("GuiButton") then return end

local origSize = button.Size
local hoverTweenInfo = TweenInfo.new(0.14, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)

button.MouseEnter:Connect(function()
	local target = UDim2.new(origSize.X.Scale * 1.04, origSize.X.Offset, origSize.Y.Scale * 1.04, origSize.Y.Offset)
	TweenService:Create(button, hoverTweenInfo, { Size = target }):Play()
end)

button.MouseLeave:Connect(function()
	TweenService:Create(button, hoverTweenInfo, { Size = origSize }):Play()
end)

button.MouseButton1Down:Connect(function()
	local target = UDim2.new(origSize.X.Scale * 0.96, origSize.X.Offset, origSize.Y.Scale * 0.96, origSize.Y.Offset)
	TweenService:Create(button, hoverTweenInfo, { Size = target }):Play()
end)

button.MouseButton1Up:Connect(function()
	TweenService:Create(button, hoverTweenInfo, { Size = origSize }):Play()
end)
`;

export const PRESET_NAMES = ["shop", "inventory", "hud", "settings"] as const;
export type PresetName = (typeof PRESET_NAMES)[number];

export function getPresetUi(name: PresetName, title?: string): UiNode {
  switch (name) {
    case "shop":
      return normalizeUiTree({
        className: "ScreenGui",
        name: "ShopGui",
        children: [
          {
            className: "Frame",
            name: "MainWindow",
            properties: {
              AnchorPoint: { x: 0.5, y: 0.5 },
              Position: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 },
              Size: { xScale: 0.52, xOffset: 0, yScale: 0.62, yOffset: 0 },
              BackgroundColor3: "#141824",
              BackgroundTransparency: 0.05,
            },
            children: [
              { className: "UICorner", name: "Corner", properties: { CornerRadius: { scale: 0, offset: 16 } } },
              { className: "UIStroke", name: "Stroke", properties: { Color: "#3B82F6", Thickness: 2 } },
              {
                className: "Frame",
                name: "Header",
                properties: {
                  Position: { xScale: 0, xOffset: 0, yScale: 0, yOffset: 0 },
                  Size: { xScale: 1, xOffset: 0, yScale: 0.14, yOffset: 0 },
                  BackgroundColor3: "#1E293B",
                },
                children: [
                  { className: "UICorner", name: "Corner", properties: { CornerRadius: { scale: 0, offset: 14 } } },
                  {
                    className: "TextLabel",
                    name: "Title",
                    properties: {
                      Position: { xScale: 0.04, xOffset: 0, yScale: 0.15, yOffset: 0 },
                      Size: { xScale: 0.7, xOffset: 0, yScale: 0.7, yOffset: 0 },
                      BackgroundTransparency: 1,
                      Text: title ?? "ITEM SHOP",
                      TextColor3: "#F8FAFC",
                      TextScaled: true,
                      Font: "GothamBold",
                      TextXAlignment: "Left",
                    },
                  },
                  {
                    className: "TextButton",
                    name: "CloseButton",
                    properties: {
                      AnchorPoint: { x: 1, y: 0.5 },
                      Position: { xScale: 0.97, xOffset: 0, yScale: 0.5, yOffset: 0 },
                      Size: { xScale: 0.08, xOffset: 0, yScale: 0.65, yOffset: 0 },
                      BackgroundColor3: "#EF4444",
                      Text: "X",
                      TextColor3: "#FFFFFF",
                      TextScaled: true,
                      Font: "GothamBold",
                    },
                    children: [
                      { className: "UICorner", name: "Corner", properties: { CornerRadius: { scale: 0, offset: 8 } } },
                      { className: "LocalScript", name: "HoverTween", properties: { Source: BUTTON_HOVER_SCRIPT } },
                    ],
                  },
                ],
              },
              {
                className: "ScrollingFrame",
                name: "ItemsGrid",
                properties: {
                  Position: { xScale: 0.04, xOffset: 0, yScale: 0.18, yOffset: 0 },
                  Size: { xScale: 0.92, xOffset: 0, yScale: 0.77, yOffset: 0 },
                  BackgroundTransparency: 1,
                  ScrollBarThickness: 6,
                },
                children: [
                  {
                    className: "UIGridLayout",
                    name: "GridLayout",
                    properties: {
                      CellSize: { xScale: 0.3, xOffset: 0, yScale: 0.45, yOffset: 0 },
                      CellPadding: { xScale: 0.03, xOffset: 0, yScale: 0.04, yOffset: 0 },
                      SortOrder: "LayoutOrder",
                    },
                  },
                  ...[1, 2, 3].map((idx) => ({
                    className: "Frame" as const,
                    name: `ItemCard_${idx}`,
                    properties: {
                      BackgroundColor3: "#1E293B",
                      LayoutOrder: idx,
                    },
                    children: [
                      { className: "UICorner" as const, name: "Corner", properties: { CornerRadius: { scale: 0, offset: 12 } } },
                      { className: "UIStroke" as const, name: "Stroke", properties: { Color: "#334155", Thickness: 1.5 } },
                      {
                        className: "TextLabel" as const,
                        name: "ItemName",
                        properties: {
                          Position: { xScale: 0.08, xOffset: 0, yScale: 0.1, yOffset: 0 },
                          Size: { xScale: 0.84, xOffset: 0, yScale: 0.22, yOffset: 0 },
                          BackgroundTransparency: 1,
                          Text: `Pack #${idx}`,
                          TextColor3: "#E2E8F0",
                          TextScaled: true,
                          Font: "GothamBold",
                        },
                      },
                      {
                        className: "TextButton" as const,
                        name: "BuyButton",
                        properties: {
                          AnchorPoint: { x: 0.5, y: 1 },
                          Position: { xScale: 0.5, xOffset: 0, yScale: 0.92, yOffset: 0 },
                          Size: { xScale: 0.82, xOffset: 0, yScale: 0.26, yOffset: 0 },
                          BackgroundColor3: "#22C55E",
                          Text: `${idx * 100} Coins`,
                          TextColor3: "#FFFFFF",
                          TextScaled: true,
                          Font: "GothamBold",
                        },
                        children: [
                          { className: "UICorner" as const, name: "Corner", properties: { CornerRadius: { scale: 0, offset: 8 } } },
                          { className: "LocalScript" as const, name: "HoverTween", properties: { Source: BUTTON_HOVER_SCRIPT } },
                        ],
                      },
                    ],
                  })),
                ],
              },
            ],
          },
        ],
      });

    case "inventory":
      return normalizeUiTree({
        className: "ScreenGui",
        name: "InventoryGui",
        children: [
          {
            className: "Frame",
            name: "BackpackPanel",
            properties: {
              AnchorPoint: { x: 0.5, y: 0.5 },
              Position: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 },
              Size: { xScale: 0.48, xOffset: 0, yScale: 0.56, yOffset: 0 },
              BackgroundColor3: "#18181B",
            },
            children: [
              { className: "UICorner", name: "Corner", properties: { CornerRadius: { scale: 0, offset: 14 } } },
              { className: "UIStroke", name: "Stroke", properties: { Color: "#F59E0B", Thickness: 2 } },
              {
                className: "TextLabel",
                name: "Title",
                properties: {
                  Position: { xScale: 0.05, xOffset: 0, yScale: 0.04, yOffset: 0 },
                  Size: { xScale: 0.9, xOffset: 0, yScale: 0.1, yOffset: 0 },
                  BackgroundTransparency: 1,
                  Text: title ?? "INVENTORY",
                  TextColor3: "#FBBF24",
                  TextScaled: true,
                  Font: "GothamBlack",
                  TextXAlignment: "Left",
                },
              },
              {
                className: "ScrollingFrame",
                name: "SlotGrid",
                properties: {
                  Position: { xScale: 0.05, xOffset: 0, yScale: 0.17, yOffset: 0 },
                  Size: { xScale: 0.9, xOffset: 0, yScale: 0.78, yOffset: 0 },
                  BackgroundTransparency: 1,
                },
                children: [
                  {
                    className: "UIGridLayout",
                    name: "Grid",
                    properties: {
                      CellSize: { xScale: 0.22, xOffset: 0, yScale: 0.28, yOffset: 0 },
                      CellPadding: { xScale: 0.03, xOffset: 0, yScale: 0.04, yOffset: 0 },
                      SortOrder: "LayoutOrder",
                    },
                  },
                  ...[1, 2, 3, 4].map((slot) => ({
                    className: "TextButton" as const,
                    name: `Slot_${slot}`,
                    properties: {
                      BackgroundColor3: "#27272A",
                      Text: `Slot ${slot}`,
                      TextColor3: "#A1A1AA",
                      TextScaled: true,
                      Font: "GothamMedium",
                      LayoutOrder: slot,
                    },
                    children: [
                      { className: "UICorner" as const, name: "Corner", properties: { CornerRadius: { scale: 0, offset: 10 } } },
                      { className: "UIStroke" as const, name: "Stroke", properties: { Color: "#3F3F46", Thickness: 1.5 } },
                      { className: "LocalScript" as const, name: "HoverTween", properties: { Source: BUTTON_HOVER_SCRIPT } },
                    ],
                  })),
                ],
              },
            ],
          },
        ],
      });

    case "hud":
      return normalizeUiTree({
        className: "ScreenGui",
        name: "PlayerHudGui",
        children: [
          {
            className: "Frame",
            name: "HudContainer",
            properties: {
              AnchorPoint: { x: 0, y: 1 },
              Position: { xScale: 0.02, xOffset: 0, yScale: 0.96, yOffset: 0 },
              Size: { xScale: 0.26, xOffset: 0, yScale: 0.14, yOffset: 0 },
              BackgroundColor3: "#0F172A",
              BackgroundTransparency: 0.15,
            },
            children: [
              { className: "UICorner", name: "Corner", properties: { CornerRadius: { scale: 0, offset: 12 } } },
              { className: "UIStroke", name: "Stroke", properties: { Color: "#38BDF8", Thickness: 2 } },
              {
                className: "TextLabel",
                name: "HealthTitle",
                properties: {
                  Position: { xScale: 0.06, xOffset: 0, yScale: 0.12, yOffset: 0 },
                  Size: { xScale: 0.88, xOffset: 0, yScale: 0.3, yOffset: 0 },
                  BackgroundTransparency: 1,
                  Text: title ?? "HP 100 / 100",
                  TextColor3: "#F8FAFC",
                  TextScaled: true,
                  Font: "GothamBold",
                  TextXAlignment: "Left",
                },
              },
              {
                className: "Frame",
                name: "HealthBarBg",
                properties: {
                  Position: { xScale: 0.06, xOffset: 0, yScale: 0.52, yOffset: 0 },
                  Size: { xScale: 0.88, xOffset: 0, yScale: 0.32, yOffset: 0 },
                  BackgroundColor3: "#1E293B",
                },
                children: [
                  { className: "UICorner", name: "Corner", properties: { CornerRadius: { scale: 0, offset: 8 } } },
                  {
                    className: "Frame",
                    name: "Fill",
                    properties: {
                      Position: { xScale: 0, xOffset: 0, yScale: 0, yOffset: 0 },
                      Size: { xScale: 0.85, xOffset: 0, yScale: 1, yOffset: 0 },
                      BackgroundColor3: "#22C55E",
                    },
                    children: [
                      { className: "UICorner", name: "Corner", properties: { CornerRadius: { scale: 0, offset: 8 } } },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      });

    case "settings":
      return normalizeUiTree({
        className: "ScreenGui",
        name: "SettingsGui",
        children: [
          {
            className: "Frame",
            name: "SettingsPanel",
            properties: {
              AnchorPoint: { x: 0.5, y: 0.5 },
              Position: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 },
              Size: { xScale: 0.4, xOffset: 0, yScale: 0.55, yOffset: 0 },
              BackgroundColor3: "#111827",
            },
            children: [
              { className: "UICorner", name: "Corner", properties: { CornerRadius: { scale: 0, offset: 14 } } },
              { className: "UIStroke", name: "Stroke", properties: { Color: "#6366F1", Thickness: 2 } },
              {
                className: "TextLabel",
                name: "Title",
                properties: {
                  Position: { xScale: 0.06, xOffset: 0, yScale: 0.05, yOffset: 0 },
                  Size: { xScale: 0.88, xOffset: 0, yScale: 0.11, yOffset: 0 },
                  BackgroundTransparency: 1,
                  Text: title ?? "SETTINGS",
                  TextColor3: "#F9FAFB",
                  TextScaled: true,
                  Font: "GothamBold",
                  TextXAlignment: "Left",
                },
              },
              {
                className: "Frame",
                name: "OptionsList",
                properties: {
                  Position: { xScale: 0.06, xOffset: 0, yScale: 0.2, yOffset: 0 },
                  Size: { xScale: 0.88, xOffset: 0, yScale: 0.72, yOffset: 0 },
                  BackgroundTransparency: 1,
                },
                children: [
                  {
                    className: "UIListLayout",
                    name: "ListLayout",
                    properties: {
                      Padding: { scale: 0, offset: 10 },
                      FillDirection: "Vertical",
                      SortOrder: "LayoutOrder",
                    },
                  },
                  ...["Music", "Sound FX", "Shadows"].map((label, i) => ({
                    className: "TextButton" as const,
                    name: `Toggle_${i + 1}`,
                    properties: {
                      Size: { xScale: 1, xOffset: 0, yScale: 0.22, yOffset: 0 },
                      BackgroundColor3: "#1F2937",
                      Text: `${label}: ON`,
                      TextColor3: "#E5E7EB",
                      TextScaled: true,
                      Font: "GothamMedium",
                      LayoutOrder: i + 1,
                    },
                    children: [
                      { className: "UICorner" as const, name: "Corner", properties: { CornerRadius: { scale: 0, offset: 8 } } },
                      { className: "LocalScript" as const, name: "HoverTween", properties: { Source: BUTTON_HOVER_SCRIPT } },
                    ],
                  })),
                ],
              },
            ],
          },
        ],
      });
  }
}
