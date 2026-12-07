import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { StudioQueue } from "./queue.js";
import { generateUiFromPrompt, type LlmProvider } from "./llm/index.js";
import { segmentUiComponents } from "./images/processor.js";
import { generateImageUi } from "./images/generator.js";
import { uploadAssetToRobloxOpenCloud } from "./opencloud.js";
import { compileToRbxmx } from "../shared/rbxmx.js";
import { normalizeUiTree, UiNodeSchema } from "../shared/schema.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const candidateWeb = path.resolve(__dirname, "../web");
const WEB_DIR = fs.existsSync(candidateWeb)
  ? candidateWeb
  : path.resolve(__dirname, "../../src/web");

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(body);
}

async function readJsonBody<T = Record<string, unknown>>(
  req: http.IncomingMessage
): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
};

export interface OpenGuiServer {
  server: http.Server;
  queue: StudioQueue;
  listen: (port?: number, host?: string) => Promise<{ port: number; host: string }>;
  close: () => Promise<void>;
}

export function createOpenGuiServer(): OpenGuiServer {
  const queue = new StudioQueue();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = url.pathname;

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      });
      res.end();
      return;
    }

    try {
      if (req.method === "GET" && pathname === "/api/health") {
        sendJson(res, 200, { ok: true, service: "opengui", version: "1.0.0" });
        return;
      }

      if (req.method === "GET" && pathname === "/api/studio/status") {
        sendJson(res, 200, queue.getConnectionStatus());
        return;
      }

      if (req.method === "GET" && pathname === "/api/studio/jobs") {
        sendJson(res, 200, { jobs: queue.listJobs() });
        return;
      }

      if (req.method === "POST" && pathname === "/api/generate") {
        const body = await readJsonBody<{
          prompt?: string;
          provider?: LlmProvider;
          apiKey?: string;
          model?: string;
          baseUrl?: string;
          referenceImageBase64?: string;
          currentUiTree?: unknown;
        }>(req);
        if (!body.prompt || !body.prompt.trim()) {
          sendJson(res, 400, { error: "Prompt is required." });
          return;
        }
        const result = await generateUiFromPrompt({
          prompt: body.prompt,
          provider: body.provider,
          apiKey: body.apiKey,
          model: body.model,
          baseUrl: body.baseUrl,
          referenceImageBase64: body.referenceImageBase64,
          currentUiTree: body.currentUiTree as never,
        });
        sendJson(res, 200, result);
        return;
      }

      if (req.method === "POST" && pathname === "/api/generate-image") {
        const body = await readJsonBody<{
          prompt?: string;
          provider?: "gemini" | "openai" | "pollinations";
          apiKey?: string;
          model?: string;
          style?: string;
          referenceImageBase64?: string;
        }>(req);
        if (!body.prompt || !body.prompt.trim()) {
          sendJson(res, 400, { error: "Prompt is required." });
          return;
        }
        const result = await generateImageUi({
          prompt: body.prompt,
          provider: body.provider || "pollinations",
          apiKey: body.apiKey,
          model: body.model,
          style: body.style,
          referenceImageBase64: body.referenceImageBase64,
        });
        sendJson(res, 200, result);
        return;
      }

      if (req.method === "POST" && pathname === "/api/export/rbxmx") {
        const body = await readJsonBody<{ uiTree?: unknown }>(req);
        const parsed = UiNodeSchema.parse(body.uiTree);
        const normalized = normalizeUiTree(parsed);
        const xml = compileToRbxmx(normalized);
        res.writeHead(200, {
          "Content-Type": "application/xml; charset=utf-8",
          "Content-Disposition": `attachment; filename="${normalized.name.replace(/[^a-zA-Z0-9_-]/g, "_")}.rbxmx"`,
          "Access-Control-Allow-Origin": "*",
        });
        res.end(xml);
        return;
      }

      if (req.method === "POST" && pathname === "/api/studio/enqueue") {
        const body = await readJsonBody<{ uiTree?: unknown; targetParent?: string }>(req);
        const parsed = UiNodeSchema.parse(body.uiTree);
        const normalized = normalizeUiTree(parsed);
        const job = queue.enqueue(normalized, body.targetParent || "StarterGui");
        sendJson(res, 201, { job });
        return;
      }

      if (req.method === "GET" && pathname === "/api/studio/poll") {
        const jobs = queue.poll();
        sendJson(res, 200, { jobs });
        return;
      }

      if (req.method === "POST" && pathname === "/api/studio/ack") {
        const body = await readJsonBody<{
          id?: string;
          status?: "applied" | "failed";
          instancesCreated?: number;
          scriptsCreated?: number;
          error?: string;
        }>(req);
        if (!body.id || (body.status !== "applied" && body.status !== "failed")) {
          sendJson(res, 400, { error: "id and valid status (applied|failed) are required." });
          return;
        }
        const updated = queue.ack(body.id, body.status, {
          instancesCreated: body.instancesCreated,
          scriptsCreated: body.scriptsCreated,
          error: body.error,
        });
        if (!updated) {
          sendJson(res, 404, { error: "Job not found." });
          return;
        }
        sendJson(res, 200, { job: updated });
        return;
      }

      if (req.method === "POST" && pathname === "/api/images/segment") {
        const body = await readJsonBody<{ pngBase64?: string; alphaThreshold?: number; minArea?: number }>(req);
        if (!body.pngBase64) {
          sendJson(res, 400, { error: "pngBase64 is required." });
          return;
        }
        const cleanB64 = body.pngBase64.replace(/^data:image\/png;base64,/, "");
        const buf = Buffer.from(cleanB64, "base64");
        const segmented = segmentUiComponents(buf, {
          alphaThreshold: body.alphaThreshold,
          minArea: body.minArea,
        });
        sendJson(res, 200, segmented);
        return;
      }

      if (req.method === "POST" && pathname === "/api/opencloud/upload") {
        const body = await readJsonBody<{
          pngBase64?: string;
          displayName?: string;
          description?: string;
          apiKey?: string;
          userId?: string;
          groupId?: string;
        }>(req);
        if (!body.pngBase64 || !body.displayName) {
          sendJson(res, 400, { error: "pngBase64 and displayName are required." });
          return;
        }
        const cleanB64 = body.pngBase64.replace(/^data:image\/png;base64,/, "");
        const buf = Buffer.from(cleanB64, "base64");
        const uploaded = await uploadAssetToRobloxOpenCloud({
          pngBuffer: buf,
          displayName: body.displayName,
          description: body.description,
          apiKey: body.apiKey,
          userId: body.userId,
          groupId: body.groupId,
        });
        sendJson(res, 200, uploaded);
        return;
      }

      // Static Web Dashboard
      if (req.method === "GET" && !pathname.startsWith("/api/")) {
        const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
        const candidate = path.resolve(WEB_DIR, rel);
        if (candidate.startsWith(WEB_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
          fs.createReadStream(candidate).pipe(res);
          return;
        }
      }

      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      sendJson(res, 500, { error: message });
    }
  });

  return {
    server,
    queue,
    listen(port = Number(process.env.PORT || 43110), host = process.env.HOST || "127.0.0.1") {
      return new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, host, () => {
          const addr = server.address();
          const actualPort = typeof addr === "object" && addr ? addr.port : port;
          resolve({ port: actualPort, host });
        });
      });
    },
    close() {
      return new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}

// Run directly when executed as main entry point
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const app = createOpenGuiServer();
  app.listen().then(({ port, host }) => {
    console.log(`OpenGUI server listening on http://${host}:${port}`);
  });
}
