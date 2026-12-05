// StepMorph Export Engine:
// 1. Free 1-Click Markdown SOP Export
// 2. Permanent Canvas Pixelation/Blur Burn-In for Privacy Redaction Boxes
// 3. Self-Contained Offline Interactive HTML Click-Demo + SOP Toggle (zero CDN)

export function slugifyFilename(name) {
  return (
    String(name || "stepmorph-guide")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "stepmorph-guide"
  );
}

export function buildMarkdownSop(guide) {
  const steps = guide.steps || [];
  const lines = [
    `# ${guide.title || "Untitled Step-by-Step Guide"}`,
    "",
  ];

  if (guide.subtitle && guide.subtitle.trim()) {
    lines.push(`> ${guide.subtitle.trim()}`);
    lines.push("");
  }

  lines.push(`**Total Steps:** ${steps.length}  `);
  lines.push(`**Format:** Step-by-step SOP (exported from StepMorph)`);
  lines.push("");
  lines.push("---");
  lines.push("");

  if (steps.length === 0) {
    lines.push("_No steps added yet._");
  } else {
    steps.forEach((step, idx) => {
      const n = idx + 1;
      lines.push(`## Step ${n}: ${step.title || `Step ${n}`}`);
      lines.push("");
      if (step.description && step.description.trim()) {
        lines.push(step.description.trim());
        lines.push("");
      }
      if (step.hotspot) {
        lines.push(
          `- **Click Target:** \`(${Number(step.hotspot.xPct).toFixed(1)}%, ${Number(
            step.hotspot.yPct
          ).toFixed(1)}%)\` on Step ${n} screenshot`
        );
      }
      if (step.blurs && step.blurs.length > 0) {
        lines.push(
          `- **Privacy Redactions:** ${step.blurs.length} sensitive region${
            step.blurs.length === 1 ? "" : "s"
          } masked`
        );
      }
      lines.push(`- **Screenshot:** \`step-${n}-${slugifyFilename(step.title || `step-${n}`)}.webp\``);
      lines.push("");
    });
  }

  return lines.join("\n");
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode step image for export."));
    img.src = src;
  });
}

// Permanently burns Privacy Blur / Redaction boxes directly into the Canvas pixel buffer
// using irreversible downscale/upscale mosaic pixelation + frosted veil so underlying pixels are destroyed.
export async function renderStepWithBurnedBlurs(step) {
  const blurs = step.blurs || [];
  if (blurs.length === 0) {
    return step.imageDataUrl;
  }

  const img = await loadImage(step.imageDataUrl);
  const w = img.naturalWidth || step.width || 1280;
  const h = img.naturalHeight || step.height || 760;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);

  blurs.forEach((box) => {
    const bx = Math.max(0, Math.round((box.xPct / 100) * w));
    const by = Math.max(0, Math.round((box.yPct / 100) * h));
    const bw = Math.max(8, Math.round((box.wPct / 100) * w));
    const bh = Math.max(8, Math.round((box.hPct / 100) * h));

    // Step 1: Irreversible coarse mosaic downscale -> upscale
    const blockSize = Math.max(12, Math.round(Math.min(bw, bh) * 0.28));
    const tinyW = Math.max(2, Math.round(bw / blockSize));
    const tinyH = Math.max(2, Math.round(bh / blockSize));

    const tiny = document.createElement("canvas");
    tiny.width = tinyW;
    tiny.height = tinyH;
    const tCtx = tiny.getContext("2d");
    tCtx.drawImage(canvas, bx, by, bw, bh, 0, 0, tinyW, tinyH);

    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, by, bw, bh);
    ctx.clip();

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiny, 0, 0, tinyW, tinyH, bx, by, bw, bh);
    ctx.imageSmoothingEnabled = true;

    // Step 2: Frosted security veil + subtle border so redaction is visibly unmistakable
    ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.72)";
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 1, by + 1, Math.max(1, bw - 2), Math.max(1, bh - 2));

    // Clean redacted label if box is large enough
    if (bw >= 90 && bh >= 22) {
      ctx.fillStyle = "rgba(253, 230, 138, 0.9)";
      ctx.font = "700 11px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("REDACTED", bx + bw / 2, by + bh / 2);
    }
    ctx.restore();
  });

  let out = canvas.toDataURL("image/webp", 0.86);
  if (!out.startsWith("data:image/webp")) {
    out = canvas.toDataURL("image/jpeg", 0.85);
  }
  return out;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function buildStandaloneInteractiveHtml(guide, { isPro = false } = {}) {
  const preparedSteps = [];
  for (let i = 0; i < (guide.steps || []).length; i += 1) {
    const s = guide.steps[i];
    // On Pro: permanently burn Privacy Blur boxes into pixel buffer;
    // On Free: keep base image and render visible CSS blur/redaction boxes on top.
    const exportedImage = isPro ? await renderStepWithBurnedBlurs(s) : s.imageDataUrl;
    preparedSteps.push({
      number: i + 1,
      title: s.title || `Step ${i + 1}`,
      description: s.description || "",
      imageDataUrl: exportedImage,
      hotspot: s.hotspot
        ? { xPct: Number(s.hotspot.xPct) || 50, yPct: Number(s.hotspot.yPct) || 50 }
        : null,
      blurs: isPro
        ? []
        : (s.blurs || []).map((b) => ({
            xPct: Number(b.xPct) || 0,
            yPct: Number(b.yPct) || 0,
            wPct: Number(b.wPct) || 10,
            hPct: Number(b.hPct) || 5,
          })),
    });
  }

  const payload = {
    title: guide.title || "Step-by-Step Guide",
    subtitle: guide.subtitle || "",
    exportedAt: new Date().toISOString(),
    steps: preparedSteps,
  };

  const serialized = JSON.stringify(payload).replace(/<\//g, "<\\/");
  const safeTitle = escapeHtml(payload.title);
  const safeSubtitle = escapeHtml(payload.subtitle);
  const footerBadge = isPro
    ? ""
    : `<div class="foot">Made with <a href="https://arunomax.github.io/stepmorph/" target="_blank" rel="noopener noreferrer">StepMorph</a> · Offline interactive guide</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${safeTitle}</title>
<style>
  :root{--bg:#0b111e;--surface:#121b2e;--surface2:#18253d;--border:#263859;--text:#eef2ff;--muted:#98a7c7;--accent:#38bdf8;--good:#22c55e;--gold:#f59e0b;}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--text);line-height:1.5}
  a{color:var(--accent);text-decoration:none}
  .wrap{max-width:1040px;margin:0 auto;padding:18px 16px 40px}
  .head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px 18px;margin-bottom:18px}
  .head h1{margin:0;font-size:1.25rem}
  .head p{margin:4px 0 0;color:var(--muted);font-size:0.86rem}
  .tabs{display:flex;gap:6px;background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:4px}
  .tab{border:0;background:transparent;color:var(--muted);padding:7px 13px;border-radius:7px;font-size:0.84rem;font-weight:700;cursor:pointer}
  .tab.active{background:var(--accent);color:#031524}
  .btn{border:1px solid var(--border);background:var(--surface2);color:var(--text);border-radius:8px;padding:8px 13px;font-size:0.84rem;font-weight:600;cursor:pointer}
  .btn-primary{background:var(--accent);color:#031524;border-color:var(--accent)}
  .demo-shell{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px}
  .progress-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;font-size:0.84rem;color:var(--muted)}
  .bar-track{height:6px;background:var(--bg);border-radius:999px;overflow:hidden;margin-bottom:14px}
  .bar-fill{height:100%;background:linear-gradient(90deg,#38bdf8,#6366f1);transition:width .25s ease}
  .step-banner{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
  .step-banner h2{margin:0;font-size:1.08rem}
  .step-banner p{margin:3px 0 0;color:var(--muted);font-size:0.88rem}
  .stage{position:relative;border-radius:10px;overflow:hidden;border:1px solid var(--border);background:#070c17}
  .stage img{display:block;width:100%;height:auto}
  .blur-box{position:absolute;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);background:rgba(15,23,42,0.72);border:1.5px solid rgba(245,158,11,0.7);border-radius:4px;display:grid;place-items:center;color:#fde68a;font-size:0.65rem;font-weight:800;letter-spacing:.08em;pointer-events:none}
  .hotspot{position:absolute;transform:translate(-50%,-50%);width:36px;height:36px;border-radius:50%;border:3px solid #fff;background:#38bdf8;color:#031524;font-weight:800;font-size:0.88rem;display:grid;place-items:center;cursor:pointer;box-shadow:0 0 0 0 rgba(56,189,248,0.75);animation:pulse 1.8s infinite;z-index:5}
  @keyframes pulse{0%{box-shadow:0 0 0 0 rgba(56,189,248,0.78)}70%{box-shadow:0 0 0 18px rgba(56,189,248,0)}100%{box-shadow:0 0 0 0 rgba(56,189,248,0)}}
  .nav-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px}
  .done-box{margin-top:12px;padding:12px 14px;border-radius:10px;background:rgba(34,197,94,0.14);border:1px solid rgba(34,197,94,0.45);color:#bbf7d0;display:flex;justify-content:space-between;align-items:center;gap:10px}
  .sop-list{display:flex;flex-direction:column;gap:18px}
  .sop-card{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px}
  .sop-head{display:flex;align-items:center;gap:10px;margin-bottom:8px}
  .num{width:28px;height:28px;border-radius:50%;background:var(--accent);color:#031524;font-weight:800;display:grid;place-items:center;font-size:0.84rem;flex-shrink:0}
  .sop-head h3{margin:0;font-size:1.02rem}
  .sop-desc{margin:0 0 12px;color:var(--muted);font-size:0.88rem}
  .foot{margin-top:26px;text-align:center;font-size:0.78rem;color:var(--muted)}
  .hidden{display:none!important}
  @media print{body{background:#fff;color:#0f172a}.tabs,.nav-row,.done-box,.foot{display:none!important}.sop-card{break-inside:avoid;background:#fff;border:1px solid #cbd5e1}.sop-desc{color:#334155}}
</style>
</head>
<body>
<div class="wrap">
  <header class="head">
    <div>
      <h1>${safeTitle}</h1>
      ${safeSubtitle ? `<p>${safeSubtitle}</p>` : ""}
    </div>
    <div class="tabs" role="tablist">
      <button type="button" id="btnDemo" class="tab active">Interactive Click-Demo</button>
      <button type="button" id="btnSop" class="tab">Skimmable SOP View</button>
    </div>
  </header>

  <section id="demoView" class="demo-shell">
    <div class="progress-row">
      <strong id="stepCounter">Step 1</strong>
      <span id="demoHint">Click the pulsing blue hotspot on the screen to advance</span>
    </div>
    <div class="bar-track"><div id="barFill" class="bar-fill"></div></div>
    <div class="step-banner">
      <div>
        <h2 id="demoTitle"></h2>
        <p id="demoDesc"></p>
      </div>
    </div>
    <div class="stage" id="demoStage">
      <img id="demoImg" alt="Walkthrough step screenshot">
      <div id="demoOverlay"></div>
    </div>
    <div id="doneBanner" class="done-box hidden">
      <span>✓ Walkthrough complete! You finished all steps.</span>
      <button type="button" id="restartBtn" class="btn btn-primary">Restart Demo</button>
    </div>
    <div class="nav-row">
      <button type="button" id="prevBtn" class="btn">&larr; Previous</button>
      <button type="button" id="nextBtn" class="btn btn-primary">Next Step &rarr;</button>
    </div>
  </section>

  <section id="sopView" class="sop-list hidden"></section>
  ${footerBadge}
</div>

<script id="guide-data" type="application/json">${serialized}</script>
<script>
(function(){
  const guide = JSON.parse(document.getElementById("guide-data").textContent);
  let mode = "demo";
  let idx = 0;
  let completed = false;

  function renderOverlays(container, step, clickable) {
    container.replaceChildren();
    (step.blurs || []).forEach(b => {
      const el = document.createElement("div");
      el.className = "blur-box";
      el.style.left = b.xPct + "%";
      el.style.top = b.yPct + "%";
      el.style.width = b.wPct + "%";
      el.style.height = b.hPct + "%";
      el.textContent = "REDACTED";
      container.appendChild(el);
    });
    if (step.hotspot) {
      const hs = document.createElement("button");
      hs.type = "button";
      hs.className = "hotspot";
      hs.style.left = step.hotspot.xPct + "%";
      hs.style.top = step.hotspot.yPct + "%";
      hs.textContent = String(step.number);
      hs.title = clickable ? "Click to advance to next step" : "Step " + step.number + " click target";
      if (clickable) {
        hs.addEventListener("click", () => {
          if (idx < guide.steps.length - 1) {
            idx += 1;
            completed = false;
          } else {
            completed = true;
          }
          renderDemo();
        });
      }
      container.appendChild(hs);
    }
  }

  function renderDemo() {
    if (!guide.steps.length) return;
    const step = guide.steps[idx];
    document.getElementById("stepCounter").textContent = "Step " + (idx + 1) + " of " + guide.steps.length;
    document.getElementById("barFill").style.width = (((idx + 1) / guide.steps.length) * 100) + "%";
    document.getElementById("demoTitle").textContent = step.number + ". " + step.title;
    document.getElementById("demoDesc").textContent = step.description;
    document.getElementById("demoImg").src = step.imageDataUrl;
    renderOverlays(document.getElementById("demoOverlay"), step, true);
    document.getElementById("prevBtn").disabled = idx === 0;
    document.getElementById("nextBtn").textContent = idx === guide.steps.length - 1 ? "Finish ✓" : "Next Step →";
    document.getElementById("doneBanner").classList.toggle("hidden", !completed);
  }

  function renderSop() {
    const list = document.getElementById("sopView");
    list.replaceChildren();
    guide.steps.forEach(step => {
      const card = document.createElement("article");
      card.className = "sop-card";
      const head = document.createElement("div");
      head.className = "sop-head";
      const num = document.createElement("span");
      num.className = "num";
      num.textContent = String(step.number);
      const h3 = document.createElement("h3");
      h3.textContent = step.title;
      head.append(num, h3);
      const desc = document.createElement("p");
      desc.className = "sop-desc";
      desc.textContent = step.description;
      const stage = document.createElement("div");
      stage.className = "stage";
      const img = document.createElement("img");
      img.src = step.imageDataUrl;
      img.alt = step.title;
      const ov = document.createElement("div");
      renderOverlays(ov, step, false);
      stage.append(img, ov);
      card.append(head, desc, stage);
      list.appendChild(card);
    });
  }

  function setMode(next) {
    mode = next;
    document.getElementById("btnDemo").classList.toggle("active", mode === "demo");
    document.getElementById("btnSop").classList.toggle("active", mode === "sop");
    document.getElementById("demoView").classList.toggle("hidden", mode !== "demo");
    document.getElementById("sopView").classList.toggle("hidden", mode !== "sop");
  }

  document.getElementById("btnDemo").addEventListener("click", () => setMode("demo"));
  document.getElementById("btnSop").addEventListener("click", () => setMode("sop"));
  document.getElementById("prevBtn").addEventListener("click", () => { if (idx > 0) { idx -= 1; completed = false; renderDemo(); } });
  document.getElementById("nextBtn").addEventListener("click", () => {
    if (idx < guide.steps.length - 1) { idx += 1; completed = false; } else { completed = true; }
    renderDemo();
  });
  document.getElementById("restartBtn").addEventListener("click", () => { idx = 0; completed = false; renderDemo(); });

  renderDemo();
  renderSop();
})();
</script>
</body>
</html>`;
}
