import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { handleMcpRequest } from "../src/mcp/index.js";
import { createFreeGuiServer, type FreeGuiServer } from "../src/server/index.js";

describe("FreeGUI MCP Server", () => {
  let app: FreeGuiServer;
  let baseUrl: string;

  beforeAll(async () => {
    app = createFreeGuiServer();
    const { port, host } = await app.listen(0, "127.0.0.1");
    baseUrl = `http://${host}:${port}`;
  });

  afterAll(async () => {
    await app.close();
  });

  it("handles initialize and lists all 4 MCP tools", async () => {
    const init = await handleMcpRequest({ jsonrpc: "2.0", id: 1, method: "initialize" });
    expect(init?.result).toMatchObject({
      serverInfo: { name: "freegui-mcp", version: "1.0.0" },
    });

    const list = await handleMcpRequest({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const tools = (list?.result as { tools: Array<{ name: string }> }).tools;
    expect(tools.map((t) => t.name)).toEqual([
      "generate_ui",
      "export_rbxmx",
      "send_to_studio",
      "get_studio_status",
    ]);
  });

  it("executes generate_ui, export_rbxmx, and send_to_studio end-to-end", async () => {
    const gen = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "generate_ui", arguments: { prompt: "Fantasy shop menu" } },
    });
    const uiText = (gen?.result as { content: Array<{ text: string }> }).content[0].text;
    const uiTree = JSON.parse(uiText);
    expect(uiTree.className).toBe("ScreenGui");

    const rbxmx = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "export_rbxmx", arguments: { uiTree } },
    });
    const xml = (rbxmx?.result as { content: Array<{ text: string }> }).content[0].text;
    expect(xml).toContain('<Item class="ScreenGui"');

    const enq = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "send_to_studio",
        arguments: { uiTree, serverUrl: baseUrl, targetParent: "StarterGui" },
      },
    });
    const enqJson = JSON.parse(
      (enq?.result as { content: Array<{ text: string }> }).content[0].text
    );
    expect(enqJson.job.status).toBe("queued_for_studio");
  });
});
