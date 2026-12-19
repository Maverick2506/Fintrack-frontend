import { formatCurrency } from "./formatUtils.js";
import { parseStatementAmount } from "./statementSync.js";

// Cash advance: money borrowed on a card and put into Checking (POST /credit-cards/:id/cash-advance).
// It raises both balances and is neither income nor spending.

export const CASH_ADVANCE_CATEGORY = "Cash Advance";

export const isCashAdvance = (row) => row?.category === CASH_ADVANCE_CATEGORY;

/** The name a cash advance gets when none is typed (the server uses the same one) */
export const defaultAdvanceName = (cardName) => `Cash advance from ${cardName}`;

/** Checks the form: { canSave, amount, error }. error is null while the amount is still empty. */
export const checkCashAdvance = ({ amountRaw, date, today }) => {
  const amount = parseStatementAmount(amountRaw);
  if (amount === null) {
    const typed = String(amountRaw ?? "").trim() !== "";
    return { canSave: false, amount: null, error: typed ? "Enter an amount like 250.00." : null };
  }
  if (amount <= 0) return { canSave: false, amount, error: "Enter an amount above $0." };
  if (!date) return { canSave: false, amount, error: "Pick the date you took it out." };
  if (date > today) return { canSave: false, amount, error: "A cash advance can't be dated in the future." };
  return { canSave: true, amount, error: null };
};

/**
 * Toast after saving. A balance set or synced after the advance's date already includes it, so the
 * server leaves that side alone; say which, or it looks like the save only half worked.
 */
export const cashAdvanceToast = (saved, cardName, sentAmount) => {
  // A retry answered with a 409 carries no amount
  const amount = formatCurrency(saved?.amount ?? sentAmount);
  if (saved?.isDuplicate) return `That ${amount} cash advance was already saved.`;
  const { checking, card } = saved?.alreadyIncluded || {};
  if (checking && card) return `${amount} cash advance saved. Both balances already included it.`;
  if (checking) return `${amount} added to ${cardName}. Checking already included it.`;
  if (card) return `${amount} added to Checking. ${cardName}'s balance already included it.`;
  return `${amount} added to Checking and to what you owe on ${cardName}.`;
};
