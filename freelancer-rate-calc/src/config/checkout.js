export const CHECKOUT_CONFIG = {
  proBundle: {
    title: "Freelancer Rate & Quoting Pro Bundle",
    priceDisplay: "$24 USD one-time",
    // LIVE Stripe Payment Link (USD — Adaptive Pricing converts locally)
    stripePaymentLink: "https://buy.stripe.com/eVqbJ2c1QfZSaXJaDdejK07",
    assets: {
      ratePlannerCsv: "./assets/freelancer-rate-planner-template.csv",
      proposalTemplateMd: "./assets/client-proposal-template.md",
      invoiceTemplateHtml: "./assets/freelancer-invoice-template.html",
    },
  },
  devUnlockCode: "FREELANCE-PRO-TEST", // Localhost-only (gated in app.js)
  // SHA-256 hash of production post-purchase unlock code (shown on checkout confirmation screen)
  proUnlockCodeHash: "457fc9ba44e90db896424a8b14953febe40dbf1bf28d2a168026cd383cbf34b1",
  crossLink: {
    enabled: true,
    url: "../dealpulse/",
    title: "Got your true rate? Put it in a proposal.",
    body: "Send a tracked, branded proposal with a sticky accept button.",
    cta: "Build the proposal →",
    newTab: false,
  },
};
