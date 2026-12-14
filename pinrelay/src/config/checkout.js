export const CHECKOUT_CONFIG = {
  brandName: "PinRelay",
  freeBoardLimit: 3,
  freePromptPinLimit: 5,
  plans: {
    launchPass: {
      label: "Launch Pass",
      priceDisplay: "$59 USD one-time",
      ctaLabel: "Unlock Launch Pass — $59 USD",
      paymentNote:
        "Apple Pay · Google Pay · Card · Link · UPI · Afterpay · Klarna · 14-day guarantee",
      // LIVE Payment Link (USD — Adaptive Pricing converts locally)
      paymentLink: "https://buy.stripe.com/9B600k7LA14YfdZ12DejK0c",
    },
    soloPro: {
      label: "Solo Pro",
      priceDisplay: "$15 USD / month",
      ctaLabel: "Start Solo Pro — $15 USD/mo",
      paymentNote: "Cancel anytime · Apple Pay · Google Pay · Card · Link · UPI · 14-day guarantee",
      // LIVE Payment Link (USD — Adaptive Pricing converts locally)
      paymentLink: "https://buy.stripe.com/9B67sMfe2fZS0j5dPpejK0b",
    },
  },
  devUnlockCode: "PINRELAY-PRO-TEST", // Strictly gated to localhost / 127.0.0.1 in app.js
  // SHA-256 hash of production post-purchase unlock code (trimmed uppercase)
  proUnlockCodeHash:
    "940350c499094e5a72d28e9968c28c678b5f259d946a987ea2e2f03329fe29ea",
  crossLink: {
    enabled: true,
    url: "../stepmorph/",
    title: "Same revision twice?",
    body: "Turn this round of feedback into a repeatable client SOP.",
    cta: "Build the SOP →",
    newTab: false,
  },
};
