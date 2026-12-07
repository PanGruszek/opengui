# Sprawozdanie â€” Iteracja 3: Plugin Roblox Studio (`OpenGUI.luau` + `OpenGUI.rbxmx`)

## Cel iteracji
Napisanie natywnego pluginu Luau do Roblox Studio Ĺ‚Ä…czÄ…cego siÄ™ z lokalnym serwerem OpenGUI przez `HttpService` (bez chmury i kodĂłw parujÄ…cych), z peĹ‚nym wsparciem dla `DockWidgetPluginGui`, `ChangeHistoryService` (Undo) i wszystkich wĹ‚aĹ›ciwoĹ›ci schematu UI, oraz przygotowanie pakowacza do pliku `dist/OpenGUI.rbxmx`.

## Wykonane pliki
- `plugin/OpenGUI.luau` â€” kompletny plugin `--!strict` (toolbar, okno dokowane, pÄ™tla `task.spawn` odpytujÄ…ca `/api/studio/poll`, rekurencyjny builder instancji, obsĹ‚uga `UDim2`, `UDim`, `Color3`, `Vector2`, `Rect` dla `SliceCenter`, `ColorSequence`/`NumberSequence` dla `UIGradient`, enumĂłw i `LocalScript.Source`, raportowanie ACK na `/api/studio/ack`).
- `plugin/build-plugin.ts` â€” skrypt pakujÄ…cy `plugin/OpenGUI.luau` do gotowego pliku instalacyjnego `dist/OpenGUI.rbxmx`.
- `tests/plugin.test.ts` â€” weryfikacja pakowania `.rbxmx` oraz zgodnoĹ›ci kontraktu wĹ‚aĹ›ciwoĹ›ci miÄ™dzy schematem TS a parserem Luau.

## Wyniki testĂłw
- `npm test` (Vitest): **5 plikĂłw testowych, 13/13 testĂłw zaliczonych**.
- `npm run build` (`tsc`): **sukces (0 bĹ‚Ä™dĂłw)**.
- `npm run build:plugin`: **wygenerowano `dist/OpenGUI.rbxmx`**.

## Wnioski i nastÄ™pny krok
Mostek Studio jest gotowy. W **Iteracji 4** budujemy Web Dashboard (`src/web/`) z generatorem promptĂłw, wyborem providera BYOK/Offline, podglÄ…dem UI na ĹĽywo 1:1 (Desktop 16:9 / Mobile) oraz wysyĹ‚kÄ… do Studio i pobieraniem `.rbxmx`.
