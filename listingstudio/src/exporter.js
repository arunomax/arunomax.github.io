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

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanText(value) {
  return String(value ?? "");
}

export function createAuditReportData(input, audit, { exportedAt = new Date().toISOString() } = {}) {
  const source = input && typeof input === "object" ? input : {};
  const result = audit && typeof audit === "object" ? audit : {};
  const rule = result.rule && typeof result.rule === "object" ? result.rule : {};
  const checks = (Array.isArray(result.checks) ? result.checks : []).map((check) => ({
    status: ["pass", "warn", "fail"].includes(check && check.status) ? check.status : "warn",
    label: cleanText(check && check.label),
  }));
  const counts = { pass: 0, warn: 0, fail: 0 };
  checks.forEach((check) => { counts[check.status] += 1; });
  const score = Number.isFinite(result.score) ? Math.max(0, Math.min(100, Math.round(result.score))) : 0;
  const platformName = cleanText(rule.name || "Marketplace");
  return {
    exportedAt: cleanText(exportedAt),
    platformId: cleanText(rule.id || source.platform || "marketplace"),
    platformName,
    score,
    headline: `${platformName} Listing Score: ${score}/100`,
    title: cleanText(source.title),
    priceDisplay: cleanText(source.priceDisplay) || "Not provided",
    descriptionPreview: cleanText(source.description).trim().slice(0, 155),
    domainLabel: cleanText(rule.domainLabel || "marketplace.example › listing"),
    desktopPreview: cleanText(result.desktopPreview),
    mobilePreview: cleanText(result.mobilePreview),
    descWords: Number.isFinite(result.descWords) ? result.descWords : 0,
    bulletCount: Number.isFinite(result.bulletCount) ? result.bulletCount : 0,
    tags: (Array.isArray(result.trimmedTags) ? result.trimmedTags : []).map((tag) => ({
      text: cleanText(tag),
      length: cleanText(tag).length,
      over: cleanText(tag).length > (Number(rule.tagMaxChars) || Infinity),
    })),
    checks,
    counts,
  };
}

export function buildCleanSummary(data) {
  const lines = [
    "ListingStudio Clean Audit Summary",
    "Platform: " + data.platformName,
    "Listing Score: " + data.score + "/100",
    "Title: " + (data.title || "Not provided"),
    "Display price: " + data.priceDisplay,
    "",
    "Desktop SERP snippet",
    data.domainLabel,
    data.desktopPreview || "Add a product title",
    data.descriptionPreview || "Add product copy to preview your search snippet.",
    "",
    "Mobile feed card",
    data.mobilePreview || "Mobile title preview",
    data.priceDisplay + " · " + data.platformName,
    "",
    "Validated tags (" + data.tags.length + ")",
  ];
  if (data.tags.length) {
    data.tags.forEach((tag) => lines.push("- " + tag.text + " (" + tag.length + " chars" + (tag.over ? ", over limit" : "") + ")"));
  } else {
    lines.push("- None");
  }
  lines.push("", "Checklist: " + data.counts.pass + " Pass · " + data.counts.warn + " Warn · " + data.counts.fail + " Fail");
  data.checks.forEach((check) => lines.push("[" + check.status.toUpperCase() + "] " + check.label));
  return lines.join("\n");
}

export function buildAuditReportHtml(input, audit, options = {}) {
  const data = createAuditReportData(input, audit, options);
  const dataJson = serializeEmbeddedJson(data);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(data.title || "Listing Audit")} — ListingStudio</title>
<style>
:root{--bg:#0c111d;--surface:#131c2e;--surface2:#19253c;--border:#273756;--text:#eef2ff;--muted:#9aa8c7;--accent:#38bdf8;--good:#22c55e;--warn:#f59e0b;--bad:#ef4444}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.45;overflow-wrap:anywhere}.wrap{max-width:980px;margin:0 auto;padding:16px}.bar,.panel{background:var(--surface);border:1px solid var(--border);border-radius:12px}.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;margin-bottom:14px}.brand{font-size:18px;font-weight:800}.platform{display:inline-flex;padding:4px 10px;border-radius:999px;background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.45);color:var(--accent);font-size:12px;font-weight:700}.panel{padding:16px;margin-bottom:14px}.score-row{display:flex;align-items:center;gap:14px}.score-ring{width:70px;height:70px;border:3px solid var(--accent);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;flex:0 0 auto}.score-ring.good{border-color:var(--good);color:var(--good)}.score-ring.warn{border-color:var(--warn);color:var(--warn)}.score-ring.bad{border-color:var(--bad);color:var(--bad)}h1{font-size:22px;line-height:1.25;margin:0 0 4px}h2{font-size:15px;margin:0 0 9px}.muted,.meta{color:var(--muted);font-size:12px}.preview-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.serp{background:#fff;color:#1f2937;border-radius:10px;padding:12px 14px}.serp-url{font-size:12px;color:#4b5563}.serp-title{font-size:16px;color:#1a0dab;font-weight:600;margin:2px 0}.serp-desc{font-size:13px;color:#374151}.mobile-card{max-width:320px;background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:12px}.mobile-title{font-size:14px;font-weight:600;margin-bottom:5px}.price{color:var(--good);font-size:13px}.tag-pills{display:flex;flex-wrap:wrap;gap:6px}.tag-pill{font-size:12px;padding:4px 8px;border-radius:999px;background:var(--bg);border:1px solid var(--border)}.tag-pill.over{border-color:var(--bad);color:#fca5a5}.counts{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px}.count{padding:4px 9px;border-radius:999px;background:var(--bg);font-size:12px;font-weight:700}.count.pass{color:var(--good)}.count.warn{color:var(--warn)}.count.fail{color:var(--bad)}.checks{display:grid;gap:7px}.chk{font-size:13px;padding:8px 10px;border-radius:8px;background:var(--bg);border-left:3px solid var(--border)}.chk.pass{border-left-color:var(--good)}.chk.warn{border-left-color:var(--warn)}.chk.fail{border-left-color:var(--bad)}.btn{border:1px solid var(--accent);background:var(--accent);color:#031524;border-radius:8px;padding:9px 13px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.copy-status{min-height:20px;color:var(--accent);font-size:12px;margin:9px 0}.summary-output{width:100%;resize:vertical;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:10px;font:12px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace}.foot{text-align:center;color:var(--muted);font-size:11px;padding:4px 0 10px}@media(max-width:700px){.preview-grid{grid-template-columns:1fr}}@media(max-width:480px){.wrap{padding:8px}.panel,.bar{padding:12px}.score-row{align-items:flex-start}.score-ring{width:58px;height:58px;font-size:20px}h1{font-size:19px}.btn{width:100%}}
</style>
</head>
<body>
<main class="wrap">
  <header class="bar"><div class="brand">ListingStudio Audit Report</div><span id="platformBadge" class="platform"></span></header>
  <section class="panel" aria-labelledby="scoreHeadline">
    <div class="score-row"><div id="scoreRing" class="score-ring"></div><div><h1 id="scoreHeadline"></h1><div id="scoreMeta" class="meta"></div></div></div>
  </section>
  <div class="preview-grid">
    <section class="panel" aria-labelledby="desktopHeading"><h2 id="desktopHeading">Desktop SERP Snippet Preview</h2><div class="serp"><div id="serpUrl" class="serp-url"></div><div id="serpTitle" class="serp-title"></div><div id="serpDesc" class="serp-desc"></div></div></section>
    <section class="panel" aria-labelledby="mobileHeading"><h2 id="mobileHeading">Mobile Feed Card Truncation Preview</h2><div class="mobile-card"><div id="mobileTitle" class="mobile-title"></div><div id="mobilePrice" class="price"></div></div></section>
  </div>
  <section class="panel" aria-labelledby="tagsHeading"><h2 id="tagsHeading">Validated Tags</h2><div id="tagPills" class="tag-pills"></div></section>
  <section class="panel" aria-labelledby="checksHeading"><h2 id="checksHeading">Pass / Warn / Fail Checklist</h2><div id="checkCounts" class="counts"></div><div id="checksList" class="checks"></div></section>
  <section class="panel" aria-labelledby="copyHeading"><h2 id="copyHeading">Clean Text Summary</h2><button type="button" id="copyCleanSummary" class="btn">Copy Clean Summary</button><div id="copyStatus" class="copy-status" role="status" aria-live="polite"></div><textarea id="summaryOutput" class="summary-output" rows="12" readonly aria-label="Copyable clean audit summary" placeholder="Your clean audit summary will appear here."></textarea><p class="muted">100% offline. Clipboard access may require you to select and copy the summary manually.</p></section>
  <footer class="foot">Generated with ListingStudio · 100% browser-local · No network requests</footer>
</main>
<script>
const data=${dataJson};
const buildSummary=${buildCleanSummary.toString()};
const byId=id=>document.getElementById(id);
function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=String(text);return el;}
byId("platformBadge").textContent=data.platformName;
byId("scoreRing").textContent=String(data.score);
byId("scoreRing").className="score-ring "+(data.score>=80?"good":data.score>=55?"warn":"bad");
byId("scoreHeadline").textContent=data.headline;
byId("scoreMeta").textContent=data.descWords+" description words · "+data.bulletCount+" bullets · "+data.tags.length+" valid tags";
byId("serpUrl").textContent=data.domainLabel;
byId("serpTitle").textContent=data.desktopPreview||"Add a product title";
byId("serpDesc").textContent=data.descriptionPreview||"Add product copy to preview your search snippet.";
byId("mobileTitle").textContent=data.mobilePreview||"Mobile title preview";
byId("mobilePrice").textContent=data.priceDisplay+" · "+data.platformName;
const pills=byId("tagPills");
if(!data.tags.length)pills.appendChild(node("span","muted","No validated tags yet."));
data.tags.forEach(tag=>pills.appendChild(node("span","tag-pill"+(tag.over?" over":""),tag.text+" ("+tag.length+")")));
[["pass","Pass"],["warn","Warn"],["fail","Fail"]].forEach(([status,label])=>byId("checkCounts").appendChild(node("span","count "+status,data.counts[status]+" "+label)));
data.checks.forEach(check=>byId("checksList").appendChild(node("div","chk "+check.status,check.label)));
byId("copyCleanSummary").addEventListener("click",async()=>{
  const output=byId("summaryOutput");output.value=buildSummary(data);let copied=false;
  try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(output.value);copied=true;}}catch{}
  if(!copied){output.focus();output.select();try{copied=Boolean(document.execCommand&&document.execCommand("copy"));}catch{}}
  byId("copyStatus").textContent=copied?"Clean summary copied.":"Summary ready below. Select and copy it manually.";
});
</script>
</body>
</html>`;
}
