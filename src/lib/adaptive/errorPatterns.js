/**
 * Turns the server-computed step errors from one attempt into named
 * error-pattern keys the adaptive engine (and, eventually, the AI
 * report) can count per skill: "forgot the carry", "wrong borrow",
 * "table fact wrong", and so on, per section 7.
 */

const BOX_PREFIX_TO_ERROR_KEY = {
  addition: { carry: 'forgot_carry', digit: 'addition_fact_error' },
  subtraction: { borrow: 'wrong_borrow', digit: 'subtraction_fact_error' },
  multiplication: { carry: 'forgot_carry_multiplication', digit: 'multiplication_table_error' },
  division: { quotient: 'division_fact_error', remainder: 'remainder_tracking_error' },
};

/**
 * @param {string} operationKey one of 'addition' | 'subtraction' | 'multiplication' | 'division'
 * @param {Array<{ step: string, expected: string, given: string }>} stepErrors
 * @returns {string[]} one error key per wrong box (duplicates included; the caller counts them)
 */
export function classifyStepErrors(operationKey, stepErrors) {
  const mapping = BOX_PREFIX_TO_ERROR_KEY[operationKey];
  if (!mapping) return [];

  return stepErrors
    .map((error) => {
      const prefix = error.step.split('_')[0];
      return mapping[prefix] ?? null;
    })
    .filter(Boolean);
}

/**
 * Collapses a list of error keys (as classifyStepErrors returns) into
 * counts, e.g. ['forgot_carry', 'forgot_carry'] -> { forgot_carry: 2 }.
 *
 * @param {string[]} errorKeys
 * @returns {Record<string, number>}
 */
export function countErrorKeys(errorKeys) {
  /** @type {Record<string, number>} */
  const counts = {};
  for (const key of errorKeys) {
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}
