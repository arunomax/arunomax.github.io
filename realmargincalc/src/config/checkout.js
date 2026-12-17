export const CHECKOUT_CONFIG = {
  brandName: "RealMarginCalc",
  plans: {
    monthly: {
      label: "Pro Monthly",
      priceDisplay: "$18 USD / month",
      guarantee: "14-day guarantee",
      // LIVE Stripe Payment Link (USD)
      stripePaymentLink: "https://buy.stripe.com/8x2bJ22rgaFyd5R12DejK05",
    },
    lifetime: {
      label: "Lifetime Pro + Seller Pricing Bundle",
      priceDisplay: "$48 USD one-time",
      guarantee: "14-day guarantee",
      // LIVE Stripe Payment Link (USD)
      stripePaymentLink: "https://buy.stripe.com/9B64gAfe25le8PB7r1ejK06",
    },
  },
  bundleAssets: {
    csvTemplatePath: "./assets/realmargincalc-seller-pricing-template.csv",
  },
  devUnlockCode: "REALMARGIN-PRO-TEST", // Localhost-only (gated in app.js)
  // SHA-256 hash of production post-purchase unlock code (shown on Stripe confirmation screen)
  proUnlockCodeHash: "20a0cd483fb6bb4dbe39a46520cb276946e1b60c9d4233898638730fd058d529",
  // Cross-link to the sibling tool on the live hub (/realmargincalc/ -> /listingstudio/).
  crossLink: {
    enabled: true,
    url: "../listingstudio/",
    title: "Margin looks good? Now make it sell.",
    body: "Check title truncation, tags and SEO score in ListingStudio before you publish.",
    cta: "Open ListingStudio →",
    newTab: false,
  },
};
