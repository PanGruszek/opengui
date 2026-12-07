const promptInput = document.getElementById("prompt-input");
const genModeSelect = document.getElementById("gen-mode-select");
const styleSelect = document.getElementById("style-select");
const providerSelect = document.getElementById("provider-select");
const apiKeyWrap = document.getElementById("apikey-wrap");
const apiKeyInput = document.getElementById("apikey-input");
const modelWrap = document.getElementById("model-wrap");
const modelInput = document.getElementById("model-input");
const refImageInput = document.getElementById("ref-image-input");
const keepStyleCheck = document.getElementById("keep-style-check");
const generateBtn = document.getElementById("generate-btn");
const sendStudioBtn = document.getElementById("send-studio-btn");
const downloadPngBtn = document.getElementById("download-png-btn");
const downloadRbxmxBtn = document.getElementById("download-rbxmx-btn");
const targetParentSelect = document.getElementById("target-parent");
const actionStatus = document.getElementById("action-status");
const previewFrame = document.getElementById("preview-frame");
const previewRoot = document.getElementById("preview-root");
const jsonEditor = document.getElementById("json-editor");
const studioStatusEl = document.getElementById("studio-status");
const jobsListEl = document.getElementById("jobs-list");
const historyListEl = document.getElementById("history-list");

const STORAGE_CURRENT_UI = "opengui_current_ui";
const STORAGE_HISTORY = "opengui_history";
const STORAGE_PROMPT = "opengui_last_prompt";
const STORAGE_PROVIDER = "opengui_last_provider";
const STORAGE_MODEL = "opengui_last_model";

let currentUiTree = null;
let referenceImageBase64 = null;

function saveWorkspaceState(addToHistory = false, promptText = "") {
  try {
    if (currentUiTree) {
      localStorage.setItem(STORAGE_CURRENT_UI, JSON.stringify(currentUiTree));
    }
    localStorage.setItem(STORAGE_PROMPT, promptInput.value);
    localStorage.setItem(STORAGE_PROVIDER, providerSelect.value);
    localStorage.setItem(STORAGE_MODEL, modelInput.value);

    if (addToHistory && currentUiTree) {
      const history = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || "[]");
      history.unshift({
        id: Date.now(),
        name: currentUiTree.name || "GeneratedGui",
        prompt: promptText || promptInput.value,
        savedAt: new Date().toLocaleTimeString(),
        uiTree: currentUiTree,
      });
      localStorage.setItem(STORAGE_HISTORY, JSON.stringify(history.slice(0, 15)));
      renderHistory();
    }
  } catch {
    // Ignore storage quota errors
  }
}

function renderHistory() {
  if (!historyListEl) return;
  const history = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || "[]");
  if (history.length === 0) {
    historyListEl.innerHTML = "<li><span>No saved UIs yet.</span><span></span></li>";
    return;
  }
  historyListEl.innerHTML = history
    .map(
      (item, idx) =>
        `<li data-idx="${idx}" style="cursor:pointer;"><span><strong>${item.name}</strong> — ${(item.prompt || "").slice(0, 48)}</span><span>${item.savedAt} (Click to load)</span></li>`
    )
    .join("");
  historyListEl.querySelectorAll("li[data-idx]").forEach((li) => {
    li.addEventListener("click", () => {
      const entry = history[Number(li.dataset.idx)];
      if (!entry) return;
      currentUiTree = entry.uiTree;
      jsonEditor.value = JSON.stringify(currentUiTree, null, 2);
      renderPreview(currentUiTree);
      saveWorkspaceState(false);
      actionStatus.textContent = `Restored ${entry.name} from saved history.`;
    });
  });
}

if (refImageInput) {
  refImageInput.addEventListener("change", () => {
    const file = refImageInput.files && refImageInput.files[0];
    if (!file) {
      referenceImageBase64 = null;
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      referenceImageBase64 = typeof reader.result === "string" ? reader.result : null;
    };
    reader.readAsDataURL(file);
  });
}

function toCssColor(val, alpha = 1) {
  if (!val) return `rgba(255,255,255,${alpha})`;
  if (typeof val === "string") {
    const hex = val.replace(/^#/, "");
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return `rgba(${r},${g},${b},${alpha})`;
    }
  }
  if (typeof val === "object") {
    const scale = val.r <= 1 && val.g <= 1 && val.b <= 1 ? 255 : 1;
    return `rgba(${Math.round(val.r * scale)},${Math.round(val.g * scale)},${Math.round(val.b * scale)},${alpha})`;
  }
  return `rgba(255,255,255,${alpha})`;
}

function udimToCss(scale = 0, offset = 0) {
  return `calc(${(scale * 100).toFixed(2)}% + ${Math.round(offset)}px)`;
}

function renderNode(node, parentEl, layoutMode) {
  if (!node || !node.className) return;
  const props = node.properties || {};
  const children = node.children || [];

  if (node.className === "ScreenGui") {
    for (const child of children) renderNode(child, parentEl, null);
    return;
  }

  const guiClasses = new Set([
    "Frame",
    "ScrollingFrame",
    "TextLabel",
    "TextButton",
    "ImageLabel",
    "ImageButton",
  ]);
  if (!guiClasses.has(node.className)) return;

  const el = document.createElement("div");
  el.style.boxSizing = "border-box";
  el.style.position = layoutMode ? "relative" : "absolute";

  if (layoutMode === "grid") {
    // Roblox UIGridLayout overrides child Size with CellSize
    el.style.width = "100%";
    el.style.height = "100%";
  } else if (props.Size) {
    el.style.width = udimToCss(props.Size.xScale, props.Size.xOffset);
    el.style.height = udimToCss(props.Size.yScale, props.Size.yOffset);
  } else {
    el.style.width = "100%";
    el.style.height = "100%";
  }

  if (!layoutMode && props.Position) {
    el.style.left = udimToCss(props.Position.xScale, props.Position.xOffset);
    el.style.top = udimToCss(props.Position.yScale, props.Position.yOffset);
  }

  if (!layoutMode && props.AnchorPoint) {
    const ax = -(props.AnchorPoint.x || 0) * 100;
    const ay = -(props.AnchorPoint.y || 0) * 100;
    el.style.transform = `translate(${ax}%, ${ay}%)`;
  }

  if (typeof props.ZIndex === "number") el.style.zIndex = String(props.ZIndex);

  const bgAlpha =
    typeof props.BackgroundTransparency === "number"
      ? 1 - props.BackgroundTransparency
      : 1;

  const grad = children.find((c) => c.className === "UIGradient");
  if (grad?.properties?.Color && Array.isArray(grad.properties.Color) && grad.properties.Color.length >= 2) {
    const rot = typeof grad.properties.Rotation === "number" ? grad.properties.Rotation + 90 : 90;
    const stops = grad.properties.Color
      .map((s) => `${toCssColor(s.color, bgAlpha)} ${Math.round((s.time || 0) * 100)}%`)
      .join(", ");
    el.style.background = `linear-gradient(${rot}deg, ${stops})`;
  } else {
    el.style.backgroundColor = toCssColor(props.BackgroundColor3 || "#FFFFFF", bgAlpha);
  }

  if (node.className === "ScrollingFrame") {
    el.style.overflowY = "auto";
  }

  // Modifiers
  const corner = children.find((c) => c.className === "UICorner");
  if (corner?.properties?.CornerRadius) {
    const cr = corner.properties.CornerRadius;
    el.style.borderRadius = udimToCss(cr.scale, cr.offset);
  }

  const stroke = children.find((c) => c.className === "UIStroke");
  if (stroke?.properties) {
    const t = stroke.properties.Thickness ?? 1;
    const c = toCssColor(stroke.properties.Color || "#FFFFFF", 1);
    el.style.border = `${t}px solid ${c}`;
  }

  const uiPadding = children.find((c) => c.className === "UIPadding");
  if (uiPadding?.properties) {
    const p = uiPadding.properties;
    const pt = p.PaddingTop ? udimToCss(p.PaddingTop.scale, p.PaddingTop.offset) : "0px";
    const pr = p.PaddingRight ? udimToCss(p.PaddingRight.scale, p.PaddingRight.offset) : "0px";
    const pb = p.PaddingBottom ? udimToCss(p.PaddingBottom.scale, p.PaddingBottom.offset) : "0px";
    const pl = p.PaddingLeft ? udimToCss(p.PaddingLeft.scale, p.PaddingLeft.offset) : "0px";
    el.style.padding = `${pt} ${pr} ${pb} ${pl}`;
  }

  const listLayout = children.find((c) => c.className === "UIListLayout");
  const gridLayout = children.find((c) => c.className === "UIGridLayout");
  let childLayoutMode = null;

  if (listLayout) {
    childLayoutMode = "list";
    el.style.display = "flex";
    el.style.flexDirection =
      listLayout.properties?.FillDirection === "Horizontal" ? "row" : "column";
    const pad = listLayout.properties?.Padding;
    if (pad) el.style.gap = udimToCss(pad.scale, pad.offset);
  } else if (gridLayout) {
    childLayoutMode = "grid";
    el.style.display = "grid";
    el.style.alignContent = "start";
    const cell = gridLayout.properties?.CellSize;
    if (cell) {
      el.style.gridTemplateColumns = `repeat(auto-fill, ${udimToCss(cell.xScale, cell.xOffset)})`;
      el.style.gridAutoRows = udimToCss(cell.yScale, cell.yOffset);
    }
    const pad = gridLayout.properties?.CellPadding;
    if (pad) el.style.gap = `${udimToCss(pad.yScale, pad.yOffset)} ${udimToCss(pad.xScale, pad.xOffset)}`;
  }

  if (node.className === "ImageLabel" || node.className === "ImageButton") {
    if (props.Image && (String(props.Image).startsWith("data:") || String(props.Image).startsWith("http"))) {
      el.style.backgroundImage = `url("${props.Image}")`;
      el.style.backgroundSize = props.ScaleType === "Fit" ? "contain" : "cover";
      el.style.backgroundPosition = "center";
      el.style.backgroundRepeat = "no-repeat";
    }
    if (node.className === "ImageButton") el.style.cursor = "pointer";
  }

  if (node.className === "TextLabel" || node.className === "TextButton") {
    el.style.display = "flex";
    el.style.alignItems = "center";
    el.style.justifyContent =
      props.TextXAlignment === "Left"
        ? "flex-start"
        : props.TextXAlignment === "Right"
          ? "flex-end"
          : "center";
    if (!uiPadding) el.style.padding = "0 8px";
    el.style.color = toCssColor(props.TextColor3 || "#FFFFFF", 1);
    el.style.fontWeight = String(props.Font || "").includes("Bold") || String(props.Font || "").includes("Black") || String(props.Font || "").includes("Fredoka") ? "700" : "500";
    el.style.fontSize = props.TextScaled ? "clamp(10px, 1.5vw, 18px)" : `${props.TextSize || 14}px`;
    el.textContent = props.Text ?? "";
    if (node.className === "TextButton") el.style.cursor = "pointer";
  }

  parentEl.appendChild(el);
  for (const child of children) {
    renderNode(child, el, childLayoutMode);
  }
}

function renderPreview(tree) {
  previewRoot.innerHTML = "";
  if (!tree) return;
  renderNode(tree, previewRoot, null);
}

providerSelect.addEventListener("change", () => {
  const p = providerSelect.value;
  apiKeyWrap.classList.toggle("hidden", p === "offline" || p === "ollama" || p === "pollinations");
  modelWrap.classList.toggle("hidden", p === "offline" || p === "pollinations");
  apiKeyInput.value = localStorage.getItem(`opengui_key_${p}`) || "";
});

apiKeyInput.addEventListener("input", () => {
  localStorage.setItem(`opengui_key_${providerSelect.value}`, apiKeyInput.value);
});

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    promptInput.value = btn.dataset.prompt || "";
    generateBtn.click();
  });
});

document.getElementById("vp-desktop").addEventListener("click", (e) => {
  previewFrame.className = "preview-frame desktop";
  e.target.classList.add("active");
  document.getElementById("vp-mobile").classList.remove("active");
});

document.getElementById("vp-mobile").addEventListener("click", (e) => {
  previewFrame.className = "preview-frame mobile";
  e.target.classList.add("active");
  document.getElementById("vp-desktop").classList.remove("active");
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

jsonEditor.addEventListener("input", () => {
  try {
    const parsed = JSON.parse(jsonEditor.value);
    currentUiTree = parsed;
    renderPreview(parsed);
    saveWorkspaceState(false);
  } catch {
    // Wait for valid JSON while typing
  }
});

generateBtn.addEventListener("click", async () => {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    actionStatus.textContent = "Enter a prompt first.";
    return;
  }
  generateBtn.disabled = true;
  const genMode = genModeSelect?.value || "native";
  const styleDesc = styleSelect?.value || "";
  actionStatus.textContent = genMode === "image" ? "Generating AI Art UI..." : "Generating UI...";
  try {
    if (genMode === "image") {
      const p =
        providerSelect.value === "openai"
          ? "openai"
          : providerSelect.value === "gemini"
            ? "gemini"
            : "pollinations";
      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          provider: p,
          apiKey: apiKeyInput.value.trim() || undefined,
          model: modelInput.value.trim() || undefined,
          style: styleDesc,
          referenceImageBase64: referenceImageBase64 || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Image generation failed");
      currentUiTree = data.uiTree;
      jsonEditor.value = JSON.stringify(currentUiTree, null, 2);
      renderPreview(currentUiTree);
      saveWorkspaceState(true, prompt);
      actionStatus.textContent = `Generated AI Art (${data.modelUsed}) · ${data.components?.length || 0} RGBA slices detected.`;
    } else {
      const styledPrompt = styleDesc ? `[Visual Style: ${styleDesc}] ${prompt}` : prompt;
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: styledPrompt,
          provider: providerSelect.value,
          apiKey: apiKeyInput.value.trim() || undefined,
          model: modelInput.value.trim() || undefined,
          referenceImageBase64: referenceImageBase64 || undefined,
          currentUiTree: keepStyleCheck?.checked && currentUiTree ? currentUiTree : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      currentUiTree = data.uiTree;
      jsonEditor.value = JSON.stringify(currentUiTree, null, 2);
      renderPreview(currentUiTree);
      saveWorkspaceState(true, prompt);
      actionStatus.textContent = `Generated via ${data.providerUsed}${data.modelUsed ? ` (${data.modelUsed})` : ""}. Saved locally.`;
    }
  } catch (err) {
    actionStatus.textContent = `Error: ${err.message}`;
  } finally {
    generateBtn.disabled = false;
  }
});

sendStudioBtn.addEventListener("click", async () => {
  if (!currentUiTree) {
    actionStatus.textContent = "Generate a UI first.";
    return;
  }
  try {
    const res = await fetch("/api/studio/enqueue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uiTree: currentUiTree,
        targetParent: targetParentSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Enqueue failed");
    actionStatus.textContent = `Queued job ${data.job.id.slice(0, 8)} for Roblox Studio.`;
    refreshJobs();
  } catch (err) {
    actionStatus.textContent = `Error: ${err.message}`;
  }
});

if (downloadPngBtn) {
  downloadPngBtn.addEventListener("click", () => {
    const imgChild = currentUiTree?.children?.find(
      (c) => (c.className === "ImageLabel" || c.className === "ImageButton") && String(c.properties?.Image || "").startsWith("data:")
    );
    if (!imgChild) {
      actionStatus.textContent = "Generate an AI Image first to download PNG.";
      return;
    }
    const a = document.createElement("a");
    a.href = imgChild.properties.Image;
    const isJpg = String(imgChild.properties.Image).startsWith("data:image/jpeg");
    a.download = `${currentUiTree.name || "OpenGUI-Art"}.${isJpg ? "jpg" : "png"}`;
    a.click();
  });
}

downloadRbxmxBtn.addEventListener("click", async () => {
  if (!currentUiTree) {
    actionStatus.textContent = "Generate a UI first.";
    return;
  }
  const res = await fetch("/api/export/rbxmx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uiTree: currentUiTree }),
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${currentUiTree.name || "OpenGUI"}.rbxmx`;
  a.click();
  URL.revokeObjectURL(url);
});

async function refreshStudioStatus() {
  try {
    const res = await fetch("/api/studio/status");
    const data = await res.json();
    studioStatusEl.textContent = data.connected ? "Studio: Connected" : "Studio: Disconnected";
    studioStatusEl.className = `status-pill ${data.connected ? "connected" : "disconnected"}`;
  } catch {
    // Ignore transient poll errors
  }
}

async function refreshJobs() {
  try {
    const res = await fetch("/api/studio/jobs");
    const data = await res.json();
    jobsListEl.innerHTML = (data.jobs || [])
      .map(
        (j) =>
          `<li><span>${j.uiTree?.name || "UI"} (${j.id.slice(0, 8)})</span><span>${j.status}</span></li>`
      )
      .join("");
  } catch {
    // Ignore
  }
}

setInterval(() => {
  refreshStudioStatus();
  refreshJobs();
}, 2000);

refreshStudioStatus();
renderHistory();

// Restore saved session on page load (survives F5)
try {
  const savedProvider = localStorage.getItem(STORAGE_PROVIDER);
  if (savedProvider) {
    providerSelect.value = savedProvider;
    providerSelect.dispatchEvent(new Event("change"));
  }
  const savedModel = localStorage.getItem(STORAGE_MODEL);
  if (savedModel) modelInput.value = savedModel;
  const savedPrompt = localStorage.getItem(STORAGE_PROMPT);
  if (savedPrompt) promptInput.value = savedPrompt;
  const savedUi = localStorage.getItem(STORAGE_CURRENT_UI);
  if (savedUi) {
    currentUiTree = JSON.parse(savedUi);
    jsonEditor.value = JSON.stringify(currentUiTree, null, 2);
    renderPreview(currentUiTree);
    actionStatus.textContent = `Restored ${currentUiTree.name || "UI"} from local storage.`;
  }
} catch {
  // Ignore restore errors
}

// Subtle white snow specs overlay
const snowCanvas = document.getElementById("snow-canvas");
if (snowCanvas) {
  const ctx = snowCanvas.getContext("2d");
  const resizeSnow = () => {
    snowCanvas.width = window.innerWidth;
    snowCanvas.height = window.innerHeight;
  };
  resizeSnow();
  window.addEventListener("resize", resizeSnow);

  const specs = Array.from({ length: 55 }, () => ({
    x: Math.random() * snowCanvas.width,
    y: Math.random() * snowCanvas.height,
    r: 0.8 + Math.random() * 1.8,
    vy: 0.35 + Math.random() * 0.75,
    vx: (Math.random() - 0.5) * 0.25,
    a: 0.35 + Math.random() * 0.55,
  }));

  const tickSnow = () => {
    ctx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
    for (const s of specs) {
      s.y += s.vy;
      s.x += s.vx;
      if (s.y > snowCanvas.height) {
        s.y = -4;
        s.x = Math.random() * snowCanvas.width;
      }
      if (s.x < 0) s.x = snowCanvas.width;
      if (s.x > snowCanvas.width) s.x = 0;
      ctx.fillStyle = `rgba(255,255,255,${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tickSnow);
  };
  requestAnimationFrame(tickSnow);
}
