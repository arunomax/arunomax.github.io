import { CHECKOUT_CONFIG } from "./config/checkout.js";
import {
  createSampleBoard,
  createBlankBoardCanvasDataUrl,
} from "./sampleMockup.js";
import {
  buildAiFixPrompt,
  renderAnnotatedPngBlob,
  buildClientReviewHtml,
  slugifyFilename,
  AI_TARGETS,
} from "./exporter.js";
import { REVIEW_TEMPLATES, createTemplateBoard } from "./templates.js";

const STORAGE_BOARDS_KEY = "pinrelay_boards_v1";
const STORAGE_ACTIVE_KEY = "pinrelay_active_board_v1";
const STORAGE_PRO_KEY = "pinrelay_pro_unlocked";
const STORAGE_AI_TARGET_KEY = "pinrelay_ai_target_v1";
const STORAGE_TEMPLATES_HIDDEN_KEY = "pinrelay_templates_hidden_v1";

let state = {
  boards: [],
  activeBoardId: null,
  selectedPinId: null,
  filter: "All",
  proUnlocked: false,
  aiTarget: "cursor",
  lockedNotice: null,
};

let dragState = null;
let suppressNextStageClick = false;
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}

function getActiveBoard() {
  return (
    state.boards.find((b) => b.id === state.activeBoardId) ||
    state.boards[0] ||
    null
  );
}

function getSelectedPin(board) {
  if (!board || !state.selectedPinId) return null;
  return board.pins.find((p) => p.id === state.selectedPinId) || null;
}

function saveBoards() {
  try {
    localStorage.setItem(STORAGE_BOARDS_KEY, JSON.stringify(state.boards));
    if (state.activeBoardId) {
      localStorage.setItem(STORAGE_ACTIVE_KEY, state.activeBoardId);
    }
    return true;
  } catch {
    showToast(
      "Browser storage is nearly full. Export older boards or delete unused boards to free space."
    );
    return false;
  }
}

function loadState() {
  try {
    state.proUnlocked = localStorage.getItem(STORAGE_PRO_KEY) === "true";
  } catch {
    state.proUnlocked = false;
  }

  try {
    const savedTarget = localStorage.getItem(STORAGE_AI_TARGET_KEY);
    if (savedTarget && AI_TARGETS[savedTarget]) state.aiTarget = savedTarget;
  } catch {
    // keep default target
  }

  try {
    const raw = localStorage.getItem(STORAGE_BOARDS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      state.boards = parsed;
      const savedActive = localStorage.getItem(STORAGE_ACTIVE_KEY);
      state.activeBoardId =
        parsed.find((b) => b.id === savedActive)?.id || parsed[0].id;
    }
  } catch {
    state.boards = [];
  }

  if (state.boards.length === 0) {
    const sample = createSampleBoard();
    state.boards = [sample];
    state.activeBoardId = sample.id;
    saveBoards();
  }

  const active = getActiveBoard();
  state.selectedPinId = active?.pins?.[0]?.id || null;
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let w = img.naturalWidth || 1280;
      let h = img.naturalHeight || 800;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);

      // Prefer compact JPEG/WebP so multiple screenshots fit comfortably in localStorage
      let dataUrl = canvas.toDataURL("image/webp", 0.84);
      if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > 650000) {
        dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      }
      resolve({ dataUrl, width: w, height: h });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read that image file."));
    };
    img.src = objectUrl;
  });
}

async function handleIncomingImageFile(file, sourceLabel = "screenshot") {
  if (!file || !file.type || !file.type.startsWith("image/")) {
    showToast("Please drop or paste a PNG, JPG, or WebP image.");
    return;
  }
  const board = getActiveBoard();
  if (!board) return;

  try {
    const compressed = await compressImageFile(file);
    board.imageDataUrl = compressed.dataUrl;
    board.imageWidth = compressed.width;
    board.imageHeight = compressed.height;
    if (file.name && board.id === "sample-acme-v2") {
      board.name = file.name.replace(/\.[^.]+$/, "");
    }
    saveBoards();
    render();
    showToast(
      `Loaded ${sourceLabel} (${compressed.width}×${compressed.height}px). Click anywhere to place pins.`
    );
  } catch (err) {
    showToast(err.message || "Could not load image.");
  }
}

function proStatusText(reason) {
  const board = getActiveBoard();
  const boardLimit = CHECKOUT_CONFIG.freeBoardLimit;
  const pinLimit = CHECKOUT_CONFIG.freePromptPinLimit;
  const pins = board?.pins?.length || 0;

  if (state.proUnlocked) {
    return `Pro active · ${state.boards.length} boards · all ${pins} pins on this board go into every AI prompt.`;
  }

  let lead = "";
  if (reason === "boards") {
    lead = `All ${boardLimit} free boards are in use. `;
  } else if (reason === "export") {
    lead = "Client Review HTML for this board is a Pro export. ";
  } else if (reason === "pins" && pins > pinLimit) {
    lead = `${pins - pinLimit} pin${pins - pinLimit === 1 ? " is" : "s are"} left out of the free AI prompt. `;
  }

  const boardPart = `Free plan: ${state.boards.length} / ${boardLimit} boards used`;
  const pinPart =
    pins > pinLimit
      ? `this board has ${pins} pins (free AI prompt includes the first ${pinLimit})`
      : `this board uses ${pins} / ${pinLimit} free AI-prompt pins`;
  return `${lead}${boardPart} · ${pinPart}.`;
}

function renderProStatus(reason) {
  const el = document.getElementById("proDynamicCallout");
  if (!el) return;
  el.textContent = proStatusText(reason);
  el.className = `pro-dynamic-callout${
    state.proUnlocked ? " is-pro" : reason ? " is-alert" : ""
  }`;
}

function openProModal(reason = null) {
  renderProStatus(typeof reason === "string" ? reason : null);
  document.getElementById("proModal").classList.add("open");
}

function closeProModal() {
  document.getElementById("proModal").classList.remove("open");
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderBoardSwitcher() {
  const select = document.getElementById("boardSelect");
  select.replaceChildren();
  state.boards.forEach((b, idx) => {
    const opt = document.createElement("option");
    opt.value = b.id;
    opt.textContent = `${idx + 1}. ${b.name} (${b.pins.length})`;
    opt.selected = b.id === state.activeBoardId;
    select.appendChild(opt);
  });

  const quota = document.getElementById("boardQuotaBadge");
  if (state.proUnlocked) {
    quota.textContent = `${state.boards.length} boards · Pro ∞`;
    quota.className = "pin-tag approved";
  } else {
    quota.textContent = `${state.boards.length} / ${CHECKOUT_CONFIG.freeBoardLimit} free boards`;
    quota.className = "pin-tag";
  }
}

function renderCanvas(board) {
  const img = document.getElementById("boardImage");
  if (img.getAttribute("src") !== board.imageDataUrl) {
    img.src = board.imageDataUrl;
  }

  document.getElementById("boardMetaLabel").textContent = `${
    board.imageWidth || 1280
  }×${board.imageHeight || 800}px · ${board.pins.length} pins`;

  const layer = document.getElementById("pinsLayer");
  layer.replaceChildren();

  board.pins.forEach((pin, idx) => {
    const matchesFilter =
      state.filter === "All" ||
      (state.filter === "Open" && pin.status !== "Approved") ||
      (state.filter === "Approved" && pin.status === "Approved");
    if (!matchesFilter) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `pin-marker priority-${pin.priority} status-${pin.status}${
      pin.id === state.selectedPinId ? " selected" : ""
    }`;
    btn.style.left = `${pin.xPct}%`;
    btn.style.top = `${pin.yPct}%`;
    btn.dataset.pinId = pin.id;
    btn.textContent = String(idx + 1);
    btn.title = `#${idx + 1} ${pin.title || "Untitled"} (${pin.priority} · ${
      pin.status
    })`;
    btn.setAttribute(
      "aria-label",
      `Pin ${idx + 1}: ${pin.title || "Untitled"}`
    );

    btn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      btn.setPointerCapture(e.pointerId);
      const stageRect = document
        .getElementById("canvasStage")
        .getBoundingClientRect();
      dragState = {
        pinId: pin.id,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        stageRect,
        markerEl: btn,
      };
      state.selectedPinId = pin.id;
    });

    btn.addEventListener("pointermove", (e) => {
      if (!dragState || dragState.pinId !== pin.id) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (!dragState.moved && Math.hypot(dx, dy) < 4) return;

      dragState.moved = true;
      btn.classList.add("dragging");

      const rect = dragState.stageRect;
      const xPct = Math.max(
        1.5,
        Math.min(98.5, ((e.clientX - rect.left) / rect.width) * 100)
      );
      const yPct = Math.max(
        1.5,
        Math.min(98.5, ((e.clientY - rect.top) / rect.height) * 100)
      );

      pin.xPct = Number(xPct.toFixed(2));
      pin.yPct = Number(yPct.toFixed(2));
      btn.style.left = `${pin.xPct}%`;
      btn.style.top = `${pin.yPct}%`;
    });

    btn.addEventListener("pointerup", (e) => {
      if (!dragState || dragState.pinId !== pin.id) return;
      if (btn.hasPointerCapture(e.pointerId)) {
        btn.releasePointerCapture(e.pointerId);
      }
      const didMove = dragState.moved;
      dragState = null;
      suppressNextStageClick = true;
      setTimeout(() => {
        suppressNextStageClick = false;
      }, 60);

      if (didMove) {
        saveBoards();
      }
      render();
    });

    btn.addEventListener("pointercancel", () => {
      if (dragState && dragState.pinId === pin.id) {
        dragState = null;
        btn.classList.remove("dragging");
      }
    });

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.selectedPinId = pin.id;
      render();
    });

    layer.appendChild(btn);
  });
}

function renderSidebar(board) {
  const openCount = board.pins.filter((p) => p.status !== "Approved").length;
  const approvedCount = board.pins.length - openCount;
  document.getElementById(
    "pinsCountHeading"
  ).textContent = `Pins (${board.pins.length} · ${openCount} open, ${approvedCount} ✓)`;

  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.filter === state.filter);
  });

  const editor = document.getElementById("pinEditor");
  const selected = getSelectedPin(board);

  if (selected) {
    const idx = board.pins.indexOf(selected);
    editor.classList.remove("hidden");
    document.getElementById("editorPinLabel").textContent = `Pin #${idx + 1}`;
    document.getElementById("editorPinCoords").textContent = `(${Number(
      selected.xPct
    ).toFixed(1)}%, ${Number(selected.yPct).toFixed(1)}%)`;

    const titleInput = document.getElementById("pinTitleInput");
    if (document.activeElement !== titleInput) {
      titleInput.value = selected.title || "";
    }
    const noteInput = document.getElementById("pinNoteInput");
    if (document.activeElement !== noteInput) {
      noteInput.value = selected.note || "";
    }

    document.querySelectorAll(".prio-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.priority === selected.priority);
    });

    const approveBtn = document.getElementById("toggleApproveBtn");
    if (selected.status === "Approved") {
      approveBtn.textContent = "Approved ✓ (Reopen)";
      approveBtn.className = "btn btn-good";
    } else {
      approveBtn.textContent = "Mark Approved ✓";
      approveBtn.className = "btn";
    }
  } else {
    editor.classList.add("hidden");
  }

  const listEl = document.getElementById("pinList");
  listEl.replaceChildren();

  const visible = board.pins
    .map((pin, idx) => ({ pin, idx }))
    .filter(({ pin }) => {
      if (state.filter === "Open") return pin.status !== "Approved";
      if (state.filter === "Approved") return pin.status === "Approved";
      return true;
    });

  if (visible.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent =
      board.pins.length === 0
        ? "Click anywhere on the mockup to drop your first numbered pin."
        : `No ${state.filter.toLowerCase()} pins on this board.`;
    listEl.appendChild(empty);
    return;
  }

  visible.forEach(({ pin, idx }) => {
    const card = document.createElement("div");
    card.className = `pin-card${
      pin.id === state.selectedPinId ? " selected" : ""
    }`;

    const top = document.createElement("div");
    top.className = "pin-card-top";

    const titleWrap = document.createElement("div");
    titleWrap.className = "pin-card-title";
    const badge = document.createElement("span");
    badge.className = `pin-badge-mini priority-${pin.priority} status-${pin.status}`;
    badge.textContent = String(idx + 1);
    const titleSpan = document.createElement("span");
    titleSpan.textContent = pin.title || "Untitled pin";
    titleWrap.append(badge, titleSpan);

    const tag = document.createElement("span");
    tag.className = `pin-tag${pin.status === "Approved" ? " approved" : ""}`;
    tag.textContent =
      pin.status === "Approved" ? `${pin.priority} · ✓` : pin.priority;

    top.append(titleWrap, tag);
    card.appendChild(top);

    if (pin.note) {
      const note = document.createElement("p");
      note.className = "pin-card-note";
      note.textContent = pin.note;
      card.appendChild(note);
    }

    card.addEventListener("click", () => {
      state.selectedPinId = pin.id;
      render();
    });

    listEl.appendChild(card);
  });
}

function renderPromptPreview(board) {
  const limit = CHECKOUT_CONFIG.freePromptPinLimit;
  const promptData = buildAiFixPrompt(board, {
    isPro: state.proUnlocked,
    freeLimit: limit,
    target: state.aiTarget,
  });
  document.getElementById("promptPreview").textContent = promptData.text;
  document.getElementById("promptCapNote").textContent = state.proUnlocked
    ? `Pro · All ${promptData.totalCount} pins included`
    : promptData.truncated
    ? `Free cap: ${promptData.includedCount}/${promptData.totalCount} pins (Pro = unlimited)`
    : promptData.totalCount === limit
    ? `Free cap reached: ${limit}/${limit} pins`
    : `Free: up to ${limit} pins`;

  document.querySelectorAll(".ai-target-pill").forEach((pill) => {
    const on = pill.dataset.target === state.aiTarget;
    pill.classList.toggle("active", on);
    pill.setAttribute("aria-pressed", on ? "true" : "false");
  });

  const callout = document.getElementById("promptProCallout");
  const calloutText = document.getElementById("promptProCalloutText");
  const calloutBtn = document.getElementById("promptProCalloutBtn");
  if (state.proUnlocked) {
    callout.classList.add("hidden");
  } else if (promptData.truncated) {
    calloutText.textContent = `This board has ${promptData.totalCount} pins. The free AI prompt includes the first ${limit}; Pro copies every pin.`;
    calloutBtn.dataset.reason = "pins";
    callout.classList.remove("hidden");
  } else if (state.lockedNotice) {
    calloutText.textContent = state.lockedNotice;
    calloutBtn.dataset.reason = "export";
    callout.classList.remove("hidden");
  } else {
    callout.classList.add("hidden");
  }
}

function renderTemplates() {
  const grid = document.getElementById("templatesGrid");
  if (!grid) return;
  grid.replaceChildren();
  REVIEW_TEMPLATES.forEach((tpl) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `template-card accent-${tpl.accent}`;
    card.dataset.templateId = tpl.id;
    card.setAttribute(
      "aria-label",
      `Load sample board: ${tpl.title} (${tpl.pins.length} pins)`
    );

    const meta = document.createElement("span");
    meta.className = "template-card-meta";
    const tag = document.createElement("span");
    tag.textContent = tpl.tag;
    const sample = document.createElement("span");
    sample.className = "template-sample-pill";
    sample.textContent = "Sample";
    meta.append(tag, sample);

    const title = document.createElement("span");
    title.className = "template-card-title";
    title.textContent = tpl.title;

    const summary = document.createElement("span");
    summary.className = "template-card-summary";
    summary.textContent = tpl.summary;

    const foot = document.createElement("span");
    foot.className = "template-card-foot";
    const count = document.createElement("span");
    count.className = "template-card-steps";
    count.textContent = tpl.capNote || `${tpl.pins.length} pins`;
    const cta = document.createElement("span");
    cta.className = "template-card-cta";
    cta.textContent = "Load →";
    foot.append(count, cta);

    card.append(meta, title, summary, foot);
    card.addEventListener("click", () => loadTemplateBoard(tpl.id));
    grid.appendChild(card);
  });
}

function setTemplatesHidden(hidden) {
  const grid = document.getElementById("templatesGrid");
  const btn = document.getElementById("toggleTemplatesBtn");
  if (!grid || !btn) return;
  grid.classList.toggle("hidden", hidden);
  btn.textContent = hidden ? `Show (${REVIEW_TEMPLATES.length})` : "Hide";
  btn.setAttribute("aria-expanded", hidden ? "false" : "true");
  try {
    localStorage.setItem(STORAGE_TEMPLATES_HIDDEN_KEY, hidden ? "1" : "0");
  } catch {
    // ignore storage errors
  }
}

function loadTemplateBoard(templateId) {
  if (
    !state.proUnlocked &&
    state.boards.length >= CHECKOUT_CONFIG.freeBoardLimit
  ) {
    openProModal("boards");
    showToast(
      `Free stores ${CHECKOUT_CONFIG.freeBoardLimit} boards. Delete a board to load this sample, or unlock Pro for unlimited boards.`
    );
    return;
  }

  const board = createTemplateBoard(templateId);
  if (!board) return;
  state.boards.push(board);
  state.activeBoardId = board.id;
  state.selectedPinId = board.pins[0]?.id || null;
  state.filter = "All";
  state.lockedNotice = null;
  if (!saveBoards()) {
    state.boards.pop();
    state.activeBoardId = state.boards[state.boards.length - 1]?.id || null;
    render();
    return;
  }
  render();
  showToast(
    `Loaded sample board (${board.pins.length} pins). Edit any pin, add your own, or drop a screenshot to replace the mockup.`
  );
}

function renderProChrome() {
  const proBtn = document.getElementById("openProBtn");
  const unlockedBox = document.getElementById("proUnlockedBox");
  const upsellBar = document.getElementById("upsellBar");

  if (state.proUnlocked) {
    proBtn.textContent = "★ Pro Unlocked ✓";
    unlockedBox.classList.remove("hidden");
    upsellBar.classList.add("hidden");
  } else {
    proBtn.textContent = "★ Pro / Export";
    unlockedBox.classList.add("hidden");
    upsellBar.classList.remove("hidden");
  }
}

function render() {
  const board = getActiveBoard();
  if (!board) return;

  const boardNameInput = document.getElementById("boardNameInput");
  if (document.activeElement !== boardNameInput) {
    boardNameInput.value = board.name;
  }

  renderBoardSwitcher();
  renderCanvas(board);
  renderSidebar(board);
  renderPromptPreview(board);
  renderProChrome();
}

function addPinAtEvent(e) {
  if (suppressNextStageClick || dragState) return;
  if (e.target.closest(".pin-marker")) return;

  const board = getActiveBoard();
  if (!board) return;

  const rect = document.getElementById("canvasStage").getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const xPct = Math.max(
    1.5,
    Math.min(98.5, ((e.clientX - rect.left) / rect.width) * 100)
  );
  const yPct = Math.max(
    1.5,
    Math.min(98.5, ((e.clientY - rect.top) / rect.height) * 100)
  );

  const num = board.pins.length + 1;
  const newPin = {
    id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    xPct: Number(xPct.toFixed(2)),
    yPct: Number(yPct.toFixed(2)),
    title: `Feedback #${num}`,
    note: "",
    priority: "Visual",
    status: "Open",
  };

  board.pins.push(newPin);
  state.selectedPinId = newPin.id;
  if (state.filter === "Approved") {
    state.filter = "All";
  }
  saveBoards();
  render();

  const titleInput = document.getElementById("pinTitleInput");
  if (window.innerWidth > 960 && titleInput) {
    titleInput.focus();
    titleInput.select();
  }
}

async function copyAiPrompt() {
  const board = getActiveBoard();
  if (!board) return;

  const result = buildAiFixPrompt(board, {
    isPro: state.proUnlocked,
    freeLimit: CHECKOUT_CONFIG.freePromptPinLimit,
    target: state.aiTarget,
  });

  try {
    await navigator.clipboard.writeText(result.text);
    if (result.truncated) {
      showToast(
        `Copied first ${result.includedCount} of ${result.totalCount} pins for ${result.targetLabel}. Unlock Pro to copy every pin.`
      );
    } else {
      showToast(
        state.aiTarget === "markdown"
          ? `Copied Markdown AI Fix Prompt (${result.includedCount} pins).`
          : `Copied AI Fix Prompt for ${result.targetLabel} (${result.includedCount} pins).`
      );
    }
  } catch {
    showToast(
      "Clipboard blocked in this browser — copy directly from the AI Fix Prompt Preview box below."
    );
  }
}

async function exportAnnotatedPng() {
  const board = getActiveBoard();
  if (!board) return;

  try {
    const blob = await renderAnnotatedPngBlob(board, {
      isPro: state.proUnlocked,
    });
    const filename = `${slugifyFilename(board.name)}-annotated.png`;
    triggerDownload(blob, filename);
    showToast(
      state.proUnlocked
        ? `Exported clean unbranded PNG (${filename}).`
        : `Exported Annotated PNG (${filename}). Unlock Pro to remove corner watermark.`
    );
  } catch (err) {
    showToast(err.message || "Could not export PNG.");
  }
}

function exportClientReviewHtml() {
  const board = getActiveBoard();
  if (!board) return;

  const boardIndex = state.boards.indexOf(board);
  if (!state.proUnlocked && boardIndex > 0) {
    state.lockedNotice =
      "Client Review HTML for boards #2 and up is a Pro export. Free exports Board #1.";
    renderPromptPreview(board);
    showToast(
      "Free tier exports Client Review HTML for Board #1. Unlock Pro for unbranded client packs on every board."
    );
    return;
  }

  const html = buildClientReviewHtml(board, { isPro: state.proUnlocked });
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const filename = `${slugifyFilename(board.name)}-client-review.html`;
  triggerDownload(blob, filename);
  showToast(
    state.proUnlocked
      ? `Downloaded unbranded Client Review HTML (${filename}).`
      : `Downloaded Client Review HTML preview (${filename}). Pro removes branding across all boards.`
  );
}

function createNewBoard() {
  if (
    !state.proUnlocked &&
    state.boards.length >= CHECKOUT_CONFIG.freeBoardLimit
  ) {
    openProModal("boards");
    showToast(
      `Free tier stores up to ${CHECKOUT_CONFIG.freeBoardLimit} boards. Unlock Pro for unlimited boards.`
    );
    return;
  }

  const nextNum = state.boards.length + 1;
  const boardTitle = `Design Review Board #${nextNum}`;
  const blankCanvas = createBlankBoardCanvasDataUrl(boardTitle);
  const newBoard = {
    id: `board-${Date.now()}`,
    name: boardTitle,
    imageDataUrl: blankCanvas.dataUrl,
    imageWidth: blankCanvas.width,
    imageHeight: blankCanvas.height,
    createdAt: new Date().toISOString(),
    pins: [],
  };

  state.boards.push(newBoard);
  state.activeBoardId = newBoard.id;
  state.selectedPinId = null;
  state.lockedNotice = null;
  saveBoards();
  render();
  showToast("Created new board. Drop or paste (Ctrl+V) a screenshot to begin.");
}

function deleteCurrentBoard() {
  state.lockedNotice = null;
  if (state.boards.length <= 1) {
    const fresh = createSampleBoard();
    state.boards = [fresh];
    state.activeBoardId = fresh.id;
    state.selectedPinId = fresh.pins[0]?.id || null;
    saveBoards();
    render();
    showToast("Reset to the built-in sample board.");
    return;
  }

  const idx = state.boards.findIndex((b) => b.id === state.activeBoardId);
  if (idx === -1) return;
  state.boards.splice(idx, 1);
  const next = state.boards[Math.max(0, idx - 1)];
  state.activeBoardId = next.id;
  state.selectedPinId = next.pins[0]?.id || null;
  saveBoards();
  render();
  showToast("Deleted board.");
}

async function sha256Hex(text) {
  if (!window.crypto || !window.crypto.subtle) return null;
  const data = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function applyUnlockCode() {
  const rawCode = document.getElementById("unlockCodeInput").value.trim();
  const normalized = rawCode.toUpperCase();
  const isLocalDev =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  const enteredHash = normalized ? await sha256Hex(normalized) : null;
  const isLiveCodeValid =
    Boolean(CHECKOUT_CONFIG.proUnlockCodeHash) &&
    enteredHash === CHECKOUT_CONFIG.proUnlockCodeHash;
  const isDevCodeValid =
    isLocalDev && normalized === CHECKOUT_CONFIG.devUnlockCode;

  if (isLiveCodeValid || isDevCodeValid) {
    state.proUnlocked = true;
    try {
      localStorage.setItem(STORAGE_PRO_KEY, "true");
    } catch {
      // ignore storage errors
    }
    document.getElementById("unlockCodeInput").value = "";
    render();
    closeProModal();
    showToast(
      "PinRelay Pro unlocked! Unlimited boards, unbranded PNGs, full AI Fix Prompts, and Client Review HTML enabled."
    );
  } else if (normalized && !enteredHash) {
    showToast(
      "Please open the live HTTPS site to verify your Pro unlock code."
    );
  } else {
    showToast(
      "Invalid unlock code. Check your post-checkout confirmation message."
    );
  }
}

function bindEvents() {
  document.getElementById("boardSelect").addEventListener("change", (e) => {
    state.activeBoardId = e.target.value;
    state.lockedNotice = null;
    const active = getActiveBoard();
    state.selectedPinId = active?.pins?.[0]?.id || null;
    saveBoards();
    render();
  });

  document.getElementById("newBoardBtn").addEventListener("click", createNewBoard);
  document
    .getElementById("deleteBoardBtn")
    .addEventListener("click", deleteCurrentBoard);

  document.getElementById("boardNameInput").addEventListener("input", (e) => {
    const board = getActiveBoard();
    if (!board) return;
    board.name = e.target.value;
    saveBoards();
    renderBoardSwitcher();
    renderPromptPreview(board);
  });

  const fileInput = document.getElementById("imageFileInput");
  document.getElementById("uploadImageBtn").addEventListener("click", () => {
    fileInput.click();
  });
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) handleIncomingImageFile(file, file.name);
    fileInput.value = "";
  });

  document.getElementById("resetSampleBtn").addEventListener("click", () => {
    const sample = createSampleBoard();
    const idx = state.boards.findIndex((b) => b.id === state.activeBoardId);
    if (idx >= 0) {
      state.boards[idx] = { ...sample, id: state.activeBoardId };
    } else {
      state.boards = [sample];
      state.activeBoardId = sample.id;
    }
    state.selectedPinId = sample.pins[0].id;
    saveBoards();
    render();
    showToast("Loaded sample landing-page mockup with 2 interactive pins.");
  });

  const stage = document.getElementById("canvasStage");
  stage.addEventListener("click", addPinAtEvent);

  stage.addEventListener("dragover", (e) => {
    e.preventDefault();
    stage.classList.add("drag-over");
  });
  stage.addEventListener("dragleave", (e) => {
    if (!stage.contains(e.relatedTarget)) {
      stage.classList.remove("drag-over");
    }
  });
  stage.addEventListener("drop", (e) => {
    e.preventDefault();
    stage.classList.remove("drag-over");
    const file = e.dataTransfer?.files?.[0];
    if (file) handleIncomingImageFile(file, file.name || "dropped image");
  });

  // Ctrl+V / Cmd+V screenshot paste anywhere on page
  document.addEventListener("paste", (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleIncomingImageFile(file, "pasted screenshot");
          return;
        }
      }
    }
  });

  document.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.filter = pill.dataset.filter;
      render();
    });
  });

  document.getElementById("pinTitleInput").addEventListener("input", (e) => {
    const board = getActiveBoard();
    const pin = getSelectedPin(board);
    if (!pin) return;
    pin.title = e.target.value;
    saveBoards();
    renderSidebar(board);
    renderPromptPreview(board);
  });

  document.getElementById("pinNoteInput").addEventListener("input", (e) => {
    const board = getActiveBoard();
    const pin = getSelectedPin(board);
    if (!pin) return;
    pin.note = e.target.value;
    saveBoards();
    renderSidebar(board);
    renderPromptPreview(board);
  });

  document.querySelectorAll(".prio-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const board = getActiveBoard();
      const pin = getSelectedPin(board);
      if (!pin) return;
      pin.priority = btn.dataset.priority;
      saveBoards();
      render();
    });
  });

  document.getElementById("toggleApproveBtn").addEventListener("click", () => {
    const board = getActiveBoard();
    const pin = getSelectedPin(board);
    if (!pin) return;
    pin.status = pin.status === "Approved" ? "Open" : "Approved";
    saveBoards();
    render();
  });

  document.getElementById("deletePinBtn").addEventListener("click", () => {
    const board = getActiveBoard();
    if (!board || !state.selectedPinId) return;
    const idx = board.pins.findIndex((p) => p.id === state.selectedPinId);
    if (idx === -1) return;
    board.pins.splice(idx, 1);
    state.selectedPinId = board.pins[Math.max(0, idx - 1)]?.id || null;
    saveBoards();
    render();
    showToast("Deleted pin.");
  });

  document.getElementById("copyPromptBtn").addEventListener("click", copyAiPrompt);
  document
    .getElementById("exportPngBtn")
    .addEventListener("click", exportAnnotatedPng);
  document
    .getElementById("exportHtmlBtn")
    .addEventListener("click", exportClientReviewHtml);

  document.getElementById("openProBtn").addEventListener("click", () => openProModal());
  document
    .getElementById("upsellOpenBtn")
    .addEventListener("click", () => openProModal());
  document
    .getElementById("promptProCalloutBtn")
    .addEventListener("click", (e) => openProModal(e.currentTarget.dataset.reason || null));

  document.querySelectorAll(".ai-target-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      const target = pill.dataset.target;
      if (!AI_TARGETS[target]) return;
      state.aiTarget = target;
      try {
        localStorage.setItem(STORAGE_AI_TARGET_KEY, target);
      } catch {
        // ignore storage errors
      }
      const board = getActiveBoard();
      if (board) renderPromptPreview(board);
    });
  });

  document.getElementById("toggleTemplatesBtn").addEventListener("click", () => {
    const grid = document.getElementById("templatesGrid");
    setTemplatesHidden(!grid.classList.contains("hidden"));
  });
  document
    .getElementById("closeModalBtn")
    .addEventListener("click", closeProModal);
  document.getElementById("proModal").addEventListener("click", (e) => {
    if (e.target.id === "proModal") closeProModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeProModal();
  });

  document
    .getElementById("checkoutLaunchPassBtn")
    .addEventListener("click", () => {
      window.open(
        CHECKOUT_CONFIG.plans.launchPass.paymentLink,
        "_blank",
        "noopener,noreferrer"
      );
    });
  document
    .getElementById("checkoutSoloProBtn")
    .addEventListener("click", () => {
      window.open(
        CHECKOUT_CONFIG.plans.soloPro.paymentLink,
        "_blank",
        "noopener,noreferrer"
      );
    });

  document
    .getElementById("applyUnlockBtn")
    .addEventListener("click", applyUnlockCode);
  document.getElementById("unlockCodeInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") applyUnlockCode();
  });
}

function renderCrossLink() {
  const cfg = CHECKOUT_CONFIG.crossLink;
  const bar = document.getElementById("crossLinkBar");
  if (!bar) return;
  if (!cfg || !cfg.enabled || !cfg.url) {
    bar.classList.add("hidden");
    return;
  }
  bar.replaceChildren();
  const text = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = cfg.title;
  const span = document.createElement("span");
  span.textContent = cfg.body;
  text.append(strong, span);
  const link = document.createElement("a");
  link.className = "btn btn-primary";
  link.id = "crossLinkCta";
  link.textContent = cfg.cta;
  link.href = cfg.url;
  if (cfg.newTab) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  bar.append(text, link);
  bar.classList.remove("hidden");
}

loadState();
bindEvents();
renderTemplates();
try {
  setTemplatesHidden(localStorage.getItem(STORAGE_TEMPLATES_HIDDEN_KEY) === "1");
} catch {
  setTemplatesHidden(false);
}
renderCrossLink();
render();
