// Generates 4 crisp, realistic SaaS workflow walkthrough screenshots on HTML5 Canvas
// with zero external URLs so visitors experience StepMorph's SOP + Interactive Click-Demo in 3 seconds.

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

function drawAppShell(ctx, width, height, urlText, activeNav) {
  // Base gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#0d1527");
  bg.addColorStop(1, "#090f1d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Browser chrome
  ctx.fillStyle = "#1b2740";
  ctx.fillRect(0, 0, width, 44);
  ctx.fillStyle = "#2d3f63";
  ctx.fillRect(0, 43, width, 1);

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
  ctx.fillText(urlText, 310, 22);

  // Left sidebar
  ctx.fillStyle = "#101a2f";
  ctx.fillRect(0, 44, 240, height - 44);
  ctx.fillStyle = "#213252";
  ctx.fillRect(239, 44, 1, height - 44);

  // App logo in sidebar
  drawRoundedRect(ctx, 24, 68, 32, 32, 8);
  const logoGrad = ctx.createLinearGradient(24, 68, 56, 100);
  logoGrad.addColorStop(0, "#38bdf8");
  logoGrad.addColorStop(1, "#6366f1");
  ctx.fillStyle = logoGrad;
  ctx.fill();
  ctx.fillStyle = "#07101f";
  ctx.font = "800 15px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", 40, 85);

  ctx.textAlign = "left";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 17px system-ui, -apple-system, sans-serif";
  ctx.fillText("NovaOps Cloud", 68, 84);

  const navItems = [
    { id: "overview", label: "Overview", y: 142 },
    { id: "pipelines", label: "Deploy Pipelines", y: 194 },
    { id: "alerts", label: "Incident Alerts", y: 246 },
    { id: "members", label: "Team Access", y: 298 },
    { id: "billing", label: "Usage & Billing", y: 350 },
    { id: "settings", label: "Workspace Settings", y: 470 },
  ];

  navItems.forEach((item) => {
    const isActive = item.id === activeNav;
    if (isActive) {
      drawRoundedRect(ctx, 16, item.y - 20, 208, 40, 9);
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (item.id === "settings") {
      drawRoundedRect(ctx, 16, item.y - 20, 208, 40, 9);
      ctx.fillStyle = "rgba(30, 41, 59, 0.65)";
      ctx.fill();
      ctx.strokeStyle = "#2b3e63";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = isActive ? "#38bdf8" : "#cbd5e1";
    ctx.font = isActive
      ? "700 14px system-ui, -apple-system, sans-serif"
      : "500 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(item.label, 34, item.y);
  });

  // Footer user chip in sidebar
  drawRoundedRect(ctx, 18, height - 74, 204, 52, 10);
  ctx.fillStyle = "#16233e";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(44, height - 48, 15, 0, Math.PI * 2);
  ctx.fillStyle = "#38bdf8";
  ctx.fill();
  ctx.fillStyle = "#081222";
  ctx.font = "800 13px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("AK", 44, height - 47);
  ctx.textAlign = "left";
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("Operations Admin", 68, height - 54);
  ctx.fillStyle = "#64748b";
  ctx.font = "500 11px system-ui, -apple-system, sans-serif";
  ctx.fillText("Production · Sydney", 68, height - 38);
}

function renderStep1Screenshot() {
  const width = 1280;
  const height = 760;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  drawAppShell(ctx, width, height, "https://app.novaops.demo/overview", "overview");

  // Main header
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("Workspace Overview", 286, 102);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Real-time deploy health and client automation status.", 286, 132);

  // Metric cards
  const metrics = [
    { label: "Active Services", value: "14 / 14", delta: "99.98% uptime", color: "#22c55e" },
    { label: "Deploys This Week", value: "38", delta: "+18% vs last wk", color: "#38bdf8" },
    { label: "Webhook Alerts", value: "Not Configured", delta: "Action required", color: "#f59e0b" },
  ];
  metrics.forEach((m, idx) => {
    const x = 286 + idx * 314;
    drawRoundedRect(ctx, x, 174, 294, 126, 14);
    ctx.fillStyle = "#132038";
    ctx.fill();
    ctx.strokeStyle = "#253759";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(m.label, x + 22, 206);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 26px system-ui, -apple-system, sans-serif";
    ctx.fillText(m.value, x + 22, 246);
    ctx.fillStyle = m.color;
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(m.delta, x + 22, 278);
  });

  // Activity table
  drawRoundedRect(ctx, 286, 330, 922, 376, 14);
  ctx.fillStyle = "#132038";
  ctx.fill();
  ctx.strokeStyle = "#253759";
  ctx.stroke();

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 17px system-ui, -apple-system, sans-serif";
  ctx.fillText("Recent Releases", 312, 368);

  const rows = [
    ["v4.12.0 · Checkout Worker", "Production", "2 mins ago", "Healthy"],
    ["v4.11.8 · PDF Renderer", "Production", "3 hours ago", "Healthy"],
    ["v4.11.7 · Webhook Router", "Staging", "Yesterday", "Pending Hook"],
    ["v4.11.5 · Customer Portal", "Production", "2 days ago", "Healthy"],
  ];
  rows.forEach((row, idx) => {
    const ry = 424 + idx * 66;
    ctx.fillStyle = "#1c2c4a";
    ctx.fillRect(310, ry - 26, 874, 1);
    ctx.fillStyle = "#f1f5f9";
    ctx.font = "600 15px system-ui, -apple-system, sans-serif";
    ctx.fillText(row[0], 314, ry + 6);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(row[1], 660, ry + 6);
    ctx.fillText(row[2], 820, ry + 6);

    drawRoundedRect(ctx, 1020, ry - 10, 142, 30, 15);
    const pending = row[3].includes("Pending");
    ctx.fillStyle = pending ? "rgba(245, 158, 11, 0.16)" : "rgba(34, 197, 94, 0.16)";
    ctx.fill();
    ctx.fillStyle = pending ? "#fbbf24" : "#4ade80";
    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(row[3], 1091, ry + 5);
    ctx.textAlign = "left";
  });

  return canvas.toDataURL("image/webp", 0.88);
}

function renderStep2Screenshot() {
  const width = 1280;
  const height = 760;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  drawAppShell(ctx, width, height, "https://app.novaops.demo/settings/webhooks", "settings");

  // Header + Primary CTA button
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("Workspace Settings · Webhooks", 286, 102);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Send real-time deploy and billing events to Slack, Zapier, or your backend.", 286, 132);

  // Target Button: + Add Endpoint (centered around x=1092, y=184 -> 85.3%, 24.2%)
  drawRoundedRect(ctx, 996, 160, 212, 48, 10);
  const btnGrad = ctx.createLinearGradient(996, 160, 1208, 208);
  btnGrad.addColorStop(0, "#38bdf8");
  btnGrad.addColorStop(1, "#0284c7");
  ctx.fillStyle = btnGrad;
  ctx.fill();
  ctx.fillStyle = "#041626";
  ctx.font = "800 15px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("+ Add Endpoint", 1102, 185);
  ctx.textAlign = "left";

  // Settings sub-tabs
  const tabs = ["General", "Webhooks", "API Keys", "Audit Log"];
  let tx = 286;
  tabs.forEach((tab) => {
    const active = tab === "Webhooks";
    drawRoundedRect(ctx, tx, 168, 118, 34, 8);
    ctx.fillStyle = active ? "rgba(56, 189, 248, 0.16)" : "#132038";
    ctx.fill();
    ctx.strokeStyle = active ? "#38bdf8" : "#253759";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = active ? "#38bdf8" : "#94a3b8";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(tab, tx + 59, 185);
    tx += 128;
  });
  ctx.textAlign = "left";

  // Empty endpoints card
  drawRoundedRect(ctx, 286, 236, 922, 464, 14);
  ctx.fillStyle = "#132038";
  ctx.fill();
  ctx.strokeStyle = "#253759";
  ctx.stroke();

  drawRoundedRect(ctx, 486, 360, 522, 204, 14);
  ctx.fillStyle = "#0e172a";
  ctx.fill();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "#334b78";
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "center";
  ctx.fillStyle = "#38bdf8";
  ctx.font = "700 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("ZERO ENDPOINTS CONFIGURED", 747, 412);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("Automate notifications on every release", 747, 452);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Click '+ Add Endpoint' above to register your destination HTTPS URL.", 747, 492);
  ctx.textAlign = "left";

  return canvas.toDataURL("image/webp", 0.88);
}

function renderStep3Screenshot() {
  const width = 1280;
  const height = 760;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  drawAppShell(ctx, width, height, "https://app.novaops.demo/settings/webhooks/new", "settings");

  // Dimmed backdrop over main area
  ctx.fillStyle = "rgba(5, 10, 22, 0.55)";
  ctx.fillRect(240, 44, width - 240, height - 44);

  // Centered modal
  drawRoundedRect(ctx, 370, 108, 720, 560, 16);
  ctx.fillStyle = "#132038";
  ctx.fill();
  ctx.strokeStyle = "#365080";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("Configure Webhook Endpoint", 408, 152);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 14px system-ui, -apple-system, sans-serif";
  ctx.fillText("Sensitive signing secrets can be masked with StepMorph Privacy Blur boxes.", 408, 180);

  // Field 1: Destination URL
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("Destination HTTPS URL", 408, 226);
  drawRoundedRect(ctx, 408, 240, 644, 44, 9);
  ctx.fillStyle = "#0b1324";
  ctx.fill();
  ctx.strokeStyle = "#2d436b";
  ctx.stroke();
  ctx.fillStyle = "#f1f5f9";
  ctx.font = "500 15px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("https://hooks.clientops.io/v1/deploy-events", 424, 263);

  // Field 2: Signing Secret (example sensitive region covered by pre-placed Privacy Blur box!)
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("Signing Secret (Sensitive — Redacted in Guide)", 408, 318);
  drawRoundedRect(ctx, 408, 332, 644, 46, 9);
  ctx.fillStyle = "#0b1324";
  ctx.fill();
  ctx.strokeStyle = "#f59e0b";
  ctx.stroke();
  ctx.fillStyle = "#fde68a";
  ctx.font = "600 15px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("whsec_live_98f2a1c4d7e0b39a81f0c2e45b7d91a3", 424, 356);

  // Field 3: Events checkboxes
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("Subscribed Events", 408, 412);
  const events = [
    { label: "deploy.succeeded", checked: true },
    { label: "deploy.failed", checked: true },
    { label: "invoice.paid", checked: true },
  ];
  events.forEach((ev, i) => {
    const ex = 408 + i * 218;
    drawRoundedRect(ctx, ex, 428, 204, 46, 9);
    ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.font = "800 14px system-ui, -apple-system, sans-serif";
    ctx.fillText("✓", ex + 16, 452);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(ev.label, ex + 38, 452);
  });

  // Cancel & Save buttons (Save button centered around x=942, y=596 -> 73.6%, 78.4%)
  drawRoundedRect(ctx, 712, 572, 112, 48, 10);
  ctx.fillStyle = "#1b2b4a";
  ctx.fill();
  ctx.strokeStyle = "#334b78";
  ctx.stroke();
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 15px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Cancel", 768, 597);

  drawRoundedRect(ctx, 838, 572, 214, 48, 10);
  const saveGrad = ctx.createLinearGradient(838, 572, 1052, 620);
  saveGrad.addColorStop(0, "#22c55e");
  saveGrad.addColorStop(1, "#16a34a");
  ctx.fillStyle = saveGrad;
  ctx.fill();
  ctx.fillStyle = "#041c0d";
  ctx.font = "800 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Save & Test Webhook", 945, 597);
  ctx.textAlign = "left";

  return canvas.toDataURL("image/webp", 0.88);
}

function renderStep4Screenshot() {
  const width = 1280;
  const height = 760;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  drawAppShell(ctx, width, height, "https://app.novaops.demo/settings/webhooks/live", "settings");

  // Success banner
  drawRoundedRect(ctx, 286, 78, 922, 62, 12);
  ctx.fillStyle = "rgba(34, 197, 94, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(34, 197, 94, 0.45)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#4ade80";
  ctx.font = "700 16px system-ui, -apple-system, sans-serif";
  ctx.fillText("✓ Test payload delivered — HTTP 200 OK in 118 ms", 312, 110);

  // Header + Done CTA button (centered around x=1084, y=194 -> 84.7%, 25.5%)
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 26px system-ui, -apple-system, sans-serif";
  ctx.fillText("Live Endpoint Delivery Log", 286, 194);

  drawRoundedRect(ctx, 962, 170, 246, 48, 10);
  const doneGrad = ctx.createLinearGradient(962, 170, 1208, 218);
  doneGrad.addColorStop(0, "#38bdf8");
  doneGrad.addColorStop(1, "#6366f1");
  ctx.fillStyle = doneGrad;
  ctx.fill();
  ctx.fillStyle = "#061121";
  ctx.font = "800 15px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Done — Return to Overview", 1085, 195);
  ctx.textAlign = "left";

  // Delivery log table
  drawRoundedRect(ctx, 286, 250, 922, 444, 14);
  ctx.fillStyle = "#132038";
  ctx.fill();
  ctx.strokeStyle = "#253759";
  ctx.stroke();

  const logs = [
    ["evt_01J9M4A2", "webhook.test_ping", "200 OK", "118 ms", "Just now"],
    ["evt_01J9M48K", "deploy.succeeded", "200 OK", "142 ms", "2 mins ago"],
    ["evt_01J9M3X9", "invoice.paid", "200 OK", "109 ms", "18 mins ago"],
    ["evt_01J9M3P1", "deploy.succeeded", "200 OK", "131 ms", "1 hour ago"],
  ];

  logs.forEach((l, idx) => {
    const ly = 324 + idx * 84;
    drawRoundedRect(ctx, 310, ly - 32, 874, 64, 10);
    ctx.fillStyle = "#0e172a";
    ctx.fill();
    ctx.strokeStyle = "#203253";
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(l[0], 330, ly);

    ctx.fillStyle = "#f1f5f9";
    ctx.font = "700 15px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(l[1], 492, ly);

    drawRoundedRect(ctx, 760, ly - 15, 92, 30, 15);
    ctx.fillStyle = "rgba(34, 197, 94, 0.16)";
    ctx.fill();
    ctx.fillStyle = "#4ade80";
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(l[2], 806, ly + 1);
    ctx.textAlign = "left";

    ctx.fillStyle = "#38bdf8";
    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(l[3], 910, ly);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(l[4], 1054, ly);
  });

  return canvas.toDataURL("image/webp", 0.88);
}

export function createBlankStepDataUrl(stepTitle = "New Step") {
  const width = 1280;
  const height = 760;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 40; x < width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 40; y < height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  drawRoundedRect(ctx, 270, 220, 740, 320, 18);
  ctx.fillStyle = "rgba(18, 27, 46, 0.92)";
  ctx.fill();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "center";
  ctx.fillStyle = "#38bdf8";
  ctx.font = "700 14px system-ui, -apple-system, sans-serif";
  ctx.fillText(stepTitle.toUpperCase(), width / 2, 310);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("Drop a Screenshot or Video Frame Here", width / 2, 368);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 17px system-ui, -apple-system, sans-serif";
  ctx.fillText("Drop .mp4 / .webm above · Paste with Ctrl+V · Or use 1-Step Swap", width / 2, 420);

  ctx.fillStyle = "#64748b";
  ctx.font = "500 14px system-ui, -apple-system, sans-serif";
  ctx.fillText("100% browser-local processing — zero uploads to external servers.", width / 2, 472);

  return {
    dataUrl: canvas.toDataURL("image/webp", 0.88),
    width,
    height,
  };
}

export function createSampleGuide() {
  return {
    id: "sample-webhook-sop",
    title: "Configure Production Webhooks in NovaOps",
    subtitle: "4-step client onboarding SOP with interactive click-hotspots and redacted signing secret.",
    createdAt: new Date().toISOString(),
    steps: [
      {
        id: "step-sample-1",
        title: "Open Workspace Settings",
        description:
          "From the main NovaOps Overview dashboard, click Workspace Settings in the left navigation bar to access integrations.",
        imageDataUrl: renderStep1Screenshot(),
        width: 1280,
        height: 760,
        hotspot: { xPct: 10.2, yPct: 61.8 },
        blurs: [],
      },
      {
        id: "step-sample-2",
        title: "Click '+ Add Endpoint' in Webhooks",
        description:
          "Under Workspace Settings → Webhooks, click the blue '+ Add Endpoint' button in the top-right to create a new destination.",
        imageDataUrl: renderStep2Screenshot(),
        width: 1280,
        height: 760,
        hotspot: { xPct: 86.1, yPct: 24.3 },
        blurs: [],
      },
      {
        id: "step-sample-3",
        title: "Enter Endpoint URL & Save Webhook",
        description:
          "Paste your HTTPS destination URL, keep your signing secret protected with a Privacy Blur box, select your events, and click 'Save & Test Webhook'.",
        imageDataUrl: renderStep3Screenshot(),
        width: 1280,
        height: 760,
        hotspot: { xPct: 73.8, yPct: 78.5 },
        blurs: [
          {
            id: "blur-sample-secret",
            xPct: 32.4,
            yPct: 44.3,
            wPct: 48.5,
            hPct: 5.2,
          },
        ],
      },
      {
        id: "step-sample-4",
        title: "Confirm 200 OK Delivery & Finish",
        description:
          "Verify the green '200 OK' delivery ping in the live log, then click 'Done — Return to Overview' to complete setup.",
        imageDataUrl: renderStep4Screenshot(),
        width: 1280,
        height: 760,
        hotspot: { xPct: 84.8, yPct: 25.6 },
        blurs: [],
      },
    ],
  };
}
