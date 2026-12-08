import { CHECKOUT_CONFIG } from "./config/checkout.js";

const STORAGE_KEY = "dealpulse_proposals_v1";
const PRO_KEY = "dealpulse_pro_unlocked_v1";

function createSampleProposal() {
  return {
    id: "prop-sample-1",
    title: "Q2 Growth & Conversion Retainer",
    clientName: "Acme Commerce",
    brandName: "Northstar Digital",
    accentColor: "#38bdf8",
    readerTheme: "dark",
    watermark: "",
    primaryCtaLabel: "Approve & Pay 50% Deposit",
    primaryCtaUrl: "",
    secondaryCtaLabel: "Ask a Question",
    secondaryCtaUrl: "mailto:support@arunomaxlabs.com?subject=Question%20about%20Q2%20Proposal",
    slides: [
      {
        id: "s1",
        kicker: "01 · EXECUTIVE SUMMARY",
        heading: "Lift Checkout Conversion by 18–25% in 6 Weeks",
        summary:
          "Prepared exclusively for Acme Commerce. A focused conversion sprint covering mobile checkout UX, landing page clarity, and post-purchase retention.",
        bullets: [
          "Audit & rebuild top 3 revenue-driving landing pages",
          "Mobile checkout friction teardown + 1-click wallet optimization",
          "Weekly KPI Loom updates with live experiment tracker",
        ],
        pricing: [],
        imageDataUrl: "",
        pdfBlobUrl: "",
      },
      {
        id: "s2",
        kicker: "02 · SCOPE & TIMELINE",
        heading: "6-Week Delivery Roadmap",
        summary:
          "Zero bloat, zero endless discovery. First live A/B test ships in Week 2.",
        bullets: [
          "Week 1: Analytics audit, heatmaps & wireframe sign-off",
          "Weeks 2–3: High-impact checkout & PDP redesign shipped",
          "Weeks 4–5: A/B testing, mobile speed tuning & email flows",
          "Week 6: Full handoff playbook + team training session",
        ],
        pricing: [],
        imageDataUrl: "",
        pdfBlobUrl: "",
      },
      {
        id: "s3",
        kicker: "03 · INVESTMENT OPTIONS",
        heading: "Transparent Fixed-Scope Pricing",
        summary:
          "Choose the engagement pace that fits your Q2 launch calendar. 50% deposit locks your start date.",
        bullets: [],
        pricing: [
          {
            name: "Option A — Conversion Sprint",
            price: "$3,200 USD",
            note: "One-time · 3-week rapid checkout & landing page overhaul",
          },
          {
            name: "Option B — Full 6-Week Growth Sprint (Recommended)",
            price: "$5,400 USD",
            note: "One-time · Full redesign + 2 A/B test cycles + handoff",
          },
          {
            name: "Option C — Ongoing CRO Partner",
            price: "$2,800 USD/mo",
            note: "Monthly · Cancel anytime, 4 experiments/month",
          },
        ],
        imageDataUrl: "",
        pdfBlobUrl: "",
      },
      {
        id: "s4",
        kicker: "04 · TERMS & NEXT STEPS",
        heading: "Ready to Kick Off Next Monday?",
        summary:
          "Click the button below to lock your start date or ask a quick question before signing off.",
        bullets: [
          "50% deposit to reserve sprint slot; 50% upon Week 6 handoff",
          "100% IP ownership transfers to Acme Commerce on final payment",
          "Proposal valid for 14 days from delivery",
        ],
        pricing: [],
        imageDataUrl: "",
        pdfBlobUrl: "",
      },
    ],
  };
}

// Strict URL validator: allows ONLY https:, http:, or mailto:
export function validateSafeUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return { valid: true, safeUrl: "" };
  try {
    const parsed = new URL(trimmed);
    const proto = parsed.protocol.toLowerCase();
    if (proto === "https:" || proto === "http:" || proto === "mailto:") {
      return { valid: true, safeUrl: trimmed };
    }
    return {
      valid: false,
      safeUrl: "",
      reason: `Blocked unsafe protocol "${proto}". Only https://, http://, or mailto: links are allowed.`,
    };
  } catch {
    return {
      valid: false,
      safeUrl: "",
      reason: "Enter a full URL starting with https://, http://, or mailto:.",
    };
  }
}

// Reject empty or generic placeholder cal.com root URL
function isPlaceholderCtaUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return true;
  return /^https?:\/\/(www\.)?cal\.com\/?$/i.test(trimmed);
}

function renderCrossLink() {
  const cfg = CHECKOUT_CONFIG.crossLink;
  const bar = $("crossLinkBar");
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

function isLocalhost() {
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

async function sha256Hex(str) {
  const data = new TextEncoder().encode(str);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
}

// State
let proposals = [];
let activeProposalId = "";
let activeSlideIndex = 0;
let viewportMode = "desktop";
let isPro = localStorage.getItem(PRO_KEY) === "1";
let dwellBySlideId = {};
let dwellTimerId = null;
let touchStartX = null;

// DOM refs
const $ = (id) => document.getElementById(id);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        proposals = parsed;
      }
    }
  } catch {
    proposals = [];
  }
  if (proposals.length === 0) {
    proposals = [createSampleProposal()];
  }
  activeProposalId = proposals[0].id;
  activeSlideIndex = 0;
  initDwellForActive();
}

function saveState() {
  try {
    // Strip transient blob URLs before saving to localStorage
    const serializable = proposals.map((p) => ({
      ...p,
      slides: p.slides.map((s) => ({ ...s, pdfBlobUrl: "" })),
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    showToast("Storage full — try removing large images or exporting HTML.");
  }
}

function getActiveProposal() {
  return proposals.find((p) => p.id === activeProposalId) || proposals[0];
}

function initDwellForActive() {
  const prop = getActiveProposal();
  dwellBySlideId = {};
  prop.slides.forEach((s, idx) => {
    // Seed realistic initial preview dwell on sample so user sees instant heatmap
    if (prop.id === "prop-sample-1") {
      dwellBySlideId[s.id] = idx === 0 ? 8 : idx === 2 ? 42 : idx === 1 ? 14 : 6;
    } else {
      dwellBySlideId[s.id] = 0;
    }
  });
}

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

function renderProposalSwitcher() {
  const sel = $("proposalSelect");
  sel.innerHTML = "";
  proposals.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.title || "Untitled Proposal";
    if (p.id === activeProposalId) opt.selected = true;
    sel.appendChild(opt);
  });

  const badge = $("quotaBadge");
  if (isPro) {
    badge.textContent = `Pro Active · ${proposals.length} proposals`;
    badge.classList.add("pro-active");
    $("upsellBar").classList.add("hidden");
    $("proUnlockedBox").classList.remove("hidden");
  } else {
    badge.textContent = `${proposals.length} / ${CHECKOUT_CONFIG.freeProposalLimit} free proposals`;
    badge.classList.remove("pro-active");
    $("upsellBar").classList.remove("hidden");
    $("proUnlockedBox").classList.add("hidden");
  }

  $("deleteProposalBtn").disabled = proposals.length <= 1;
}

function renderDwellHeatmap() {
  const prop = getActiveProposal();
  const total = prop.slides.reduce((acc, s) => acc + (dwellBySlideId[s.id] || 0), 0);
  const maxDwell = Math.max(1, ...prop.slides.map((s) => dwellBySlideId[s.id] || 0));

  $("totalDwellBadge").textContent = `Total: ${formatDuration(total)}`;

  const summaryParts = prop.slides.map((s, idx) => {
    const label = (s.kicker || `Page ${idx + 1}`).split("·").pop().trim().slice(0, 14);
    return `Page ${idx + 1} ${label}: ${formatDuration(dwellBySlideId[s.id] || 0)}`;
  });
  $("dwellSummaryLine").textContent = summaryParts.join(" · ");

  const bars = $("dwellBars");
  bars.innerHTML = "";
  prop.slides.forEach((s, idx) => {
    const sec = dwellBySlideId[s.id] || 0;
    const pct = Math.min(100, Math.round((sec / maxDwell) * 100));
    const chip = document.createElement("div");
    chip.className = `dwell-chip${idx === activeSlideIndex ? " active" : ""}`;
    chip.setAttribute("role", "button");
    chip.setAttribute("tabindex", "0");
    chip.innerHTML = `
      <div class="dwell-chip-top">
        <span class="dwell-chip-title">P${idx + 1} · ${escapeHtml(s.heading || "Slide")}</span>
        <span class="dwell-chip-sec">${formatDuration(sec)}</span>
      </div>
      <div class="dwell-track"><div class="dwell-fill" style="width:${pct}%"></div></div>
    `;
    chip.addEventListener("click", () => goToSlide(idx));
    bars.appendChild(chip);
  });
}

function renderReader() {
  const prop = getActiveProposal();
  if (activeSlideIndex >= prop.slides.length) {
    activeSlideIndex = Math.max(0, prop.slides.length - 1);
  }
  const slide = prop.slides[activeSlideIndex];

  const shell = $("readerShell");
  shell.style.setProperty("--deck-accent", prop.accentColor || "#38bdf8");
  shell.classList.toggle("theme-dark", prop.readerTheme !== "light");
  shell.classList.toggle("theme-light", prop.readerTheme === "light");

  $("readerFrameWrap").classList.toggle("viewport-mobile", viewportMode === "mobile");
  $("readerFrameWrap").classList.toggle("viewport-desktop", viewportMode !== "mobile");

  $("readerBrandLabel").textContent = prop.brandName || "Your Brand";
  $("readerPageCounter").textContent = `Page ${activeSlideIndex + 1} of ${prop.slides.length}`;
  const progressPct = ((activeSlideIndex + 1) / Math.max(1, prop.slides.length)) * 100;
  $("readerProgressFill").style.width = `${progressPct}%`;

  const wm = $("readerWatermark");
  if (isPro && prop.watermark && prop.watermark.trim()) {
    wm.textContent = prop.watermark.trim();
    wm.classList.remove("hidden");
  } else {
    wm.classList.add("hidden");
  }

  // Slide stage
  const stage = $("readerSlideStage");
  stage.innerHTML = "";

  if (slide.kicker) {
    const k = document.createElement("div");
    k.className = "slide-kicker";
    k.textContent = slide.kicker;
    stage.appendChild(k);
  }

  if (slide.heading) {
    const h = document.createElement("h2");
    h.className = "slide-heading";
    h.textContent = slide.heading;
    stage.appendChild(h);
  }

  if (slide.summary) {
    const p = document.createElement("p");
    p.className = "slide-summary";
    p.textContent = slide.summary;
    stage.appendChild(p);
  }

  if (slide.imageDataUrl) {
    const imgWrap = document.createElement("div");
    imgWrap.className = "slide-image-wrap";
    const img = document.createElement("img");
    img.src = slide.imageDataUrl;
    img.alt = slide.heading || "Proposal slide image";
    imgWrap.appendChild(img);
    stage.appendChild(imgWrap);
  }

  if (slide.pdfBlobUrl) {
    const pdfWrap = document.createElement("div");
    pdfWrap.className = "slide-pdf-wrap";
    const obj = document.createElement("object");
    obj.data = slide.pdfBlobUrl;
    obj.type = "application/pdf";
    obj.innerHTML = `<p style="padding:16px">PDF preview not supported in this browser.</p>`;
    pdfWrap.appendChild(obj);
    stage.appendChild(pdfWrap);
  }

  if (Array.isArray(slide.bullets) && slide.bullets.length > 0) {
    const ul = document.createElement("ul");
    ul.className = "slide-bullets";
    slide.bullets.forEach((b) => {
      if (!b.trim()) return;
      const li = document.createElement("li");
      li.textContent = b;
      ul.appendChild(li);
    });
    stage.appendChild(ul);
  }

  if (Array.isArray(slide.pricing) && slide.pricing.length > 0) {
    const grid = document.createElement("div");
    grid.className = "slide-pricing-grid";
    slide.pricing.forEach((row) => {
      const card = document.createElement("div");
      card.className = "pricing-row-card";
      card.innerHTML = `
        <div>
          <div class="pricing-row-name">${escapeHtml(row.name)}</div>
          <div class="pricing-row-note">${escapeHtml(row.note || "")}</div>
        </div>
        <div class="pricing-row-price">${escapeHtml(row.price)}</div>
      `;
      grid.appendChild(card);
    });
    stage.appendChild(grid);
  }

  // Nav dots
  $("prevSlideBtn").disabled = activeSlideIndex === 0;
  $("nextSlideBtn").disabled = activeSlideIndex === prop.slides.length - 1;
  const dots = $("readerDots");
  dots.innerHTML = "";
  prop.slides.forEach((_, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `reader-dot${idx === activeSlideIndex ? " active" : ""}`;
    btn.setAttribute("aria-label", `Go to page ${idx + 1}`);
    btn.addEventListener("click", () => goToSlide(idx));
    dots.appendChild(btn);
  });

  // Sticky CTA bar
  $("stickyDealTitle").textContent = prop.title || "Untitled Proposal";
  $("stickyDealClient").textContent = prop.clientName ? `Prepared for ${prop.clientName}` : "";

  const primaryLink = $("primaryCtaLink");
  const primaryCheck = validateSafeUrl(prop.primaryCtaUrl);
  primaryLink.textContent = prop.primaryCtaLabel || "Approve Quote";
  if (primaryCheck.valid && primaryCheck.safeUrl && !isPlaceholderCtaUrl(primaryCheck.safeUrl)) {
    primaryLink.href = primaryCheck.safeUrl;
    primaryLink.classList.remove("hidden");
  } else {
    primaryLink.removeAttribute("href");
    primaryLink.classList.add("hidden");
  }

  const secondaryLink = $("secondaryCtaLink");
  const secondaryCheck = validateSafeUrl(prop.secondaryCtaUrl);
  if (prop.secondaryCtaLabel && prop.secondaryCtaLabel.trim() && secondaryCheck.valid && secondaryCheck.safeUrl) {
    secondaryLink.textContent = prop.secondaryCtaLabel.trim();
    secondaryLink.href = secondaryCheck.safeUrl;
    secondaryLink.classList.remove("hidden");
  } else {
    secondaryLink.classList.add("hidden");
  }

  $("readerPoweredBadge").classList.toggle("hidden", isPro);

  renderDwellHeatmap();
}

function renderBuilderFields() {
  const prop = getActiveProposal();
  $("proposalTitleInput").value = prop.title || "";
  $("clientNameInput").value = prop.clientName || "";
  $("brandNameInput").value = prop.brandName || "";
  $("accentColorInput").value = prop.accentColor || "#38bdf8";
  $("accentHexInput").value = prop.accentColor || "#38bdf8";
  $("watermarkInput").value = prop.watermark || "";
  $("primaryCtaLabelInput").value = prop.primaryCtaLabel || "";
  $("primaryCtaUrlInput").value = prop.primaryCtaUrl || "";
  $("secondaryCtaLabelInput").value = prop.secondaryCtaLabel || "";
  $("secondaryCtaUrlInput").value = prop.secondaryCtaUrl || "";

  document.querySelectorAll(".theme-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.theme === (prop.readerTheme || "dark"));
  });

  renderSlideEditorFields();
}

function renderSlideEditorFields() {
  const prop = getActiveProposal();
  const sel = $("slideSelect");
  sel.innerHTML = "";
  prop.slides.forEach((s, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = `Page ${idx + 1}: ${s.heading || "Untitled"}`;
    if (idx === activeSlideIndex) opt.selected = true;
    sel.appendChild(opt);
  });

  const slide = prop.slides[activeSlideIndex];
  $("slideKickerInput").value = slide.kicker || "";
  $("slideHeadingInput").value = slide.heading || "";
  $("slideSummaryInput").value = slide.summary || "";
  $("slideBulletsInput").value = (slide.bullets || []).join("\n");
  $("slidePricingInput").value = (slide.pricing || [])
    .map((r) => `${r.name} | ${r.price}${r.note ? ` | ${r.note}` : ""}`)
    .join("\n");

  $("deleteSlideBtn").disabled = prop.slides.length <= 1;
  $("moveSlideUpBtn").disabled = activeSlideIndex === 0;
  $("moveSlideDownBtn").disabled = activeSlideIndex === prop.slides.length - 1;
}

function goToSlide(idx) {
  const prop = getActiveProposal();
  if (idx < 0 || idx >= prop.slides.length) return;
  activeSlideIndex = idx;
  renderReader();
  renderSlideEditorFields();
}

function startDwellTimer() {
  clearInterval(dwellTimerId);
  dwellTimerId = setInterval(() => {
    if (document.hidden) return;
    const prop = getActiveProposal();
    const slide = prop.slides[activeSlideIndex];
    if (!slide) return;
    dwellBySlideId[slide.id] = (dwellBySlideId[slide.id] || 0) + 1;
    renderDwellHeatmap();
  }, 1000);
}

function compressImageToDataUrl(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function buildStandaloneHtml(prop) {
  const primaryCheck = validateSafeUrl(prop.primaryCtaUrl);
  const secondaryCheck = validateSafeUrl(prop.secondaryCtaUrl);
  const safePrimaryUrl = primaryCheck.valid ? primaryCheck.safeUrl : "";
  const safeSecondaryUrl = secondaryCheck.valid ? secondaryCheck.safeUrl : "";
  const isLight = prop.readerTheme === "light";
  const accent = /^#[0-9a-fA-F]{6}$/.test(prop.accentColor) ? prop.accentColor : "#38bdf8";

  const slidesJson = JSON.stringify(
    prop.slides.map((s) => ({
      kicker: s.kicker || "",
      heading: s.heading || "",
      summary: s.summary || "",
      bullets: s.bullets || [],
      pricing: s.pricing || [],
      imageDataUrl: s.imageDataUrl || "",
    }))
  ).replace(/</g, "\\u003c");

  const watermarkHtml =
    isPro && prop.watermark && prop.watermark.trim()
      ? `<div class="wm">${escapeHtml(prop.watermark.trim())}</div>`
      : "";
  const poweredHtml = isPro
    ? ""
    : `<div class="powered">Delivered via DealPulse · arunomaxlabs.com/dealpulse</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(prop.title || "Proposal")} — ${escapeHtml(prop.brandName || "DealPulse")}</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:${isLight ? "#f1f5f9" : "#0b111e"};color:${isLight ? "#0f172a" : "#f1f5f9"};padding:16px}
.shell{max-width:680px;margin:0 auto;background:${isLight ? "#ffffff" : "#0e1627"};border:1px solid rgba(148,163,184,.25);border-radius:16px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.25)}
.top{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;font-size:13px;border-bottom:1px solid rgba(148,163,184,.18)}
.dot{display:inline-block;width:9px;height:9px;border-radius:99px;background:${accent};margin-right:7px}
.bar{height:4px;background:rgba(148,163,184,.2)}.fill{height:100%;background:${accent};transition:width .2s}
.wm{font-size:11px;letter-spacing:.08em;text-transform:uppercase;text-align:center;padding:4px;background:rgba(245,158,11,.14);color:#f59e0b;font-weight:700}
.stage{padding:26px 22px;min-height:360px}
.kicker{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${accent};margin-bottom:8px}
h1{margin:0 0 10px;font-size:24px;line-height:1.2}
p{margin:0 0 14px;opacity:.82;line-height:1.5}
ul{padding-left:18px;display:grid;gap:8px;margin:0 0 14px}
.price-card{border:1px solid rgba(148,163,184,.25);border-left:4px solid ${accent};border-radius:10px;padding:10px 12px;margin-bottom:9px;display:flex;justify-content:space-between;gap:10px;align-items:center}
.price-val{font-weight:800;color:${accent};white-space:nowrap}
img{width:100%;height:auto;border-radius:10px;display:block;margin:10px 0}
.nav{display:flex;justify-content:space-between;align-items:center;padding:10px 16px;border-top:1px solid rgba(148,163,184,.18)}
.btn{border:1px solid rgba(148,163,184,.35);background:transparent;color:inherit;padding:7px 12px;border-radius:8px;font-weight:600;cursor:pointer}
.btn-p{background:${accent};color:#031524;border-color:${accent}}
.cta{padding:14px 16px;border-top:1px solid rgba(148,163,184,.22);background:${isLight ? "#f8fafc" : "#111b30"};display:flex;flex-direction:column;gap:10px}
.cta-row{display:flex;gap:8px;flex-wrap:wrap}
.cta a{text-decoration:none;text-align:center;padding:10px 14px;border-radius:9px;font-weight:700;font-size:14px}
.cta-main{flex:1;background:${accent};color:#031524}
.cta-sec{border:1px solid rgba(148,163,184,.35);color:inherit}
.dwell{font-size:11px;opacity:.65;text-align:center;font-family:ui-monospace,monospace}
.powered{font-size:11px;opacity:.55;text-align:center}
</style>
</head>
<body>
<div class="shell">
  <div class="top"><strong><span class="dot"></span>${escapeHtml(prop.brandName || "Proposal")}</strong><span id="cnt"></span></div>
  <div class="bar"><div id="fill" class="fill"></div></div>
  ${watermarkHtml}
  <div id="stage" class="stage"></div>
  <div class="nav">
    <button class="btn" id="prev">&larr; Prev</button>
    <span id="dwell" class="dwell"></span>
    <button class="btn btn-p" id="next">Next &rarr;</button>
  </div>
  <div class="cta">
    <div style="display:flex;justify-content:space-between;font-size:13px"><strong>${escapeHtml(prop.title || "")}</strong><span style="opacity:.7">${escapeHtml(prop.clientName ? "Prepared for " + prop.clientName : "")}</span></div>
    <div class="cta-row">
      ${safeSecondaryUrl && prop.secondaryCtaLabel ? `<a class="cta-sec" href="${escapeHtml(safeSecondaryUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(prop.secondaryCtaLabel)}</a>` : ""}
      ${safePrimaryUrl ? `<a class="cta-main" href="${escapeHtml(safePrimaryUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(prop.primaryCtaLabel || "Approve Quote")}</a>` : ""}
    </div>
    ${poweredHtml}
  </div>
</div>
<script>
const slides=${slidesJson};let idx=0;const dwell=slides.map(()=>0);
function esc(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function render(){
  const s=slides[idx];document.getElementById("cnt").textContent="Page "+(idx+1)+" of "+slides.length;
  document.getElementById("fill").style.width=((idx+1)/slides.length*100)+"%";
  let h="";if(s.kicker)h+='<div class="kicker">'+esc(s.kicker)+'</div>';
  if(s.heading)h+='<h1>'+esc(s.heading)+'</h1>';
  if(s.summary)h+='<p>'+esc(s.summary)+'</p>';
  if(s.imageDataUrl)h+='<img src="'+s.imageDataUrl+'" alt="Slide">';
  if(s.bullets&&s.bullets.length)h+='<ul>'+s.bullets.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul>';
  if(s.pricing&&s.pricing.length)h+=s.pricing.map(r=>'<div class="price-card"><div><strong>'+esc(r.name)+'</strong><div style="font-size:12px;opacity:.7">'+esc(r.note)+'</div></div><div class="price-val">'+esc(r.price)+'</div></div>').join('');
  document.getElementById("stage").innerHTML=h;
  document.getElementById("prev").disabled=idx===0;
  document.getElementById("next").disabled=idx===slides.length-1;
  document.getElementById("dwell").textContent="Page "+(idx+1)+": "+dwell[idx]+"s";
}
document.getElementById("prev").onclick=()=>{if(idx>0){idx--;render();}};
document.getElementById("next").onclick=()=>{if(idx<slides.length-1){idx++;render();}};
document.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"&&idx>0){idx--;render();}if(e.key==="ArrowRight"&&idx<slides.length-1){idx++;render();}});
setInterval(()=>{if(!document.hidden){dwell[idx]++;document.getElementById("dwell").textContent="Page "+(idx+1)+": "+dwell[idx]+"s";}},1000);
render();
</script>
</body>
</html>`;
}

function openProModal() {
  $("proModal").classList.add("open");
}

function closeProModal() {
  $("proModal").classList.remove("open");
}

async function handleUnlockCode() {
  const raw = ($("unlockCodeInput").value || "").trim().toUpperCase();
  if (!raw) {
    showToast("Enter your Pro unlock code first.");
    return;
  }
  const devMatch = isLocalhost() && raw === CHECKOUT_CONFIG.devUnlockCode;
  const hash = await sha256Hex(raw);
  const liveMatch = hash === CHECKOUT_CONFIG.proUnlockCodeHash;

  if (devMatch || liveMatch) {
    isPro = true;
    localStorage.setItem(PRO_KEY, "1");
    $("unlockCodeInput").value = "";
    renderProposalSwitcher();
    renderReader();
    showToast("DealPulse Pro unlocked! Unlimited proposals & unbranded exports active.");
  } else {
    showToast("Invalid unlock code. Please check your confirmation email.");
  }
}

function wireEvents() {
  // Proposal library
  $("proposalSelect").addEventListener("change", (e) => {
    activeProposalId = e.target.value;
    activeSlideIndex = 0;
    initDwellForActive();
    renderBuilderFields();
    renderReader();
  });

  $("newProposalBtn").addEventListener("click", () => {
    if (!isPro && proposals.length >= CHECKOUT_CONFIG.freeProposalLimit) {
      showToast(`Free tier includes ${CHECKOUT_CONFIG.freeProposalLimit} proposals. Upgrade to Pro for unlimited.`);
      openProModal();
      return;
    }
    const id = `prop-${Date.now()}`;
    const fresh = {
      id,
      title: `New Proposal #${proposals.length + 1}`,
      clientName: "Client Name",
      brandName: "Your Studio",
      accentColor: "#38bdf8",
      readerTheme: "dark",
      watermark: "",
      primaryCtaLabel: "Approve Quote",
      primaryCtaUrl: "",
      secondaryCtaLabel: "Ask a Question",
      secondaryCtaUrl: "mailto:support@arunomaxlabs.com",
      slides: [
        {
          id: `s-${Date.now()}-1`,
          kicker: "01 · OVERVIEW",
          heading: "Project Proposal",
          summary: "Edit this slide on the right to customize your proposal.",
          bullets: ["Key deliverable 1", "Key deliverable 2"],
          pricing: [],
          imageDataUrl: "",
          pdfBlobUrl: "",
        },
      ],
    };
    proposals.push(fresh);
    activeProposalId = id;
    activeSlideIndex = 0;
    initDwellForActive();
    saveState();
    renderProposalSwitcher();
    renderBuilderFields();
    renderReader();
    showToast("Created new proposal.");
  });

  $("deleteProposalBtn").addEventListener("click", () => {
    if (proposals.length <= 1) return;
    proposals = proposals.filter((p) => p.id !== activeProposalId);
    activeProposalId = proposals[0].id;
    activeSlideIndex = 0;
    initDwellForActive();
    saveState();
    renderProposalSwitcher();
    renderBuilderFields();
    renderReader();
    showToast("Proposal deleted.");
  });

  $("resetSampleBtn").addEventListener("click", () => {
    const sample = createSampleProposal();
    const idx = proposals.findIndex((p) => p.id === activeProposalId);
    if (idx >= 0) {
      sample.id = activeProposalId;
      proposals[idx] = sample;
    }
    activeSlideIndex = 0;
    initDwellForActive();
    saveState();
    renderProposalSwitcher();
    renderBuilderFields();
    renderReader();
    showToast("Sample proposal restored.");
  });

  // Viewport & theme
  document.querySelectorAll(".mode-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      viewportMode = btn.dataset.viewport;
      document.querySelectorAll(".mode-tab").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderReader();
    });
  });

  document.querySelectorAll(".theme-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prop = getActiveProposal();
      prop.readerTheme = btn.dataset.theme;
      document.querySelectorAll(".theme-tab").forEach((b) => b.classList.toggle("active", b === btn));
      saveState();
      renderReader();
    });
  });

  // Reader navigation
  $("prevSlideBtn").addEventListener("click", () => goToSlide(activeSlideIndex - 1));
  $("nextSlideBtn").addEventListener("click", () => goToSlide(activeSlideIndex + 1));

  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowLeft") goToSlide(activeSlideIndex - 1);
    if (e.key === "ArrowRight") goToSlide(activeSlideIndex + 1);
  });

  const stage = $("readerShell");
  stage.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].clientX;
  });
  stage.addEventListener("touchend", (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 40) {
      if (dx < 0) goToSlide(activeSlideIndex + 1);
      else goToSlide(activeSlideIndex - 1);
    }
  });

  $("resetDwellBtn").addEventListener("click", () => {
    const prop = getActiveProposal();
    prop.slides.forEach((s) => (dwellBySlideId[s.id] = 0));
    renderDwellHeatmap();
    showToast("Dwell timer reset.");
  });

  // Builder tabs
  document.querySelectorAll(".builder-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".builder-tab").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      document.querySelectorAll(".btab-pane").forEach((pane) => {
        pane.classList.toggle("hidden", pane.id !== `btab-${btn.dataset.btab}`);
      });
    });
  });

  // Brand & CTA inputs
  $("proposalTitleInput").addEventListener("input", (e) => {
    getActiveProposal().title = e.target.value;
    saveState();
    renderProposalSwitcher();
    renderReader();
  });
  $("clientNameInput").addEventListener("input", (e) => {
    getActiveProposal().clientName = e.target.value;
    saveState();
    renderReader();
  });
  $("brandNameInput").addEventListener("input", (e) => {
    getActiveProposal().brandName = e.target.value;
    saveState();
    renderReader();
  });
  $("accentColorInput").addEventListener("input", (e) => {
    getActiveProposal().accentColor = e.target.value;
    $("accentHexInput").value = e.target.value;
    saveState();
    renderReader();
  });
  $("accentHexInput").addEventListener("input", (e) => {
    const val = e.target.value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      getActiveProposal().accentColor = val;
      $("accentColorInput").value = val;
      saveState();
      renderReader();
    }
  });
  $("watermarkInput").addEventListener("input", (e) => {
    if (!isPro && e.target.value.trim()) {
      showToast("Custom viewer watermarks are a Pro feature.");
      openProModal();
    }
    getActiveProposal().watermark = e.target.value;
    saveState();
    renderReader();
  });

  $("primaryCtaLabelInput").addEventListener("input", (e) => {
    getActiveProposal().primaryCtaLabel = e.target.value;
    saveState();
    renderReader();
  });

  $("primaryCtaUrlInput").addEventListener("input", (e) => {
    const res = validateSafeUrl(e.target.value);
    const errEl = $("primaryUrlError");
    if (!res.valid) {
      errEl.textContent = res.reason;
      errEl.classList.remove("hidden");
      return;
    }
    if (res.safeUrl && isPlaceholderCtaUrl(res.safeUrl)) {
      errEl.textContent = "Replace generic https://cal.com/ with your own booking, payment, or mailto: link.";
      errEl.classList.remove("hidden");
      getActiveProposal().primaryCtaUrl = res.safeUrl;
      saveState();
      renderReader();
      return;
    }
    errEl.classList.add("hidden");
    getActiveProposal().primaryCtaUrl = res.safeUrl;
    saveState();
    renderReader();
  });

  $("secondaryCtaLabelInput").addEventListener("input", (e) => {
    getActiveProposal().secondaryCtaLabel = e.target.value;
    saveState();
    renderReader();
  });

  $("secondaryCtaUrlInput").addEventListener("input", (e) => {
    const res = validateSafeUrl(e.target.value);
    const errEl = $("secondaryUrlError");
    if (!res.valid) {
      errEl.textContent = res.reason;
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");
    getActiveProposal().secondaryCtaUrl = res.safeUrl;
    saveState();
    renderReader();
  });

  // Slide editor
  $("slideSelect").addEventListener("change", (e) => goToSlide(Number(e.target.value)));

  $("addSlideBtn").addEventListener("click", () => {
    const prop = getActiveProposal();
    const n = prop.slides.length + 1;
    const newSlide = {
      id: `s-${Date.now()}`,
      kicker: `0${n} · SECTION`,
      heading: `New Slide ${n}`,
      summary: "Add your key message here.",
      bullets: ["Point 1", "Point 2"],
      pricing: [],
      imageDataUrl: "",
      pdfBlobUrl: "",
    };
    prop.slides.push(newSlide);
    dwellBySlideId[newSlide.id] = 0;
    activeSlideIndex = prop.slides.length - 1;
    saveState();
    renderSlideEditorFields();
    renderReader();
  });

  $("moveSlideUpBtn").addEventListener("click", () => {
    const prop = getActiveProposal();
    if (activeSlideIndex <= 0) return;
    [prop.slides[activeSlideIndex - 1], prop.slides[activeSlideIndex]] = [
      prop.slides[activeSlideIndex],
      prop.slides[activeSlideIndex - 1],
    ];
    activeSlideIndex--;
    saveState();
    renderSlideEditorFields();
    renderReader();
  });

  $("moveSlideDownBtn").addEventListener("click", () => {
    const prop = getActiveProposal();
    if (activeSlideIndex >= prop.slides.length - 1) return;
    [prop.slides[activeSlideIndex + 1], prop.slides[activeSlideIndex]] = [
      prop.slides[activeSlideIndex],
      prop.slides[activeSlideIndex + 1],
    ];
    activeSlideIndex++;
    saveState();
    renderSlideEditorFields();
    renderReader();
  });

  $("deleteSlideBtn").addEventListener("click", () => {
    const prop = getActiveProposal();
    if (prop.slides.length <= 1) return;
    prop.slides.splice(activeSlideIndex, 1);
    activeSlideIndex = Math.max(0, activeSlideIndex - 1);
    saveState();
    renderSlideEditorFields();
    renderReader();
  });

  $("slideKickerInput").addEventListener("input", (e) => {
    getActiveProposal().slides[activeSlideIndex].kicker = e.target.value;
    saveState();
    renderReader();
  });
  $("slideHeadingInput").addEventListener("input", (e) => {
    getActiveProposal().slides[activeSlideIndex].heading = e.target.value;
    saveState();
    renderSlideEditorFields();
    renderReader();
  });
  $("slideSummaryInput").addEventListener("input", (e) => {
    getActiveProposal().slides[activeSlideIndex].summary = e.target.value;
    saveState();
    renderReader();
  });
  $("slideBulletsInput").addEventListener("input", (e) => {
    getActiveProposal().slides[activeSlideIndex].bullets = e.target.value
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    saveState();
    renderReader();
  });
  $("slidePricingInput").addEventListener("input", (e) => {
    const rows = e.target.value
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [name = "", price = "", note = ""] = line.split("|").map((x) => x.trim());
        return { name, price, note };
      })
      .filter((r) => r.name || r.price);
    getActiveProposal().slides[activeSlideIndex].pricing = rows;
    saveState();
    renderReader();
  });

  // Image import
  const handleImageFiles = async (files) => {
    const prop = getActiveProposal();
    let added = 0;
    for (const file of Array.from(files || [])) {
      if (!file.type.startsWith("image/")) continue;
      const dataUrl = await compressImageToDataUrl(file);
      const slide = {
        id: `s-img-${Date.now()}-${added}`,
        kicker: `SLIDE · IMAGE`,
        heading: file.name.replace(/\.[^.]+$/, ""),
        summary: "",
        bullets: [],
        pricing: [],
        imageDataUrl: dataUrl,
        pdfBlobUrl: "",
      };
      prop.slides.push(slide);
      dwellBySlideId[slide.id] = 0;
      added++;
    }
    if (added > 0) {
      activeSlideIndex = prop.slides.length - 1;
      saveState();
      renderSlideEditorFields();
      renderReader();
      showToast(`Added ${added} compressed image slide${added > 1 ? "s" : ""}.`);
    }
  };

  $("pickImagesBtn").addEventListener("click", () => $("slideImagesInput").click());
  $("slideImagesInput").addEventListener("change", (e) => {
    handleImageFiles(e.target.files);
    e.target.value = "";
  });

  const dz = $("imageDropzone");
  dz.addEventListener("dragover", (e) => {
    e.preventDefault();
    dz.classList.add("drag-over");
  });
  dz.addEventListener("dragleave", () => dz.classList.remove("drag-over"));
  dz.addEventListener("drop", (e) => {
    e.preventDefault();
    dz.classList.remove("drag-over");
    handleImageFiles(e.dataTransfer.files);
  });

  // PDF import
  $("pickPdfBtn").addEventListener("click", () => $("pdfFileInput").click());
  $("pdfFileInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    const prop = getActiveProposal();
    const pdfSlide = {
      id: `s-pdf-${Date.now()}`,
      kicker: "PDF ATTACHMENT",
      heading: file.name,
      summary: "Local PDF preview attached with your sticky Deal Action Bar.",
      bullets: [],
      pricing: [],
      imageDataUrl: "",
      pdfBlobUrl: blobUrl,
    };
    prop.slides.push(pdfSlide);
    dwellBySlideId[pdfSlide.id] = 0;
    activeSlideIndex = prop.slides.length - 1;
    $("pdfFileNameLabel").textContent = `Attached: ${file.name}`;
    $("removePdfBtn").classList.remove("hidden");
    renderSlideEditorFields();
    renderReader();
    showToast("Local PDF attached to reader.");
    e.target.value = "";
  });

  $("removePdfBtn").addEventListener("click", () => {
    const prop = getActiveProposal();
    prop.slides = prop.slides.filter((s) => !s.pdfBlobUrl);
    if (prop.slides.length === 0) prop.slides = createSampleProposal().slides;
    activeSlideIndex = 0;
    $("pdfFileNameLabel").textContent = "";
    $("removePdfBtn").classList.add("hidden");
    renderSlideEditorFields();
    renderReader();
    showToast("PDF slide removed.");
  });

  // Export Standalone HTML
  $("exportHtmlBtn").addEventListener("click", () => {
    const prop = getActiveProposal();
    const primaryCheck = validateSafeUrl(prop.primaryCtaUrl);
    if (!primaryCheck.valid || isPlaceholderCtaUrl(primaryCheck.safeUrl)) {
      const errEl = $("primaryUrlError");
      errEl.textContent = !primaryCheck.valid
        ? primaryCheck.reason
        : "Add your own Primary CTA URL (e.g. https://cal.com/your-link or mailto:) before exporting.";
      errEl.classList.remove("hidden");
      const brandTab = document.querySelector('.builder-tab[data-btab="brand"]');
      if (brandTab) brandTab.click();
      $("primaryCtaUrlInput").focus();
      showToast("Set a valid Primary CTA URL before exporting.");
      return;
    }
    const html = buildStandaloneHtml(prop);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (prop.title || "dealpulse-proposal")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug || "dealpulse-proposal"}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(isPro ? "Unbranded standalone HTML exported!" : "Standalone HTML exported!");
  });

  // Pro modal
  $("openProBtn").addEventListener("click", openProModal);
  $("upsellOpenBtn").addEventListener("click", openProModal);
  $("closeModalBtn").addEventListener("click", closeProModal);
  $("proModal").addEventListener("click", (e) => {
    if (e.target === $("proModal")) closeProModal();
  });

  $("checkoutPassBtn").addEventListener("click", () => {
    window.open(CHECKOUT_CONFIG.plans.ninetyDayPass.paymentLink, "_blank", "noopener,noreferrer");
  });
  $("checkoutCloserBtn").addEventListener("click", () => {
    window.open(CHECKOUT_CONFIG.plans.closerPro.paymentLink, "_blank", "noopener,noreferrer");
  });
  $("applyUnlockBtn").addEventListener("click", handleUnlockCode);
}

// Init
loadState();
wireEvents();
renderCrossLink();
renderProposalSwitcher();
renderBuilderFields();
renderReader();
startDwellTimer();
