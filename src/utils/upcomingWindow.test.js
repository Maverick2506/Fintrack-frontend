/* global process */
import { getUpcomingUntil, upcomingBillsRange } from "./upcomingWindow.js";
import { groupLedgerRows, getLedgerGroupKey, summarizeLedgerGroup } from "./ledgerGroups.js";
import { inMonth } from "./debtPaymentRows.js";

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
  } else {
    console.error(`  [FAIL] ${message}`);
    process.exit(1);
  }
}

console.log("\n--- Upcoming stops at the next payday ---");
const today = "2026-12-23";
assert(getUpcomingUntil(today, "2027-01-07") === "2027-01-07", "it ends on the payday, into the next month and year");
assert(getUpcomingUntil(today, "2027-01-07T00:00:00.000Z") === "2027-01-07", "a timestamp counts by its date");
assert(getUpcomingUntil(today, null) === "2027-01-06", "no payday known: two weeks");
assert(getUpcomingUntil(today, undefined) === "2027-01-06", "forecast still loading: two weeks");
assert(getUpcomingUntil(today, today) === "2027-01-06", "a payday today doesn't end it");
assert(getUpcomingUntil(today, "2026-12-10") === "2027-01-06", "an old forecast's past payday doesn't end it");

console.log("\n--- Ledger: Upcoming and Later ---");
const until = "2027-01-07";
assert(getLedgerGroupKey("2027-01-07", today, until) === "upcoming", "a bill on the payday is Upcoming");
assert(getLedgerGroupKey("2027-01-08", today, until) === "later", "a bill the day after is Later");
assert(getLedgerGroupKey(today, today, until) === "today", "today stays Today");
assert(getLedgerGroupKey("2027-06-14", today) === "upcoming", "without a last day, every future row is Upcoming");

const rows = [
  { id: "febbox", date: "2027-11-23", type: "expense", amount: 34.99 },
  { id: "google", date: "2027-10-17", type: "expense", amount: 269.99 },
  { id: "uber", date: "2027-06-14", type: "expense", amount: 96 },
  { id: "gym2", date: "2027-01-19", type: "expense", amount: 15.81 },
  { id: "pay", date: "2027-01-07", type: "income", amount: 1500 },
  { id: "gym1", date: "2027-01-05", type: "expense", amount: 15.81 },
  { id: "today", date: "2026-12-23", type: "expense", amount: 5 },
  { id: "old", date: "2026-11-02", type: "expense", amount: 9 },
];
const groups = groupLedgerRows(rows, today, { sortByDate: true, upcomingUntil: until });
assert(groups.map((g) => g.key).join(",") === "upcoming,later,today,month:2026-11", "Later sits right below Upcoming");
assert(groups[1].label === "Later", "Later has its label");
const ids = (key) => groups.find((g) => g.key === key).rows.map((r) => r.id).join(",");
assert(ids("upcoming") === "gym1,pay", "Upcoming holds only what is due by the payday, soonest first");
assert(ids("later") === "gym2,uber,google,febbox", "yearly bills months away are in Later, soonest first");
assert(groups[1].days.map((d) => d.date).join(",") === "2027-01-19,2027-06-14,2027-10-17,2027-11-23", "Later's days run soonest first");
assert(summarizeLedgerGroup(groups[0].rows).moneyOut === 15.81, "Upcoming's total leaves the later bills out");
const all = groups.flatMap((g) => g.rows.map((r) => r.id));
assert(all.length === rows.length && new Set(all).size === rows.length, "every row is in exactly one section");
const asc = groupLedgerRows([...rows].reverse(), today, { sortByDate: true, dateDir: "asc", upcomingUntil: until });
assert(asc.map((g) => g.key).join(",") === "upcoming,later,month:2026-11,today", "oldest first keeps both on top");
const onlyLater = groupLedgerRows([rows[0]], today, { upcomingUntil: until });
assert(onlyLater.map((g) => g.key).join(",") === "later", "no empty Upcoming when only later rows match");

console.log("\n--- Dashboard: range of Upcoming Bills ---");
const now = upcomingBillsRange(2026, 12, "2027-01-07");
assert(now.start === "2026-12-01" && now.end === "2027-01-07", "the current month runs to the server's last day");
const other = upcomingBillsRange(2027, 2, null);
assert(other.start === "2027-02-01" && other.end === "2027-02-28", "another month runs to its own last day");
assert(upcomingBillsRange(2028, 2, undefined).end === "2028-02-29", "a server without upcomingUntil: the whole month, leap years too");
const bills = [{ date: "2026-12-30" }, { date: "2027-01-05T00:00:00.000Z" }, { date: "2027-01-08" }];
assert(inMonth(bills, now.start, now.end).length === 2, "bills early next month show up until the payday");

console.log("\nALL UPCOMING WINDOW TESTS PASSED");
