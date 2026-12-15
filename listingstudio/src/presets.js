export const STARTER_PRESETS = [
  {
    id: "etsy-handmade",
    name: "Etsy Handmade",
    productName: "Ceramic Pour-Over Coffee Dripper",
    listing: {
      platform: "etsy",
      title: "Handmade Ceramic Pour-Over Coffee Dripper, Speckled Stoneware Single Cup Brewer",
      priceDisplay: "$42.00",
      rawTags: "ceramic dripper, pour over coffee, coffee dripper, handmade pottery, stoneware brewer, single cup coffee, coffee lover gift, slow coffee bar, ceramic coffee, kitchen gift, speckled ceramic, minimalist coffee, artisan dripper",
      bullets: [
        "Wheel-finished stoneware with a speckled satin glaze; each piece has small natural variations",
        "Single-cup cone fits standard size 02 paper filters and sits securely on most mugs and small carafes",
        "Wide viewing opening helps you monitor the brew while the ribbed interior supports an even drawdown",
      ].join("\n"),
      description:
        "Make a deliberate single cup with a handmade ceramic pour-over dripper shaped for a steady, approachable brew. The speckled stoneware body retains warmth, while the open base lets you watch the coffee level as it falls into your favorite mug. Its compact footprint suits a small kitchen, office coffee station, or weekend slow-coffee ritual.\n\nMeasures approximately 11.5cm wide x 8cm high. Use with size 02 paper filters. Hand washing is recommended to preserve the satin glaze. Because each dripper is finished by hand, subtle differences in speckle pattern and tone are part of the piece rather than defects.",
    },
  },
  {
    id: "amazon-fba",
    name: "Amazon FBA",
    productName: "Insulated Stainless Travel Tumbler 32oz",
    listing: {
      platform: "amazon",
      title: "Insulated Stainless Travel Tumbler 32oz, Leak-Resistant Lid, Reusable Water Bottle",
      priceDisplay: "$34.99",
      rawTags: "insulated water bottle, travel tumbler 32oz, stainless steel cup, leak resistant tumbler, reusable gym bottle",
      bullets: [
        "Double-wall vacuum insulation helps keep drinks cold during commutes, workouts, and long desk sessions",
        "32oz capacity with a tapered base designed to fit many standard vehicle cup holders",
        "Twist-on lid with a silicone seal and covered sip opening helps resist leaks when closed",
        "18/8 stainless steel interior resists retaining flavors between water, iced tea, and coffee",
        "Powder-coated exterior offers a secure grip; hand wash the body and rinse the lid after use",
      ].join("\n"),
      description:
        "Carry a full day of hydration in a reusable stainless travel tumbler sized for commutes, gym bags, and desk refills. The 32oz capacity reduces repeat trips to the tap, and double-wall vacuum insulation slows temperature changes without adding a bulky outer shell. A tapered lower section slides into many standard cup holders, while the powder-coated finish provides a comfortable grip.\n\nThe twist-on lid combines a silicone seal with a covered sip opening for practical spill resistance during everyday movement. Close the lid before placing the tumbler in a bag. The 18/8 stainless interior is suitable for water, iced coffee, tea, and other cold beverages. Do not use for carbonated drinks or in a microwave. Hand wash the tumbler body with warm soapy water and clean the lid components separately. Dimensions: approximately 25cm tall x 9cm wide at the rim. Weight when empty: approximately 430g.",
    },
  },
  {
    id: "shopify-dtc",
    name: "Shopify DTC",
    productName: "Merino Wool Everyday Crew Socks",
    listing: {
      platform: "shopify",
      title: "Merino Wool Everyday Crew Socks | Soft & Breathable",
      priceDisplay: "$28.00",
      rawTags: "merino wool socks, everyday crew socks, breathable socks, soft wool socks, work socks, travel socks, hiking crew socks, moisture wicking socks, natural fiber socks, gift for walkers",
      bullets: [
        "Merino-rich knit balances softness, breathability, and everyday temperature comfort",
        "Smooth toe seam and supportive arch band reduce bunching inside work shoes and trainers",
        "Reinforced heel and toe add durability without a bulky cushion underfoot",
      ].join("\n"),
      description:
        "An easy crew sock for commutes, office days, and light weekend walks. The merino-rich knit feels soft against the skin and helps manage warmth as your day moves between indoors and outside. A smooth toe seam sits comfortably in close-fitting shoes, while the supportive arch band helps the sock stay in place without a tight cuff.\n\nReinforced heels and toes handle regular rotation, and the midweight knit works across changing seasons without the bulk of a heavy hiking sock. The crew height pairs with trainers, boots, and casual workwear.\n\nFabric: 68% merino wool, 29% recycled nylon, 3% elastane. Machine wash cold on a gentle cycle and lay flat to dry. Available in charcoal, oat, and forest, in sizes S/M and L/XL. Each order contains one pair. Refer to the size guide for foot-length measurements before choosing your size.",
    },
  },
  {
    id: "tiktok-shop",
    name: "TikTok Shop",
    productName: "Magnetic LED Vanity Mirror",
    listing: {
      platform: "tiktok",
      title: "Magnetic LED Vanity Mirror with 3 Light Modes",
      priceDisplay: "$29.50",
      rawTags: "led vanity mirror, magnetic mirror, makeup mirror, travel mirror, rechargeable mirror, 3 light modes, desk mirror, beauty lighting",
      bullets: [
        "Switch between warm, neutral, and cool light with a tap to match your room or routine",
        "Magnetic backing attaches to the included desk stand or a suitable flat steel surface",
        "Rechargeable mirror detaches for close-up touch-ups and packs flat in the supplied travel sleeve",
      ].join("\n"),
      description:
        "See your routine in a different light with a slim LED vanity mirror that snaps on and off its magnetic stand. Choose warm, neutral, or cool illumination and hold the brightness control to adjust the level for morning makeup, video calls, or evening skincare.\n\nLift the mirror away for handheld touch-ups, then return it to the stand for hands-free use. The flat profile slides into the included travel sleeve for a suitcase or desk drawer. A built-in rechargeable battery powers the light ring, and a USB-C charging cable is included. Mirror size: 17cm x 22cm. Stand, travel sleeve, and charging cable are included; wall adapter is not included. Wipe the mirror surface with the supplied soft cloth and keep the charging port dry.",
    },
  },
];

export function getStarterPreset(id) {
  return STARTER_PRESETS.find((preset) => preset.id === id) || null;
}

export function resolveResetListing(id, fallbackListing) {
  const preset = getStarterPreset(id);
  return { ...(preset ? preset.listing : fallbackListing) };
}
