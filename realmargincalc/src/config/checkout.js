export const CHECKOUT_CONFIG = {
  brandName: "RealMarginCalc",
  plans: {
    monthly: {
      label: "Pro Monthly",
      priceDisplay: "$19 AUD / month",
      // LIVE Stripe Payment Link
      stripePaymentLink: "https://buy.stripe.com/28E8wQ1nc00U7Lx6mXejK00",
      paypalLink: "https://www.paypal.com/PLACEHOLDER_MONTHLY_19AUD",
    },
    lifetime: {
      label: "Lifetime Pro + Seller Pricing Bundle",
      priceDisplay: "$49 AUD one-time",
      // LIVE Stripe Payment Link
      stripePaymentLink: "https://buy.stripe.com/4gM8wQ0j8cNG5Dp4ePejK01",
      paypalLink: "https://www.paypal.com/PLACEHOLDER_LIFETIME_49AUD",
    },
  },
  bundleAssets: {
    csvTemplatePath: "./assets/realmargincalc-seller-pricing-template.csv",
    notionTemplateUrl: "https://notion.so/PLACEHOLDER_SELLER_PRICING_SHEET",
  },
  devUnlockCode: "REALMARGIN-PRO-TEST", // Localhost-only (gated in app.js)
  crossLink: {
    enabled: false,
    url: "../listing-studio/index.html",
    title: "Margin looks good? Now make the listing sell.",
    body: "Check your title truncation, tags and SEO score in ListingStudio.",
    cta: "Open ListingStudio →",
    newTab: false,
  },
};
