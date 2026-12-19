import { addDaysToDateStr } from "./dateUtils.js";
import { addMonthsToDateStr } from "./ledgerPaging.js";

/**
 * The first date after lastPaidDate that falls on the cadence and is not before today (YYYY-MM-DD).
 * Always counts from lastPaidDate, so a charge on the 31st doesn't drift after a short month.
 */
export const nextChargeDate = (lastPaidDate, cadence, today) => {
  const stepFrom = {
    weekly: (n) => addDaysToDateStr(lastPaidDate, 7 * n),
    "bi-weekly": (n) => addDaysToDateStr(lastPaidDate, 14 * n),
    monthly: (n) => addMonthsToDateStr(lastPaidDate, n),
    yearly: (n) => addMonthsToDateStr(lastPaidDate, 12 * n),
  }[cadence];
  if (!lastPaidDate || !stepFrom) return today;
  let n = 1;
  while (stepFrom(n) < today) n++;
  return stepFrom(n);
};

/**
 * What the transaction form opens with for a subscription's next charge.
 * With an unpaid charge (nextDate set), that row: the Ledger's copy if it has one, else one built from the
 * subscription. With none, the server's nextTransactionId is the last PAID row, so it must not be edited:
 * the form gets no id and saves a new unpaid charge in the same series.
 */
export const nextChargeFormRow = (sub, ledgerRows, today) => {
  if (sub.nextDate) {
    const match = (ledgerRows || []).find((t) => t.id === sub.nextTransactionId);
    if (match) return match;
  }
  return {
    ...(sub.nextDate ? { id: sub.nextTransactionId } : {}),
    recurringGroupId: sub.recurringGroupId,
    type: "expense",
    name: sub.name,
    amount: sub.latestAmount,
    category: sub.category,
    date: sub.nextDate || nextChargeDate(sub.lastPaidDate, sub.cadence, today),
    recurrence: sub.cadence,
    creditCardId: sub.isCreditCard ? sub.accountId : null,
    isTaxExclusive: sub.isTaxExclusive,
    taxRate: sub.taxRate,
    baseAmount: sub.baseAmount,
    is_paid: false,
  };
};
