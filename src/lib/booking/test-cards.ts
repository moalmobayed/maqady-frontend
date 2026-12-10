import type { PaymentToken } from "./types";

/**
 * Checkout runs against the simulated payment provider: no card number is ever sent, only the
 * test token of the card typed. These are the test cards it knows.
 */
export const TEST_CARDS: { number: string; token: PaymentToken; brand: CardBrand; note: string }[] = [
  { number: "4242424242424242", token: "sim_card_visa", brand: "visa", note: "approved" },
  { number: "5555555555554444", token: "sim_card_mastercard", brand: "mastercard", note: "approved" },
  { number: "5078030000000011", token: "sim_card_meeza", brand: "meeza", note: "approved" },
  { number: "4000000000000002", token: "sim_card_declined", brand: "visa", note: "declined" },
  { number: "4000000000003184", token: "sim_card_slow", brand: "visa", note: "approved after a pause" },
  { number: "4000000000000341", token: "sim_card_slow_declined", brand: "visa", note: "declined after a pause" },
];

export type CardBrand = "visa" | "mastercard" | "meeza";

export function cardDigits(value: string): string {
  return value.replace(/\D/g, "").slice(0, 16);
}

/** "4242 4242 4242 4242" as it is typed. */
export function formatCardNumber(value: string): string {
  return cardDigits(value).replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** "08 / 29" as it is typed. */
export function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
}

export function brandOf(digits: string): CardBrand | null {
  if (/^507803/.test(digits)) return "meeza";
  if (/^4/.test(digits)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "mastercard";
  return null;
}

export type CardErrors = { number?: string; expiry?: string; cvc?: string };

/** Checks the card form; `now` is the month the expiry must not be before. */
export function validateCard(
  form: { number: string; expiry: string; cvc: string },
  now: Date,
): { errors: CardErrors; token: PaymentToken | null } {
  const errors: CardErrors = {};
  const digits = cardDigits(form.number);
  const card = TEST_CARDS.find((item) => item.number === digits);
  if (digits.length < 16) errors.number = "Enter the 16-digit card number.";
  else if (!card) errors.number = "This checkout is in test mode. Use one of the test cards below.";

  const expiry = /^(\d{2}) \/ (\d{2})$/.exec(form.expiry);
  const month = expiry ? Number(expiry[1]) : 0;
  const year = expiry ? 2000 + Number(expiry[2]) : 0;
  if (!expiry || month < 1 || month > 12) errors.expiry = "Enter the expiry as MM / YY.";
  else if (year * 12 + month < now.getFullYear() * 12 + now.getMonth() + 1) errors.expiry = "This card has expired.";

  if (!/^\d{3,4}$/.test(form.cvc)) errors.cvc = "Enter the 3 or 4 digits on the back.";

  return { errors, token: card && Object.keys(errors).length === 0 ? card.token : null };
}
