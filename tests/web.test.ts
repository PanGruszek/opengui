import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createOpenGuiServer, type OpenGuiServer } from "../src/server/index.js";

describe("Web Dashboard Static Serving", () => {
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

  it("serves index.html, styles.css, and app.js with proper Content-Type", async () => {
    const htmlRes = await fetch(`${baseUrl}/`);
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.headers.get("content-type")).toContain("text/html");
    const html = await htmlRes.text();
    expect(html).toContain("OpenGUI");

    const cssRes = await fetch(`${baseUrl}/styles.css`);
    expect(cssRes.status).toBe(200);
    expect(cssRes.headers.get("content-type")).toContain("text/css");

    const jsRes = await fetch(`${baseUrl}/app.js`);
    expect(jsRes.status).toBe(200);
    expect(jsRes.headers.get("content-type")).toContain("application/javascript");
  });
});
