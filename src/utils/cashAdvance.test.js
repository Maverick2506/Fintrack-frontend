/* global process */
import { defaultAdvanceName, isCashAdvance, checkCashAdvance, cashAdvanceToast } from "./cashAdvance.js";

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
  } else {
    console.error(`  [FAIL] ${message}`);
    process.exit(1);
  }
}

console.log("==================================================");
console.log("   CASH ADVANCE UNIT TESTS                        ");
console.log("==================================================");

const today = "2026-12-19";
const check = (amountRaw, date = today) => checkCashAdvance({ amountRaw, date, today });

assert(check("$1,300.50").canSave && check("$1,300.50").amount === 1300.5, "Parses $1,300.50");
assert(!check("").canSave && check("").error === null, "An empty amount can't be saved and shows no error");
assert(!check("0").canSave && !check("-5").canSave && /above \$0/.test(check("-5").error), "0 and negative amounts are refused");
assert(!check("5", "2026-12-20").canSave && check("5", "2026-11-09").canSave, "Future dates are refused, past dates are fine");
assert(!check("5", "").canSave, "A date is needed");

assert(isCashAdvance({ category: "Cash Advance" }) && !isCashAdvance({ category: "Other" }) && !isCashAdvance(null), "Knows a cash advance row");

const toast = (checking, card) => cashAdvanceToast({ amount: 300, alreadyIncluded: { checking, card } }, "CIBC");
assert(toast(false, false) === "$300.00 added to Checking and to what you owe on CIBC.", "Both balances changed");
assert(toast(true, false) === "$300.00 added to CIBC. Checking already included it.", "Only the card changed");
assert(toast(false, true) === "$300.00 added to Checking. CIBC's balance already included it.", "Only Checking changed");
assert(/Both balances already/.test(toast(true, true)), "Neither changed");
assert(check("12,50").amount === 12.5, "12,50 is twelve fifty, not 1250");
assert(["abc", "1.2.3"].every((v) => !check(v).canSave && /like 250/.test(check(v).error)), "An amount it can't read says so");
assert(defaultAdvanceName("CIBC") === "Cash advance from CIBC", "Default name");
assert(cashAdvanceToast({ isDuplicate: true }, "CIBC", 300) === "That $300.00 cash advance was already saved.", "A retry without an amount in the answer shows what was sent");
assert(/already saved/.test(cashAdvanceToast({ amount: "300.00", isDuplicate: true }, "CIBC")), "A retry says it was already saved");
