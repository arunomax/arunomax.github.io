import { CHECKOUT_CONFIG } from "./config/checkout.js";
import { createSampleGuide, createBlankStepDataUrl } from "./sampleGuide.js";
import { SOP_TEMPLATES, createGuideFromTemplate } from "./templates.js";
import {
  formatTime,
  captureVideoFrame,
  autoExtractKeyframes,
} from "./videoImporter.js";
import {
  buildMarkdownSop,
  buildStandaloneInteractiveHtml,
  slugifyFilename,
} from "./exporter.js";

const STORAGE_GUIDES_KEY = "stepmorph_guides_v1";
const STORAGE_ACTIVE_KEY = "stepmorph_active_guide_v1";
const STORAGE_PRO_KEY = "stepmorph_pro_unlocked";

let state = {
  guides: [],
  activeGuideId: null,
  selectedStepId: null,
  mode: "sop", // "sop" | "demo" | "editor"
  editorTool: "hotspot", // "hotspot" | "blur"
  demoStepIndex: 0,
  demoCompleted: false,
  proUnlocked: false,
  templatesOpen: typeof window !== "undefined" ? window.innerWidth > 768 : true,
};

let pendingSwapStepId = null;
let currentVideoObjectUrl = null;
let isVideoOpen = false;
let cancelExtractionFlag = false;
let blurDragState = null;
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}

function getActiveGuide() {
  return (
    state.guides.find((g) => g.id === state.activeGuideId) ||
    state.guides[0] ||
    null
  );
}

function getSelectedStep(guide) {
  if (!guide || !guide.steps.length) return null;
  return (
    guide.steps.find((s) => s.id === state.selectedStepId) || guide.steps[0]
  );
}

function countGuideBlurs(guide) {
  if (!guide || !Array.isArray(guide.steps)) return 0;
  return guide.steps.reduce(
    (sum, s) => sum + (Array.isArray(s.blurs) ? s.blurs.length : 0),
    0
  );
}

function saveGuides() {
  try {
    localStorage.setItem(STORAGE_GUIDES_KEY, JSON.stringify(state.guides));
    if (state.activeGuideId) {
      localStorage.setItem(STORAGE_ACTIVE_KEY, state.activeGuideId);
    }
    return true;
  } catch {
    showToast(
      "Browser storage is nearly full. Export older guides as HTML or delete unused guides to free space."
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
    const raw = localStorage.getItem(STORAGE_GUIDES_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      state.guides = parsed;
      const savedActive = localStorage.getItem(STORAGE_ACTIVE_KEY);
      state.activeGuideId =
        parsed.find((g) => g.id === savedActive)?.id || parsed[0].id;
    }
  } catch {
    state.guides = [];
  }

  if (state.guides.length === 0) {
    const sample = createSampleGuide();
    state.guides = [sample];
    state.activeGuideId = sample.id;
    saveGuides();
  }

  const active = getActiveGuide();
  state.selectedStepId = active?.steps?.[0]?.id || null;
  state.demoStepIndex = 0;
  state.demoCompleted = false;
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1440;
      let w = img.naturalWidth || 1280;
      let h = img.naturalHeight || 760;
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

      let dataUrl = canvas.toDataURL("image/webp", 0.84);
      if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > 520000) {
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

function createStepObject({ title, description = "", imageDataUrl, width, height }) {
  return {
    id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    description,
    imageDataUrl,
    width,
    height,
    hotspot: { xPct: 50, yPct: 50 },
    blurs: [],
  };
}

async function importImageFiles(fileList, sourceLabel = "screenshot") {
  const guide = getActiveGuide();
  if (!guide) return;

  const files = Array.from(fileList || []).filter(
    (f) => f && f.type && f.type.startsWith("image/")
  );
  if (files.length === 0) {
    showToast("Please select or drop PNG, JPG, or WebP screenshots.");
    return;
  }

  let added = 0;
  for (const file of files) {
    try {
      const compressed = await compressImageFile(file);
      const cleanName = file.name
        ? file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")
        : `Step ${guide.steps.length + 1}`;
      const step = createStepObject({
        title: cleanName || `Step ${guide.steps.length + 1}`,
        description: "Click the highlighted element to continue to the next step.",
        imageDataUrl: compressed.dataUrl,
        width: compressed.width,
        height: compressed.height,
      });
      guide.steps.push(step);
      state.selectedStepId = step.id;
      added += 1;
    } catch {
      // skip unreadable file
    }
  }

  if (added > 0) {
    saveGuides();
    render();
    showToast(
      `Added ${added} ${added === 1 ? sourceLabel : "screenshots"} to "${guide.title}".`
    );
  }
}

async function swapSingleStepImage(stepId, file) {
  const guide = getActiveGuide();
  if (!guide) return;
  const step = guide.steps.find((s) => s.id === stepId);
  if (!step) return;
  if (!file || !file.type || !file.type.startsWith("image/")) {
    showToast("Drop a PNG, JPG, or WebP image to swap this step's screenshot.");
    return;
  }

  try {
    const compressed = await compressImageFile(file);
    // 1-Step Swap: replace screenshot only; preserve title, description, hotspot, and blur boxes!
    step.imageDataUrl = compressed.dataUrl;
    step.width = compressed.width;
    step.height = compressed.height;
    saveGuides();
    render();
    showToast(
      `1-Step Swap complete for "${step.title}" — title, hotspot, and privacy blurs preserved!`
    );
  } catch (err) {
    showToast(err.message || "Could not swap image.");
  }
}

function loadVideoFile(file) {
  if (!file || !file.type || !file.type.startsWith("video/")) {
    showToast("Please select or drop an .mp4 or .webm screen recording.");
    return;
  }

  const videoEl = document.getElementById("sourceVideo");
  if (currentVideoObjectUrl) {
    URL.revokeObjectURL(currentVideoObjectUrl);
  }
  currentVideoObjectUrl = URL.createObjectURL(file);
  videoEl.src = currentVideoObjectUrl;
  videoEl.load();

  document.getElementById("videoFileName").textContent = `Video: ${file.name}`;
  document.getElementById("videoPanel").classList.remove("hidden");
  isVideoOpen = true;
  showToast("Video loaded locally ($0 upload). Scrub & press Spacebar to snap steps, or click Auto-Extract Keyframes.");
}

function closeVideoPanel() {
  const videoEl = document.getElementById("sourceVideo");
  cancelExtractionFlag = true;
  videoEl.pause();
  videoEl.removeAttribute("src");
  videoEl.load();
  if (currentVideoObjectUrl) {
    URL.revokeObjectURL(currentVideoObjectUrl);
    currentVideoObjectUrl = null;
  }
  document.getElementById("videoPanel").classList.add("hidden");
  document.getElementById("extractProgressWrap").classList.add("hidden");
  isVideoOpen = false;
}

function snapCurrentVideoFrame() {
  const videoEl = document.getElementById("sourceVideo");
  const guide = getActiveGuide();
  if (!guide || !isVideoOpen || !videoEl.videoWidth) {
    showToast("Load a video first to snap frames.");
    return;
  }

  const frame = captureVideoFrame(videoEl);
  const stepNum = guide.steps.length + 1;
  const step = createStepObject({
    title: `Step ${stepNum} (${formatTime(frame.timestamp)})`,
    description: `Captured locally at ${formatTime(frame.timestamp)}. Click Step Editor to place hotspot or redact sensitive areas.`,
    imageDataUrl: frame.dataUrl,
    width: frame.width,
    height: frame.height,
  });
  guide.steps.push(step);
  state.selectedStepId = step.id;
  saveGuides();
  render();
  showToast(`Snapped frame at ${formatTime(frame.timestamp)} → Step #${stepNum}.`);
}

async function runAutoExtract() {
  const videoEl = document.getElementById("sourceVideo");
  const guide = getActiveGuide();
  if (!guide || !isVideoOpen) return;

  const intervalSec = Number(
    document.getElementById("extractIntervalSelect").value || "1.0"
  );
  const progressWrap = document.getElementById("extractProgressWrap");
  const progressFill = document.getElementById("extractProgressFill");
  const progressText = document.getElementById("extractProgressText");
  const autoBtn = document.getElementById("autoExtractBtn");
  const cancelBtn = document.getElementById("cancelExtractBtn");

  cancelExtractionFlag = false;
  progressWrap.classList.remove("hidden");
  autoBtn.disabled = true;
  cancelBtn.classList.remove("hidden");

  try {
    const frames = await autoExtractKeyframes(videoEl, {
      intervalSec,
      maxFrames: 10,
      onProgress: ({ current, total, captured, timestamp }) => {
        const pct = Math.round((current / Math.max(1, total)) * 100);
        progressFill.style.width = `${pct}%`;
        progressText.textContent = `Scanning ${formatTime(
          timestamp
        )} (${current}/${total}) · ${captured} sharp scene changes kept`;
      },
      shouldCancel: () => cancelExtractionFlag,
    });

    if (frames.length > 0) {
      frames.forEach((frame, i) => {
        const stepNum = guide.steps.length + 1;
        const step = createStepObject({
          title: `Scene ${i + 1} (${formatTime(frame.timestamp)})`,
          description: `Auto-extracted keyframe at ${formatTime(frame.timestamp)}.`,
          imageDataUrl: frame.dataUrl,
          width: frame.width,
          height: frame.height,
        });
        guide.steps.push(step);
        state.selectedStepId = step.id;
      });
      saveGuides();
      render();
      showToast(
        `Extracted ${frames.length} crisp scene-change steps locally in your browser.`
      );
    } else {
      showToast("No frames extracted. Use the scrubber + Spacebar to snap exact frames.");
    }
  } catch (err) {
    showToast(err.message || "Could not auto-extract frames from this video.");
  } finally {
    autoBtn.disabled = false;
    cancelBtn.classList.add("hidden");
    setTimeout(() => progressWrap.classList.add("hidden"), 1800);
  }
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

function updateProModalDynamicCopy() {
  const callout = document.getElementById("proDynamicCallout");
  if (!callout) return;
  if (state.proUnlocked) {
    callout.classList.add("hidden");
    return;
  }

  const guide = getActiveGuide();
  const totalBlurs = countGuideBlurs(guide);
  callout.classList.remove("hidden");

  if (totalBlurs >= 1) {
    callout.classList.add("is-blur");
    callout.textContent = `This guide has ${totalBlurs} privacy blur ${
      totalBlurs === 1 ? "box" : "boxes"
    } — Pro permanently burns them into pixels before you share.`;
  } else {
    callout.classList.remove("is-blur");
    callout.textContent = `You have ${state.guides.length}/${CHECKOUT_CONFIG.freeGuideLimit} free guides saved — pay once ($49 USD) for unlimited guides & clean client exports.`;
  }
}

function openProModal() {
  updateProModalDynamicCopy();
  document.getElementById("proModal").classList.add("open");
}

function closeProModal() {
  document.getElementById("proModal").classList.remove("open");
}

function setMode(nextMode) {
  state.mode = nextMode;
  if (nextMode === "editor") {
    state.templatesOpen = false;
  }
  if (nextMode === "demo") {
    const guide = getActiveGuide();
    if (guide && state.demoStepIndex >= guide.steps.length) {
      state.demoStepIndex = 0;
    }
    state.demoCompleted = false;
  }
  render();
}

function moveStep(stepId, delta) {
  const guide = getActiveGuide();
  if (!guide) return;
  const idx = guide.steps.findIndex((s) => s.id === stepId);
  const target = idx + delta;
  if (idx < 0 || target < 0 || target >= guide.steps.length) return;
  const [item] = guide.steps.splice(idx, 1);
  guide.steps.splice(target, 0, item);
  saveGuides();
  render();
}

function deleteStep(stepId) {
  const guide = getActiveGuide();
  if (!guide) return;
  if (guide.steps.length <= 1) {
    showToast("A guide needs at least 1 step. Use 1-Step Swap or add another step first.");
    return;
  }
  const idx = guide.steps.findIndex((s) => s.id === stepId);
  if (idx === -1) return;
  guide.steps.splice(idx, 1);
  if (state.selectedStepId === stepId) {
    state.selectedStepId = guide.steps[Math.max(0, idx - 1)]?.id || null;
  }
  if (state.demoStepIndex >= guide.steps.length) {
    state.demoStepIndex = Math.max(0, guide.steps.length - 1);
  }
  saveGuides();
  render();
  showToast("Deleted step.");
}

function addBlankStep() {
  const guide = getActiveGuide();
  if (!guide) return;
  const n = guide.steps.length + 1;
  const blank = createBlankStepDataUrl(`Step ${n}`);
  const step = createStepObject({
    title: `Step ${n}: New Action`,
    description: "Describe the action and drop a screenshot onto this step to swap it in place.",
    imageDataUrl: blank.dataUrl,
    width: blank.width,
    height: blank.height,
  });
  guide.steps.push(step);
  state.selectedStepId = step.id;
  saveGuides();
  render();
  showToast(`Added blank Step #${n}.`);
}

function createNewGuide() {
  if (
    !state.proUnlocked &&
    state.guides.length >= CHECKOUT_CONFIG.freeGuideLimit
  ) {
    openProModal();
    showToast(
      `Free tier stores up to ${CHECKOUT_CONFIG.freeGuideLimit} guides. Unlock Pro for unlimited guides.`
    );
    return;
  }

  const nextNum = state.guides.length + 1;
  const blank = createBlankStepDataUrl("Step 1");
  const firstStep = createStepObject({
    title: "Step 1: Start Workflow",
    description: "Drop a screen recording (.mp4/.webm), paste screenshots (Ctrl+V), or swap this frame.",
    imageDataUrl: blank.dataUrl,
    width: blank.width,
    height: blank.height,
  });
  const newGuide = {
    id: `guide-${Date.now()}`,
    title: `Step-by-Step Guide #${nextNum}`,
    subtitle: "Created in StepMorph — 100% browser-local SOP.",
    createdAt: new Date().toISOString(),
    steps: [firstStep],
  };

  state.guides.push(newGuide);
  state.activeGuideId = newGuide.id;
  state.selectedStepId = firstStep.id;
  state.demoStepIndex = 0;
  state.demoCompleted = false;
  saveGuides();
  render();
  showToast("Created new guide. Drop a video or paste (Ctrl+V) screenshots to add steps.");
}

function loadSopTemplate(templateId) {
  if (
    !state.proUnlocked &&
    state.guides.length >= CHECKOUT_CONFIG.freeGuideLimit
  ) {
    openProModal();
    showToast(
      `Free tier stores up to ${CHECKOUT_CONFIG.freeGuideLimit} guides. Unlock Pro for unlimited guides.`
    );
    return;
  }

  const newGuide = createGuideFromTemplate(templateId);
  if (!newGuide) return;

  state.guides.push(newGuide);
  state.activeGuideId = newGuide.id;
  state.selectedStepId = newGuide.steps[0]?.id || null;
  state.demoStepIndex = 0;
  state.demoCompleted = false;
  if (typeof window !== "undefined" && window.innerWidth <= 768) {
    state.templatesOpen = false;
  }
  saveGuides();
  render();
  showToast(
    `Loaded "${newGuide.title}" (${newGuide.steps.length} steps) — edit steps, swap frames, or preview Click-Demo.`
  );
}

function syncTemplatesPanelVisibility() {
  const grid = document.getElementById("templatesGrid");
  const toggleBtn = document.getElementById("toggleTemplatesBtn");
  const collapseBtn = document.getElementById("collapseTemplatesBtn");
  if (!grid || !toggleBtn || !collapseBtn) return;

  const isOpen = Boolean(state.templatesOpen);
  grid.classList.toggle("hidden", !isOpen);
  toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
  collapseBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
  collapseBtn.textContent = isOpen ? "Hide Templates" : "Show Templates";
}

function renderTemplatesGallery() {
  const grid = document.getElementById("templatesGrid");
  if (!grid) return;
  grid.replaceChildren();

  SOP_TEMPLATES.forEach((tpl) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "template-card";
    card.dataset.templateId = tpl.id;

    const meta = document.createElement("div");
    meta.className = "template-card-meta";
    const cat = document.createElement("span");
    cat.textContent = tpl.category;
    meta.appendChild(cat);

    if (tpl.hasBlur) {
      const blurPill = document.createElement("span");
      blurPill.className = "template-blur-pill";
      blurPill.textContent = "1 Blur";
      meta.appendChild(blurPill);
    }

    const title = document.createElement("div");
    title.className = "template-card-title";
    title.textContent = tpl.title;

    const summary = document.createElement("div");
    summary.className = "template-card-summary";
    summary.textContent = tpl.summary;

    const foot = document.createElement("div");
    foot.className = "template-card-foot";
    const stepsSpan = document.createElement("span");
    stepsSpan.className = "template-card-steps";
    stepsSpan.textContent = `${tpl.stepsCount} steps`;
    const ctaSpan = document.createElement("span");
    ctaSpan.className = "template-card-cta";
    ctaSpan.textContent = "Use →";
    foot.append(stepsSpan, ctaSpan);

    card.append(meta, title, summary, foot);
    card.addEventListener("click", () => loadSopTemplate(tpl.id));
    grid.appendChild(card);
  });

  syncTemplatesPanelVisibility();
}

function renderBlurTrustNotices(guide) {
  const totalBlurs = countGuideBlurs(guide);
  const showFreeWarning = !state.proUnlocked && totalBlurs >= 1;

  const exportBanner = document.getElementById("exportBlurTrustBanner");
  if (exportBanner) {
    exportBanner.classList.toggle(
      "hidden",
      !showFreeWarning || state.mode === "editor"
    );
  }

  const editorCallout = document.getElementById("editorBlurTrustCallout");
  if (editorCallout) {
    editorCallout.classList.toggle("hidden", !showFreeWarning);
  }

  const note = document.getElementById("blurExportNote");
  if (note) {
    if (state.proUnlocked) {
      note.classList.remove("hidden");
      note.textContent =
        "Pro Active: Privacy Blur boxes are permanently pixelated & burned into exported Canvas frames.";
    } else if (showFreeWarning) {
      note.classList.add("hidden");
    } else {
      note.classList.remove("hidden");
      note.textContent =
        "Switch to Privacy Blur (Drag) above to mask sensitive emails, keys, or balances.";
    }
  }
}

function deleteCurrentGuide() {
  if (state.guides.length <= 1) {
    const sample = createSampleGuide();
    state.guides = [sample];
    state.activeGuideId = sample.id;
    state.selectedStepId = sample.steps[0].id;
    state.demoStepIndex = 0;
    state.demoCompleted = false;
    saveGuides();
    render();
    showToast("Reset to the built-in 4-step sample guide.");
    return;
  }

  const idx = state.guides.findIndex((g) => g.id === state.activeGuideId);
  if (idx === -1) return;
  state.guides.splice(idx, 1);
  const next = state.guides[Math.max(0, idx - 1)];
  state.activeGuideId = next.id;
  state.selectedStepId = next.steps[0]?.id || null;
  state.demoStepIndex = 0;
  state.demoCompleted = false;
  saveGuides();
  render();
  showToast("Deleted guide.");
}

function appendStepOverlays(container, step, stepNumber, { mode = "sop", onHotspotClick = null, onRemoveBlur = null } = {}) {
  container.replaceChildren();

  (step.blurs || []).forEach((box) => {
    const blurEl = document.createElement("div");
    blurEl.className = `blur-box-overlay${mode === "editor" ? "" : " readonly"}`;
    blurEl.style.left = `${box.xPct}%`;
    blurEl.style.top = `${box.yPct}%`;
    blurEl.style.width = `${box.wPct}%`;
    blurEl.style.height = `${box.hPct}%`;
    blurEl.textContent = "REDACTED";

    if (mode === "editor" && onRemoveBlur) {
      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "blur-remove-x";
      rmBtn.textContent = "×";
      rmBtn.title = "Remove privacy blur box";
      rmBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
      rmBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onRemoveBlur(box.id);
      });
      blurEl.appendChild(rmBtn);
    }
    container.appendChild(blurEl);
  });

  if (step.hotspot) {
    const hs = document.createElement("button");
    hs.type = "button";
    hs.className = "hotspot-ring";
    hs.style.left = `${step.hotspot.xPct}%`;
    hs.style.top = `${step.hotspot.yPct}%`;
    hs.textContent = String(stepNumber);
    hs.setAttribute(
      "aria-label",
      mode === "demo"
        ? `Click hotspot for Step ${stepNumber}: ${step.title}`
        : `Step ${stepNumber} hotspot`
    );

    if (mode === "demo") {
      const tip = document.createElement("span");
      tip.className = "hotspot-tooltip";
      tip.textContent = "Click to continue";
      hs.appendChild(tip);
      hs.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onHotspotClick) onHotspotClick();
      });
    } else if (mode === "sop") {
      hs.title = "Click to edit hotspot in Step Editor";
      hs.addEventListener("click", (e) => {
        e.stopPropagation();
        state.selectedStepId = step.id;
        state.mode = "editor";
        render();
      });
    } else {
      hs.style.pointerEvents = "none";
    }

    container.appendChild(hs);
  }
}

function renderHeaderChrome() {
  const select = document.getElementById("guideSelect");
  select.replaceChildren();
  state.guides.forEach((g, idx) => {
    const opt = document.createElement("option");
    opt.value = g.id;
    opt.textContent = `${idx + 1}. ${g.title} (${g.steps.length} steps)`;
    opt.selected = g.id === state.activeGuideId;
    select.appendChild(opt);
  });

  const quota = document.getElementById("guideQuotaBadge");
  const guideUnit = state.guides.length === 1 ? "guide" : "guides";
  if (state.proUnlocked) {
    quota.textContent = `${state.guides.length} ${guideUnit} · Pro ∞`;
    quota.className = "quota-tag pro";
  } else {
    quota.textContent = `${state.guides.length} / ${CHECKOUT_CONFIG.freeGuideLimit} free guides`;
    quota.className = "quota-tag";
  }

  const proBtn = document.getElementById("openProBtn");
  const unlockedBox = document.getElementById("proUnlockedBox");
  const upsellBar = document.getElementById("upsellBar");
  const printFooter = document.getElementById("printBrandFooter");

  if (state.proUnlocked) {
    proBtn.textContent = "★ Pro Unlocked ✓";
    unlockedBox.classList.remove("hidden");
    upsellBar.classList.add("hidden");
    printFooter.classList.add("pro-unbranded");
  } else {
    proBtn.textContent = "★ Pro / Export";
    unlockedBox.classList.add("hidden");
    upsellBar.classList.remove("hidden");
    printFooter.classList.remove("pro-unbranded");
  }

  document.querySelectorAll(".mode-tab").forEach((tab) => {
    const active = tab.dataset.mode === state.mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", active ? "true" : "false");
  });

  document
    .getElementById("sopModeSection")
    .classList.toggle("hidden", state.mode !== "sop");
  document
    .getElementById("demoModeSection")
    .classList.toggle("hidden", state.mode !== "demo");
  document
    .getElementById("editorModeSection")
    .classList.toggle("hidden", state.mode !== "editor");
}

function renderSopView(guide) {
  document.getElementById("printGuideTitle").textContent = guide.title || "Step-by-Step SOP";
  document.getElementById("printGuideSubtitle").textContent = guide.subtitle || "";

  const subInput = document.getElementById("guideSubtitleInput");
  if (document.activeElement !== subInput) {
    subInput.value = guide.subtitle || "";
  }
  document.getElementById(
    "sopStepCountBadge"
  ).textContent = `${guide.steps.length} ${guide.steps.length === 1 ? "step" : "steps"}`;

  const list = document.getElementById("sopStepsList");
  list.replaceChildren();

  guide.steps.forEach((step, idx) => {
    const card = document.createElement("article");
    card.className = "sop-card";

    // Drag/drop 1-Step Swap directly onto any step card
    card.addEventListener("dragover", (e) => {
      e.preventDefault();
      card.classList.add("drag-over");
    });
    card.addEventListener("dragleave", (e) => {
      if (!card.contains(e.relatedTarget)) {
        card.classList.remove("drag-over");
      }
    });
    card.addEventListener("drop", (e) => {
      e.preventDefault();
      e.stopPropagation();
      card.classList.remove("drag-over");
      const file = e.dataTransfer?.files?.[0];
      if (file) swapSingleStepImage(step.id, file);
    });

    const top = document.createElement("div");
    top.className = "sop-card-top";

    const titleWrap = document.createElement("div");
    titleWrap.className = "sop-step-title-wrap";
    const num = document.createElement("span");
    num.className = "step-num-badge";
    num.textContent = String(idx + 1);

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.className = "sop-inline-title";
    titleInput.value = step.title || "";
    titleInput.setAttribute("aria-label", `Step ${idx + 1} title`);
    titleInput.addEventListener("input", (e) => {
      step.title = e.target.value;
      printTitle.textContent = step.title || `Step ${idx + 1}`;
      saveGuides();
      renderMarkdownPreview(guide);
    });

    const printTitle = document.createElement("span");
    printTitle.className = "sop-print-text sop-print-title";
    printTitle.textContent = step.title || `Step ${idx + 1}`;

    titleWrap.append(num, titleInput, printTitle);

    const actions = document.createElement("div");
    actions.className = "sop-card-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-sm";
    editBtn.textContent = "Edit Hotspot / Blur";
    editBtn.addEventListener("click", () => {
      state.selectedStepId = step.id;
      setMode("editor");
    });

    const swapBtn = document.createElement("button");
    swapBtn.type = "button";
    swapBtn.className = "btn btn-sm";
    swapBtn.textContent = "1-Step Swap";
    swapBtn.title = "Replace screenshot in place while keeping caption, hotspot & blurs";
    swapBtn.addEventListener("click", () => {
      pendingSwapStepId = step.id;
      document.getElementById("swapImageInput").click();
    });

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn btn-sm btn-ghost";
    upBtn.textContent = "↑";
    upBtn.title = "Move step up";
    upBtn.disabled = idx === 0;
    upBtn.addEventListener("click", () => moveStep(step.id, -1));

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn btn-sm btn-ghost";
    downBtn.textContent = "↓";
    downBtn.title = "Move step down";
    downBtn.disabled = idx === guide.steps.length - 1;
    downBtn.addEventListener("click", () => moveStep(step.id, 1));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-sm btn-danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteStep(step.id));

    actions.append(editBtn, swapBtn, upBtn, downBtn, delBtn);
    top.append(titleWrap, actions);

    const descInput = document.createElement("textarea");
    descInput.className = "sop-inline-desc";
    descInput.rows = 2;
    descInput.value = step.description || "";
    descInput.setAttribute("aria-label", `Step ${idx + 1} instructions`);
    descInput.addEventListener("input", (e) => {
      step.description = e.target.value;
      printDesc.textContent = step.description || "";
      saveGuides();
      renderMarkdownPreview(guide);
    });

    const printDesc = document.createElement("p");
    printDesc.className = "sop-print-text sop-print-desc";
    printDesc.textContent = step.description || "";

    const stage = document.createElement("div");
    stage.className = "stage-frame";
    const img = document.createElement("img");
    img.src = step.imageDataUrl;
    img.alt = step.title || `Step ${idx + 1} screenshot`;
    const overlay = document.createElement("div");
    overlay.className = "overlay-layer";
    appendStepOverlays(overlay, step, idx + 1, { mode: "sop" });
    stage.append(img, overlay);

    card.append(top, descInput, printDesc, stage);
    list.appendChild(card);
  });

  renderMarkdownPreview(guide);
}

function renderMarkdownPreview(guide) {
  document.getElementById("markdownPreview").textContent = buildMarkdownSop(guide);
}

function renderDemoView(guide) {
  if (!guide.steps.length) return;
  if (state.demoStepIndex >= guide.steps.length) {
    state.demoStepIndex = 0;
  }
  const idx = state.demoStepIndex;
  const step = guide.steps[idx];

  document.getElementById("demoStepCounter").textContent = `Step ${idx + 1} of ${
    guide.steps.length
  }`;
  document.getElementById("demoBarFill").style.width = `${
    ((idx + 1) / guide.steps.length) * 100
  }%`;
  document.getElementById("demoStepTitle").textContent = `${idx + 1}. ${
    step.title || `Step ${idx + 1}`
  }`;
  document.getElementById("demoStepDesc").textContent =
    step.description || "Click the pulsing hotspot to move to the next step.";

  const img = document.getElementById("demoStepImg");
  if (img.getAttribute("src") !== step.imageDataUrl) {
    img.src = step.imageDataUrl;
  }

  const advance = () => {
    if (state.demoStepIndex < guide.steps.length - 1) {
      state.demoStepIndex += 1;
      state.demoCompleted = false;
    } else {
      state.demoCompleted = true;
    }
    renderDemoView(guide);
  };

  appendStepOverlays(
    document.getElementById("demoOverlayLayer"),
    step,
    idx + 1,
    { mode: "demo", onHotspotClick: advance }
  );

  document.getElementById("demoPrevBtn").disabled = idx === 0;
  document.getElementById("demoNextBtn").textContent =
    idx === guide.steps.length - 1 ? "Finish ✓" : "Next Step →";
  document
    .getElementById("demoCompleteBanner")
    .classList.toggle("hidden", !state.demoCompleted);

  const dots = document.getElementById("demoDots");
  dots.replaceChildren();
  guide.steps.forEach((s, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `demo-dot${i === idx ? " active" : ""}`;
    dot.textContent = String(i + 1);
    dot.title = s.title || `Step ${i + 1}`;
    dot.addEventListener("click", () => {
      state.demoStepIndex = i;
      state.demoCompleted = false;
      renderDemoView(guide);
    });
    dots.appendChild(dot);
  });
}

function renderEditorView(guide) {
  const step = getSelectedStep(guide);
  if (!step) return;
  const idx = guide.steps.indexOf(step);

  document.getElementById("toolHotspotBtn").classList.toggle("active", state.editorTool === "hotspot");
  document.getElementById("toolBlurBtn").classList.toggle("active", state.editorTool === "blur");

  document.getElementById("editorCanvasHint").innerHTML =
    state.editorTool === "hotspot"
      ? "<strong>Click anywhere</strong> to place or move the pulsing hotspot · Drop an image for 1-Step Swap."
      : "<strong>Click and drag</strong> across sensitive text (emails, API keys, balances) to draw a Privacy Blur box.";

  document.getElementById("editorStepCoords").textContent = step.hotspot
    ? `Hotspot (${Number(step.hotspot.xPct).toFixed(1)}%, ${Number(step.hotspot.yPct).toFixed(1)}%)`
    : "No hotspot set";

  const img = document.getElementById("editorStepImg");
  if (img.getAttribute("src") !== step.imageDataUrl) {
    img.src = step.imageDataUrl;
  }

  appendStepOverlays(
    document.getElementById("editorOverlayLayer"),
    step,
    idx + 1,
    {
      mode: "editor",
      onRemoveBlur: (blurId) => {
        step.blurs = (step.blurs || []).filter((b) => b.id !== blurId);
        saveGuides();
        renderEditorView(guide);
        renderBlurTrustNotices(guide);
        updateProModalDynamicCopy();
        renderMarkdownPreview(guide);
        showToast("Removed privacy blur box.");
      },
    }
  );

  document.getElementById("editorStepHeading").textContent = `Step #${idx + 1} of ${guide.steps.length}`;
  document.getElementById("editorMoveUpBtn").disabled = idx === 0;
  document.getElementById("editorMoveDownBtn").disabled = idx === guide.steps.length - 1;

  const titleInput = document.getElementById("stepTitleInput");
  if (document.activeElement !== titleInput) {
    titleInput.value = step.title || "";
  }
  const descInput = document.getElementById("stepDescInput");
  if (document.activeElement !== descInput) {
    descInput.value = step.description || "";
  }

  // Blur boxes list
  const blurs = step.blurs || [];
  document.getElementById("blurCountTag").textContent = `${blurs.length} ${
    blurs.length === 1 ? "box" : "boxes"
  }`;
  const blurList = document.getElementById("blurBoxesList");
  blurList.replaceChildren();
  if (blurs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "helper-note";
    empty.textContent = "No redaction boxes on this step yet. Switch to Privacy Blur (Drag) above to mask sensitive data.";
    blurList.appendChild(empty);
  } else {
    blurs.forEach((b, bIdx) => {
      const row = document.createElement("div");
      row.className = "blur-item-row";
      const label = document.createElement("span");
      label.textContent = `Redaction #${bIdx + 1} (${Math.round(b.wPct)}% × ${Math.round(b.hPct)}%)`;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-sm btn-danger";
      rm.textContent = "Remove";
      rm.addEventListener("click", () => {
        step.blurs = step.blurs.filter((item) => item.id !== b.id);
        saveGuides();
        renderEditorView(guide);
        renderBlurTrustNotices(guide);
        updateProModalDynamicCopy();
        renderMarkdownPreview(guide);
      });
      row.append(label, rm);
      blurList.appendChild(row);
    });
  }

  renderBlurTrustNotices(guide);

  // Mini step list
  document.getElementById("sidebarStepsCount").textContent = `All Steps (${guide.steps.length})`;
  const miniList = document.getElementById("editorStepList");
  miniList.replaceChildren();
  guide.steps.forEach((s, i) => {
    const item = document.createElement("div");
    item.className = `step-mini-card${s.id === step.id ? " selected" : ""}`;
    const badge = document.createElement("span");
    badge.className = "step-num-badge";
    badge.textContent = String(i + 1);
    const titleSpan = document.createElement("span");
    titleSpan.className = "step-mini-title";
    titleSpan.textContent = s.title || `Step ${i + 1}`;
    item.append(badge, titleSpan);
    item.addEventListener("click", () => {
      state.selectedStepId = s.id;
      renderEditorView(guide);
    });
    miniList.appendChild(item);
  });
}

function render() {
  const guide = getActiveGuide();
  if (!guide) return;

  const titleInput = document.getElementById("guideTitleInput");
  if (document.activeElement !== titleInput) {
    titleInput.value = guide.title || "";
  }

  renderHeaderChrome();
  syncTemplatesPanelVisibility();
  renderBlurTrustNotices(guide);
  updateProModalDynamicCopy();
  // Always keep SOP DOM fresh so Print / Save PDF works cleanly from any tab
  renderSopView(guide);
  if (state.mode === "demo") {
    renderDemoView(guide);
  } else if (state.mode === "editor") {
    renderEditorView(guide);
  }
}

async function copyMarkdown() {
  const guide = getActiveGuide();
  if (!guide) return;
  const md = buildMarkdownSop(guide);

  try {
    await navigator.clipboard.writeText(md);
    showToast(`Copied Markdown SOP (${guide.steps.length} steps) — paste into Notion, GitHub, or Slack.`);
  } catch {
    showToast("Clipboard blocked — copy directly from the Markdown SOP Preview box below.");
  }
}

async function exportStandaloneHtml() {
  const guide = getActiveGuide();
  if (!guide) return;
  try {
    const html = await buildStandaloneInteractiveHtml(guide, {
      isPro: state.proUnlocked,
    });
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const filename = `${slugifyFilename(guide.title)}-interactive-guide.html`;
    triggerDownload(blob, filename);
    showToast(
      state.proUnlocked
        ? `Exported unbranded Interactive Click-Demo HTML with burned-in privacy blurs (${filename}).`
        : `Exported Interactive Click-Demo HTML (${filename}). Pro removes badge & permanently burns privacy blurs into pixels.`
    );
  } catch (err) {
    showToast(err.message || "Could not build HTML export.");
  }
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
      "StepMorph Pro unlocked! Unlimited guides, unbranded HTML/PDF exports, and permanent blur burn-in enabled."
    );
  } else if (normalized && !enteredHash) {
    showToast("Please open the live HTTPS site to verify your Pro unlock code.");
  } else {
    showToast("Invalid unlock code. Check your post-checkout confirmation message.");
  }
}

function bindEvents() {
  // Guide library controls
  document.getElementById("guideSelect").addEventListener("change", (e) => {
    state.activeGuideId = e.target.value;
    const active = getActiveGuide();
    state.selectedStepId = active?.steps?.[0]?.id || null;
    state.demoStepIndex = 0;
    state.demoCompleted = false;
    saveGuides();
    render();
  });

  document.getElementById("newGuideBtn").addEventListener("click", createNewGuide);
  document.getElementById("deleteGuideBtn").addEventListener("click", deleteCurrentGuide);

  document.getElementById("guideTitleInput").addEventListener("input", (e) => {
    const guide = getActiveGuide();
    if (!guide) return;
    guide.title = e.target.value;
    saveGuides();
    renderHeaderChrome();
    renderMarkdownPreview(guide);
    document.getElementById("printGuideTitle").textContent = guide.title || "Step-by-Step SOP";
  });

  document.getElementById("guideSubtitleInput").addEventListener("input", (e) => {
    const guide = getActiveGuide();
    if (!guide) return;
    guide.subtitle = e.target.value;
    saveGuides();
    renderMarkdownPreview(guide);
    document.getElementById("printGuideSubtitle").textContent = guide.subtitle || "";
  });

  // Mode tabs
  document.querySelectorAll(".mode-tab").forEach((tab) => {
    tab.addEventListener("click", () => setMode(tab.dataset.mode));
  });

  // Exports
  document.getElementById("copyMarkdownBtn").addEventListener("click", copyMarkdown);
  document.getElementById("copyMarkdownInlineBtn").addEventListener("click", copyMarkdown);
  document.getElementById("exportHtmlBtn").addEventListener("click", exportStandaloneHtml);
  document.getElementById("printPdfBtn").addEventListener("click", () => window.print());

  document.getElementById("resetSampleBtn").addEventListener("click", () => {
    const sample = createSampleGuide();
    const idx = state.guides.findIndex((g) => g.id === state.activeGuideId);
    if (idx >= 0) {
      state.guides[idx] = { ...sample, id: state.activeGuideId };
    } else {
      state.guides = [sample];
      state.activeGuideId = sample.id;
    }
    state.selectedStepId = sample.steps[0].id;
    state.demoStepIndex = 0;
    state.demoCompleted = false;
    saveGuides();
    render();
    showToast("Loaded 4-step interactive NovaOps sample guide.");
  });

  // Import buttons & dropzone
  const videoInput = document.getElementById("videoFileInput");
  const screenshotsInput = document.getElementById("screenshotsFileInput");
  const swapInput = document.getElementById("swapImageInput");

  document.getElementById("pickVideoBtn").addEventListener("click", () => videoInput.click());
  videoInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) loadVideoFile(file);
    videoInput.value = "";
  });

  document
    .getElementById("pickScreenshotsBtn")
    .addEventListener("click", () => screenshotsInput.click());
  screenshotsInput.addEventListener("change", (e) => {
    if (e.target.files?.length) importImageFiles(e.target.files, "screenshot");
    screenshotsInput.value = "";
  });

  swapInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file && pendingSwapStepId) {
      swapSingleStepImage(pendingSwapStepId, file);
    }
    pendingSwapStepId = null;
    swapInput.value = "";
  });

  document.getElementById("addBlankStepBtn").addEventListener("click", addBlankStep);
  document.getElementById("sidebarAddStepBtn").addEventListener("click", addBlankStep);

  const dropzone = document.getElementById("importDropzone");
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("drag-over");
  });
  dropzone.addEventListener("dragleave", (e) => {
    if (!dropzone.contains(e.relatedTarget)) {
      dropzone.classList.remove("drag-over");
    }
  });
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag-over");
    const files = Array.from(e.dataTransfer?.files || []);
    const videoFile = files.find((f) => f.type && f.type.startsWith("video/"));
    if (videoFile) {
      loadVideoFile(videoFile);
      return;
    }
    const imageFiles = files.filter((f) => f.type && f.type.startsWith("image/"));
    if (imageFiles.length > 0) {
      importImageFiles(imageFiles, "dropped screenshot");
    } else {
      showToast("Drop an .mp4/.webm video or PNG/JPG/WebP screenshots.");
    }
  });

  // Ctrl+V / Cmd+V screenshot paste anywhere on page
  document.addEventListener("paste", (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedImages = [];
    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) pastedImages.push(file);
      }
    }
    if (pastedImages.length > 0) {
      e.preventDefault();
      importImageFiles(pastedImages, "pasted screenshot");
    }
  });

  // Video extractor events
  const videoEl = document.getElementById("sourceVideo");
  const scrubber = document.getElementById("videoScrubber");
  const timeLabel = document.getElementById("videoTimeLabel");
  const playBtn = document.getElementById("videoPlayBtn");

  videoEl.addEventListener("loadedmetadata", () => {
    scrubber.max = String(videoEl.duration || 0);
    scrubber.value = "0";
    timeLabel.textContent = `${formatTime(0)} / ${formatTime(videoEl.duration || 0)}`;
  });

  videoEl.addEventListener("timeupdate", () => {
    if (!Number.isFinite(videoEl.duration)) return;
    scrubber.value = String(videoEl.currentTime || 0);
    timeLabel.textContent = `${formatTime(videoEl.currentTime)} / ${formatTime(
      videoEl.duration
    )}`;
  });

  videoEl.addEventListener("play", () => {
    playBtn.textContent = "Pause";
  });
  videoEl.addEventListener("pause", () => {
    playBtn.textContent = "Play";
  });

  playBtn.addEventListener("click", () => {
    if (videoEl.paused) {
      videoEl.play().catch(() => {});
    } else {
      videoEl.pause();
    }
  });

  scrubber.addEventListener("input", () => {
    videoEl.currentTime = Number(scrubber.value) || 0;
  });

  document.getElementById("snapFrameBtn").addEventListener("click", snapCurrentVideoFrame);
  document.getElementById("autoExtractBtn").addEventListener("click", runAutoExtract);
  document.getElementById("cancelExtractBtn").addEventListener("click", () => {
    cancelExtractionFlag = true;
  });
  document.getElementById("closeVideoBtn").addEventListener("click", closeVideoPanel);

  // Spacebar 1-key frame snap when video extractor is active
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProModal();
      return;
    }
    if (e.code === "Space" && isVideoOpen) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      snapCurrentVideoFrame();
    }
  });

  // Demo player navigation
  document.getElementById("demoPrevBtn").addEventListener("click", () => {
    const guide = getActiveGuide();
    if (!guide || state.demoStepIndex <= 0) return;
    state.demoStepIndex -= 1;
    state.demoCompleted = false;
    renderDemoView(guide);
  });

  document.getElementById("demoNextBtn").addEventListener("click", () => {
    const guide = getActiveGuide();
    if (!guide) return;
    if (state.demoStepIndex < guide.steps.length - 1) {
      state.demoStepIndex += 1;
      state.demoCompleted = false;
    } else {
      state.demoCompleted = true;
    }
    renderDemoView(guide);
  });

  document.getElementById("demoRestartTopBtn").addEventListener("click", () => {
    const guide = getActiveGuide();
    if (!guide) return;
    state.demoStepIndex = 0;
    state.demoCompleted = false;
    renderDemoView(guide);
  });

  document.getElementById("demoEditStepBtn").addEventListener("click", () => {
    const guide = getActiveGuide();
    const step = guide?.steps?.[state.demoStepIndex];
    if (step) {
      state.selectedStepId = step.id;
      setMode("editor");
    }
  });

  // Step Editor tools & canvas interactions
  document.getElementById("toolHotspotBtn").addEventListener("click", () => {
    state.editorTool = "hotspot";
    renderEditorView(getActiveGuide());
  });
  document.getElementById("toolBlurBtn").addEventListener("click", () => {
    state.editorTool = "blur";
    renderEditorView(getActiveGuide());
  });

  document.getElementById("clearHotspotBtn").addEventListener("click", () => {
    const guide = getActiveGuide();
    const step = getSelectedStep(guide);
    if (!step) return;
    step.hotspot = null;
    saveGuides();
    render();
    showToast("Removed hotspot from this step.");
  });

  document.getElementById("editorSwapBtn").addEventListener("click", () => {
    const step = getSelectedStep(getActiveGuide());
    if (!step) return;
    pendingSwapStepId = step.id;
    swapInput.click();
  });

  const editorStage = document.getElementById("editorStage");
  const blurDraft = document.getElementById("blurDraftBox");

  editorStage.addEventListener("pointerdown", (e) => {
    const guide = getActiveGuide();
    const step = getSelectedStep(guide);
    if (!step) return;
    if (e.target.closest(".blur-remove-x")) return;

    const rect = editorStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

    if (state.editorTool === "hotspot") {
      step.hotspot = {
        xPct: Number(Math.max(2, Math.min(98, xPct)).toFixed(2)),
        yPct: Number(Math.max(2, Math.min(98, yPct)).toFixed(2)),
      };
      saveGuides();
      render();
      return;
    }

    // Privacy Blur drag-to-draw
    editorStage.setPointerCapture(e.pointerId);
    blurDragState = {
      pointerId: e.pointerId,
      startX: xPct,
      startY: yPct,
      curX: xPct,
      curY: yPct,
      rect,
    };
    blurDraft.style.left = `${xPct}%`;
    blurDraft.style.top = `${yPct}%`;
    blurDraft.style.width = "0%";
    blurDraft.style.height = "0%";
    blurDraft.classList.remove("hidden");
  });

  editorStage.addEventListener("pointermove", (e) => {
    if (!blurDragState) return;
    const { rect, startX, startY } = blurDragState;
    const curX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const curY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    blurDragState.curX = curX;
    blurDragState.curY = curY;

    const left = Math.min(startX, curX);
    const top = Math.min(startY, curY);
    const width = Math.abs(curX - startX);
    const height = Math.abs(curY - startY);

    blurDraft.style.left = `${left}%`;
    blurDraft.style.top = `${top}%`;
    blurDraft.style.width = `${width}%`;
    blurDraft.style.height = `${height}%`;
  });

  const finishBlurDrag = (e) => {
    if (!blurDragState) return;
    if (e && editorStage.hasPointerCapture(e.pointerId)) {
      editorStage.releasePointerCapture(e.pointerId);
    }
    const { startX, startY, curX, curY } = blurDragState;
    blurDragState = null;
    blurDraft.classList.add("hidden");

    const wPct = Math.abs(curX - startX);
    const hPct = Math.abs(curY - startY);
    if (wPct < 2 || hPct < 1.5) return;

    const guide = getActiveGuide();
    const step = getSelectedStep(guide);
    if (!step) return;
    step.blurs = step.blurs || [];
    step.blurs.push({
      id: `blur-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      xPct: Number(Math.min(startX, curX).toFixed(2)),
      yPct: Number(Math.min(startY, curY).toFixed(2)),
      wPct: Number(wPct.toFixed(2)),
      hPct: Number(hPct.toFixed(2)),
    });
    saveGuides();
    render();
    showToast("Added Privacy Blur box.");
  };

  editorStage.addEventListener("pointerup", finishBlurDrag);
  editorStage.addEventListener("pointercancel", finishBlurDrag);

  // Drag-drop 1-Step Swap right on Editor Canvas
  editorStage.addEventListener("dragover", (e) => {
    e.preventDefault();
    editorStage.classList.add("drag-over");
  });
  editorStage.addEventListener("dragleave", (e) => {
    if (!editorStage.contains(e.relatedTarget)) {
      editorStage.classList.remove("drag-over");
    }
  });
  editorStage.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    editorStage.classList.remove("drag-over");
    const step = getSelectedStep(getActiveGuide());
    const file = e.dataTransfer?.files?.[0];
    if (step && file) swapSingleStepImage(step.id, file);
  });

  // Editor sidebar inputs
  document.getElementById("stepTitleInput").addEventListener("input", (e) => {
    const guide = getActiveGuide();
    const step = getSelectedStep(guide);
    if (!step) return;
    step.title = e.target.value;
    saveGuides();
    renderEditorView(guide);
    renderSopView(guide);
  });

  document.getElementById("stepDescInput").addEventListener("input", (e) => {
    const guide = getActiveGuide();
    const step = getSelectedStep(guide);
    if (!step) return;
    step.description = e.target.value;
    saveGuides();
    renderSopView(guide);
  });

  document.getElementById("editorMoveUpBtn").addEventListener("click", () => {
    const step = getSelectedStep(getActiveGuide());
    if (step) moveStep(step.id, -1);
  });
  document.getElementById("editorMoveDownBtn").addEventListener("click", () => {
    const step = getSelectedStep(getActiveGuide());
    if (step) moveStep(step.id, 1);
  });
  document.getElementById("editorDeleteStepBtn").addEventListener("click", () => {
    const step = getSelectedStep(getActiveGuide());
    if (step) deleteStep(step.id);
  });

  // Templates gallery toggles
  const toggleTemplates = () => {
    state.templatesOpen = !state.templatesOpen;
    syncTemplatesPanelVisibility();
  };
  document.getElementById("toggleTemplatesBtn").addEventListener("click", () => {
    toggleTemplates();
    if (state.templatesOpen) {
      document
        .getElementById("templatesPanel")
        .scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
  document
    .getElementById("collapseTemplatesBtn")
    .addEventListener("click", toggleTemplates);

  // Pro modal & checkout
  document.getElementById("openProBtn").addEventListener("click", openProModal);
  document.getElementById("upsellOpenBtn").addEventListener("click", openProModal);
  document
    .getElementById("exportBlurUpgradeBtn")
    .addEventListener("click", openProModal);
  document
    .getElementById("editorBlurUpgradeBtn")
    .addEventListener("click", openProModal);
  document.getElementById("closeModalBtn").addEventListener("click", closeProModal);
  document.getElementById("proModal").addEventListener("click", (e) => {
    if (e.target.id === "proModal") closeProModal();
  });

  document
    .getElementById("checkoutStarterPackBtn")
    .addEventListener("click", () => {
      window.open(
        CHECKOUT_CONFIG.plans.starterPack.paymentLink,
        "_blank",
        "noopener,noreferrer"
      );
    });
  document
    .getElementById("checkoutCreatorProBtn")
    .addEventListener("click", () => {
      window.open(
        CHECKOUT_CONFIG.plans.creatorPro.paymentLink,
        "_blank",
        "noopener,noreferrer"
      );
    });

  document.getElementById("applyUnlockBtn").addEventListener("click", applyUnlockCode);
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
renderTemplatesGallery();
bindEvents();
renderCrossLink();
render();
