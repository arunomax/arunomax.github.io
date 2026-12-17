import { DEFAULT_SAMPLE_INPUTS } from "./engine.js";

export const SELLER_STARTER_PRESETS = [
  {
    id: "etsy-handmade",
    label: "Etsy Handmade",
    skuName: DEFAULT_SAMPLE_INPUTS.skuName,
    sellingPrice: DEFAULT_SAMPLE_INPUTS.sellingPrice,
    cogs: DEFAULT_SAMPLE_INPUTS.cogs,
    sellerShipping: DEFAULT_SAMPLE_INPUTS.sellerShipping,
    buyerShipping: DEFAULT_SAMPLE_INPUTS.buyerShipping,
    adSpend: DEFAULT_SAMPLE_INPUTS.adSpend,
    returnReservePct: DEFAULT_SAMPLE_INPUTS.returnReservePct,
  },
  {
    id: "amazon-fba",
    label: "Amazon FBA",
    skuName: "Silicone Kitchen Mat",
    sellingPrice: 29.99,
    cogs: 6.5,
    sellerShipping: 0,
    buyerShipping: 0,
    adSpend: 4.5,
    returnReservePct: 5,
  },
  {
    id: "shopify-dtc",
    label: "Shopify DTC",
    skuName: "Organic Cotton Hoodie",
    sellingPrice: 68.0,
    cogs: 21.0,
    sellerShipping: 7.5,
    buyerShipping: 0,
    adSpend: 12.0,
    returnReservePct: 8,
  },
  {
    id: "tiktok-shop",
    label: "TikTok Shop",
    skuName: "Viral LED Sunset Lamp",
    sellingPrice: 34.99,
    cogs: 8.2,
    sellerShipping: 5.2,
    buyerShipping: 0,
    adSpend: 6.5,
    returnReservePct: 6,
  },
];

export const DEFAULT_PRESET_ID = SELLER_STARTER_PRESETS[0].id;

export function getSellerPresetById(id) {
  return SELLER_STARTER_PRESETS.find((preset) => preset.id === id) || null;
}
