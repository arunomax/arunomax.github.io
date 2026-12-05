export const PLATFORM_RULES = {
  etsy: {
    id: "etsy",
    name: "Etsy",
    titleMax: 140,
    titleIdeal: 90,
    mobileCutoff: 58,
    maxTags: 13,
    tagMaxChars: 20,
    bulletTarget: 0,
    descMinChars: 300,
    domainLabel: "etsy.com › listing",
    tip: "Front-load primary noun in first 58 chars; use all 13 multi-word tags (<=20 chars each); avoid repeating single words unnecessarily.",
  },
  amazon: {
    id: "amazon",
    name: "Amazon",
    titleMax: 200,
    titleIdeal: 150,
    mobileCutoff: 80,
    maxTags: 5,
    tagMaxChars: 50,
    bulletTarget: 5,
    descMinChars: 500,
    domainLabel: "amazon.com › dp",
    tip: "Keep Brand + Core Product + Key Spec in first 80 chars for mobile; avoid promotional claims ('Best', 'Free Shipping', '100%').",
  },
  shopify: {
    id: "shopify",
    name: "Shopify (Google SEO)",
    titleMax: 70,
    titleIdeal: 58,
    mobileCutoff: 55,
    maxTags: 10,
    tagMaxChars: 35,
    bulletTarget: 3,
    descMinChars: 400,
    domainLabel: "yourstore.com › products",
    tip: "Meta title under 60 chars prevents Google truncation; include material, use-case, and shipping/warranty clarity.",
  },
  tiktok: {
    id: "tiktok",
    name: "TikTok Shop",
    titleMax: 255,
    titleIdeal: 75,
    mobileCutoff: 45,
    maxTags: 8,
    tagMaxChars: 25,
    bulletTarget: 3,
    descMinChars: 250,
    domainLabel: "shop.tiktok.com › item",
    tip: "First 45 chars show on video product anchor cards; keep title punchy and lead with the visible hook.",
  },
};

export const FLUFF_PHRASES = [
  "best seller",
  "100% guaranteed",
  "free shipping",
  "cheap",
  "number one",
  "#1",
  "amazing quality",
  "must have",
  "limited time",
  "buy now",
];

export const SAMPLE_LISTING = {
  platform: "etsy",
  title: "Handmade Matte Ceramic Coffee Mug 12oz - Speckled Stoneware Tea Cup, Dishwasher Safe Gift for Coffee Lovers",
  rawTags: "ceramic mug, coffee mug, stoneware cup, handmade pottery, gift for coffee lover, ceramic mug, speckled mug, 12oz mug, housewarming gift, tea cup, cozy kitchen gift, modern pottery, artisan mug, morning coffee",
  bullets: [
    "12oz capacity (355ml) — sized for pour-over, espresso, or loose-leaf tea",
    "Lead-free stoneware glaze — dishwasher and microwave safe for daily use",
    "Double-boxed recycled packaging — ships with breakage replacement guarantee",
  ].join("\n"),
  description:
    "Brew your morning pour-over in a wheel-thrown speckled stoneware mug built for everyday warmth. Each 12oz cup features a heat-retaining ceramic wall, comfortable thumb-rest handle, and satin matte exterior.\n\nDimensions: 9.5cm tall x 8.5cm wide. Weight: 340g. Safe for dishwasher top rack and microwave reheating. Ideal as a minimalist housewarming, birthday, or home-office desk gift.",
  priceDisplay: "$34.00",
};

export function auditListing(input) {
  const rule = PLATFORM_RULES[input.platform] || PLATFORM_RULES.etsy;
  const title = (input.title || "").trim();
  const description = (input.description || "").trim();
  const bullets = (input.bullets || "")
    .split(/\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  // Parse, deduplicate (case-insensitive), and validate tags
  const rawList = (input.rawTags || "")
    .split(/[,|\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const seen = new Set();
  const uniqueTags = [];
  const duplicates = [];
  const overLimitTags = [];

  for (const tag of rawList) {
    const key = tag.toLowerCase();
    if (seen.has(key)) {
      duplicates.push(tag);
    } else {
      seen.add(key);
      uniqueTags.push(tag);
      if (tag.length > rule.tagMaxChars) {
        overLimitTags.push({ tag, len: tag.length });
      }
    }
  }

  const trimmedTags = uniqueTags.slice(0, rule.maxTags);
  const overflowTagCount = Math.max(0, uniqueTags.length - rule.maxTags);

  // Detect promo/policy fluff
  const combinedLower = `${title}\n${bullets.join("\n")}\n${description}`.toLowerCase();
  const flaggedPhrases = FLUFF_PHRASES.filter((p) => combinedLower.includes(p));

  // Score calculation (0-100 deterministic checklist)
  const checks = [];
  let score = 0;

  // 1. Title length & mobile hook (30 pts)
  const titleInMax = title.length > 0 && title.length <= rule.titleMax;
  const titleGoodLen = title.length >= 25 && title.length <= rule.titleIdeal + 20;
  if (titleInMax && titleGoodLen) {
    score += 30;
    checks.push({ status: "pass", label: `Title length (${title.length}/${rule.titleMax} chars) fits ${rule.name} limits.` });
  } else if (titleInMax) {
    score += 18;
    checks.push({ status: "warn", label: `Title (${title.length}/${rule.titleMax} chars) is valid but could be tighter around ~${rule.titleIdeal} chars.` });
  } else {
    checks.push({ status: "fail", label: `Title (${title.length}/${rule.titleMax} chars) is ${title.length === 0 ? "empty" : "over platform limit"}.` });
  }

  // 2. Tag utilization & length (30 pts)
  const tagCoverage = Math.min(1, trimmedTags.length / Math.max(1, rule.maxTags));
  if (trimmedTags.length === rule.maxTags && overLimitTags.length === 0 && duplicates.length === 0) {
    score += 30;
    checks.push({ status: "pass", label: `All ${rule.maxTags} unique tags valid (<= ${rule.tagMaxChars} chars each).` });
  } else {
    const pts = Math.round(tagCoverage * 22) - (overLimitTags.length * 2) - (duplicates.length > 0 ? 3 : 0);
    score += Math.max(0, pts);
    if (duplicates.length > 0) {
      checks.push({ status: "warn", label: `Removed ${duplicates.length} duplicate tag(s): ${duplicates.join(", ")}.` });
    }
    if (overLimitTags.length > 0) {
      checks.push({ status: "fail", label: `${overLimitTags.length} tag(s) exceed ${rule.tagMaxChars} chars: ${overLimitTags.map((x) => `${x.tag} (${x.len})`).join(", ")}.` });
    }
    if (overflowTagCount > 0) {
      checks.push({ status: "warn", label: `${overflowTagCount} extra tag(s) beyond ${rule.name}'s ${rule.maxTags}-tag cap were trimmed.` });
    }
    if (trimmedTags.length < rule.maxTags) {
      checks.push({ status: "warn", label: `Using ${trimmedTags.length}/${rule.maxTags} available tag slots — add ${rule.maxTags - trimmedTags.length} more buyer phrases.` });
    }
  }

  // 3. Description & bullets (25 pts)
  const descWords = description ? description.split(/\s+/).length : 0;
  if (description.length >= rule.descMinChars && (rule.bulletTarget === 0 || bullets.length >= rule.bulletTarget)) {
    score += 25;
    checks.push({ status: "pass", label: `Copy depth solid (${descWords} words, ${bullets.length} scannable bullet(s)).` });
  } else {
    score += description.length >= 120 ? 14 : 5;
    checks.push({ status: "warn", label: `Expand description to >=${rule.descMinChars} chars${rule.bulletTarget ? ` and aim for ${rule.bulletTarget} feature bullets` : ""}.` });
  }

  // 4. Policy / fluff hygiene (15 pts)
  if (flaggedPhrases.length === 0) {
    score += 15;
    checks.push({ status: "pass", label: "Zero promotional fluff or policy-risky claims detected." });
  } else {
    score += 5;
    checks.push({ status: "warn", label: `Avoid spam/promo phrases (${flaggedPhrases.join(", ")}) — replace with concrete specs.` });
  }

  const mobilePreview =
    title.length > rule.mobileCutoff ? `${title.slice(0, rule.mobileCutoff).trimEnd()}…` : title;
  const desktopPreview =
    title.length > rule.titleIdeal ? `${title.slice(0, rule.titleIdeal).trimEnd()}…` : title;

  return {
    rule,
    score: Math.max(0, Math.min(100, score)),
    titleLen: title.length,
    descWords,
    bulletCount: bullets.length,
    uniqueTags,
    trimmedTags,
    duplicates,
    overLimitTags,
    overflowTagCount,
    flaggedPhrases,
    mobilePreview,
    desktopPreview,
    checks,
  };
}
