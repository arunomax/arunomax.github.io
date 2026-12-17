import { CURRENCIES, round2 } from "./engine.js";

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

function fmtMoney(val, currencyCode) {
  const sym = CURRENCIES[currencyCode]?.symbol || "$";
  if (!Number.isFinite(val)) return `${sym}0.00`;
  const rounded = round2(val);
  const abs = Math.abs(rounded).toFixed(2);
  return rounded < 0 ? `-${sym}${abs}` : `${sym}${abs}`;
}

export function createMarginBriefData({
  inputs,
  results,
  bestId,
  fxRate,
  presets,
  rescueSummary,
  exportedAt = new Date().toISOString(),
}) {
  const src = inputs && typeof inputs === "object" ? inputs : {};
  const list = Array.isArray(results) ? results : [];
  const currencyCode = CURRENCIES[src.currency] ? src.currency : "USD";
  const currencyInfo = CURRENCIES[currencyCode] || CURRENCIES.USD;
  const mode = src.mode === "reverse" ? "reverse" : "forward";
  const skuName = String(src.skuName || "Untitled SKU").trim().slice(0, 120) || "Untitled SKU";
  const safeFx = Number.isFinite(Number(fxRate)) && Number(fxRate) > 0 ? Number(fxRate) : 1;

  const activeScenarios = [];
  if (presets?.etsy?.extraEnabled) {
    activeScenarios.push(`Etsy Offsite Ads Shock (+${Number(presets.etsy.extraPct) || 15}%)`);
  }
  if (src.oaFlip) {
    activeScenarios.push("Amazon OA Flip Mode");
  }

  const okResults = list.filter((r) => r.status === "ok" && Number.isFinite(r.netProfit));
  const maxAbs = Math.max(...okResults.map((r) => Math.abs(r.netProfit)), 0.01);

  const platforms = list.map((res) => {
    const isOk = res.status === "ok" && Number.isFinite(res.netProfit);
    const margin = isOk && Number.isFinite(res.netMarginPct) ? res.netMarginPct : 0;
    let tone = "flat";
    let barWidthPct = 0;

    if (isOk) {
      if (res.netProfit > 0) {
        tone = margin >= 20 ? "good" : "warn";
        barWidthPct = Math.max(4, Math.min(100, (res.netProfit / maxAbs) * 100));
      } else if (res.netProfit < 0) {
        tone = "bad";
        barWidthPct = Math.max(4, Math.min(100, (Math.abs(res.netProfit) / maxAbs) * 100));
      }
    } else {
      tone = "bad";
    }

    const priceVal = mode === "reverse" ? res.requiredPrice : res.sellingPrice;
    const isOaAmazon = Boolean(src.oaFlip) && res.platformId === "amazon";

    return {
      platformId: String(res.platformId || ""),
      platformName: String(res.platformName || ""),
      isBest: res.platformId === bestId,
      status: res.status === "ok" ? "ok" : "impossible",
      reason: res.reason ? String(res.reason) : "",
      tone,
      barWidthPct: Number(barWidthPct.toFixed(1)),
      priceDisplay: isOk && Number.isFinite(priceVal) ? fmtMoney(priceVal, currencyCode) : "Impossible",
      totalRevenueDisplay: isOk && Number.isFinite(res.totalRevenue) ? fmtMoney(res.totalRevenue, currencyCode) : "—",
      platformFeesDisplay: isOk && Number.isFinite(res.platformFees) ? fmtMoney(res.platformFees, currencyCode) : "—",
      returnReserveDisplay: isOk && Number.isFinite(res.returnReserve) ? fmtMoney(res.returnReserve, currencyCode) : "—",
      profitBeforeAdsDisplay: isOk && Number.isFinite(res.profitBeforeAds) ? fmtMoney(res.profitBeforeAds, currencyCode) : "—",
      netProfitDisplay: isOk ? fmtMoney(res.netProfit, currencyCode) : "Impossible",
      netMarginDisplay: isOk ? `${margin.toFixed(1)}%` : "—",
      breakEvenRoasDisplay: isOk && res.breakEvenRoas !== null && Number.isFinite(res.breakEvenRoas)
        ? `${res.breakEvenRoas.toFixed(2)}x`
        : "N/A",
      breakEvenCpaDisplay: isOk && res.breakEvenCpa !== null && Number.isFinite(res.breakEvenCpa)
        ? fmtMoney(res.breakEvenCpa, currencyCode)
        : "N/A",
      prepInboundDisplay: isOaAmazon && Number.isFinite(res.prepInbound)
        ? fmtMoney(res.prepInbound, currencyCode)
        : "",
      cashRoiDisplay: isOaAmazon && res.cashRoiPct !== null && Number.isFinite(res.cashRoiPct)
        ? `${res.cashRoiPct.toFixed(1)}%`
        : "",
    };
  });

  const rescue = {
    statusText: String(rescueSummary?.statusText || "Margin Summary Ready"),
    tone: rescueSummary?.tone === "bad" ? "bad" : rescueSummary?.tone === "warn" ? "warn" : "good",
    fixes: Array.isArray(rescueSummary?.fixes)
      ? rescueSummary.fixes.slice(0, 3).map((item) => ({
          lead: String(item.lead || ""),
          text: String(item.text || ""),
        }))
      : [],
  };

  return {
    exportedAt: String(exportedAt),
    skuName,
    mode,
    modeLabel: mode === "reverse" ? "Reverse Margin" : "Forward Profit",
    currencyCode: currencyInfo.code,
    currencyLabel: currencyInfo.label,
    fxRateDisplay: currencyCode === "USD" ? "1.00 (USD base)" : `1 USD = ${safeFx} ${currencyCode}`,
    activeScenarios,
    inputs: {
      primaryLabel: mode === "reverse" ? "Target Net Margin %" : "Selling Price",
      primaryDisplay: mode === "reverse"
        ? `${Number(src.targetMarginPct) || 0}%`
        : fmtMoney(Number(src.sellingPrice) || 0, currencyCode),
      cogsLabel: src.oaFlip ? "Buy Cost (OA, per unit)" : "Product COGS",
      cogsDisplay: fmtMoney(Number(src.cogs) || 0, currencyCode),
      sellerShippingDisplay: fmtMoney(Number(src.sellerShipping) || 0, currencyCode),
      buyerShippingDisplay: fmtMoney(Number(src.buyerShipping) || 0, currencyCode),
      adSpendDisplay: fmtMoney(Number(src.adSpend) || 0, currencyCode),
      returnReserveDisplay: `${Number(src.returnReservePct) || 0}%`,
      oaFlip: Boolean(src.oaFlip),
      prepInboundDisplay: src.oaFlip ? fmtMoney(Number(src.prepInboundFee) || 0, currencyCode) : "",
    },
    platforms,
    rescue,
  };
}

export function buildMarginSummaryText(data) {
  const lines = [
    "RealMarginCalc — 5-Platform Margin Brief",
    "SKU: " + data.skuName,
    "Mode: " + data.modeLabel + " | Currency: " + data.currencyLabel + " (" + data.fxRateDisplay + ")",
    "Exported: " + data.exportedAt.slice(0, 10),
  ];
  if (data.activeScenarios.length) {
    lines.push("Active Scenarios: " + data.activeScenarios.join(", "));
  }
  lines.push(
    "",
    "Inputs",
    "- " + data.inputs.primaryLabel + ": " + data.inputs.primaryDisplay,
    "- " + data.inputs.cogsLabel + ": " + data.inputs.cogsDisplay,
    "- Seller Shipping: " + data.inputs.sellerShippingDisplay,
    "- Buyer-Paid Shipping: " + data.inputs.buyerShippingDisplay,
    "- Ad Spend / Unit: " + data.inputs.adSpendDisplay,
    "- Return Reserve: " + data.inputs.returnReserveDisplay
  );
  if (data.inputs.oaFlip) {
    lines.push("- Amazon Prep / Inbound: " + data.inputs.prepInboundDisplay);
  }
  lines.push("", "5-Platform Breakdown");
  data.platforms.forEach((p) => {
    const tag = p.isBest ? (data.mode === "reverse" ? " [Lowest Price]" : " [Best Margin]") : "";
    if (p.status === "ok") {
      const priceLabel = data.mode === "reverse" ? "Req Price " + p.priceDisplay : "Price " + p.priceDisplay;
      const oaPart = p.cashRoiDisplay ? " | Cash ROI " + p.cashRoiDisplay : "";
      lines.push(
        "- " + p.platformName + tag + ": " + priceLabel +
        " | Net " + p.netProfitDisplay + " (" + p.netMarginDisplay + ")" +
        " | Fees " + p.platformFeesDisplay +
        " | BE ROAS " + p.breakEvenRoasDisplay +
        " | BE CPA " + p.breakEvenCpaDisplay + oaPart
      );
    } else {
      lines.push("- " + p.platformName + ": Impossible (" + p.reason + ")");
    }
  });
  lines.push("", "Margin Rescue: " + data.rescue.statusText);
  if (data.rescue.fixes.length) {
    data.rescue.fixes.forEach((fix) => {
      lines.push("- " + fix.lead + " " + fix.text);
    });
  } else {
    lines.push("- No immediate margin rescue actions required.");
  }
  lines.push(
    "",
    "Generated locally by RealMarginCalc — ArunoMax Labs (https://arunomaxlabs.com/realmargincalc/)"
  );
  return lines.join("\n");
}

export function buildMarginBriefHtml(payload) {
  const data = createMarginBriefData(payload);
  const dataJson = serializeEmbeddedJson(data);
  const priceColLabel = data.mode === "reverse" ? "Required Price" : "Selling Price";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">
<title>${escapeHtml(data.skuName)} — 5-Platform Margin Brief</title>
<style>
:root{--bg:#0b101b;--surface:#121a2b;--surface2:#19243a;--border:#263553;--text:#eef2ff;--muted:#98a6c4;--accent:#38bdf8;--good:#22c55e;--warn:#f59e0b;--bad:#ef4444}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.45;overflow-wrap:anywhere}
.wrap{max-width:1020px;margin:0 auto;padding:16px}
.bar,.panel{background:var(--surface);border:1px solid var(--border);border-radius:12px}
.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;margin-bottom:14px}
.brand{font-size:18px;font-weight:800}
.pill{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.45);color:var(--accent);font-size:12px;font-weight:700}
.badge{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap}
.badge.good{background:rgba(34,197,94,.18);color:var(--good)}
.badge.warn{background:rgba(245,158,11,.18);color:#fbbf24}
.badge.bad{background:rgba(239,68,68,.18);color:#f87171}
.panel{padding:16px;margin-bottom:14px}
h1{font-size:21px;line-height:1.25;margin:0 0 4px}
h2{font-size:15px;margin:0 0 10px}
.muted{color:var(--muted);font-size:12px}
.inputs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:10px}
.input-card{background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:10px}
.input-label{font-size:11px;color:var(--muted)}
.input-val{font-size:15px;font-weight:700;margin-top:2px}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:8px 9px;border-bottom:1px solid var(--border);text-align:right;white-space:nowrap}
th:first-child,td:first-child{text-align:left;white-space:normal}
th{font-size:11px;text-transform:uppercase;letter-spacing:.03em;color:var(--muted);background:rgba(255,255,255,.02)}
tr:last-child td{border-bottom:0}
.good{color:var(--good)}.warn{color:var(--warn)}.bad{color:var(--bad)}.flat{color:var(--muted)}
.plat-name{font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.rescue-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.rescue-list{margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:5px;font-size:13px}
.rescue-list strong{color:var(--accent)}
.actions-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}
.btn{border:1px solid var(--accent);background:var(--accent);color:#031524;border-radius:8px;padding:8px 13px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.btn-ghost{background:var(--surface2);color:var(--text);border-color:var(--border)}
.copy-status{min-height:18px;color:var(--accent);font-size:12px;margin:6px 0}
.summary-output{width:100%;resize:vertical;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:10px;font:12px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace}
.foot{text-align:center;color:var(--muted);font-size:11px;padding:4px 0 10px}
@media(max-width:520px){.wrap{padding:8px}.panel,.bar{padding:12px}.btn{width:100%}}
@page{size:landscape;margin:10mm}
@media print{
  :root{--bg:#fff;--surface:#fff;--surface2:#f8fafc;--border:#cbd5e1;--text:#0f172a;--muted:#475569;--accent:#0369a1;--good:#15803d;--warn:#b45309;--bad:#b91c1c}
  body{background:#fff;color:#0f172a}
  .wrap{max-width:none;padding:0}
  .bar,.panel{padding:10px 12px;margin-bottom:10px}
  .no-print{display:none !important}
  .panel,.bar,.input-card{break-inside:avoid}
  .table-wrap{overflow:visible}
  table{width:100%;table-layout:fixed;font-size:10px}
  th,td{padding:5px 4px;white-space:normal;overflow-wrap:break-word;word-break:break-word;vertical-align:top}
  th{font-size:9px;letter-spacing:0}
  th:first-child,td:first-child{width:19%}
  .badge{white-space:normal;padding:2px 6px;font-size:9px}
}
</style>
</head>
<body>
<main class="wrap">
  <header class="bar">
    <div>
      <div class="brand">RealMarginCalc — 5-Platform Margin Brief</div>
      <div id="briefSubtitle" class="muted"></div>
    </div>
    <span id="modeCurrencyPill" class="pill"></span>
  </header>

  <section class="panel" aria-labelledby="skuHeading">
    <h1 id="skuHeading"></h1>
    <div id="scenarioMeta" class="muted"></div>
    <div id="inputsGrid" class="inputs-grid"></div>
  </section>

  <section class="panel" aria-labelledby="tableHeading">
    <h2 id="tableHeading">5-Platform Profit &amp; Fee Breakdown</h2>
    <div class="table-wrap">
      <table aria-label="5-platform margin breakdown">
        <thead>
          <tr>
            <th>Platform</th>
            <th>${escapeHtml(priceColLabel)}</th>
            <th>Total Rev</th>
            <th>Fees</th>
            <th>Returns</th>
            <th>Profit Pre-Ads</th>
            <th>Net Profit</th>
            <th>Margin</th>
            <th>BE ROAS</th>
            <th>BE CPA</th>
          </tr>
        </thead>
        <tbody id="platformRows"></tbody>
      </table>
    </div>
  </section>

  <section class="panel" aria-labelledby="rescueHeading">
    <div class="rescue-head">
      <h2 id="rescueHeading" style="margin:0">Margin Rescue Summary</h2>
      <span id="rescueBadge" class="badge"></span>
    </div>
    <ul id="rescueList" class="rescue-list"></ul>
    <p id="rescueHealthyNote" class="muted"></p>
  </section>

  <section class="panel no-print" aria-labelledby="copyHeading">
    <h2 id="copyHeading">Plain-Text Margin Summary</h2>
    <div class="actions-row">
      <button type="button" id="copyMarginSummaryBtn" class="btn">Copy Margin Summary</button>
      <button type="button" id="printBriefBtn" class="btn btn-ghost">Print / Save PDF</button>
    </div>
    <div id="copyStatus" class="copy-status" role="status" aria-live="polite"></div>
    <textarea id="summaryOutput" class="summary-output" rows="14" readonly aria-label="Copyable margin summary"></textarea>
    <p class="muted">100% offline brief. If clipboard access is blocked, select and copy the summary above.</p>
  </section>

  <footer class="foot">Generated locally by RealMarginCalc — ArunoMax Labs (https://arunomaxlabs.com/realmargincalc/, support@arunomaxlabs.com)</footer>
</main>
<script id="margin-brief-data" type="application/json">${dataJson}</script>
<script>
const rawJson=document.getElementById("margin-brief-data").textContent;
const data=JSON.parse(rawJson);
const buildSummary=${buildMarginSummaryText.toString()};
const byId=id=>document.getElementById(id);
function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=String(text);return el;}

byId("skuHeading").textContent=data.skuName;
byId("briefSubtitle").textContent="Exported "+data.exportedAt.slice(0,10)+" · Planning estimate only — verify exact category fees on your seller statement";
byId("modeCurrencyPill").textContent=data.modeLabel+" · "+data.currencyCode;
byId("scenarioMeta").textContent=data.activeScenarios.length
  ? "FX: "+data.fxRateDisplay+" · Active scenarios: "+data.activeScenarios.join(" · ")
  : "FX: "+data.fxRateDisplay;

const inputCards=[
  [data.inputs.primaryLabel,data.inputs.primaryDisplay],
  [data.inputs.cogsLabel,data.inputs.cogsDisplay],
  ["Seller Shipping",data.inputs.sellerShippingDisplay],
  ["Buyer-Paid Shipping",data.inputs.buyerShippingDisplay],
  ["Ad Spend / Unit",data.inputs.adSpendDisplay],
  ["Return Reserve",data.inputs.returnReserveDisplay]
];
if(data.inputs.oaFlip){
  inputCards.push(["Amazon Prep / Inbound",data.inputs.prepInboundDisplay]);
}
const inputsGrid=byId("inputsGrid");
inputCards.forEach(([label,val])=>{
  const card=node("div","input-card");
  card.appendChild(node("div","input-label",label));
  card.appendChild(node("div","input-val",val));
  inputsGrid.appendChild(card);
});

const tbody=byId("platformRows");
data.platforms.forEach(p=>{
  const tr=document.createElement("tr");
  const nameTd=document.createElement("td");
  const nameWrap=node("div","plat-name");
  nameWrap.appendChild(node("span","",p.platformName));
  if(p.isBest){
    nameWrap.appendChild(node("span","badge good",data.mode==="reverse"?"Lowest Price":"Best Margin"));
  }
  if(p.cashRoiDisplay){
    nameWrap.appendChild(node("span","badge warn","OA ROI "+p.cashRoiDisplay));
  }
  nameTd.appendChild(nameWrap);
  tr.appendChild(nameTd);

  const cells=[
    [p.priceDisplay,""],
    [p.totalRevenueDisplay,""],
    [p.platformFeesDisplay,""],
    [p.returnReserveDisplay,""],
    [p.profitBeforeAdsDisplay,""],
    [p.netProfitDisplay,p.tone],
    [p.netMarginDisplay,p.tone],
    [p.breakEvenRoasDisplay,""],
    [p.breakEvenCpaDisplay,""]
  ];
  cells.forEach(([val,cls])=>{
    const td=node("td",cls,val);
    tr.appendChild(td);
  });
  tbody.appendChild(tr);
});

const rescueBadge=byId("rescueBadge");
rescueBadge.textContent=data.rescue.statusText;
rescueBadge.className="badge "+data.rescue.tone;

const rescueList=byId("rescueList");
const rescueNote=byId("rescueHealthyNote");
if(data.rescue.fixes.length){
  rescueNote.textContent="";
  data.rescue.fixes.forEach(fix=>{
    const li=document.createElement("li");
    li.appendChild(node("strong","",fix.lead+" "));
    li.appendChild(document.createTextNode(fix.text));
    rescueList.appendChild(li);
  });
}else{
  rescueNote.textContent="No immediate margin rescue actions required for this SKU.";
}

const summaryOut=byId("summaryOutput");
summaryOut.value=buildSummary(data);

byId("copyMarginSummaryBtn").addEventListener("click",async()=>{
  summaryOut.value=buildSummary(data);
  let copied=false;
  try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(summaryOut.value);copied=true;}}catch{}
  if(!copied){summaryOut.focus();summaryOut.select();try{copied=Boolean(document.execCommand&&document.execCommand("copy"));}catch{}}
  byId("copyStatus").textContent=copied?"Margin summary copied to clipboard.":"Summary ready below. Select and copy it manually.";
});

byId("printBriefBtn").addEventListener("click",()=>{window.print();});
</script>
</body>
</html>`;
}
