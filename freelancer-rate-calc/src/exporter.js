import { CURRENCIES, REGION_PRESETS } from "./engine.js";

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

function fmtMoney(val, currencyCode, decimals = 2) {
  const sym = CURRENCIES[currencyCode]?.symbol || "$";
  const digits = currencyCode === "JPY" ? 0 : decimals;
  const num = Number.isFinite(val) ? val : 0;
  const abs = Math.abs(num).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return num < 0 ? `-${sym}${abs}` : `${sym}${abs}`;
}

export function createRateCardData(inputs, result, { exportedAt = new Date().toISOString() } = {}) {
  const src = inputs && typeof inputs === "object" ? inputs : {};
  const res = result && typeof result === "object" ? result : {};
  const regionCode = REGION_PRESETS[src.region] ? src.region : "GLOBAL";
  const regionPreset = REGION_PRESETS[regionCode];
  const currencyCode = CURRENCIES[src.currencyCode] ? src.currencyCode : regionPreset.currencyCode;
  const currencyInfo = CURRENCIES[currencyCode] || CURRENCIES.USD;

  const scenarioName = String(src.scenarioName || `${regionPreset.label} Target`).trim().slice(0, 140) || "Freelancer Rate Scenario";
  const projectHours = Math.max(1, Number(src.projectHours) || 1);
  const desiredTakeHome = Math.max(0, Number(src.desiredTakeHome) || 0);
  const annualGross = Math.max(0, Number(res.requiredAnnualGross) || 0);
  const taxSetAside = Math.max(0, Number(res.taxSetAside) || 0);
  const retirementSetAside = Math.max(0, Number(res.retirementSetAside) || 0);
  const annualOverhead = Math.max(0, Number(res.annualOverhead) || 0);
  const denom = Math.max(annualGross, 1);

  const trueHourlyRate = Number(res.trueHourlyRate) || 0;
  const dayRate = Number(res.dayRate) || 0;
  const projectRate = Number(res.projectRate) || 0;
  const naiveHourlyRate = Number(res.naiveHourlyRate) || 0;
  const underchargeGapHr = Number(res.underchargeGapHr) || 0;
  const upliftPct = Number(res.upliftPct) || 0;
  const actualTakeHomeAtNaive = Number(res.actualTakeHomeAtNaive) || 0;
  const shortfallAtNaive = Number(res.shortfallAtNaive) || 0;
  const billableHours = Number(res.billableHours) || 0;
  const workingWeeks = Number(res.workingWeeks) || 0;

  return {
    exportedAt: String(exportedAt),
    scenarioName,
    regionCode,
    regionLabel: regionPreset.label,
    currencyCode: currencyInfo.code,
    currencyLabel: currencyInfo.label,
    projectHours,
    workingWeeks,
    billableHoursRounded: Math.round(billableHours),
    trueHourlyDisplay: `${fmtMoney(trueHourlyRate, currencyCode)}/hr`,
    dayRateDisplay: fmtMoney(dayRate, currencyCode),
    projectRateDisplay: fmtMoney(projectRate, currencyCode),
    annualGrossDisplay: fmtMoney(annualGross, currencyCode),
    naiveHourlyDisplay: `${fmtMoney(naiveHourlyRate, currencyCode)}/hr`,
    gapHourlyDisplay:
      underchargeGapHr >= 0
        ? `+${fmtMoney(underchargeGapHr, currencyCode)}/hr (+${upliftPct.toFixed(0)}% uplift needed)`
        : `-${fmtMoney(Math.abs(underchargeGapHr), currencyCode)}/hr (${upliftPct.toFixed(0)}% below naive 2,080h rate)`,
    realityCheckText:
      shortfallAtNaive >= 0
        ? `Charging the naive ${fmtMoney(naiveHourlyRate, currencyCode)}/hr rate across ${Math.round(billableHours).toLocaleString("en-US")} billable hours leaves only ${fmtMoney(actualTakeHomeAtNaive, currencyCode)}/yr take-home, a hidden shortfall of ${fmtMoney(shortfallAtNaive, currencyCode)}/yr.`
        : `Charging the naive ${fmtMoney(naiveHourlyRate, currencyCode)}/hr rate across ${Math.round(billableHours).toLocaleString("en-US")} billable hours yields ${fmtMoney(actualTakeHomeAtNaive, currencyCode)}/yr take-home, a surplus of ${fmtMoney(Math.abs(shortfallAtNaive), currencyCode)}/yr above target.`,
    breakdown: [
      {
        key: "net",
        label: "Take-Home Income",
        amountDisplay: fmtMoney(desiredTakeHome, currencyCode, 0),
        pct: Number(((desiredTakeHome / denom) * 100).toFixed(1)),
      },
      {
        key: "tax",
        label: "Tax Reserve",
        amountDisplay: fmtMoney(taxSetAside, currencyCode, 0),
        pct: Number(((taxSetAside / denom) * 100).toFixed(1)),
      },
      {
        key: "ret",
        label: "Retirement / Reserve",
        amountDisplay: fmtMoney(retirementSetAside, currencyCode, 0),
        pct: Number(((retirementSetAside / denom) * 100).toFixed(1)),
      },
      {
        key: "ovh",
        label: "Annual Overhead",
        amountDisplay: fmtMoney(annualOverhead, currencyCode, 0),
        pct: Number(((annualOverhead / denom) * 100).toFixed(1)),
      },
    ],
    assumptions: {
      hoursPerWeek: Number(src.hoursPerWeek) || 0,
      leaveWeeks: Number(src.leaveWeeks) || 0,
      nonBillablePct: Number(src.nonBillablePct) || 0,
      taxPct: Number(src.taxPct) || 0,
      retirementPct: Number(src.retirementPct) || 0,
      monthlyOverheadDisplay: fmtMoney(Number(src.monthlyOverhead) || 0, currencyCode, 0),
    },
  };
}

export function buildRateSummaryText(data) {
  const lines = [
    "Freelancer Rate Card Summary",
    "Scenario: " + data.scenarioName,
    "Region & Currency: " + data.regionLabel + " (" + data.currencyCode + ")",
    "",
    "Headline Rates",
    "- True Sustainable Hourly Rate: " + data.trueHourlyDisplay + " (" + data.billableHoursRounded.toLocaleString("en-US") + " billable hrs/yr, " + data.workingWeeks + " wks)",
    "- Day Rate (8h): " + data.dayRateDisplay,
    "- Project Rate (" + data.projectHours + "h): " + data.projectRateDisplay,
    "- Required Annual Gross: " + data.annualGrossDisplay,
    "",
    "Naive 2,080h Trap Comparison",
    "- Naive 2,080h Rate: " + data.naiveHourlyDisplay,
    "- Gap to Sustainable Rate: " + data.gapHourlyDisplay,
    "- " + data.realityCheckText,
    "",
    "Annual Revenue Breakdown",
  ];
  data.breakdown.forEach((item) => {
    lines.push("- " + item.label + ": " + item.amountDisplay + " (" + item.pct + "%)");
  });
  lines.push(
    "",
    "Generated locally by Freelancer Rate Calc — ArunoMax Labs (https://arunomaxlabs.com/freelancer-rate-calc/)"
  );
  return lines.join("\n");
}

export function buildRateCardHtml(inputs, result, options = {}) {
  const data = createRateCardData(inputs, result, options);
  const dataJson = serializeEmbeddedJson(data);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(data.scenarioName)} — Freelancer Rate Card</title>
<style>
:root{--bg:#0b111e;--surface:#121b2e;--surface2:#18253d;--border:#263859;--text:#eef2ff;--muted:#98a7c7;--accent:#38bdf8;--good:#22c55e;--warn:#f59e0b;--bad:#ef4444;--purple:#a78bfa}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.45;overflow-wrap:anywhere}.wrap{max-width:940px;margin:0 auto;padding:16px}.bar,.panel{background:var(--surface);border:1px solid var(--border);border-radius:12px}.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;margin-bottom:14px}.brand{font-size:18px;font-weight:800}.pill{display:inline-flex;padding:4px 10px;border-radius:999px;background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.45);color:var(--accent);font-size:12px;font-weight:700}.panel{padding:16px;margin-bottom:14px}h1{font-size:21px;line-height:1.25;margin:0 0 4px}h2{font-size:15px;margin:0 0 10px}.muted{color:var(--muted);font-size:12px}.hero{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:14px}.card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:14px}.card.primary{border-color:var(--accent);background:linear-gradient(180deg,rgba(56,189,248,.12),var(--surface))}.label{font-size:12px;color:var(--muted)}.val{font-size:22px;font-weight:800;margin:4px 0 2px}.trap-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:10px}.trap-box{background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:12px}.trap-box.bad{border-color:rgba(239,68,68,.5)}.trap-box.good{border-color:rgba(34,197,94,.5)}.val-bad{color:var(--bad);font-size:19px;font-weight:800;margin:4px 0}.val-good{color:var(--good);font-size:19px;font-weight:800;margin:4px 0}.reality{padding:10px 12px;background:rgba(239,68,68,.1);border-left:3px solid var(--bad);border-radius:6px;font-size:13px}.stacked{display:flex;height:16px;border-radius:999px;overflow:hidden;border:1px solid var(--border);margin:8px 0 12px}.seg-net{background:var(--good)}.seg-tax{background:var(--warn)}.seg-ret{background:var(--accent)}.seg-ovh{background:var(--purple)}.breakdown-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}.bk-item{background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:10px}.bk-head{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted)}.dot{width:9px;height:9px;border-radius:50%;display:inline-block;flex:0 0 auto}.dot.net{background:var(--good)}.dot.tax{background:var(--warn)}.dot.ret{background:var(--accent)}.dot.ovh{background:var(--purple)}.bk-val{font-size:15px;font-weight:700;margin-top:3px}.btn{border:1px solid var(--accent);background:var(--accent);color:#031524;border-radius:8px;padding:9px 13px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.copy-status{min-height:20px;color:var(--accent);font-size:12px;margin:9px 0}.summary-output{width:100%;resize:vertical;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:10px;font:12px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace}.foot{text-align:center;color:var(--muted);font-size:11px;padding:4px 0 10px}@media(max-width:700px){.trap-grid{grid-template-columns:1fr}}@media(max-width:480px){.wrap{padding:8px}.panel,.bar{padding:12px}.btn{width:100%}}
</style>
</head>
<body>
<main class="wrap">
  <header class="bar">
    <div>
      <div class="brand">Freelancer Rate Card</div>
      <div id="scenarioSubtitle" class="muted"></div>
    </div>
    <span id="regionCurrencyPill" class="pill"></span>
  </header>

  <section class="panel" aria-labelledby="scenarioHeading">
    <h1 id="scenarioHeading"></h1>
    <div id="assumptionsMeta" class="muted"></div>
  </section>

  <div class="hero">
    <div class="card primary">
      <div class="label">True Sustainable Hourly Rate</div>
      <div id="trueHourlyVal" class="val"></div>
      <div id="billableMeta" class="muted"></div>
    </div>
    <div class="card">
      <div class="label">Day Rate (8h)</div>
      <div id="dayRateVal" class="val"></div>
      <div class="muted">Excludes sales tax / VAT / GST</div>
    </div>
    <div class="card">
      <div class="label">Project Rate</div>
      <div id="projectRateVal" class="val"></div>
      <div id="projectHoursMeta" class="muted"></div>
    </div>
    <div class="card">
      <div class="label">Required Annual Gross</div>
      <div id="annualGrossVal" class="val"></div>
      <div class="muted">Covers tax, retirement &amp; overhead</div>
    </div>
  </div>

  <section class="panel" aria-labelledby="trapHeading">
    <h2 id="trapHeading">The "Naive 2,080h Trap" vs. Your True Rate</h2>
    <div class="trap-grid">
      <div class="trap-box bad">
        <div class="label">Naive Target / 2,080h Rate</div>
        <div id="naiveRateVal" class="val-bad"></div>
        <div class="muted">Ignores leave, non-billable time &amp; overhead</div>
      </div>
      <div class="trap-box good">
        <div class="label">True Sustainable Rate</div>
        <div id="trueCompareVal" class="val-good"></div>
        <div id="gapMeta" class="muted"></div>
      </div>
    </div>
    <div id="realityBox" class="reality"></div>
  </section>

  <section class="panel" aria-labelledby="breakdownHeading">
    <h2 id="breakdownHeading">Annual Revenue Breakdown</h2>
    <div id="stackedBar" class="stacked"></div>
    <div id="breakdownList" class="breakdown-list"></div>
  </section>

  <section class="panel" aria-labelledby="copyHeading">
    <h2 id="copyHeading">Plain-Text Rate Summary</h2>
    <button type="button" id="copyRateSummaryBtn" class="btn">Copy Rate Summary</button>
    <div id="copyStatus" class="copy-status" role="status" aria-live="polite"></div>
    <textarea id="summaryOutput" class="summary-output" rows="12" readonly aria-label="Copyable rate summary"></textarea>
    <p class="muted">100% offline report. If clipboard access is blocked, select and copy the summary above.</p>
  </section>

  <footer class="foot">Generated locally by Freelancer Rate Calc — ArunoMax Labs (https://arunomaxlabs.com/freelancer-rate-calc/, support@arunomaxlabs.com)</footer>
</main>
<script id="rateCardData" type="application/json">${dataJson}</script>
<script>
const rawJson=document.getElementById("rateCardData").textContent;
const data=JSON.parse(rawJson);
const buildSummary=${buildRateSummaryText.toString()};
const byId=id=>document.getElementById(id);
function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=String(text);return el;}
byId("scenarioHeading").textContent=data.scenarioName;
byId("scenarioSubtitle").textContent="Exported "+data.exportedAt.slice(0,10)+" · Planning estimate only";
byId("regionCurrencyPill").textContent=data.regionLabel+" · "+data.currencyCode;
byId("assumptionsMeta").textContent=data.assumptions.hoursPerWeek+"h/wk · "+data.assumptions.leaveWeeks+" wks leave · "+data.assumptions.nonBillablePct+"% non-billable · "+data.assumptions.taxPct+"% tax · "+data.assumptions.retirementPct+"% retirement · "+data.assumptions.monthlyOverheadDisplay+"/mo overhead";
byId("trueHourlyVal").textContent=data.trueHourlyDisplay;
byId("billableMeta").textContent=data.billableHoursRounded.toLocaleString("en-US")+" billable hrs/yr ("+data.workingWeeks+" wks)";
byId("dayRateVal").textContent=data.dayRateDisplay;
byId("projectRateVal").textContent=data.projectRateDisplay;
byId("projectHoursMeta").textContent="For "+data.projectHours+" hrs project";
byId("annualGrossVal").textContent=data.annualGrossDisplay;
byId("naiveRateVal").textContent=data.naiveHourlyDisplay;
byId("trueCompareVal").textContent=data.trueHourlyDisplay;
byId("gapMeta").textContent=data.gapHourlyDisplay;
byId("realityBox").textContent=data.realityCheckText;
const bar=byId("stackedBar");
const list=byId("breakdownList");
data.breakdown.forEach(item=>{
  const seg=node("div","seg-"+item.key);
  seg.style.width=Math.max(0,item.pct)+"%";
  bar.appendChild(seg);
  const box=node("div","bk-item");
  const head=node("div","bk-head");
  head.appendChild(node("span","dot "+item.key));
  head.appendChild(node("span","",item.label));
  box.appendChild(head);
  box.appendChild(node("div","bk-val",item.amountDisplay+" ("+item.pct+"%)"));
  list.appendChild(box);
});
const summaryOut=byId("summaryOutput");
summaryOut.value=buildSummary(data);
byId("copyRateSummaryBtn").addEventListener("click",async()=>{
  summaryOut.value=buildSummary(data);
  let copied=false;
  try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(summaryOut.value);copied=true;}}catch{}
  if(!copied){summaryOut.focus();summaryOut.select();try{copied=Boolean(document.execCommand&&document.execCommand("copy"));}catch{}}
  byId("copyStatus").textContent=copied?"Rate summary copied to clipboard.":"Summary ready below. Select and copy it manually.";
});
</script>
</body>
</html>`;
}
