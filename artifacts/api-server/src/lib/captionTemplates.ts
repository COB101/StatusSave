const CURRENCY_SYMBOLS: Record<string, string> = {
  NGN: "₦",
  GHS: "GH₵",
  ZAR: "R",
  KES: "KSh",
  UGX: "USh",
  TZS: "TSh",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

const WHOLE_CURRENCIES = new Set(["NGN", "GHS", "KES", "UGX", "TZS"]);

const templates = [
  (name: string, price: string) =>
    `Available As Viewed\n\n${name}\n\n${price}\n\nFastest fingers first\n\nNationwide delivery\n\nDM to order`,
  (name: string, price: string) =>
    `New Arrival!\n\n${name}\n\nOnly ${price}\n\nLimited stock available\n\nOrder now before it sells out\n\nDM or click the link to order`,
  (name: string, price: string) =>
    `${name}\n\n${price}\n\nQuality guaranteed\n\nFast delivery nationwide\n\nSlide into DMs to order\n\nDon't sleep on this`,
  (name: string, price: string) =>
    `Just In!\n\n${name}\n\nGoing for ${price} only\n\nThis one will go fast\n\nContact us to order\n\nDelivery available`,
  (name: string, price: string) =>
    `${name}\n\n${price}\n\nAs seen, as sold\n\nWe deliver to your doorstep\n\nDM to place your order today`,
];

export function generateTemplateCaption(title: string, price: number, currency: string): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  const fractionDigits = WHOLE_CURRENCIES.has(currency) ? 0 : 2;
  const formattedNumber = Number(price).toLocaleString("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  const formattedPrice = `${symbol}${formattedNumber}`;
  const template = templates[Math.floor(Math.random() * templates.length)];
  return template(title, formattedPrice);
}
