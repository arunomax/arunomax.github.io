// Generates a crisp, realistic SaaS landing-page mockup on an HTML5 Canvas (zero external URLs).
// Pin #1 lands right on the hero primary CTA button; Pin #2 lands on the top-right nav bar items.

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

export function createSampleMockupDataUrl() {
  const width = 1280;
  const height = 800;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Page background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#0f172a");
  bg.addColorStop(0.55, "#111c36");
  bg.addColorStop(1, "#0b1120");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow
  const glow = ctx.createRadialGradient(960, 170, 20, 960, 170, 420);
  glow.addColorStop(0, "rgba(99, 102, 241, 0.28)");
  glow.addColorStop(1, "rgba(99, 102, 241, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Browser chrome top bar
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, width, 46);
  ctx.fillStyle = "#334155";
  ctx.fillRect(0, 45, width, 1);

  // Traffic lights
  const dots = [
    { x: 24, color: "#ef4444" },
    { x: 44, color: "#f59e0b" },
    { x: 64, color: "#22c55e" },
  ];
  dots.forEach((d) => {
    ctx.beginPath();
    ctx.arc(d.x, 23, 6, 0, Math.PI * 2);
    ctx.fillStyle = d.color;
    ctx.fill();
  });

  // Address bar
  drawRoundedRect(ctx, 330, 10, 620, 26, 7);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("https://www.example.com/launch-v2", 352, 27);

  // Site navbar
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.fillRect(0, 46, width, 72);
  ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
  ctx.fillRect(0, 117, width, 1);

  // Brand mark
  drawRoundedRect(ctx, 72, 65, 34, 34, 9);
  const logoGrad = ctx.createLinearGradient(72, 65, 106, 99);
  logoGrad.addColorStop(0, "#38bdf8");
  logoGrad.addColorStop(1, "#818cf8");
  ctx.fillStyle = logoGrad;
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 16px system-ui, -apple-system, sans-serif";
  ctx.fillText("A", 83, 88);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("AcmeCloud", 118, 89);

  // Crowded nav items (intentionally tight to illustrate Pin #2: Fix mobile nav wrap)
  const navItems = ["Product", "Templates", "Integrations", "Enterprise", "Pricing", "Changelog"];
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "500 15px system-ui, -apple-system, sans-serif";
  let navX = 560;
  navItems.forEach((item) => {
    ctx.fillText(item, navX, 88);
    navX += ctx.measureText(item).width + 24;
  });

  // Nav Sign In button
  drawRoundedRect(ctx, 1106, 66, 102, 34, 8);
  ctx.fillStyle = "#1e293b";
  ctx.fill();
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 14px system-ui, -apple-system, sans-serif";
  ctx.fillText("Sign in", 1134, 88);

  // Hero badge
  drawRoundedRect(ctx, 72, 168, 266, 30, 15);
  ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.36)";
  ctx.stroke();
  ctx.fillStyle = "#38bdf8";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("NEW · v2.4 Client Workspace Release", 90, 188);

  // Hero headline
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 50px system-ui, -apple-system, sans-serif";
  ctx.fillText("Ship client websites", 72, 264);
  ctx.fillText("twice as fast.", 72, 322);

  // Hero subcopy
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 19px system-ui, -apple-system, sans-serif";
  ctx.fillText("Collect visual approvals, eliminate messy screenshot threads,", 72, 366);
  ctx.fillText("and hand off pixel-accurate tasks straight to your dev team.", 72, 394);

  // Primary Hero CTA (intentionally low-contrast muted indigo to illustrate Pin #1!)
  drawRoundedRect(ctx, 72, 428, 224, 52, 11);
  ctx.fillStyle = "#3b4875";
  ctx.fill();
  ctx.strokeStyle = "#526299";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#94a3c8";
  ctx.font = "700 16px system-ui, -apple-system, sans-serif";
  ctx.fillText("Start Free Trial →", 114, 460);

  // Secondary Hero CTA
  drawRoundedRect(ctx, 312, 428, 174, 52, 11);
  ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "#334155";
  ctx.stroke();
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Watch 90s Demo", 338, 460);

  // Right-side dashboard preview card
  drawRoundedRect(ctx, 680, 168, 528, 328, 16);
  ctx.fillStyle = "#15203b";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Mini card header
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 16px system-ui, -apple-system, sans-serif";
  ctx.fillText("Sprint Approval Velocity", 710, 206);
  ctx.fillStyle = "#22c55e";
  ctx.font = "700 14px system-ui, -apple-system, sans-serif";
  ctx.fillText("+42% faster sign-off", 1044, 206);

  // Chart bars
  const bars = [
    { label: "Mon", h: 78, col: "#38bdf8" },
    { label: "Tue", h: 112, col: "#38bdf8" },
    { label: "Wed", h: 96, col: "#818cf8" },
    { label: "Thu", h: 146, col: "#818cf8" },
    { label: "Fri", h: 178, col: "#22c55e" },
    { label: "Sat", h: 132, col: "#38bdf8" },
  ];
  bars.forEach((b, idx) => {
    const bx = 720 + idx * 78;
    const by = 434 - b.h;
    drawRoundedRect(ctx, bx, by, 44, b.h, 8);
    ctx.fillStyle = b.col;
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(b.label, bx + 8, 460);
  });

  // Bottom 3 feature cards
  const cards = [
    {
      title: "Zero-Login Review",
      body: "Clients approve mockups in one click with no account barrier.",
      metric: "100% browser-local",
    },
    {
      title: "Coordinate-Exact Pins",
      body: "Percentage positioning keeps pins locked across every screen size.",
      metric: "Responsive (x%, y%)",
    },
    {
      title: "AI Coding Handoff",
      body: "Export structured Markdown prompts for Cursor and Claude Code.",
      metric: "1-click Markdown",
    },
  ];

  cards.forEach((c, idx) => {
    const cx = 72 + idx * 384;
    const cy = 548;
    drawRoundedRect(ctx, cx, cy, 364, 188, 14);
    ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#38bdf8";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.metric.toUpperCase(), cx + 22, cy + 34);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 19px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.title, cx + 22, cy + 68);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "400 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.body.slice(0, 38), cx + 22, cy + 104);
    ctx.fillText(c.body.slice(38).trim(), cx + 22, cy + 126);
  });

  return {
    dataUrl: canvas.toDataURL("image/png"),
    width,
    height,
  };
}

export function createBlankBoardCanvasDataUrl(title = "New Review Board") {
  const width = 1280;
  const height = 800;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, width, height);

  // Subtle blueprint grid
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

  // Centered dropzone card
  drawRoundedRect(ctx, 290, 240, 700, 320, 20);
  ctx.fillStyle = "rgba(18, 27, 46, 0.9)";
  ctx.fill();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "center";
  ctx.fillStyle = "#38bdf8";
  ctx.font = "700 15px system-ui, -apple-system, sans-serif";
  ctx.fillText(title.toUpperCase(), width / 2, 328);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("Drop a PNG / JPG / WebP Screenshot Here", width / 2, 386);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("Or press Ctrl+V to paste from clipboard · Or click Upload Image above", width / 2, 434);

  ctx.fillStyle = "#64748b";
  ctx.font = "500 14px system-ui, -apple-system, sans-serif";
  ctx.fillText("Images are compressed 100% locally in your browser — never uploaded to a server.", width / 2, 488);

  return {
    dataUrl: canvas.toDataURL("image/png"),
    width,
    height,
  };
}

export function createSampleBoard() {
  const mockup = createSampleMockupDataUrl();
  return {
    id: "sample-acme-v2",
    name: "AcmeCloud Landing Page — v2 Review",
    imageDataUrl: mockup.dataUrl,
    imageWidth: mockup.width,
    imageHeight: mockup.height,
    createdAt: new Date().toISOString(),
    pins: [
      {
        id: "pin-sample-1",
        xPct: 14.5,
        yPct: 56.8,
        title: "Tighten hero CTA contrast",
        note: "Increase primary button contrast to WCAG AA+ (bright cyan or amber fill with dark label) so 'Start Free Trial' pops immediately.",
        priority: "Visual",
        status: "Open",
      },
      {
        id: "pin-sample-2",
        xPct: 72.5,
        yPct: 10.6,
        title: "Fix mobile nav wrap",
        note: "6 top-level links wrap awkwardly under 900px; collapse secondary links into a clean menu drawer below 768px.",
        priority: "Bug",
        status: "Open",
      },
    ],
  };
}
