// StepMorph Free 5-Template SOP Starter Gallery
// Generates 5 practical, 4-step editable SOP guides 100% locally via HTML5 Canvas
// (zero external network calls, example.com URLs only, USD-only sample amounts).

const CANVAS_W = 1280;
const CANVAS_H = 760;

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function toPct(val, total) {
  return Number(((val / total) * 100).toFixed(2));
}

function drawTemplateScreen({
  appName,
  appInitial,
  accent,
  accentDark,
  url,
  navItems,
  activeNav,
  roleLabel,
  envLabel,
  heading,
  subheading,
  banner,
  metrics,
  panelTitle,
  sensitiveField,
  rows,
  cta,
}) {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext("2d");

  // Base background
  const bg = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  bg.addColorStop(0, "#0d1527");
  bg.addColorStop(1, "#090f1d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Browser chrome
  ctx.fillStyle = "#1b2740";
  ctx.fillRect(0, 0, CANVAS_W, 44);
  ctx.fillStyle = "#2d3f63";
  ctx.fillRect(0, 43, CANVAS_W, 1);

  [
    { x: 24, c: "#ef4444" },
    { x: 44, c: "#f59e0b" },
    { x: 64, c: "#22c55e" },
  ].forEach((dot) => {
    ctx.beginPath();
    ctx.arc(dot.x, 22, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = dot.c;
    ctx.fill();
  });

  drawRoundedRect(ctx, 290, 9, 700, 26, 7);
  ctx.fillStyle = "#0e172a";
  ctx.fill();
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 13px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(url, 310, 22);

  // Left sidebar
  ctx.fillStyle = "#101a2f";
  ctx.fillRect(0, 44, 238, CANVAS_H - 44);
  ctx.fillStyle = "#213252";
  ctx.fillRect(237, 44, 1, CANVAS_H - 44);

  drawRoundedRect(ctx, 24, 68, 32, 32, 8);
  const logoGrad = ctx.createLinearGradient(24, 68, 56, 100);
  logoGrad.addColorStop(0, accent);
  logoGrad.addColorStop(1, accentDark);
  ctx.fillStyle = logoGrad;
  ctx.fill();
  ctx.fillStyle = "#07101f";
  ctx.font = "800 15px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(appInitial, 40, 85);

  ctx.textAlign = "left";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 16px system-ui, -apple-system, sans-serif";
  ctx.fillText(appName, 66, 84);

  navItems.forEach((label, idx) => {
    const ny = 144 + idx * 52;
    const isActive = label === activeNav;
    if (isActive) {
      drawRoundedRect(ctx, 16, ny - 20, 206, 40, 9);
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = isActive ? accent : "#cbd5e1";
    ctx.font = isActive
      ? "700 14px system-ui, -apple-system, sans-serif"
      : "500 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(label, 34, ny);
  });

  // Neutral footer chip in sidebar
  drawRoundedRect(ctx, 16, CANVAS_H - 74, 206, 52, 10);
  ctx.fillStyle = "#16233e";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(42, CANVAS_H - 48, 14, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = "#081222";
  ctx.font = "800 12px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(appInitial, 42, CANVAS_H - 47);
  ctx.textAlign = "left";
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  ctx.fillText(roleLabel, 66, CANVAS_H - 54);
  ctx.fillStyle = "#64748b";
  ctx.font = "500 11px system-ui, -apple-system, sans-serif";
  ctx.fillText(envLabel, 66, CANVAS_H - 38);

  // Optional top status banner
  let yCursor = 96;
  if (banner) {
    drawRoundedRect(ctx, 282, 68, 926, 46, 10);
    ctx.fillStyle = banner.bg || "rgba(34, 197, 94, 0.14)";
    ctx.fill();
    ctx.strokeStyle = banner.border || "rgba(34, 197, 94, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = banner.color || "#4ade80";
    ctx.font = "700 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(banner.text, 304, 91);
    yCursor = 148;
  }

  // Main heading & subheading
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 26px system-ui, -apple-system, sans-serif";
  ctx.fillText(heading, 282, yCursor);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 14px system-ui, -apple-system, sans-serif";
  ctx.fillText(subheading, 282, yCursor + 28);

  // Metric cards
  const metricsTop = yCursor + 54;
  (metrics || []).forEach((m, idx) => {
    const mx = 282 + idx * 314;
    drawRoundedRect(ctx, mx, metricsTop, 298, 94, 12);
    ctx.fillStyle = "#132038";
    ctx.fill();
    ctx.strokeStyle = "#253759";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(m.label, mx + 18, metricsTop + 24);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(m.value, mx + 18, metricsTop + 54);
    ctx.fillStyle = m.color || accent;
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(m.note, mx + 18, metricsTop + 78);
  });

  // Main workspace panel
  const panelTop = metricsTop + 114;
  const panelHeight = CANVAS_H - panelTop - 32;
  drawRoundedRect(ctx, 282, panelTop, 926, panelHeight, 14);
  ctx.fillStyle = "#132038";
  ctx.fill();
  ctx.strokeStyle = "#253759";
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 16px system-ui, -apple-system, sans-serif";
  ctx.fillText(panelTitle, 308, panelTop + 34);

  let rowStart = panelTop + 78;

  // Optional sensitive field (target for pre-placed Privacy Blur box)
  let blurBox = null;
  if (sensitiveField) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(sensitiveField.label, 308, panelTop + 68);

    const fx = 308;
    const fy = panelTop + 82;
    const fw = 640;
    const fh = 46;
    drawRoundedRect(ctx, fx, fy, fw, fh, 9);
    ctx.fillStyle = "#0b1324";
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = "#fde68a";
    ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(sensitiveField.value, fx + 16, fy + 23);

    blurBox = {
      id: sensitiveField.blurId,
      xPct: toPct(fx + 6, CANVAS_W),
      yPct: toPct(fy + 4, CANVAS_H),
      wPct: toPct(fw - 12, CANVAS_W),
      hPct: toPct(fh - 8, CANVAS_H),
    };

    rowStart = fy + fh + 42;
  }

  // Table / checklist rows
  const rowGap = sensitiveField ? 56 : 64;
  (rows || []).forEach((row, idx) => {
    const ry = rowStart + idx * rowGap;
    if (ry > CANVAS_H - 64) return;
    drawRoundedRect(ctx, 306, ry - 22, 878, 46, 9);
    ctx.fillStyle = "#0e172a";
    ctx.fill();
    ctx.strokeStyle = "#203253";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#f1f5f9";
    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(row.left, 326, ry + 1);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(row.mid, 724, ry + 1);

    drawRoundedRect(ctx, 1020, ry - 12, 146, 26, 13);
    ctx.fillStyle = row.pillBg || "rgba(56, 189, 248, 0.16)";
    ctx.fill();
    ctx.fillStyle = row.pillColor || "#38bdf8";
    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(row.status, 1093, ry + 1);
    ctx.textAlign = "left";
  });

  // Target CTA button (hotspot lands dead-center on this CTA)
  if (cta) {
    drawRoundedRect(ctx, cta.x, cta.y, cta.w, cta.h, 10);
    const ctaGrad = ctx.createLinearGradient(cta.x, cta.y, cta.x + cta.w, cta.y + cta.h);
    ctaGrad.addColorStop(0, cta.color1 || accent);
    ctaGrad.addColorStop(1, cta.color2 || accentDark);
    ctx.fillStyle = ctaGrad;
    ctx.fill();
    ctx.fillStyle = cta.textColor || "#041626";
    ctx.font = "800 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(cta.label, cta.x + cta.w / 2, cta.y + cta.h / 2 + 1);
    ctx.textAlign = "left";
  }

  let dataUrl = canvas.toDataURL("image/webp", 0.82);
  if (!dataUrl.startsWith("data:image/webp")) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  }

  return {
    imageDataUrl: dataUrl,
    width: CANVAS_W,
    height: CANVAS_H,
    hotspot: cta
      ? {
          xPct: toPct(cta.x + cta.w / 2, CANVAS_W),
          yPct: toPct(cta.y + cta.h / 2, CANVAS_H),
        }
      : { xPct: 50, yPct: 50 },
    blurs: blurBox ? [blurBox] : [],
  };
}

export const SOP_TEMPLATES = [
  {
    id: "client-onboarding",
    title: "Client Onboarding Checklist",
    category: "Agency · Ops",
    summary: "Workspace setup, redacted retainer invoice, kickoff form, and portal activation.",
    hasBlur: true,
    stepsCount: 4,
    build() {
      const base = {
        appName: "ClientDesk",
        appInitial: "C",
        accent: "#38bdf8",
        accentDark: "#0284c7",
        navItems: ["Clients", "Billing & Retainers", "Kickoff Packets", "Shared Portals", "Templates"],
        roleLabel: "Account Lead",
        envLabel: "Agency Ops",
      };

      const s1 = drawTemplateScreen({
        ...base,
        url: "https://portal.example.com/clients",
        activeNav: "Clients",
        heading: "Client Directory",
        subheading: "Spin up a clean workspace folder and permissions template for every new client.",
        metrics: [
          { label: "Active Clients", value: "18", note: "All portals synced", color: "#22c55e" },
          { label: "Onboarding Queue", value: "2 New", note: "Kickoff this week", color: "#38bdf8" },
          { label: "Avg Setup Time", value: "14 mins", note: "SOP checklist active", color: "#fbbf24" },
        ],
        panelTitle: "Recent Client Workspaces",
        rows: [
          { left: "Northwind Studio · Retainer Q4", mid: "Kickoff pending", status: "Ready to Setup", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
          { left: "Harborline Goods · Growth Ops", mid: "4 shared folders", status: "Active", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Crestview Labs · Advisory", mid: "Invoice paid", status: "Active", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
        ],
        cta: { x: 992, y: 84, w: 216, h: 46, label: "+ New Client Workspace" },
      });

      const s2 = drawTemplateScreen({
        ...base,
        url: "https://portal.example.com/clients/northwind/billing",
        activeNav: "Billing & Retainers",
        heading: "Welcome Kit & Retainer Invoice",
        subheading: "Confirm billing contact details and send the welcome packet. Redact client info before sharing SOP.",
        metrics: [
          { label: "Retainer Plan", value: "$2,500 USD", note: "Monthly milestone", color: "#38bdf8" },
          { label: "Invoice Status", value: "Draft #0418", note: "Net-7 terms", color: "#fbbf24" },
          { label: "Privacy Blur", value: "1 Field Masked", note: "Billing email hidden", color: "#f59e0b" },
        ],
        panelTitle: "Client Billing & Invoice Details",
        sensitiveField: {
          blurId: "blur-tpl-client-email",
          label: "Client Billing Email & Invoice Reference (Redacted in SOP)",
          value: "billing@northwind.example.com  |  INV-2026-0418 ($2,500 USD)",
        },
        rows: [
          { left: "Attach Welcome Guide PDF & Scope Summary", mid: "v2.4 template", status: "Attached", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Include Stripe Payment Link & Receipt Email", mid: "USD checkout", status: "Verified", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
        ],
        cta: { x: 980, y: 84, w: 228, h: 46, label: "Send Welcome Packet" },
      });

      const s3 = drawTemplateScreen({
        ...base,
        url: "https://portal.example.com/clients/northwind/kickoff",
        activeNav: "Kickoff Packets",
        heading: "Kickoff Call & Intake Form",
        subheading: "Share the pre-call intake link so assets, brand logins, and KPIs arrive before Day 1.",
        metrics: [
          { label: "Intake Questions", value: "8 Fields", note: "3 min completion", color: "#38bdf8" },
          { label: "Kickoff Slot", value: "Thu 10:00 AM", note: "45 min agenda", color: "#22c55e" },
          { label: "Asset Folder", value: "Ready", note: "Upload link active", color: "#38bdf8" },
        ],
        panelTitle: "Pre-Kickoff Checklist",
        rows: [
          { left: "Brand Guidelines & Logo Pack Upload", mid: "Shared Drive", status: "Requested", pillBg: "rgba(245,158,11,0.16)", pillColor: "#fbbf24" },
          { left: "Primary Stakeholder Contacts & Timezone", mid: "Intake Form", status: "Configured", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "30-Day Success Metrics & Reporting Cadence", mid: "Kickoff Deck", status: "Draft Ready", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
        ],
        cta: { x: 992, y: 84, w: 216, h: 46, label: "Copy Intake Link" },
      });

      const s4 = drawTemplateScreen({
        ...base,
        url: "https://portal.example.com/clients/northwind/status",
        activeNav: "Shared Portals",
        banner: { text: "✓ Workspace folders, retainer invoice, and kickoff intake are ready for handoff" },
        heading: "Verify Access & Go Live",
        subheading: "Double-check folder permissions and activate the client portal link.",
        metrics: [
          { label: "Portal Permissions", value: "Verified", note: "Least-privilege", color: "#22c55e" },
          { label: "Welcome Email", value: "Delivered", note: "Opened 4m ago", color: "#22c55e" },
          { label: "Onboarding Score", value: "4 / 4", note: "Ready to activate", color: "#38bdf8" },
        ],
        panelTitle: "Final Handoff Verification",
        rows: [
          { left: "Client Portal Link Tested in Incognito Window", mid: "portal.example.com", status: "Passed", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Weekly Async Check-In Reminder Scheduled", mid: "Every Friday", status: "Scheduled", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
        ],
        cta: {
          x: 976,
          y: 136,
          w: 232,
          h: 46,
          label: "Activate Client Portal",
          color1: "#22c55e",
          color2: "#16a34a",
          textColor: "#041c0d",
        },
      });

      return {
        title: "Client Onboarding Checklist",
        subtitle: "4-step agency onboarding SOP with pre-placed privacy redaction on client billing details.",
        steps: [
          {
            title: "Create Client Workspace & Folder Structure",
            description: "Open the Client Directory and click '+ New Client Workspace' to generate the standard folders and intake checklist.",
            ...s1,
          },
          {
            title: "Send Welcome Kit & Retainer Invoice",
            description: "Confirm the billing email and retainer invoice (masked with a Privacy Blur box for safe SOP sharing), then click 'Send Welcome Packet'.",
            ...s2,
          },
          {
            title: "Schedule Kickoff Call & Share Intake Form",
            description: "Review the pre-kickoff items and click 'Copy Intake Link' to collect assets and goals ahead of the call.",
            ...s3,
          },
          {
            title: "Verify Shared Access & Mark Onboarding Live",
            description: "Confirm the client portal opens cleanly and click 'Activate Client Portal' to complete onboarding.",
            ...s4,
          },
        ],
      };
    },
  },
  {
    id: "saas-bug-qa-triage",
    title: "SaaS Bug & QA Triage Runbook",
    category: "Engineering · QA",
    summary: "Repro check, severity tiering, log attachment, and staging verification flow.",
    hasBlur: false,
    stepsCount: 4,
    build() {
      const base = {
        appName: "BugPulse QA",
        appInitial: "B",
        accent: "#f43f5e",
        accentDark: "#be123c",
        navItems: ["Triage Inbox", "Open Issues", "Release Squad", "Staging Checks", "Metrics"],
        roleLabel: "QA Lead",
        envLabel: "Release Pipeline",
      };

      const s1 = drawTemplateScreen({
        ...base,
        url: "https://tracker.example.com/triage/inbox",
        activeNav: "Triage Inbox",
        heading: "Daily Bug Triage Inbox",
        subheading: "Confirm reproducible steps, browser version, and affected plan before escalating.",
        metrics: [
          { label: "Untriaged Reports", value: "6", note: "2 customer-reported", color: "#fb7185" },
          { label: "Median Triage SLA", value: "28 mins", note: "Target < 45 mins", color: "#22c55e" },
          { label: "Staging Build", value: "v2.14.3", note: "Healthy", color: "#38bdf8" },
        ],
        panelTitle: "Incoming Reports",
        rows: [
          { left: "#412 · CSV export drops UTF-8 accent characters", mid: "Chrome 131 · Repro 3/3", status: "Needs Triage", pillBg: "rgba(244,63,94,0.18)", pillColor: "#fda4af" },
          { left: "#411 · Tooltip clips on 375px mobile viewport", mid: "Safari iOS · Repro 2/2", status: "Queued", pillBg: "rgba(245,158,11,0.16)", pillColor: "#fbbf24" },
          { left: "#409 · Keyboard shortcut skips modal focus trap", mid: "Firefox · Repro 3/3", status: "Queued", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
        ],
        cta: { x: 1006, y: 84, w: 202, h: 46, label: "Open Bug #412", textColor: "#fff1f2" },
      });

      const s2 = drawTemplateScreen({
        ...base,
        url: "https://tracker.example.com/issues/412",
        activeNav: "Open Issues",
        heading: "Issue #412 · Severity & Impact Scope",
        subheading: "Score customer impact using the P0–P3 rubric so urgent blockers jump the sprint queue.",
        metrics: [
          { label: "Affected Users", value: "~14%", note: "International exports", color: "#fbbf24" },
          { label: "Workaround", value: "None", note: "Corrupts downloaded CSV", color: "#fb7185" },
          { label: "Target SLA", value: "Same Day", note: "P1 High threshold", color: "#38bdf8" },
        ],
        panelTitle: "Severity Decision Rubric",
        rows: [
          { left: "P0 Critical — Checkout down or data loss across all users", mid: "Page on-call immediately", status: "Not Matched", pillBg: "rgba(148,163,184,0.15)", pillColor: "#94a3b8" },
          { left: "P1 High — Core workflow broken with no simple workaround", mid: "Fix in current release", status: "Matches #412", pillBg: "rgba(244,63,94,0.18)", pillColor: "#fda4af" },
          { left: "P2 Medium — Minor UI issue or clean workaround exists", mid: "Next sprint backlog", status: "Not Matched", pillBg: "rgba(148,163,184,0.15)", pillColor: "#94a3b8" },
        ],
        cta: { x: 990, y: 84, w: 218, h: 46, label: "Set Priority: P1 High", textColor: "#fff1f2" },
      });

      const s3 = drawTemplateScreen({
        ...base,
        url: "https://tracker.example.com/issues/412/assign",
        activeNav: "Release Squad",
        heading: "Attach Logs & Assign Owner",
        subheading: "Include console trace, sample payload, and exact commit SHA before handing to engineering.",
        metrics: [
          { label: "HAR / Console Log", value: "Attached", note: "Sanitized output", color: "#22c55e" },
          { label: "Repro Recording", value: "12s Clip", note: "Annotated steps", color: "#38bdf8" },
          { label: "Assigned Owner", value: "Pending", note: "Release Squad", color: "#fbbf24" },
        ],
        panelTitle: "Diagnostic Artifacts Attached",
        rows: [
          { left: "csv-utf8-repro-fixture.json (minimal test payload)", mid: "2.4 KB · Verified", status: "Attached", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Expected: UTF-8 BOM prepended for Excel compatibility", mid: "Acceptance Criteria", status: "Documented", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
          { left: "Linked PR Template & Regression Test Requirement", mid: "Unit + E2E check", status: "Required", pillBg: "rgba(245,158,11,0.16)", pillColor: "#fbbf24" },
        ],
        cta: { x: 970, y: 84, w: 238, h: 46, label: "Assign to Release Squad", textColor: "#fff1f2" },
      });

      const s4 = drawTemplateScreen({
        ...base,
        url: "https://tracker.example.com/issues/412/verify",
        activeNav: "Staging Checks",
        banner: { text: "✓ Patch PR #891 deployed to staging.example.com — regression suite green (42/42)" },
        heading: "Verify Fix in Staging & Close",
        subheading: "Re-run the original reproduction fixture in staging, confirm zero console errors, and close.",
        metrics: [
          { label: "Staging Repro", value: "0 Errors", note: "UTF-8 renders cleanly", color: "#22c55e" },
          { label: "Regression Tests", value: "42 / 42", note: "All checks green", color: "#22c55e" },
          { label: "Release Notes", value: "Drafted", note: "Ready for handoff", color: "#38bdf8" },
        ],
        panelTitle: "QA Sign-Off Checklist",
        rows: [
          { left: "Re-tested original fixture in Chrome, Firefox & Safari", mid: "staging.example.com", status: "Verified", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Notified support ticket requester of upcoming patch", mid: "Macro queued", status: "Ready", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
        ],
        cta: {
          x: 1004,
          y: 136,
          w: 204,
          h: 46,
          label: "Mark Verified & Close",
          color1: "#22c55e",
          color2: "#16a34a",
          textColor: "#041c0d",
        },
      });

      return {
        title: "SaaS Bug & QA Triage Runbook",
        subtitle: "4-step engineering & QA workflow from incoming bug reproduction to staging sign-off.",
        steps: [
          {
            title: "Confirm Reproduction Steps & Environment",
            description: "Open the highest-impact untriaged report in the Triage Inbox and verify exact repro steps and browser version.",
            ...s1,
          },
          {
            title: "Assign Severity Tier & Impact Scope",
            description: "Match customer impact against the P0–P3 rubric and click 'Set Priority: P1 High' when a core workflow has no workaround.",
            ...s2,
          },
          {
            title: "Attach Logs & Assign Owner",
            description: "Confirm sanitized logs, minimal fixture, and acceptance criteria are attached, then click 'Assign to Release Squad'.",
            ...s3,
          },
          {
            title: "Verify Fix in Staging & Close Ticket",
            description: "Re-run the repro fixture on staging.example.com, check regression tests, and click 'Mark Verified & Close'.",
            ...s4,
          },
        ],
      };
    },
  },
  {
    id: "new-hire-tool-access",
    title: "New Hire Tool & Access Setup",
    category: "IT · People Ops",
    summary: "SSO provisioning, role-based repo permissions, redacted API key, and Day-1 check.",
    hasBlur: true,
    stepsCount: 4,
    build() {
      const base = {
        appName: "AccessVault",
        appInitial: "A",
        accent: "#a78bfa",
        accentDark: "#7c3aed",
        navItems: ["Directory", "Role Access", "API Keys", "Security Audit", "Onboarding"],
        roleLabel: "IT Operations",
        envLabel: "Zero-Trust Admin",
      };

      const s1 = drawTemplateScreen({
        ...base,
        url: "https://admin.example.com/directory/users",
        activeNav: "Directory",
        heading: "Provision Company SSO & Email",
        subheading: "Create the new hire identity with hardware MFA enforced before granting app access.",
        metrics: [
          { label: "SSO Coverage", value: "100%", note: "SAML 2.0 active", color: "#22c55e" },
          { label: "MFA Policy", value: "Required", note: "Passkey / TOTP", color: "#a78bfa" },
          { label: "Pending Starts", value: "1 Hire", note: "Starts Monday", color: "#38bdf8" },
        ],
        panelTitle: "Scheduled New Hire Provisioning",
        rows: [
          { left: "Jordan Taylor · Product Engineer (Full-Time)", mid: "eng-team@example.com", status: "Pending SSO", pillBg: "rgba(167,139,250,0.18)", pillColor: "#ddd6fe" },
          { left: "Default Groups: #all-company, #engineering, #releases", mid: "Auto-assigned", status: "Ready", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
          { left: "Password Manager Vault Seat & Device Profile", mid: "MDM enrolled", status: "Queued", pillBg: "rgba(245,158,11,0.16)", pillColor: "#fbbf24" },
        ],
        cta: { x: 1002, y: 84, w: 206, h: 46, label: "+ Provision User", textColor: "#14082b" },
      });

      const s2 = drawTemplateScreen({
        ...base,
        url: "https://admin.example.com/access/roles",
        activeNav: "Role Access",
        heading: "Assign Role-Based Repo & Docs Access",
        subheading: "Apply least-privilege role bundles instead of copying ad-hoc individual permissions.",
        metrics: [
          { label: "Role Template", value: "Eng-Standard", note: "12 scoped apps", color: "#a78bfa" },
          { label: "Prod DB Write", value: "Blocked", note: "Requires JIT ticket", color: "#22c55e" },
          { label: "Audit Trail", value: "Logged", note: "SOC-ready record", color: "#38bdf8" },
        ],
        panelTitle: "Included Role Permissions",
        rows: [
          { left: "Git Repositories (Read/Write on feature branches)", mid: "Protected main", status: "Included", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Internal Wiki, Design System & Issue Tracker", mid: "Editor role", status: "Included", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Staging Cloud Console (Read-Only Logs & Metrics)", mid: "Non-prod scope", status: "Included", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
        ],
        cta: { x: 974, y: 84, w: 234, h: 46, label: "Apply Engineering Role", textColor: "#14082b" },
      });

      const s3 = drawTemplateScreen({
        ...base,
        url: "https://admin.example.com/security/api-keys",
        activeNav: "API Keys",
        heading: "Generate Scoped Dev API Key",
        subheading: "Issue a 90-day staging token, store it in the team vault, and blur the secret before sharing docs.",
        metrics: [
          { label: "Token Scope", value: "Staging Only", note: "Read + test webhooks", color: "#38bdf8" },
          { label: "Auto-Rotation", value: "90 Days", note: "Expiry reminder on", color: "#22c55e" },
          { label: "Privacy Blur", value: "1 Key Masked", note: "Secret redacted", color: "#f59e0b" },
        ],
        panelTitle: "Scoped Developer Credential",
        sensitiveField: {
          blurId: "blur-tpl-api-key",
          label: "Staging API Secret Key (Sensitive — Redacted in Guide)",
          value: "ex_stg_91d4f8a2c0e7b318a5f0d92c4e1b7a60",
        },
        rows: [
          { left: "Never paste plaintext API keys into chat or email", mid: "Vault share link", status: "Policy Enforced", pillBg: "rgba(245,158,11,0.16)", pillColor: "#fbbf24" },
          { left: "IP Allowlist & Rate Limit (120 req/min)", mid: "Staging sandbox", status: "Active", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
        ],
        cta: { x: 964, y: 84, w: 244, h: 46, label: "Copy to Vault & Confirm", textColor: "#14082b" },
      });

      const s4 = drawTemplateScreen({
        ...base,
        url: "https://admin.example.com/onboarding/checklist",
        activeNav: "Onboarding",
        banner: { text: "✓ SSO, role bundle, and scoped staging key provisioned — ready for Day-1 sign-off" },
        heading: "Complete Day-1 Security Checklist",
        subheading: "Confirm MFA enrollment and send the welcome guide link to the hiring manager.",
        metrics: [
          { label: "MFA Verified", value: "Enrolled", note: "Passkey registered", color: "#22c55e" },
          { label: "Tools Provisioned", value: "12 / 12", note: "Zero manual grants", color: "#22c55e" },
          { label: "Ticket Status", value: "Ready", note: "IT-2041", color: "#a78bfa" },
        ],
        panelTitle: "Day-1 Access Audit",
        rows: [
          { left: "SSO Login Confirmed & Backup Recovery Codes Saved", mid: "admin.example.com", status: "Passed", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Manager Notified with First-Week Setup Guide", mid: "Handoff complete", status: "Ready", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
        ],
        cta: {
          x: 974,
          y: 136,
          w: 234,
          h: 46,
          label: "Complete Provisioning",
          color1: "#22c55e",
          color2: "#16a34a",
          textColor: "#041c0d",
        },
      });

      return {
        title: "New Hire Tool & Access Setup",
        subtitle: "4-step IT & People Ops provisioning SOP with a pre-placed privacy blur on the example API key.",
        steps: [
          {
            title: "Provision Company SSO & Email Group",
            description: "Open Directory in the admin console and click '+ Provision User' to create the SSO identity with MFA enforced.",
            ...s1,
          },
          {
            title: "Assign Role-Based Repo & Docs Access",
            description: "Select the least-privilege role bundle for the new hire's department and click 'Apply Engineering Role'.",
            ...s2,
          },
          {
            title: "Generate Scoped Dev API Key (Redacted)",
            description: "Create a 90-day staging token (covered by a Privacy Blur box in this SOP) and click 'Copy to Vault & Confirm'.",
            ...s3,
          },
          {
            title: "Complete Day-1 Security Checklist",
            description: "Verify MFA enrollment and all 12 tool grants, then click 'Complete Provisioning' to close the IT ticket.",
            ...s4,
          },
        ],
      };
    },
  },
  {
    id: "support-refund-escalation",
    title: "Customer Support Refund & Escalation SOP",
    category: "Support · CX",
    summary: "Order eligibility check, refund vs Tier-2 triage, billing execution, and macro reply.",
    hasBlur: false,
    stepsCount: 4,
    build() {
      const base = {
        appName: "HelpFlow CX",
        appInitial: "H",
        accent: "#22c55e",
        accentDark: "#15803d",
        navItems: ["Open Tickets", "Refund Policy", "Billing Panel", "Escalations", "Macros"],
        roleLabel: "Support Specialist",
        envLabel: "CX Desk",
      };

      const s1 = drawTemplateScreen({
        ...base,
        url: "https://desk.example.com/tickets/8824",
        activeNav: "Open Tickets",
        heading: "Ticket #8824 · Verify Refund Window",
        subheading: "Confirm purchase date, plan type, and 14-day guarantee eligibility before replying.",
        metrics: [
          { label: "Order Total", value: "$49.00 USD", note: "One-time pack", color: "#22c55e" },
          { label: "Days Since Purchase", value: "6 Days", note: "Inside 14-day window", color: "#22c55e" },
          { label: "First Response SLA", value: "11 mins", note: "On track", color: "#38bdf8" },
        ],
        panelTitle: "Order Verification Details",
        rows: [
          { left: "Receipt #ORD-8824 · Solo Starter Pack ($49.00 USD)", mid: "Paid via Card", status: "Verified", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Customer Reason: Purchased wrong workspace tier", mid: "Polite request", status: "Eligible", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Prior Chargebacks or Abuse Flags on Account", mid: "0 flags found", status: "Clear", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
        ],
        cta: { x: 1004, y: 84, w: 204, h: 46, label: "Check Eligibility", textColor: "#041c0d" },
      });

      const s2 = drawTemplateScreen({
        ...base,
        url: "https://desk.example.com/tickets/8824/policy",
        activeNav: "Refund Policy",
        heading: "Classify Standard Refund vs Escalation",
        subheading: "Approve routine <= 14-day requests immediately; escalate disputes or > $250 USD orders to Tier-2.",
        metrics: [
          { label: "Tier-1 Authority", value: "Up to $250", note: "Instant approval", color: "#22c55e" },
          { label: "Policy Match", value: "14-Day Rule", note: "No manager wait", color: "#38bdf8" },
          { label: "Escalation Needed", value: "No", note: "Standard track", color: "#22c55e" },
        ],
        panelTitle: "Refund Decision Matrix",
        rows: [
          { left: "Within 14 days & <= $250 USD — Approve & issue refund", mid: "Tier-1 Support", status: "Selected", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "15–30 days or partial proration — Offer credit or escalate", mid: "Tier-2 Review", status: "Not Needed", pillBg: "rgba(148,163,184,0.15)", pillColor: "#94a3b8" },
          { left: "Open bank dispute / fraud alert — Escalate immediately", mid: "Billing Ops", status: "Not Needed", pillBg: "rgba(148,163,184,0.15)", pillColor: "#94a3b8" },
        ],
        cta: { x: 970, y: 84, w: 238, h: 46, label: "Select Approved Refund", textColor: "#041c0d" },
      });

      const s3 = drawTemplateScreen({
        ...base,
        url: "https://desk.example.com/billing/refund/8824",
        activeNav: "Billing Panel",
        heading: "Issue Refund in Billing Panel",
        subheading: "Select full refund, enter the ticket number in the internal memo, and revoke license access.",
        metrics: [
          { label: "Refund Amount", value: "$49.00 USD", note: "Full original amount", color: "#22c55e" },
          { label: "Settlement ETA", value: "5–10 Days", note: "Original card", color: "#38bdf8" },
          { label: "License Status", value: "Auto-Revoke", note: "On refund confirm", color: "#fbbf24" },
        ],
        panelTitle: "Billing Action Summary",
        rows: [
          { left: "Refund Method: Return to original payment instrument", mid: "Zero manual transfer", status: "Confirmed", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Internal Memo: Ticket #8824 — 14-day guarantee", mid: "Audit log", status: "Prefilled", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
          { left: "Send Automatic Stripe Refund Receipt", mid: "Enabled", status: "Checked", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
        ],
        cta: { x: 966, y: 84, w: 242, h: 46, label: "Issue Refund ($49.00 USD)", textColor: "#041c0d" },
      });

      const s4 = drawTemplateScreen({
        ...base,
        url: "https://desk.example.com/tickets/8824/reply",
        activeNav: "Macros",
        banner: { text: "✓ Refund $49.00 USD processed — confirmation ID rf_example_8824 logged" },
        heading: "Send Confirmation Macro & Tag Root Cause",
        subheading: "Apply the friendly refund macro with bank timeline and tag the reason for weekly product review.",
        metrics: [
          { label: "Macro Applied", value: "Refund-Sent", note: "Clear 5-10 day ETA", color: "#22c55e" },
          { label: "Root Cause Tag", value: "tier-mismatch", note: "Logged for CX", color: "#38bdf8" },
          { label: "Ticket Action", value: "Resolve", note: "CSAT survey on", color: "#22c55e" },
        ],
        panelTitle: "Outgoing Customer Confirmation",
        rows: [
          { left: "Message: Full $49.00 USD refund issued; appears in 5–10 business days", mid: "Plain friendly tone", status: "Ready", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Analytics Tag: refund_14d + plan_clarity_feedback", mid: "Weekly rollup", status: "Tagged", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
        ],
        cta: { x: 978, y: 136, w: 230, h: 46, label: "Send & Resolve Ticket", textColor: "#041c0d" },
      });

      return {
        title: "Customer Support Refund & Escalation SOP",
        subtitle: "4-step CX runbook covering eligibility verification, Tier-1 vs Tier-2 triage, and clean refund closure.",
        steps: [
          {
            title: "Verify Order ID & Refund Window",
            description: "Confirm receipt details and check whether the purchase falls inside the 14-day refund window, then click 'Check Eligibility'.",
            ...s1,
          },
          {
            title: "Classify Standard Refund vs Tier-2 Escalation",
            description: "Compare the request against the Refund Decision Matrix and click 'Select Approved Refund' for standard Tier-1 cases.",
            ...s2,
          },
          {
            title: "Issue Full or Partial Refund in Billing Panel",
            description: "Verify the USD refund amount, internal ticket memo, and automatic receipt toggle, then click 'Issue Refund ($49.00 USD)'.",
            ...s3,
          },
          {
            title: "Send Confirmation Macro & Tag Root Cause",
            description: "Insert the refund confirmation macro with settlement timeline, tag the root cause, and click 'Send & Resolve Ticket'.",
            ...s4,
          },
        ],
      };
    },
  },
  {
    id: "weekly-release-handoff",
    title: "Weekly Product Release Handoff",
    category: "Product · Release",
    summary: "Branch freeze, changelog review, production promotion, and post-deploy monitoring.",
    hasBlur: false,
    stepsCount: 4,
    build() {
      const base = {
        appName: "ShipDeck",
        appInitial: "S",
        accent: "#f59e0b",
        accentDark: "#d97706",
        navItems: ["Smoke Checks", "Release Notes", "Deploy Gate", "Live Monitor", "History"],
        roleLabel: "Release Manager",
        envLabel: "Weekly Train",
      };

      const s1 = drawTemplateScreen({
        ...base,
        url: "https://release.example.com/v2-14/checks",
        activeNav: "Smoke Checks",
        heading: "Freeze Release Branch & Run Smoke Suite",
        subheading: "Cut release/v2.14, lock non-urgent merges, and run automated smoke tests on staging.",
        metrics: [
          { label: "Release Train", value: "v2.14.0", note: "11 merged PRs", color: "#fbbf24" },
          { label: "CI Build Status", value: "Passing", note: "0 lint/type errors", color: "#22c55e" },
          { label: "Rollback Tag", value: "v2.13.4", note: "Verified ready", color: "#38bdf8" },
        ],
        panelTitle: "Pre-Release Gate Checks",
        rows: [
          { left: "Unit & Integration Suite (318 tests)", mid: "1m 42s", status: "Passed", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Staging CSP, Auth & Checkout Link Verification", mid: "staging.example.com", status: "Passed", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Final Browser Smoke Check (Desktop + 375px Mobile)", mid: "Ready to run", status: "Pending Click", pillBg: "rgba(245,158,11,0.18)", pillColor: "#fbbf24" },
        ],
        cta: { x: 974, y: 84, w: 234, h: 46, label: "Run Final Smoke Check", textColor: "#1c1002" },
      });

      const s2 = drawTemplateScreen({
        ...base,
        url: "https://release.example.com/v2-14/notes",
        activeNav: "Release Notes",
        heading: "Review Changelog & Customer Notes",
        subheading: "Confirm plain-English highlights for support and marketing before promoting to production.",
        metrics: [
          { label: "New Features", value: "3 Items", note: "Templates + UX", color: "#38bdf8" },
          { label: "Bug Fixes", value: "5 Fixes", note: "Includes #412", color: "#22c55e" },
          { label: "Breaking Changes", value: "0", note: "Backward safe", color: "#22c55e" },
        ],
        panelTitle: "Release v2.14.0 Handoff Summary",
        rows: [
          { left: "Added 5 free SOP starter templates for instant onboarding", mid: "Customer-facing", status: "Approved", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Fixed UTF-8 CSV export encoding across spreadsheet apps", mid: "Support alert", status: "Approved", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Updated help docs and internal support macro links", mid: "Docs synced", status: "Ready", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
        ],
        cta: { x: 974, y: 84, w: 234, h: 46, label: "Approve Release Notes", textColor: "#1c1002" },
      });

      const s3 = drawTemplateScreen({
        ...base,
        url: "https://release.example.com/v2-14/deploy",
        activeNav: "Deploy Gate",
        heading: "Promote Staging Build to Production",
        subheading: "Verify rollback tag and zero active incidents, then trigger the production rollout.",
        metrics: [
          { label: "Artifact Digest", value: "sha-9f4c2a", note: "Matches staging", color: "#38bdf8" },
          { label: "Active Incidents", value: "0 Open", note: "Clear deploy window", color: "#22c55e" },
          { label: "Rollout Mode", value: "Atomic CDN", note: "< 30s switchover", color: "#fbbf24" },
        ],
        panelTitle: "Production Promotion Readiness",
        rows: [
          { left: "Release Branch Frozen & Changelog Approved", mid: "2/2 reviewers", status: "Signed Off", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Instant Rollback Target: v2.13.4 Confirmed", mid: "1-click revert", status: "Armed", pillBg: "rgba(56,189,248,0.16)", pillColor: "#38bdf8" },
          { left: "Status Page & Support Channel On Standby", mid: "15 min watch", status: "Ready", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
        ],
        cta: { x: 984, y: 84, w: 224, h: 46, label: "Deploy to Production", textColor: "#1c1002" },
      });

      const s4 = drawTemplateScreen({
        ...base,
        url: "https://release.example.com/v2-14/monitor",
        activeNav: "Live Monitor",
        banner: { text: "✓ v2.14.0 live in production — 0 JS errors, 99.99% 2xx rate over 15-min watch" },
        heading: "Monitor Error Rate & Post Handoff",
        subheading: "Watch live metrics for 15 minutes, then post the green handoff summary to the team channel.",
        metrics: [
          { label: "HTTP 5xx Rate", value: "0.00%", note: "Baseline normal", color: "#22c55e" },
          { label: "Client JS Errors", value: "0 New", note: "Zero regressions", color: "#22c55e" },
          { label: "P95 Page Load", value: "210 ms", note: "-14 ms faster", color: "#38bdf8" },
        ],
        panelTitle: "Post-Deploy Verification",
        rows: [
          { left: "Live Production Spot-Check Passed (Desktop + Mobile)", mid: "app.example.com", status: "Healthy", pillBg: "rgba(34,197,94,0.16)", pillColor: "#4ade80" },
          { left: "Weekly Release Notes Shared with Support & Product", mid: "#releases channel", status: "Ready to Post", pillBg: "rgba(245,158,11,0.18)", pillColor: "#fbbf24" },
        ],
        cta: {
          x: 974,
          y: 136,
          w: 234,
          h: 46,
          label: "Post Handoff Complete",
          color1: "#22c55e",
          color2: "#16a34a",
          textColor: "#041c0d",
        },
      });

      return {
        title: "Weekly Product Release Handoff",
        subtitle: "4-step product & engineering release SOP from branch freeze to post-deploy verification.",
        steps: [
          {
            title: "Freeze Release Branch & Run Smoke Suite",
            description: "Confirm CI and staging checks are green, then click 'Run Final Smoke Check' before cutting the release.",
            ...s1,
          },
          {
            title: "Review Changelog & Customer-Facing Notes",
            description: "Verify customer-facing highlights and bug fixes are clear for support, then click 'Approve Release Notes'.",
            ...s2,
          },
          {
            title: "Promote Staging Build to Production",
            description: "Confirm zero open incidents and a verified rollback tag, then click 'Deploy to Production'.",
            ...s3,
          },
          {
            title: "Monitor Error Rate & Post Handoff Summary",
            description: "Watch error rates and page load speed for 15 minutes, then click 'Post Handoff Complete' to finish the weekly train.",
            ...s4,
          },
        ],
      };
    },
  },
];

export function createGuideFromTemplate(templateId) {
  const tpl = SOP_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return null;

  const built = tpl.build();
  const stamp = Date.now();
  return {
    id: `tpl-${tpl.id}-${stamp}`,
    title: built.title,
    subtitle: built.subtitle,
    createdAt: new Date().toISOString(),
    steps: built.steps.map((s, idx) => ({
      id: `step-${tpl.id}-${stamp}-${idx + 1}`,
      title: s.title,
      description: s.description,
      imageDataUrl: s.imageDataUrl,
      width: s.width,
      height: s.height,
      hotspot: s.hotspot,
      blurs: (s.blurs || []).map((b, bIdx) => ({
        ...b,
        id: `${b.id || "blur"}-${stamp}-${bIdx + 1}`,
      })),
    })),
  };
}
