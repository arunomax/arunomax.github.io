import { CHECKOUT_CONFIG } from "./config/checkout.js";
import { SAMPLE_LISTING, auditListing } from "./engine.js";
import { getStarterPreset, resolveResetListing } from "./presets.js";
import { buildAuditReportHtml } from "./exporter.js";

const STORAGE_PRO_KEY = "ls_pro_unlocked";

let state = {
  input: { ...SAMPLE_LISTING },
  samplePresetId: null,
  proUnlocked: false,
};

function loadState() {
  try {
    state.proUnlocked = localStorage.getItem(STORAGE_PRO_KEY) === "true";
  } catch {
    state.proUnlocked = false;
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}

function renderCrossLink() {
  const cfg = CHECKOUT_CONFIG.crossLink;
  const bar = document.getElementById("crossLinkBar");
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

function openProModal() {
  document.getElementById("proModal").classList.add("open");
}

function closeProModal() {
  document.getElementById("proModal").classList.remove("open");
}

function render() {
  const audit = auditListing(state.input);
  const r = audit.rule;

  document.querySelectorAll("[data-platform]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.platform === r.id);
  });
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    const isActive = btn.dataset.preset === state.samplePresetId;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });

  document.getElementById("titleCounter").textContent = `${audit.titleLen} / ${r.titleMax} chars`;
  document.getElementById("tagCounter").textContent = `${audit.trimmedTags.length} / ${r.maxTags} tags (max ${r.tagMaxChars} chars)`;
  document.getElementById("platformTip").textContent = `${r.name} rule: ${r.tip}`;

  const ring = document.getElementById("scoreRing");
  ring.textContent = String(audit.score);
  ring.className = `score-ring ${audit.score >= 80 ? "good" : audit.score >= 55 ? "warn" : "bad"}`;
  document.getElementById("scoreHeadline").textContent = `${r.name} Listing Score: ${audit.score}/100`;
  document.getElementById("scoreMeta").textContent = `${audit.descWords} description words · ${audit.bulletCount} bullets · ${audit.trimmedTags.length} valid tags`;

  document.getElementById("serpUrl").textContent = r.domainLabel;
  document.getElementById("serpTitle").textContent = audit.desktopPreview || "Add a product title";
  document.getElementById("serpDesc").textContent = (state.input.description || "").slice(0, 155) || "Add product copy to preview your search snippet.";

  document.getElementById("mobileTitle").textContent = audit.mobilePreview || "Mobile title preview";
  document.getElementById("mobilePrice").textContent = `${state.input.priceDisplay || "$34.00"} · ${r.name}`;

  const pills = document.getElementById("tagPills");
  pills.replaceChildren();
  audit.trimmedTags.forEach((tag) => {
    const span = document.createElement("span");
    span.className = tag.length > r.tagMaxChars ? "tag-pill over" : "tag-pill";
    span.textContent = `${tag} (${tag.length})`;
    pills.appendChild(span);
  });

  const checksEl = document.getElementById("checksList");
  checksEl.replaceChildren();
  audit.checks.forEach((c) => {
    const div = document.createElement("div");
    div.className = `chk ${c.status}`;
    div.textContent = c.label;
    checksEl.appendChild(div);
  });

  const proBtn = document.getElementById("openProBtn");
  const packAssets = document.getElementById("proAssets");
  if (state.proUnlocked) {
    proBtn.textContent = "★ Pro Unlocked ✓";
    packAssets.classList.remove("hidden");
  } else {
    proBtn.textContent = "★ Pro / Export";
    packAssets.classList.add("hidden");
  }
}

function syncInputs() {
  document.getElementById("titleInput").value = state.input.title;
  document.getElementById("priceInput").value = state.input.priceDisplay;
  document.getElementById("tagsInput").value = state.input.rawTags;
  document.getElementById("bulletsInput").value = state.input.bullets;
  document.getElementById("descInput").value = state.input.description;
}

function escapeCsv(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function exportListingCsv() {
  if (!state.proUnlocked) {
    openProModal();
    return;
  }
  const audit = auditListing(state.input);
  const rows = [
    ["Platform", "Score", "Title", "Clean_Tags", "Bullets", "Description"],
    [
      audit.rule.name,
      audit.score,
      state.input.title,
      audit.trimmedTags.join(", "),
      state.input.bullets,
      state.input.description,
    ],
  ];
  const csv = rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `listingstudio-${audit.rule.id}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Exported clean listing CSV.");
}

function exportAuditReport() {
  const audit = auditListing(state.input);
  const html = buildAuditReportHtml(state.input, audit);
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `listingstudio-${audit.rule.id}-audit-report.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Exported free offline audit report.");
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
  const isDevCodeValid = isLocalDev && rawCode === CHECKOUT_CONFIG.devUnlockCode;

  if (isLiveCodeValid || isDevCodeValid) {
    state.proUnlocked = true;
    try {
      localStorage.setItem(STORAGE_PRO_KEY, "true");
    } catch {
      // ignore storage restrictions
    }
    render();
    closeProModal();
    showToast("ListingStudio Pro unlocked! CSV export and Launch Pack templates enabled.");
  } else if (normalized && !enteredHash) {
    showToast("Please open the live HTTPS site to verify your Pro unlock code.");
  } else {
    showToast("Invalid unlock code. Check your post-checkout confirmation message.");
  }
}

function bindEvents() {
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = getStarterPreset(btn.dataset.preset);
      if (!preset) return;
      state.input = { ...preset.listing };
      state.samplePresetId = preset.id;
      syncInputs();
      render();
      showToast(`Loaded ${preset.name} sample preset.`);
    });
  });

  document.querySelectorAll("[data-platform]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.input.platform = btn.dataset.platform;
      state.samplePresetId = null;
      render();
    });
  });

  const map = [
    ["titleInput", "title"],
    ["priceInput", "priceDisplay"],
    ["tagsInput", "rawTags"],
    ["bulletsInput", "bullets"],
    ["descInput", "description"],
  ];
  map.forEach(([id, key]) => {
    document.getElementById(id).addEventListener("input", (e) => {
      state.input[key] = e.target.value;
      render();
    });
  });

  document.getElementById("dedupeTagsBtn").addEventListener("click", () => {
    const audit = auditListing(state.input);
    state.input.rawTags = audit.trimmedTags.join(", ");
    document.getElementById("tagsInput").value = state.input.rawTags;
    render();
    showToast(`Cleaned to ${audit.trimmedTags.length} unique tags.`);
  });

  document.getElementById("copyTagsBtn").addEventListener("click", async () => {
    const audit = auditListing(state.input);
    const text = audit.trimmedTags.join(", ");
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied clean tags to clipboard.");
    } catch {
      showToast(text);
    }
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    const preset = getStarterPreset(state.samplePresetId);
    state.input = resolveResetListing(state.samplePresetId, SAMPLE_LISTING);
    syncInputs();
    render();
    showToast(preset ? `Reset to ${preset.name} sample preset.` : "Reset to original Etsy sample.");
  });

  document.getElementById("exportAuditHtmlBtn").addEventListener("click", exportAuditReport);
  document.getElementById("exportCsvBtn").addEventListener("click", exportListingCsv);
  document.getElementById("openProBtn").addEventListener("click", openProModal);
  document.getElementById("upsellOpenBtn").addEventListener("click", openProModal);
  document.getElementById("closeModalBtn").addEventListener("click", closeProModal);
  document.getElementById("proModal").addEventListener("click", (e) => {
    if (e.target.id === "proModal") closeProModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeProModal();
  });

  document.getElementById("checkoutOneTimeBtn").addEventListener("click", () => {
    window.open(CHECKOUT_CONFIG.plans.oneTime.stripePaymentLink, "_blank", "noopener,noreferrer");
  });
  document.getElementById("checkoutMonthlyBtn").addEventListener("click", () => {
    window.open(CHECKOUT_CONFIG.plans.monthly.stripePaymentLink, "_blank", "noopener,noreferrer");
  });

  document.getElementById("applyUnlockBtn").addEventListener("click", applyUnlockCode);
  document.getElementById("unlockCodeInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") applyUnlockCode();
  });
}

loadState();
renderCrossLink();
syncInputs();
bindEvents();
render();
