import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createOpenGuiServer, type OpenGuiServer } from "../src/server/index.js";

describe("HTTP Server & Studio Queue Lifecycle", () => {
  let app: OpenGuiServer;
  let baseUrl: string;

  beforeAll(async () => {
    app = createOpenGuiServer();
    const { port, host } = await app.listen(0, "127.0.0.1");
    baseUrl = `http://${host}:${port}`;
  });

  afterAll(async () => {
    await app.close();
  });

  it("responds to /api/health and reports disconnected studio initially", async () => {
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    expect(health).toEqual({ ok: true, service: "opengui", version: "1.0.0" });

    const status = await fetch(`${baseUrl}/api/studio/status`).then((r) => r.json());
    expect(status.connected).toBe(false);
  });

  it("generates UI offline, exports .rbxmx, and completes full poll -> ack Studio cycle", async () => {
    // 1. Generate UI
    const genRes = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: 'Create a cyberpunk shop named "NEON SHOP"' }),
    });
    expect(genRes.status).toBe(200);
    const genData = (await genRes.json()) as { uiTree: { name: string }; providerUsed: string };
    expect(genData.providerUsed).toBe("offline");
    expect(genData.uiTree.name).toBe("ShopGui");

    // 2. Export .rbxmx
    const rbxmxRes = await fetch(`${baseUrl}/api/export/rbxmx`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uiTree: genData.uiTree }),
    });
    expect(rbxmxRes.status).toBe(200);
    const xml = await rbxmxRes.text();
    expect(xml).toContain('<string name="Text">NEON SHOP</string>');

    // 3. Enqueue for Studio
    const enqRes = await fetch(`${baseUrl}/api/studio/enqueue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uiTree: genData.uiTree, targetParent: "StarterGui" }),
    });
    expect(enqRes.status).toBe(201);
    const { job } = (await enqRes.json()) as { job: { id: string; status: string } };
    expect(job.status).toBe("queued_for_studio");

    // 4. Studio plugin polls
    const pollRes = await fetch(`${baseUrl}/api/studio/poll`);
    const pollData = (await pollRes.json()) as { jobs: Array<{ id: string; status: string }> };
    expect(pollData.jobs).toHaveLength(1);
    expect(pollData.jobs[0].id).toBe(job.id);
    expect(pollData.jobs[0].status).toBe("delivered_to_studio");

    // Studio should now show connected = true
    const statusAfterPoll = await fetch(`${baseUrl}/api/studio/status`).then((r) => r.json());
    expect(statusAfterPoll.connected).toBe(true);

    // Second poll should return empty array
    const poll2 = await fetch(`${baseUrl}/api/studio/poll`).then((r) => r.json());
    expect(poll2.jobs).toHaveLength(0);

    // 5. Studio plugin acks applied
    const ackRes = await fetch(`${baseUrl}/api/studio/ack`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: job.id,
        status: "applied",
        instancesCreated: 18,
        scriptsCreated: 4,
      }),
    });
    expect(ackRes.status).toBe(200);
    const ackData = (await ackRes.json()) as {
      job: { status: string; result: { instancesCreated: number } };
    };
    expect(ackData.job.status).toBe("applied");
    expect(ackData.job.result.instancesCreated).toBe(18);
  });
});
