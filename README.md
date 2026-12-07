<div align="center">

<img src=".github/assets/icon.jpg" alt="OpenGUI Icon" width="112" />

# OpenGUI

**The Free, Open-Source Alternative to ForgeGUI for Roblox Studio**

Generate responsive, native Roblox UI hierarchies (`ScreenGui`, `Frame`, `UICorner`, `UIStroke`, `UIGridLayout`, `LocalScript`) locally â€” with zero credits, zero cloud lock-in, live 1:1 preview, direct Studio sync, and `.rbxmx` export.

[![CI](https://img.shields.io/badge/CI-Node.js%2022%2B-3b82f6?style=for-the-badge)](.github/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=for-the-badge)](tsconfig.json)
[![Roblox Studio](https://img.shields.io/badge/Roblox%20Studio-Plugin%20%2B%20RBXMX-00a2ff?style=for-the-badge)](plugin/OpenGUI.luau)

</div>

---

## Why OpenGUI?

| Feature | ForgeGUI (SaaS) | **OpenGUI (Open Source)** |
| :--- | :--- | :--- |
| **Pricing** | Credit-based / paid plans | **100% Free & Open Source (MIT)** |
| **Output Type** | Mostly flat PNGs / segmented images | **Native Roblox Instances** + 9-Slice Image support |
| **Responsiveness** | Manual `ZIndex` & `UIAspectRatioConstraint` fixes | **Auto `ZIndex`, `Scale`, and `UIAspectRatioConstraint`** |
| **AI Models** | Locked behind platform credits | **BYOK** (Gemini, OpenAI, Anthropic, Ollama) + **Offline Presets** |
| **Studio Connection** | Cloud pairing codes | **Direct `localhost` Bridge** + **`.rbxmx` Drag-and-Drop** |
| **Privacy** | Cloud-hosted assets & keys | **100% Local** â€” keys never leave your machine |

---

## Architecture

```mermaid
flowchart LR
    User["Web Dashboard / AI Prompt"] --> Server["Local Node.js Server (127.0.0.1:43110)"]
    Server --> LLM["BYOK LLM (Gemini / OpenAI / Claude / Ollama) or Offline Presets"]
    LLM --> Normalizer["UI Normalizer (Auto ZIndex, Scale, UIAspectRatioConstraint)"]
    Normalizer --> RBXMX["Download .rbxmx XML"]
    Normalizer --> Queue["Studio Job Queue (queued -> delivered -> applied)"]
    Queue <--> Plugin["Roblox Studio Plugin (OpenGUI.luau via HttpService)"]
```

---

## Quick Start

### 1. Install & Start the Local Server
```bash
git clone https://github.com/PanGruszek/opengui.git
cd opengui
npm install
npm run dev
```
Open **http://127.0.0.1:43110** in your browser.

### 2. Connect Roblox Studio (2 Options)

#### Option A: Direct Live Sync (Plugin)
1. Build the plugin file:
   ```bash
   npm run build:plugin
   ```
2. Copy `dist/OpenGUI.rbxmx` into your Roblox Studio local plugins folder:
   - **Windows:** `%LOCALAPPDATA%\Roblox\Plugins\`
   - **macOS:** `~/Documents/Roblox/Plugins/`
3. In Roblox Studio, enable **Home â†’ Game Settings â†’ Security â†’ Allow HTTP Requests**.
4. Open the **OpenGUI** widget from the *Plugins* tab and click **Connect to OpenGUI**.

#### Option B: Zero-Plugin Export (`.rbxmx`)
Click **Download .rbxmx** in the Web Dashboard and drag the downloaded file directly into Roblox Studio's Explorer (`StarterGui`).

### 3. MCP Server Integration (Cursor / Claude Code / Antigravity)
OpenGUI includes a local stdio MCP server (`npm run mcp`) exposing `generate_ui`, `export_rbxmx`, `send_to_studio`, and `get_studio_status`:
```json
{
  "mcpServers": {
    "opengui": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/path/to/opengui"
    }
  }
}
```

### 4. Image Segmentation, 9-Slice & Open Cloud
- `POST /api/images/segment`: Segments transparent RGBA UI sheets into cropped components with auto-computed `SliceCenter` rects and normalized `Scale` coordinates.
- `POST /api/opencloud/upload`: Uploads PNGs locally to Roblox Open Cloud Assets API v1 (`x-api-key`) and returns `rbxassetid://...`.

---

## Development & Testing

```bash
npm test          # Run Vitest unit & integration suite
npm run build     # Compile TypeScript to dist/
npm run build:plugin  # Package plugin/OpenGUI.luau into dist/OpenGUI.rbxmx
```

Iteration reports are tracked in [`docs/reports/`](docs/reports).

---

## License

Released under the [MIT License](LICENSE).
