import { isValidLocalDate } from "../../lib/dates";

export type DateRange = {
  start: string;
  end: string;
};

/**
 * Applies a range only when both dates are valid and the start is not after the end.
 * An inverted range is rejected and the previous range stays in place (FR-E3).
 * Incomplete dates are not treated as that error; the previous range stays.
 */
export function nextAppliedRange(
  current: DateRange,
  from: string,
  to: string,
): { applied: DateRange; error: boolean } {
  if (!isValidLocalDate(from) || !isValidLocalDate(to)) {
    return { applied: current, error: false };
  }

  if (from > to) {
    return { applied: current, error: true };
  }

  return { applied: { start: from, end: to }, error: false };
}
