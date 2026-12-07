# Sprawozdanie â€” Iteracja 2: Lokalny Serwer HTTP, Kolejka Studio i Adaptery LLM

## Cel iteracji
Zbudowanie lokalnego serwera HTTP (`127.0.0.1:43110`), maszyny stanĂłw kolejki zadaĹ„ dla pluginu Roblox Studio (`queued_for_studio -> delivered_to_studio -> applied/failed`) oraz adapterĂłw LLM (BYOK: Gemini, OpenAI, Anthropic, Ollama + inteligentny tryb Offline).

## Wykonane pliki
- `src/server/queue.ts` â€” klasa `StudioQueue` zarzÄ…dzajÄ…ca zadaniami, statusem poĹ‚Ä…czenia Studio (`lastPollAt` < 10s) oraz potwierdzeniami ACK.
- `src/server/llm/index.ts` â€” parser `extractJsonFromText` (obsĹ‚uga blokĂłw markdown + walidacja Zod + normalizacja drzewa) oraz `generateUiFromPrompt` dla 5 providerĂłw (`offline`, `gemini`, `openai`, `anthropic`, `ollama`).
- `src/server/index.ts` â€” serwer `node:http` z endpointami `/api/health`, `/api/studio/status`, `/api/studio/jobs`, `/api/generate`, `/api/export/rbxmx`, `/api/studio/enqueue`, `/api/studio/poll`, `/api/studio/ack`.
- `tests/queue.test.ts`, `tests/llm-offline.test.ts`.

## Napotkane bĹ‚Ä™dy i naprawa
- Podczas pierwszego uruchomienia testĂłw wykryto bĹ‚Ä™dnÄ… Ĺ›cieĹĽkÄ™ wzglÄ™dnÄ… importu `../shared/...` zamiast `../../shared/...` w `src/server/llm/index.ts`. Poprawiono i ponownie zweryfikowano.

## Wyniki testĂłw
- `npm test` (Vitest): **4 pliki testowe, 11/11 testĂłw zaliczonych** (`schema.test.ts`: 3, `rbxmx.test.ts`: 3, `llm-offline.test.ts`: 3, `queue.test.ts`: 2).
- `npm run build` (`tsc`): **sukces (0 bĹ‚Ä™dĂłw)**.

## Wnioski i nastÄ™pny krok
Serwer lokalny i peĹ‚ny cykl kolejki (`enqueue -> poll -> ack`) sÄ… w peĹ‚ni przetestowane. W **Iteracji 3** tworzymy plugin Luau dla Roblox Studio (`plugin/OpenGUI.luau`) oraz skrypt pakujÄ…cy go do gotowego pliku `OpenGUI.rbxmx`.
