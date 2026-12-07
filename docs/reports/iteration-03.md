# Sprawozdanie — Iteracja 3: Plugin Roblox Studio (`FreeGUI.luau` + `FreeGUI.rbxmx`)

## Cel iteracji
Napisanie natywnego pluginu Luau do Roblox Studio łączącego się z lokalnym serwerem FreeGUI przez `HttpService` (bez chmury i kodów parujących), z pełnym wsparciem dla `DockWidgetPluginGui`, `ChangeHistoryService` (Undo) i wszystkich właściwości schematu UI, oraz przygotowanie pakowacza do pliku `dist/FreeGUI.rbxmx`.

## Wykonane pliki
- `plugin/FreeGUI.luau` — kompletny plugin `--!strict` (toolbar, okno dokowane, pętla `task.spawn` odpytująca `/api/studio/poll`, rekurencyjny builder instancji, obsługa `UDim2`, `UDim`, `Color3`, `Vector2`, `Rect` dla `SliceCenter`, `ColorSequence`/`NumberSequence` dla `UIGradient`, enumów i `LocalScript.Source`, raportowanie ACK na `/api/studio/ack`).
- `plugin/build-plugin.ts` — skrypt pakujący `plugin/FreeGUI.luau` do gotowego pliku instalacyjnego `dist/FreeGUI.rbxmx`.
- `tests/plugin.test.ts` — weryfikacja pakowania `.rbxmx` oraz zgodności kontraktu właściwości między schematem TS a parserem Luau.

## Wyniki testów
- `npm test` (Vitest): **5 plików testowych, 13/13 testów zaliczonych**.
- `npm run build` (`tsc`): **sukces (0 błędów)**.
- `npm run build:plugin`: **wygenerowano `dist/FreeGUI.rbxmx`**.

## Wnioski i następny krok
Mostek Studio jest gotowy. W **Iteracji 4** budujemy Web Dashboard (`src/web/`) z generatorem promptów, wyborem providera BYOK/Offline, podglądem UI na żywo 1:1 (Desktop 16:9 / Mobile) oraz wysyłką do Studio i pobieraniem `.rbxmx`.
