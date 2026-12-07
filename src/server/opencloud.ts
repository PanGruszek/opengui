export interface OpenCloudUploadRequest {
  pngBuffer: Buffer;
  displayName: string;
  description?: string;
  apiKey?: string;
  userId?: string;
  groupId?: string;
  fetchImpl?: typeof fetch;
  pollIntervalMs?: number;
  maxPolls?: number;
}

export interface OpenCloudUploadResult {
  assetId: string;
  assetUrl: string;
  operationId: string;
}

/**
 * Uploads a PNG image to Roblox Open Cloud Assets API v1 and polls until
 * an rbxassetid:// is returned. Credentials remain strictly local.
 */
export async function uploadAssetToRobloxOpenCloud(
  req: OpenCloudUploadRequest
): Promise<OpenCloudUploadResult> {
  const apiKey = req.apiKey || process.env.ROBLOX_OPEN_CLOUD_API_KEY;
  const userId = req.userId || process.env.ROBLOX_USER_ID;
  const groupId = req.groupId || process.env.ROBLOX_GROUP_ID;

  if (!apiKey) {
    throw new Error("Missing Roblox Open Cloud API key (Assets Read & Write).");
  }
  if (!userId && !groupId) {
    throw new Error("Missing Roblox userId or groupId for Open Cloud asset creator.");
  }

  const fetchFn = req.fetchImpl ?? fetch;
  const pollIntervalMs = req.pollIntervalMs ?? 1000;
  const maxPolls = req.maxPolls ?? 15;

  const creationContext = groupId
    ? { creator: { groupId: String(groupId) } }
    : { creator: { userId: String(userId) } };

  const metadata = {
    assetType: "Decal",
    displayName: req.displayName.slice(0, 50),
    description: (req.description || "Uploaded via FreeGUI Open Source").slice(0, 1000),
    creationContext,
  };

  const form = new FormData();
  form.append("request", JSON.stringify(metadata));
  form.append(
    "fileContent",
    new Blob([new Uint8Array(req.pngBuffer)], { type: "image/png" }),
    `${req.displayName.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`
  );

  const createRes = await fetchFn("https://apis.roblox.com/assets/v1/assets", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
    },
    body: form,
  });

  if (!createRes.ok) {
    throw new Error(`Open Cloud upload failed (${createRes.status}): ${await createRes.text()}`);
  }

  const opData = (await createRes.json()) as {
    path?: string;
    operationId?: string;
    done?: boolean;
    response?: { assetId?: string };
  };

  if (opData.done && opData.response?.assetId) {
    const assetId = String(opData.response.assetId);
    return {
      assetId,
      assetUrl: `rbxassetid://${assetId}`,
      operationId: opData.operationId || opData.path || "immediate",
    };
  }

  const operationId =
    opData.operationId ||
    (opData.path ? opData.path.split("/").pop() : undefined);
  if (!operationId) {
    throw new Error("Open Cloud did not return an operationId.");
  }

  for (let i = 0; i < maxPolls; i++) {
    if (pollIntervalMs > 0) {
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }
    const pollRes = await fetchFn(
      `https://apis.roblox.com/assets/v1/operations/${encodeURIComponent(operationId)}`,
      {
        method: "GET",
        headers: { "x-api-key": apiKey },
      }
    );
    if (!pollRes.ok) {
      throw new Error(`Open Cloud poll failed (${pollRes.status}): ${await pollRes.text()}`);
    }
    const pollData = (await pollRes.json()) as {
      done?: boolean;
      error?: { message?: string };
      response?: { assetId?: string };
    };
    if (pollData.error) {
      throw new Error(`Open Cloud operation error: ${pollData.error.message || "Unknown error"}`);
    }
    if (pollData.done && pollData.response?.assetId) {
      const assetId = String(pollData.response.assetId);
      return {
        assetId,
        assetUrl: `rbxassetid://${assetId}`,
        operationId,
      };
    }
  }

  throw new Error("Timed out waiting for Roblox Open Cloud asset processing.");
}
