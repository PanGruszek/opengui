import readline from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateUiFromPrompt, type LlmProvider } from "../server/llm/index.js";
import { compileToRbxmx } from "../shared/rbxmx.js";
import { normalizeUiTree, UiNodeSchema } from "../shared/schema.js";

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

const TOOLS = [
  {
    name: "generate_ui",
    description:
      "Generate a normalized Roblox Studio UI tree (ScreenGui JSON) from a text prompt using offline presets or a BYOK LLM.",
    inputSchema: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "UI description in English or Polish" },
        provider: {
          type: "string",
          enum: ["offline", "gemini", "openai", "anthropic", "ollama"],
        },
        apiKey: { type: "string" },
        model: { type: "string" },
      },
      required: ["prompt"],
    },
  },
  {
    name: "export_rbxmx",
    description: "Compile a OpenGUI UiNode JSON tree into a Roblox Studio .rbxmx XML file.",
    inputSchema: {
      type: "object",
      properties: {
        uiTree: { type: "object", description: "UiNode JSON tree" },
      },
      required: ["uiTree"],
    },
  },
  {
    name: "send_to_studio",
    description: "Enqueue a UiNode JSON tree to the running OpenGUI Studio bridge server.",
    inputSchema: {
      type: "object",
      properties: {
        uiTree: { type: "object" },
        targetParent: { type: "string", enum: ["StarterGui", "Selection"] },
        serverUrl: { type: "string" },
      },
      required: ["uiTree"],
    },
  },
  {
    name: "get_studio_status",
    description: "Check whether Roblox Studio is currently connected to the local OpenGUI server.",
    inputSchema: {
      type: "object",
      properties: {
        serverUrl: { type: "string" },
      },
    },
  },
];

export async function handleMcpRequest(
  req: JsonRpcRequest
): Promise<JsonRpcResponse | null> {
  const id = req.id ?? null;

  if (req.method === "notifications/initialized") {
    return null;
  }

  if (req.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "opengui-mcp", version: "1.0.0" },
      },
    };
  }

  if (req.method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: { tools: TOOLS },
    };
  }

  if (req.method === "tools/call") {
    const params = req.params ?? {};
    const name = String(params.name || "");
    const args = (params.arguments ?? {}) as Record<string, unknown>;

    try {
      if (name === "generate_ui") {
        const result = await generateUiFromPrompt({
          prompt: String(args.prompt || ""),
          provider: (args.provider as LlmProvider) || "offline",
          apiKey: args.apiKey ? String(args.apiKey) : undefined,
          model: args.model ? String(args.model) : undefined,
        });
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(result.uiTree, null, 2) }],
          },
        };
      }

      if (name === "export_rbxmx") {
        const parsed = UiNodeSchema.parse(args.uiTree);
        const xml = compileToRbxmx(normalizeUiTree(parsed));
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: xml }],
          },
        };
      }

      if (name === "send_to_studio") {
        const baseUrl = String(args.serverUrl || "http://127.0.0.1:43110").replace(/\/+$/, "");
        const res = await fetch(`${baseUrl}/api/studio/enqueue`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uiTree: args.uiTree,
            targetParent: args.targetParent || "StarterGui",
          }),
        });
        const data = await res.json();
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          },
        };
      }

      if (name === "get_studio_status") {
        const baseUrl = String(args.serverUrl || "http://127.0.0.1:43110").replace(/\/+$/, "");
        const res = await fetch(`${baseUrl}/api/studio/status`);
        const data = await res.json();
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          },
        };
      }

      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${name}` },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32000,
          message: err instanceof Error ? err.message : String(err),
        },
      };
    }
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${req.method}` },
  };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest;
      const res = await handleMcpRequest(req);
      if (res) {
        process.stdout.write(JSON.stringify(res) + "\n");
      }
    } catch (err) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32700,
            message: err instanceof Error ? err.message : "Parse error",
          },
        }) + "\n"
      );
    }
  });
}
