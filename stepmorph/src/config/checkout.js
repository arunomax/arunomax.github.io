export const CHECKOUT_CONFIG = {
  brandName: "StepMorph",
  freeGuideLimit: 5,
  plans: {
    starterPack: {
      label: "Solo Starter Pack",
      priceDisplay: "$49 USD one-time",
      ctaLabel: "Unlock Solo Starter Pack — $49 USD",
      paymentNote:
        "Apple Pay · Google Pay · Card · Link · UPI · Afterpay · Klarna · 14-day guarantee",
      // LIVE Payment Link (USD — Adaptive Pricing converts locally)
      paymentLink: "https://buy.stripe.com/cNibJ2d5U6pi9TF6mXejK0e",
    },
    creatorPro: {
      label: "Creator Pro",
      priceDisplay: "$16 USD / month",
      ctaLabel: "Start Creator Pro — $16 USD/mo",
      paymentNote: "Cancel anytime · Apple Pay · Google Pay · Card · Link · UPI",
      // LIVE Payment Link (USD — Adaptive Pricing converts locally)
      paymentLink: "https://buy.stripe.com/28E28s1nceVOfdZeTtejK0d",
    },
  },
  devUnlockCode: "STEPMORPH-PRO-TEST", // Strictly gated to localhost / 127.0.0.1 in app.js
  // SHA-256 hash of production post-purchase unlock code (trimmed uppercase)
  proUnlockCodeHash:
    "755b608f4ae163f10251aca8bc1fff458904899ffcac0c04c6cd2e61a83be79c",
  crossLink: {
    enabled: true,
    url: "../dealpulse/",
    title: "This SOP is a deliverable.",
    body: "Package it in a tracked proposal and charge for the process.",
    cta: "Send it in DealPulse →",
    newTab: false,
  },
};
