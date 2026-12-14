// PinRelay sample review board templates.
// Every mockup is drawn programmatically on an HTML5 Canvas: zero external images, fonts, or network calls.
// All brands, URLs (example.com), prices, and copy inside the mockups are SAMPLE content for demo purposes.

const W = 1280;
const H = 800;
const FONT = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

function rr(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function box(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1) {
  rr(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function txt(ctx, str, x, y, font, color, align = "left") {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
}

function browserChrome(ctx, url, { light = false } = {}) {
  ctx.fillStyle = light ? "#e5e7eb" : "#1e293b";
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = light ? "#d1d5db" : "#334155";
  ctx.fillRect(0, 45, W, 1);
  ["#ef4444", "#f59e0b", "#22c55e"].forEach((color, i) => {
    ctx.beginPath();
    ctx.arc(24 + i * 20, 23, 6, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });
  box(ctx, 330, 10, 620, 26, 7, light ? "#ffffff" : "#0f172a");
  txt(ctx, url, 352, 27, `500 13px ${FONT}`, light ? "#475569" : "#94a3b8");
}

function sampleWatermark(ctx, light) {
  txt(
    ctx,
    "SAMPLE MOCKUP · NOT A REAL SITE",
    W - 18,
    H - 14,
    `700 11px ${FONT}`,
    light ? "rgba(71, 85, 105, 0.55)" : "rgba(148, 163, 184, 0.5)",
    "right"
  );
}

function check(ctx, x, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x + 4, y);
  ctx.lineTo(x + 11, y - 9);
  ctx.stroke();
}

// 1. SaaS pricing page
function drawSaasPricing(ctx) {
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, W, H);
  browserChrome(ctx, "https://www.example.com/pricing", { light: true });

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 46, W, 64);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 109, W, 1);
  box(ctx, 64, 63, 30, 30, 8, "#4f46e5");
  txt(ctx, "S", 79, 84, `800 16px ${FONT}`, "#ffffff", "center");
  txt(ctx, "Sample SaaS", 104, 85, `700 19px ${FONT}`, "#0f172a");
  let nx = 740;
  ["Product", "Pricing", "Docs", "Sign in"].forEach((item) => {
    txt(ctx, item, nx, 84, `${item === "Pricing" ? 700 : 500} 15px ${FONT}`, item === "Pricing" ? "#4f46e5" : "#334155");
    ctx.font = `500 15px ${FONT}`;
    nx += ctx.measureText(item).width + 30;
  });
  box(ctx, 1100, 62, 116, 34, 8, "#4f46e5");
  txt(ctx, "Start free", 1158, 84, `600 14px ${FONT}`, "#ffffff", "center");

  txt(ctx, "Simple pricing for growing teams", W / 2, 172, `800 40px ${FONT}`, "#0f172a", "center");
  txt(ctx, "Start free, upgrade when your team grows. Sample prices in USD.", W / 2, 208, `400 18px ${FONT}`, "#64748b", "center");

  box(ctx, 540, 232, 200, 38, 19, "#e2e8f0");
  box(ctx, 544, 236, 94, 30, 15, "#ffffff");
  txt(ctx, "Monthly", 591, 256, `600 14px ${FONT}`, "#0f172a", "center");
  txt(ctx, "Annual −20%", 690, 256, `600 14px ${FONT}`, "#475569", "center");

  const plans = [
    { name: "Starter", price: "$19", desc: "For solo builders", cta: "Buy", bullets: ["3 projects", "Basic analytics", "Email support", "1 GB storage"] },
    { name: "Team", price: "$49", desc: "For small teams", cta: "Get started", badge: "Most popular", bullets: ["Unlimited projects", "Advanced stuff", "Priority support", "50 GB storage"] },
    { name: "Business", price: "$99", desc: "For larger orgs", cta: "Contact", bullets: ["SSO & audit log", "Custom roles", "Dedicated manager", "500 GB storage"] },
  ];
  plans.forEach((p, i) => {
    const x = 100 + i * 370;
    const y = 300;
    box(ctx, x, y, 340, 440, 16, "#ffffff", "#e2e8f0", 1.5);
    txt(ctx, p.name, x + 28, y + 48, `700 20px ${FONT}`, "#0f172a");
    if (p.badge) {
      box(ctx, x + 214, y + 24, 106, 24, 12, "#f1f5f9");
      txt(ctx, p.badge, x + 267, y + 41, `600 12px ${FONT}`, "#94a3b8", "center");
    }
    txt(ctx, p.price, x + 28, y + 108, `800 44px ${FONT}`, "#0f172a");
    ctx.font = `800 44px ${FONT}`;
    const pw = ctx.measureText(p.price).width;
    txt(ctx, "/mo", x + 34 + pw, y + 108, `500 16px ${FONT}`, "#64748b");
    txt(ctx, p.desc, x + 28, y + 140, `400 15px ${FONT}`, "#64748b");
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(x + 28, y + 160, 284, 1);
    p.bullets.forEach((b, j) => {
      const by = y + 196 + j * 34;
      check(ctx, x + 28, by - 2, "#22c55e");
      txt(ctx, b, x + 50, by, `500 15px ${FONT}`, "#334155");
    });
    box(ctx, x + 20, y + 360, 300, 46, 10, "#ffffff", "#cbd5e1", 1.5);
    txt(ctx, p.cta, x + 170, y + 389, `600 15px ${FONT}`, "#334155", "center");
  });
  sampleWatermark(ctx, true);
}

// 2. E-commerce mobile checkout
function drawMobileCheckout(ctx) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#1e1b4b");
  bg.addColorStop(1, "#0f172a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  txt(ctx, "SAMPLE · MOBILE CHECKOUT", 80, 250, `700 13px ${FONT}`, "#a5b4fc");
  txt(ctx, "Checkout", 80, 292, `800 34px ${FONT}`, "#f8fafc");
  txt(ctx, "Step 2 of 3 · Payment", 80, 326, `500 18px ${FONT}`, "#cbd5e1");
  txt(ctx, "Viewport 390 × 844 (scaled)", 80, 372, `500 15px ${FONT}`, "#94a3b8");
  txt(ctx, "shop.example.com/checkout", 80, 398, `500 14px ui-monospace, Consolas, monospace`, "#94a3b8");

  // Phone frame
  box(ctx, 460, 30, 360, 740, 46, "#05060a", "#334155", 2);
  box(ctx, 470, 40, 340, 720, 38, "#ffffff");
  const L = 492;
  const R = 788;

  txt(ctx, "9:41", 500, 64, `700 13px ${FONT}`, "#0f172a");
  box(ctx, 600, 50, 80, 20, 10, "#05060a");
  txt(ctx, "‹", L, 106, `400 30px ${FONT}`, "#0f172a");
  txt(ctx, "Checkout", 640, 104, `700 18px ${FONT}`, "#0f172a", "center");
  txt(ctx, "2 / 3", R, 104, `600 13px ${FONT}`, "#64748b", "right");
  [0, 1, 2].forEach((i) => {
    box(ctx, L + i * 100, 120, 92, 4, 2, i < 2 ? "#16a34a" : "#e2e8f0");
  });

  txt(ctx, "Order summary", L, 160, `700 15px ${FONT}`, "#0f172a");
  box(ctx, L, 178, 52, 52, 10, "#e7e5e4");
  box(ctx, L + 14, 190, 24, 28, 4, "#d6d3d1");
  txt(ctx, "Canvas Tote Bag", 558, 198, `700 14px ${FONT}`, "#0f172a");
  txt(ctx, "Sand · One size", 558, 218, `400 13px ${FONT}`, "#64748b");
  txt(ctx, "$48.00", R, 198, `700 14px ${FONT}`, "#0f172a", "right");
  box(ctx, 726, 210, 18, 18, 4, "#ffffff", "#cbd5e1");
  txt(ctx, "−", 735, 224, `600 13px ${FONT}`, "#334155", "center");
  txt(ctx, "1", 754, 224, `600 13px ${FONT}`, "#0f172a", "center");
  box(ctx, 764, 210, 18, 18, 4, "#ffffff", "#cbd5e1");
  txt(ctx, "+", 773, 224, `600 13px ${FONT}`, "#334155", "center");

  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(L, 248, R - L, 1);
  box(ctx, L, 262, 214, 40, 8, "#ffffff", "#cbd5e1");
  txt(ctx, "Promo code", L + 14, 287, `400 14px ${FONT}`, "#94a3b8");
  box(ctx, L + 222, 262, 74, 40, 8, "#f1f5f9", "#cbd5e1");
  txt(ctx, "Apply", L + 259, 287, `600 14px ${FONT}`, "#334155", "center");

  txt(ctx, "Payment", L, 336, `700 15px ${FONT}`, "#0f172a");
  box(ctx, L, 348, R - L, 44, 8, "#ffffff", "#ef4444", 1.5);
  txt(ctx, "4242 4242 4242 42", L + 14, 376, `500 15px ${FONT}`, "#0f172a");
  txt(ctx, "Invalid input", L, 410, `600 12px ${FONT}`, "#dc2626");
  box(ctx, L, 424, 142, 44, 8, "#ffffff", "#cbd5e1");
  txt(ctx, "12 / 28", L + 14, 452, `500 15px ${FONT}`, "#0f172a");
  box(ctx, L + 154, 424, 142, 44, 8, "#ffffff", "#cbd5e1");
  txt(ctx, "CVC", L + 168, 452, `400 15px ${FONT}`, "#94a3b8");

  txt(ctx, "Subtotal", L, 508, `400 14px ${FONT}`, "#475569");
  txt(ctx, "$48.00", R, 508, `500 14px ${FONT}`, "#0f172a", "right");
  txt(ctx, "Shipping", L, 536, `400 14px ${FONT}`, "#475569");
  txt(ctx, "$6.00", R, 536, `500 14px ${FONT}`, "#0f172a", "right");
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(L, 552, R - L, 1);
  txt(ctx, "Total", L, 580, `700 16px ${FONT}`, "#0f172a");
  txt(ctx, "$48.00", R, 580, `800 16px ${FONT}`, "#0f172a", "right");

  box(ctx, L, 620, R - L, 54, 12, "#86d39b");
  txt(ctx, "Pay now", 640, 653, `700 17px ${FONT}`, "#e5f5ea", "center");
  txt(ctx, "Secure checkout · Sample store", 640, 704, `400 11px ${FONT}`, "#94a3b8", "center");
  box(ctx, 590, 738, 100, 5, 3, "#0f172a");

  // Contrast check card
  box(ctx, 880, 250, 330, 214, 14, "rgba(15, 23, 42, 0.78)", "rgba(165, 180, 252, 0.35)", 1.5);
  txt(ctx, "SAMPLE CONTRAST CHECK", 904, 284, `700 12px ${FONT}`, "#a5b4fc");
  txt(ctx, "Pay button label  #E5F5EA", 904, 318, `500 15px ${FONT}`, "#e2e8f0");
  txt(ctx, "on button fill    #86D39B", 904, 344, `500 15px ${FONT}`, "#e2e8f0");
  txt(ctx, "Ratio ≈ 1.6 : 1", 904, 388, `800 24px ${FONT}`, "#fca5a5");
  txt(ctx, "WCAG AA body text needs 4.5 : 1", 904, 420, `500 14px ${FONT}`, "#94a3b8");
  txt(ctx, "Result: fails ✕", 904, 444, `700 14px ${FONT}`, "#fca5a5");
  sampleWatermark(ctx, false);
}

// 3. Agency landing page hero
function drawAgencyHero(ctx) {
  ctx.fillStyle = "#f5f1ea";
  ctx.fillRect(0, 0, W, H);
  browserChrome(ctx, "https://studio.example.com/", { light: true });

  ctx.fillStyle = "#e7e0d5";
  ctx.fillRect(0, 115, W, 1);
  txt(ctx, "Sample Studio", 72, 90, `700 23px ${SERIF}`, "#1c1917");
  let nx = 720;
  ["Work", "Services", "About", "Journal", "Contact"].forEach((item) => {
    txt(ctx, item, nx, 88, `500 15px ${FONT}`, "#44403c");
    ctx.font = `500 15px ${FONT}`;
    nx += ctx.measureText(item).width + 34;
  });

  ctx.save();
  if ("letterSpacing" in ctx) ctx.letterSpacing = "2px";
  txt(ctx, "BRAND · WEB · MOTION", 72, 182, `700 13px ${FONT}`, "#b45309");
  ctx.restore();
  txt(ctx, "We build digital", 72, 258, `700 56px ${SERIF}`, "#1c1917");
  txt(ctx, "experiences.", 72, 322, `700 56px ${SERIF}`, "#1c1917");
  txt(ctx, "A small, senior team designing brands and websites", 72, 370, `400 18px ${FONT}`, "#57534e");
  txt(ctx, "for founders who care about the details.", 72, 398, `400 18px ${FONT}`, "#57534e");

  box(ctx, 72, 430, 128, 36, 8, "#e7e5e4");
  txt(ctx, "Let's talk", 136, 453, `500 14px ${FONT}`, "#57534e", "center");
  txt(ctx, "See our work →", 222, 454, `700 16px ${FONT}`, "#1c1917");

  const g = ctx.createLinearGradient(700, 150, 1208, 510);
  g.addColorStop(0, "#fb923c");
  g.addColorStop(1, "#be185d");
  box(ctx, 700, 150, 508, 360, 18, g);
  ctx.save();
  rr(ctx, 700, 150, 508, 360, 18);
  ctx.clip();
  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  ctx.beginPath();
  ctx.arc(1080, 250, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(28, 25, 23, 0.18)";
  ctx.beginPath();
  ctx.arc(820, 470, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  txt(ctx, "Hero image (sample)", 724, 492, `600 13px ${FONT}`, "rgba(255, 255, 255, 0.85)");

  txt(ctx, "TRUSTED BY TEAMS AT", 72, 566, `700 12px ${FONT}`, "#a8a29e");
  const offsets = [0, 0, 8, 0, -6];
  offsets.forEach((dy, i) => {
    const x = 72 + i * 178;
    box(ctx, x, 588 + dy, 150, 44, 8, "#ebe5db");
    txt(ctx, "LOGO", x + 75, 616 + dy, `800 14px ${FONT}`, "#a8a29e", "center");
  });

  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = "rgba(180, 83, 9, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 700);
  ctx.lineTo(W, 700);
  ctx.stroke();
  ctx.setLineDash([]);
  txt(ctx, "Fold on a 1366 × 768 laptop (approx.)", 72, 724, `600 12px ${FONT}`, "#b45309");
  txt(ctx, "↓ Selected work", W / 2, 762, `500 14px ${FONT}`, "#a8a29e", "center");
  sampleWatermark(ctx, true);
}

// 4. Web app dashboard (onboarding + empty state)
function drawAppDashboard(ctx) {
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, W, H);
  browserChrome(ctx, "https://app.example.com/dashboard");

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 46, 232, H - 46);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(231, 46, 1, H - 46);
  box(ctx, 24, 70, 30, 30, 8, "#22d3ee");
  txt(ctx, "A", 39, 91, `800 15px ${FONT}`, "#0f172a", "center");
  txt(ctx, "Sample App", 64, 92, `700 17px ${FONT}`, "#f8fafc");
  ["Dashboard", "Projects", "Workspaces", "Reports", "Settings"].forEach((item, i) => {
    const y = 140 + i * 44;
    if (i === 0) box(ctx, 14, y - 22, 204, 34, 8, "rgba(34, 211, 238, 0.12)");
    box(ctx, 30, y - 11, 12, 12, 3, i === 0 ? "#22d3ee" : "#334155");
    txt(ctx, item, 54, y, `${i === 0 ? 700 : 500} 15px ${FONT}`, i === 0 ? "#e0f2fe" : "#94a3b8");
  });

  txt(ctx, "Dashboard", 264, 88, `700 22px ${FONT}`, "#f8fafc");
  box(ctx, 760, 64, 300, 34, 8, "#111a2e", "#1e293b");
  txt(ctx, "Search…", 776, 86, `400 14px ${FONT}`, "#64748b");
  ctx.beginPath();
  ctx.arc(1226, 81, 17, 0, Math.PI * 2);
  ctx.fillStyle = "#334155";
  ctx.fill();
  txt(ctx, "SA", 1226, 86, `700 12px ${FONT}`, "#e2e8f0", "center");

  // Onboarding checklist
  box(ctx, 264, 128, 600, 154, 14, "#111a2e", "#1e293b");
  txt(ctx, "Get started", 288, 162, `700 16px ${FONT}`, "#f8fafc");
  txt(ctx, "1 of 4 done", 840, 162, `500 13px ${FONT}`, "#64748b", "right");
  box(ctx, 288, 178, 552, 6, 3, "#162033");
  box(ctx, 288, 178, 138, 6, 3, "#1c2a44");
  const steps = [
    ["Create your account", true],
    ["Invite a teammate", false],
    ["Connect a data source", false],
    ["Create your first project", false],
  ];
  steps.forEach(([label, done], i) => {
    const x = i < 2 ? 288 : 576;
    const y = 222 + (i % 2) * 34;
    ctx.beginPath();
    ctx.arc(x + 8, y - 5, 8, 0, Math.PI * 2);
    ctx.fillStyle = done ? "#22c55e" : "transparent";
    ctx.fill();
    ctx.strokeStyle = done ? "#22c55e" : "#475569";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    txt(ctx, label, x + 26, y, `500 14px ${FONT}`, done ? "#64748b" : "#cbd5e1");
  });

  // Create project (disabled)
  box(ctx, 888, 128, 360, 154, 14, "#111a2e", "#1e293b");
  txt(ctx, "Projects", 912, 162, `700 16px ${FONT}`, "#f8fafc");
  txt(ctx, "Plan: Free trial", 912, 184, `500 13px ${FONT}`, "#64748b");
  box(ctx, 912, 204, 312, 44, 10, "#1e293b");
  txt(ctx, "+ Create Project", 1068, 232, `600 15px ${FONT}`, "#475569", "center");

  // KPI cards
  [
    ["Active projects", "0"],
    ["Tasks completed", "0"],
    ["Completion rate", "NaN%"],
  ].forEach(([label, value], i) => {
    const x = 264 + i * 336;
    box(ctx, x, 304, 312, 100, 14, "#111a2e", "#1e293b");
    txt(ctx, label, x + 24, 336, `500 13px ${FONT}`, "#94a3b8");
    txt(ctx, value, x + 24, 382, `800 34px ${FONT}`, "#f8fafc");
  });

  // Empty state
  box(ctx, 264, 428, 984, 330, 14, "#111a2e", "#1e293b");
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  rr(ctx, 706, 500, 100, 70, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(706, 524);
  ctx.lineTo(806, 524);
  ctx.stroke();
  txt(ctx, "No data", 756, 616, `700 20px ${FONT}`, "#cbd5e1", "center");
  sampleWatermark(ctx, false);
}

const pct = (px, total) => Number(((px / total) * 100).toFixed(2));
const pin = (x, y, priority, title, note) => ({ xPct: pct(x, W), yPct: pct(y, H), priority, title, note });

export const REVIEW_TEMPLATES = [
  {
    id: "saas-pricing",
    tag: "SaaS · Pricing",
    title: "Pricing Page Conversion & Hierarchy Review",
    summary: "Toggle bug, flat plan hierarchy, vague bullets, mixed CTA labels.",
    boardName: "Sample: SaaS Pricing Page Review",
    accent: "indigo",
    draw: drawSaasPricing,
    pins: [
      pin(690, 252, "Bug", "Annual toggle doesn't update prices", "Switching to Annual leaves all three cards on monthly prices. Recalculate each price, show the per-month equivalent, and add 'billed annually' under it."),
      pin(668, 330, "Visual", "Most popular plan doesn't stand out", "Team card looks identical to the others. Give it a 2px brand border, a filled 'Most popular' badge, and a filled primary CTA so the eye lands here first."),
      pin(640, 525, "Copy", "Replace vague 'Advanced stuff' bullet", "Name the actual feature (for example 'Advanced reports & exports') so buyers can compare plans without guessing."),
      pin(330, 683, "Copy", "Unify CTA labels across plans", "Buttons read 'Buy', 'Get started', 'Contact'. Use one pattern: 'Start Starter', 'Start Team', 'Talk to sales' for Business."),
    ],
  },
  {
    id: "ecom-mobile",
    tag: "E-Com · Mobile",
    title: "Mobile Checkout UX & Contrast Audit",
    summary: "Failing pay-button contrast, wrong total, vague error, tiny tap targets.",
    boardName: "Sample: Mobile Checkout UX Audit",
    accent: "green",
    draw: drawMobileCheckout,
    pins: [
      pin(744, 647, "Visual", "Pay button fails contrast (≈1.6:1)", "Label #E5F5EA on #86D39B is far below WCAG AA 4.5:1. Use a dark green fill (e.g. #15803D) with white text, or keep the light fill with near-black text."),
      pin(716, 574, "Bug", "Total ignores shipping", "Subtotal $48.00 + Shipping $6.00 should total $54.00, but Total shows $48.00. Recalculate the total whenever shipping changes."),
      pin(580, 405, "Copy", "Replace vague 'Invalid input' error", "Say what is wrong and how to fix it: 'Card number looks too short. Check the 16 digits on your card.'"),
      pin(708, 219, "Visual", "Quantity tap targets too small", "The −/+ buttons are about 18px. Make each tap target at least 44×44px with 8px spacing so thumbs don't miss."),
    ],
  },
  {
    id: "agency-hero",
    tag: "Agency · Hero",
    title: "Landing Page Above-the-Fold Design Sign-Off",
    summary: "Generic headline, weak primary CTA, misaligned logo row, dead nav link.",
    boardName: "Sample: Agency Hero Sign-Off",
    accent: "amber",
    draw: drawAgencyHero,
    pins: [
      pin(540, 238, "Copy", "Headline is generic", "'We build digital experiences' could be any agency. Lead with the outcome and audience, e.g. 'Brand and website launches for seed-stage founders, in 6 weeks.'"),
      pin(205, 436, "Visual", "Primary CTA is weaker than the text link", "'Let's talk' is a pale grey chip while 'See our work' is bolder. Make 'Let's talk' a filled dark button (min 44px tall) and keep the link secondary."),
      pin(503, 618, "Visual", "Logo row baseline is misaligned", "Logos 3 and 5 sit 8px low / 6px high. Align all five on one baseline and give them equal optical height."),
      pin(776, 82, "Bug", "'Work' nav link jumps to top", "The 'Work' link points to '#'. Link it to the case studies section (#work or /work) so clients land on the portfolio."),
    ],
  },
  {
    id: "app-dashboard",
    tag: "App · Dashboard",
    title: "Web App Onboarding & Empty-State QA",
    summary: "NaN KPI, dead-end empty state, faint progress, silent disabled button, naming drift.",
    boardName: "Sample: App Onboarding & Empty-State QA",
    accent: "cyan",
    capNote: "5 pins · fills the free AI cap",
    draw: drawAppDashboard,
    pins: [
      pin(1090, 368, "Bug", "Completion rate shows NaN%", "A new account divides by zero tasks. Show '—' or '0%' with a hint like 'Complete a task to see your rate'."),
      pin(820, 610, "Copy", "Empty state is a dead end", "'No data' gives no next step. Replace with a helpful headline, one sentence, and a 'Create your first project' button."),
      pin(420, 181, "Visual", "Checklist progress bar is nearly invisible", "Progress fill #1C2A44 on #162033 can't be seen. Use the brand cyan for the fill and make the bar 8px tall."),
      pin(1208, 212, "Bug", "Create Project disabled with no reason", "The button is greyed out on the free trial with no explanation. Enable it, or show a tooltip / helper text saying why and how to unlock it."),
      pin(160, 222, "Copy", "'Workspaces' vs 'Projects' naming drift", "The sidebar shows both 'Projects' and 'Workspaces' for the same idea. Pick one term and use it in the sidebar, checklist, and buttons."),
    ],
  },
];

function encodeCanvas(canvas) {
  let dataUrl = canvas.toDataURL("image/webp", 0.9);
  if (!dataUrl.startsWith("data:image/webp")) {
    dataUrl = canvas.toDataURL("image/png");
  }
  return dataUrl;
}

export function getTemplateById(id) {
  return REVIEW_TEMPLATES.find((t) => t.id === id) || null;
}

export function createTemplateBoard(id) {
  const tpl = getTemplateById(id);
  if (!tpl) return null;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  tpl.draw(ctx);
  const stamp = Date.now();
  return {
    id: `board-tpl-${tpl.id}-${stamp}`,
    name: tpl.boardName,
    templateId: tpl.id,
    imageDataUrl: encodeCanvas(canvas),
    imageWidth: W,
    imageHeight: H,
    createdAt: new Date().toISOString(),
    pins: tpl.pins.map((p, i) => ({
      id: `pin-${tpl.id}-${i + 1}-${stamp.toString(36)}`,
      xPct: p.xPct,
      yPct: p.yPct,
      title: p.title,
      note: p.note,
      priority: p.priority,
      status: "Open",
    })),
  };
}
