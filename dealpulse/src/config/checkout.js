export const CHECKOUT_CONFIG = {
  brandName: "DealPulse",
  freeProposalLimit: 3,
  plans: {
    ninetyDayPass: {
      label: "90-Day Pass",
      priceDisplay: "$29 USD one-time",
      ctaLabel: "Unlock 90-Day Pass — $29 USD",
      paymentNote:
        "Apple Pay · Google Pay · Card · Link · UPI · Afterpay · Klarna · 14-day guarantee",
      // LIVE Payment Link (USD — Adaptive Pricing converts locally)
      paymentLink: "https://buy.stripe.com/6oU6oI6HwaFyc1N9z9ejK0g",
    },
    closerPro: {
      label: "Closer Pro",
      priceDisplay: "$14 USD / month",
      ctaLabel: "Start Closer Pro — $14 USD/mo",
      paymentNote:
        "Cancel anytime · Apple Pay · Google Pay · Card · Link · UPI · 14-day guarantee",
      // LIVE Payment Link (USD — Adaptive Pricing converts locally)
      paymentLink: "https://buy.stripe.com/eVq4gAd5UfZSaXJ26HejK0f",
    },
  },
  devUnlockCode: "DEALPULSE-PRO-TEST", // Strictly gated to localhost / 127.0.0.1 in app.js
  // SHA-256 hash of production post-purchase unlock code (trimmed uppercase)
  proUnlockCodeHash:
    "b78914cca57df5537ebd04f9c92fe337fd96acfc8b1f3163e4b694380f209b07",
  crossLink: {
    enabled: true,
    url: "../pinrelay/",
    title: "Proposal out, client wants changes?",
    body: "Collect exact visual feedback on one board instead of 40 emails.",
    cta: "Open PinRelay →",
    newTab: false,
  },
};
