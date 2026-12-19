/* global process */
import { nextChargeDate, nextChargeFormRow } from "./nextCharge.js";

let failed = 0;
function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

const today = "2026-12-18";

console.log("--- Next charge date ---");
assert(nextChargeDate("2026-03-10", "yearly", today) === "2027-03-10", "Yearly: a year after the last payment");
assert(nextChargeDate("2026-12-01", "monthly", today) === "2027-01-01", "Monthly: across a new year");
assert(nextChargeDate("2026-01-31", "monthly", "2026-02-10") === "2026-02-28", "Monthly on the 31st: end of a short month");
assert(nextChargeDate("2026-01-31", "monthly", "2026-03-05") === "2026-03-31", "Monthly on the 31st: no drift after February");
assert(nextChargeDate("2024-02-29", "yearly", "2024-03-01") === "2025-02-28", "Yearly on Feb 29: Feb 28 in a common year");
assert(nextChargeDate("2026-12-15", "weekly", today) === "2026-12-22", "Weekly: 7 days");
assert(nextChargeDate("2026-12-15", "bi-weekly", today) === "2026-12-29", "Bi-weekly: 14 days");
assert(nextChargeDate("2024-12-18", "yearly", today) === today, "An old payment rolls forward to the first date from today");
assert(nextChargeDate(null, "yearly", today) === today, "Never paid: today");

console.log("--- Next charge form ---");
const paidSub = {
  nextTransactionId: "paid-row",
  recurringGroupId: "series-1",
  name: "Fake yearly",
  latestAmount: 113,
  baseAmount: 100,
  isTaxExclusive: true,
  taxRate: 13,
  category: "Subscription",
  cadence: "yearly",
  nextDate: null,
  lastPaidDate: "2026-12-10",
  isCreditCard: true,
  accountId: "card-1",
};
const paidRow = { id: "paid-row", is_paid: true, date: "2026-12-10" };
const scheduled = nextChargeFormRow(paidSub, [paidRow], today);
assert(scheduled.id === undefined, "Nothing scheduled: never edits the paid row, even when the Ledger has it");
assert(scheduled.recurringGroupId === "series-1", "Nothing scheduled: the new charge joins the same series");
assert(scheduled.date === "2027-12-10" && scheduled.is_paid === false, "Nothing scheduled: unpaid, on the next renewal date");
assert(scheduled.creditCardId === "card-1", "Nothing scheduled: keeps the card that pays for it");
assert(scheduled.isTaxExclusive && scheduled.baseAmount === 100, "Nothing scheduled: keeps the pre-tax amount");

const upcomingSub = { ...paidSub, nextTransactionId: "unpaid-row", nextDate: "2027-01-05" };
const unpaidRow = { id: "unpaid-row", is_paid: false, date: "2027-01-05" };
assert(nextChargeFormRow(upcomingSub, [paidRow, unpaidRow], today) === unpaidRow, "Scheduled: edits the Ledger's unpaid row");
const fallback = nextChargeFormRow(upcomingSub, null, today);
assert(fallback.id === "unpaid-row" && fallback.date === "2027-01-05", "Scheduled, Ledger not loaded: still edits that row");
assert(fallback.creditCardId === "card-1", "Scheduled, Ledger not loaded: saving doesn't move it off the card");
assert(nextChargeFormRow({ ...upcomingSub, isCreditCard: false, accountId: "checking" }, null, today).creditCardId === null, "Paid from Checking: no card");

if (failed > 0) {
  console.error(`\n${failed} test(s) failed`);
  process.exit(1);
}
console.log("\nAll next charge tests passed");
