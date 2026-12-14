const SAFE_IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidImageDataUrl(value) {
  return typeof value === "string" && SAFE_IMAGE_DATA_URL.test(value);
}

export function serializeEmbeddedJson(value) {
  const json = JSON.stringify(value);
  if (json === undefined) return "null";
  return json
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function validateExportUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === "https:" || protocol === "http:" || protocol === "mailto:") {
      return trimmed;
    }
  } catch {
    return "";
  }
  return "";
}

function isPlaceholderCtaUrl(raw) {
  return /^https?:\/\/(www\.)?cal\.com\/?$/i.test(String(raw || "").trim());
}

function cleanText(value) {
  return String(value ?? "");
}

function cleanSlides(slides) {
  return (Array.isArray(slides) ? slides : []).map((slide) => ({
    kicker: cleanText(slide && slide.kicker),
    heading: cleanText(slide && slide.heading),
    summary: cleanText(slide && slide.summary),
    bullets: Array.isArray(slide && slide.bullets) ? slide.bullets.map(cleanText) : [],
    pricing: Array.isArray(slide && slide.pricing)
      ? slide.pricing.map((row) => ({
          name: cleanText(row && row.name),
          price: cleanText(row && row.price),
          note: cleanText(row && row.note),
        }))
      : [],
    imageDataUrl: isValidImageDataUrl(slide && slide.imageDataUrl) ? slide.imageDataUrl : "",
  }));
}

export function buildStandaloneHtml(prop, options = {}) {
  const isPro = options.isPro === true;
  const source = prop && typeof prop === "object" ? prop : {};
  const primaryUrl = validateExportUrl(source.primaryCtaUrl);
  const secondaryUrl = validateExportUrl(source.secondaryCtaUrl);
  const isLight = source.readerTheme === "light";
  const accent = /^#[0-9a-fA-F]{6}$/.test(source.accentColor || "")
    ? source.accentColor
    : "#38bdf8";
  const payload = {
    title: cleanText(source.title),
    clientName: cleanText(source.clientName),
    brandName: cleanText(source.brandName),
    primaryCtaLabel: cleanText(source.primaryCtaLabel),
    primaryCtaUrl: isPlaceholderCtaUrl(primaryUrl) ? "" : primaryUrl,
    secondaryCtaLabel: cleanText(source.secondaryCtaLabel),
    secondaryCtaUrl: secondaryUrl,
    slides: cleanSlides(source.slides),
  };
  const dataJson = serializeEmbeddedJson(payload);
  const watermarkHtml = isPro && cleanText(source.watermark).trim()
    ? `<div class="wm">${escapeHtml(cleanText(source.watermark).trim())}</div>`
    : "";
  const poweredHtml = isPro
    ? ""
    : `<div class="powered">Delivered via DealPulse · arunomaxlabs.com/dealpulse</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(payload.title || "Proposal")} — ${escapeHtml(payload.brandName || "DealPulse")}</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:${isLight ? "#f1f5f9" : "#0b111e"};color:${isLight ? "#0f172a" : "#f1f5f9"};padding:16px;overflow-wrap:anywhere}
.shell{max-width:680px;margin:0 auto;background:${isLight ? "#ffffff" : "#0e1627"};border:1px solid rgba(148,163,184,.25);border-radius:16px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.25)}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;font-size:13px;border-bottom:1px solid rgba(148,163,184,.18)}
.dot{display:inline-block;width:9px;height:9px;border-radius:99px;background:${accent};margin-right:7px}
.bar{height:4px;background:rgba(148,163,184,.2)}.fill{height:100%;background:${accent};transition:width .2s}
.wm{font-size:11px;letter-spacing:.08em;text-transform:uppercase;text-align:center;padding:4px;background:rgba(245,158,11,.14);color:#f59e0b;font-weight:700}
.stage{padding:26px 22px;min-height:360px}
.kicker{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${accent};margin-bottom:8px}
h1{margin:0 0 10px;font-size:24px;line-height:1.2}
p{margin:0 0 14px;line-height:1.5}.summary{opacity:.82}
ul{padding-left:18px;display:grid;gap:8px;margin:0 0 14px}
.price-card{border:1px solid rgba(148,163,184,.25);border-left:4px solid ${accent};border-radius:10px;padding:10px 12px;margin-bottom:9px;display:flex;justify-content:space-between;gap:10px;align-items:center;width:100%;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.price-card:hover,.price-card.selected{background:rgba(148,163,184,.1);border-color:${accent}}
.price-note{display:block;font-size:12px;opacity:.7;margin-top:3px}
.price-val{font-weight:800;color:${accent};white-space:nowrap}
img{width:100%;height:auto;border-radius:10px;display:block;margin:10px 0}
.nav{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 16px;border-top:1px solid rgba(148,163,184,.18)}
.btn{border:1px solid rgba(148,163,184,.35);background:transparent;color:inherit;padding:9px 12px;border-radius:8px;font:inherit;font-weight:600;cursor:pointer}
.btn-p{background:${accent};color:#031524;border-color:${accent}}
.btn:disabled{opacity:.45;cursor:not-allowed}
.cta{padding:14px 16px;border-top:1px solid rgba(148,163,184,.22);background:${isLight ? "#f8fafc" : "#111b30"};display:flex;flex-direction:column;gap:10px}
.cta-row{display:flex;gap:8px;flex-wrap:wrap}
.cta a{text-decoration:none;text-align:center;padding:10px 14px;border-radius:9px;font-weight:700;font-size:14px}
.cta-main{flex:1;background:${accent};color:#031524}
.cta-sec{border:1px solid rgba(148,163,184,.35);color:inherit}
.deal-meta{display:flex;justify-content:space-between;gap:12px;font-size:13px;flex-wrap:wrap}.deal-meta span{opacity:.7}
.dwell{font-size:11px;opacity:.65;text-align:center;font-family:ui-monospace,monospace}
.powered{font-size:11px;opacity:.55;text-align:center}
.decision{padding:18px 16px;border-top:1px solid rgba(148,163,184,.22);background:${isLight ? "#eef2f7" : "#0b1425"}}
.decision h2{font-size:18px;line-height:1.25;margin:0 0 8px}.decision .help{font-size:13px;opacity:.75}
.selection{padding:10px 12px;margin:12px 0;border:1px solid rgba(148,163,184,.3);border-radius:8px;font-size:13px}
.field{display:grid;gap:5px;margin-bottom:12px}.field label{font-size:12px;font-weight:700}
input,textarea{width:100%;max-width:100%;border:1px solid rgba(148,163,184,.4);border-radius:8px;padding:10px;background:${isLight ? "#ffffff" : "#0e1627"};color:inherit;font:inherit;font-size:14px}
textarea{resize:vertical}.summary-output{margin-top:12px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;line-height:1.5}
.status{font-size:12px;min-height:18px;margin:8px 0 0;color:${accent}}
.local-note{font-size:11px;opacity:.65;margin:10px 0 0}.hidden{display:none!important}
@media(max-width:480px){body{padding:8px}.stage{padding:22px 16px;min-height:320px}.price-card{align-items:flex-start;flex-direction:column}.price-val{white-space:normal}.nav{padding:10px}.top,.deal-meta{align-items:flex-start;flex-direction:column}.cta-row,.cta a{width:100%}}
</style>
</head>
<body>
<main class="shell">
  <div class="top"><strong><span class="dot"></span><span id="brand"></span></strong><span id="cnt"></span></div>
  <div class="bar"><div id="fill" class="fill"></div></div>
  ${watermarkHtml}
  <div id="stage" class="stage"></div>
  <div class="nav">
    <button type="button" class="btn" id="prev">&larr; Prev</button>
    <span id="dwell" class="dwell"></span>
    <button type="button" class="btn btn-p" id="next">Next &rarr;</button>
  </div>
  <section class="decision" aria-labelledby="decisionTitle">
    <h2 id="decisionTitle">Client Decision &amp; Approval Summary</h2>
    <p id="choiceHelp" class="help"></p>
    <div id="selection" class="selection" aria-live="polite"></div>
    <div class="field"><label for="clientName">Your Name (optional)</label><input id="clientName" type="text" autocomplete="off"></div>
    <div class="field"><label for="approvalNote">Approval Note / Questions (optional)</label><textarea id="approvalNote" rows="4"></textarea></div>
    <button type="button" id="copySummary" class="btn btn-p">Copy Approval Summary</button>
    <p id="copyStatus" class="status" role="status" aria-live="polite"></p>
    <textarea id="summaryOutput" class="summary-output" rows="9" readonly aria-label="Copyable approval summary" placeholder="Your approval summary will appear here."></textarea>
    <p class="local-note">100% offline. Your decision, note and dwell times stay in this file and are not sent anywhere.</p>
  </section>
  <div class="cta">
    <div class="deal-meta"><strong id="dealTitle"></strong><span id="dealClient"></span></div>
    <div class="cta-row">
      <a id="secondaryCta" class="cta-sec hidden" target="_blank" rel="noopener noreferrer"></a>
      <a id="primaryCta" class="cta-main hidden" target="_blank" rel="noopener noreferrer"></a>
    </div>
    ${poweredHtml}
  </div>
</main>
<script>
const data=${dataJson};
const slides=Array.isArray(data.slides)?data.slides:[];
let idx=0;
let selected=null;
const dwell=slides.map(()=>0);
const hasPricing=slides.some(s=>Array.isArray(s.pricing)&&s.pricing.length>0);
const byId=id=>document.getElementById(id);
function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=String(text);return el;}
function formatDuration(sec){const n=Math.max(0,Math.floor(sec));if(n<60)return n+"s";return Math.floor(n/60)+"m "+(n%60)+"s";}
function updateSelection(){
  if(!hasPricing){byId("selection").textContent="No pricing option required.";return;}
  if(!selected){byId("selection").textContent="No pricing option selected.";return;}
  const row=slides[selected.slideIndex].pricing[selected.rowIndex];
  byId("selection").textContent="Selected: "+row.name+" — "+row.price+" (Page "+(selected.slideIndex+1)+")";
}
function configureLink(id,label,url,fallback){const link=byId(id);if(!url){return;}link.textContent=label||fallback;link.href=url;link.classList.remove("hidden");}
function render(){
  if(!slides.length){byId("cnt").textContent="No slides";byId("stage").replaceChildren(node("p","summary","This proposal has no slides."));byId("prev").disabled=true;byId("next").disabled=true;return;}
  const s=slides[idx];
  byId("cnt").textContent="Page "+(idx+1)+" of "+slides.length;
  byId("fill").style.width=((idx+1)/slides.length*100)+"%";
  const stage=byId("stage");
  stage.replaceChildren();
  if(s.kicker)stage.appendChild(node("div","kicker",s.kicker));
  if(s.heading)stage.appendChild(node("h1","",s.heading));
  if(s.summary)stage.appendChild(node("p","summary",s.summary));
  if(/^data:image\\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s.imageDataUrl||"")){
    const img=document.createElement("img");img.src=s.imageDataUrl;img.alt=s.heading||"Proposal slide image";stage.appendChild(img);
  }
  if(Array.isArray(s.bullets)&&s.bullets.length){const list=node("ul");s.bullets.forEach(b=>{if(String(b).trim())list.appendChild(node("li","",b));});stage.appendChild(list);}
  if(Array.isArray(s.pricing)&&s.pricing.length){
    s.pricing.forEach((row,rowIndex)=>{
      const active=selected&&selected.slideIndex===idx&&selected.rowIndex===rowIndex;
      const card=node("button","price-card"+(active?" selected":""));card.type="button";card.setAttribute("aria-pressed",String(Boolean(active)));card.setAttribute("aria-label","Select "+row.name+", "+row.price);
      const detail=node("div");detail.appendChild(node("strong","",row.name));if(row.note)detail.appendChild(node("span","price-note",row.note));
      card.appendChild(detail);card.appendChild(node("span","price-val",row.price));
      card.addEventListener("click",()=>{selected={slideIndex:idx,rowIndex};updateSelection();render();});
      stage.appendChild(card);
    });
  }
  byId("prev").disabled=idx===0;
  byId("next").disabled=idx===slides.length-1;
  byId("dwell").textContent="Page "+(idx+1)+": "+formatDuration(dwell[idx]);
}
function buildSummary(){
  const lines=["Client Decision & Approval Summary","Proposal: "+(data.title||"Untitled Proposal")];
  if(hasPricing){
    if(selected){const row=slides[selected.slideIndex].pricing[selected.rowIndex];lines.push("Selected pricing option: "+row.name+" — "+row.price+" (Page "+(selected.slideIndex+1)+")");if(row.note)lines.push("Option note: "+row.note);}
    else lines.push("Selected pricing option: None");
  }
  lines.push("Client name: "+(byId("clientName").value.trim()||"Not provided"));
  lines.push("Approval note / questions: "+(byId("approvalNote").value.trim()||"None"));
  lines.push("","Per-slide dwell:");
  slides.forEach((s,i)=>lines.push("Page "+(i+1)+" — "+(s.heading||"Untitled")+": "+formatDuration(dwell[i])));
  return lines.join("\\n");
}
async function copySummary(){
  const output=byId("summaryOutput");output.value=buildSummary();let copied=false;
  try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(output.value);copied=true;}}catch{}
  if(!copied){output.focus();output.select();try{copied=Boolean(document.execCommand&&document.execCommand("copy"));}catch{}}
  byId("copyStatus").textContent=copied?"Approval summary copied.":"Summary ready below. Select and copy it manually.";
}
byId("brand").textContent=data.brandName||"Proposal";
byId("dealTitle").textContent=data.title||"";
byId("dealClient").textContent=data.clientName?"Prepared for "+data.clientName:"";
byId("choiceHelp").textContent=hasPricing?"Click a pricing option on any slide, add your details, then copy your decision.":"Add your details and copy an approval summary. This proposal has no pricing rows.";
configureLink("secondaryCta",data.secondaryCtaLabel,data.secondaryCtaUrl,"Ask a Question");
configureLink("primaryCta",data.primaryCtaLabel,data.primaryCtaUrl,"Approve Quote");
byId("prev").addEventListener("click",()=>{if(idx>0){idx--;render();}});
byId("next").addEventListener("click",()=>{if(idx<slides.length-1){idx++;render();}});
byId("copySummary").addEventListener("click",copySummary);
document.addEventListener("keydown",event=>{const tag=event.target&&event.target.tagName;if(tag==="INPUT"||tag==="TEXTAREA")return;if(event.key==="ArrowLeft"&&idx>0){idx--;render();}if(event.key==="ArrowRight"&&idx<slides.length-1){idx++;render();}});
setInterval(()=>{if(!document.hidden&&slides.length){dwell[idx]++;byId("dwell").textContent="Page "+(idx+1)+": "+formatDuration(dwell[idx]);}},1000);
updateSelection();
render();
</script>
</body>
</html>`;
}
