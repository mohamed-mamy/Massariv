/** Assumption, section 12 decision 2. Shown as a fixed label. */
export const CURRENCY_LABEL = "أوقية";

export const MAX_AMOUNT = 999_999_999;

export function isValidAmount(amount: number): boolean {
  return Number.isInteger(amount) && amount > 0 && amount <= MAX_AMOUNT;
}

/** Integer addition only, so totals do not pick up binary fractions. */
export function sumAmounts(amounts: readonly number[]): number {
  let total = 0;
  for (const amount of amounts) {
    total += amount;
  }
  return total;
}

/**
 * One formatter setup: integers and a thousands separator.
 * Locale and numbering system are still open (sections 5 and 8), so the
 * caller must pass them. This module does not choose a default.
 */
export function createAmountFormatter(locale: string, numberingSystem?: string): Intl.NumberFormat {
  const options: Intl.NumberFormatOptions = {
    maximumFractionDigits: 0,
    useGrouping: true,
  };

  if (numberingSystem !== undefined) {
    return new Intl.NumberFormat(locale, { ...options, numberingSystem });
  }

  return new Intl.NumberFormat(locale, options);
}

let amountFormatter: Intl.NumberFormat | null = null;

/** Call this only after the open locale and numbering-system questions are answered. */
export function setAmountFormatter(locale: string, numberingSystem?: string): void {
  amountFormatter = createAmountFormatter(locale, numberingSystem);
}

export function clearAmountFormatter(): void {
  amountFormatter = null;
}

/**
 * Uses the shared formatter when a locale has been set.
 * Until then the integer is shown without grouping, because no locale is chosen.
 */
export function formatDisplayedAmount(amount: number): string {
  if (!amountFormatter) {
    return String(amount);
  }
  return amountFormatter.format(amount);
}
