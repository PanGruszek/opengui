# Sprawozdanie — Iteracja 1: Fundamenty, Schemat UI i Kompilator `.rbxmx`

## Cel iteracji
Zainicjowanie projektu TypeScript, zdefiniowanie walidowanego schematu drzewa UI Robloxa (z automatycznym `ZIndex` i `UIAspectRatioConstraint`), przygotowanie 4 szablonów offline oraz implementacja kompilatora do natywnego formatu Roblox Studio `.rbxmx`.

## Wykonane pliki
- `package.json`, `tsconfig.json`, `.gitignore`, `.env.example`
- `src/shared/schema.ts` — schemat Zod (`UiNodeSchema`), parser kolorów (`parseColor3`) oraz `normalizeUiTree` (wymuszanie `ScreenGui` z `ZIndexBehavior = Global`, automatyczne `ZIndex` i `UIAspectRatioConstraint`).
- `src/shared/presets.ts` — 4 szablony offline (`shop`, `inventory`, `hud`, `settings`) zawierające natywne komponenty (`UICorner`, `UIStroke`, `UIGridLayout`, `UIListLayout`) oraz `LocalScript` z animacją `TweenService`.
- `src/shared/rbxmx.ts` — kompilator `compileToRbxmx` serializujący wszystkie właściwości Roblox (`UDim2`, `UDim`, `Color3`, `Vector2`, `Rect2D` dla `SliceCenter`, `ColorSequence`, `NumberSequence`, `Content`, `ProtectedString` CDATA, `<token>` dla enumów).
- `tests/schema.test.ts`, `tests/rbxmx.test.ts`.

## Wyniki testów
- `npm test` (Vitest): **2 pliki testowe, 6/6 testów zaliczonych** (`schema.test.ts`: 3, `rbxmx.test.ts`: 3).
- `npm run build` (`tsc`): **sukces (0 błędów)**.

## Wnioski i następny krok
Warstwa danych i eksportu `.rbxmx` jest gotowa. W **Iteracji 2** budujemy lokalny serwer HTTP (`localhost:43110`), maszynę stanów kolejki Studio (`queued -> delivered -> applied/failed`) oraz adaptery LLM (Gemini, OpenAI, Anthropic, Ollama + tryb Offline).
