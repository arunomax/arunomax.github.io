export const CHECKOUT_CONFIG = {
  brandName: "ListingStudio",
  plans: {
    oneTime: {
      label: "One-Time Pro + Listing Launch Pack",
      priceDisplay: "$48 USD one-time",
      // LIVE Stripe Payment Link (USD — Adaptive Pricing converts locally)
      stripePaymentLink: "https://buy.stripe.com/fZu5kEd5U9Bu9TFdPpejK0a",
    },
    monthly: {
      label: "Pro Monthly",
      priceDisplay: "$18 USD / month",
      // LIVE Stripe Payment Link (USD — Adaptive Pricing converts locally)
      stripePaymentLink: "https://buy.stripe.com/9B6aEY4zofZS8PBfXxejK08",
    },
  },
  bundleAssets: {
    auditChecklistMd: "./assets/listing-audit-checklist.md",
    listingTemplateCsv: "./assets/marketplace-listing-template.csv",
  },
  devUnlockCode: "LISTING-PRO-TEST", // Localhost-only (gated in app.js)
  // SHA-256 hash of production post-purchase unlock code (shown on checkout confirmation screen)
  proUnlockCodeHash: "20cd551368a025015616410abae7ec1e0e88de12b7a0f80516957660fb5dabff",
  // Cross-link to the sibling live tool on ArunoMax Labs
  crossLink: {
    enabled: true,
    url: "../realmargincalc/",
    title: "Listing ready? Check it actually makes money.",
    body: "Compare true net profit across Etsy, Amazon FBA, Shopify, TikTok Shop and eBay in RealMarginCalc.",
    cta: "Open RealMarginCalc →",
    newTab: false,
  },
};
