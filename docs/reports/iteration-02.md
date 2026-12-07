# Sprawozdanie — Iteracja 2: Lokalny Serwer HTTP, Kolejka Studio i Adaptery LLM

## Cel iteracji
Zbudowanie lokalnego serwera HTTP (`127.0.0.1:43110`), maszyny stanów kolejki zadań dla pluginu Roblox Studio (`queued_for_studio -> delivered_to_studio -> applied/failed`) oraz adapterów LLM (BYOK: Gemini, OpenAI, Anthropic, Ollama + inteligentny tryb Offline).

## Wykonane pliki
- `src/server/queue.ts` — klasa `StudioQueue` zarządzająca zadaniami, statusem połączenia Studio (`lastPollAt` < 10s) oraz potwierdzeniami ACK.
- `src/server/llm/index.ts` — parser `extractJsonFromText` (obsługa bloków markdown + walidacja Zod + normalizacja drzewa) oraz `generateUiFromPrompt` dla 5 providerów (`offline`, `gemini`, `openai`, `anthropic`, `ollama`).
- `src/server/index.ts` — serwer `node:http` z endpointami `/api/health`, `/api/studio/status`, `/api/studio/jobs`, `/api/generate`, `/api/export/rbxmx`, `/api/studio/enqueue`, `/api/studio/poll`, `/api/studio/ack`.
- `tests/queue.test.ts`, `tests/llm-offline.test.ts`.

## Napotkane błędy i naprawa
- Podczas pierwszego uruchomienia testów wykryto błędną ścieżkę względną importu `../shared/...` zamiast `../../shared/...` w `src/server/llm/index.ts`. Poprawiono i ponownie zweryfikowano.

## Wyniki testów
- `npm test` (Vitest): **4 pliki testowe, 11/11 testów zaliczonych** (`schema.test.ts`: 3, `rbxmx.test.ts`: 3, `llm-offline.test.ts`: 3, `queue.test.ts`: 2).
- `npm run build` (`tsc`): **sukces (0 błędów)**.

## Wnioski i następny krok
Serwer lokalny i pełny cykl kolejki (`enqueue -> poll -> ack`) są w pełni przetestowane. W **Iteracji 3** tworzymy plugin Luau dla Roblox Studio (`plugin/FreeGUI.luau`) oraz skrypt pakujący go do gotowego pliku `FreeGUI.rbxmx`.
