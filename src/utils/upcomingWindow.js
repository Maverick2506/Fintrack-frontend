import { addDaysToDateStr } from "./dateUtils.js";

// How far Upcoming reaches when no payday is known: one two-week pay period
export const UPCOMING_FALLBACK_DAYS = 14;

/**
 * The last day "Upcoming" lists (YYYY-MM-DD): the next payday itself, or two weeks from today when
 * no payday is known (still loading, offline, or an old forecast whose payday has passed).
 * nextPayday comes from GET /forecast. The backend's getUpcomingUntil follows the same rule.
 */
export const getUpcomingUntil = (todayStr, nextPayday) => {
  const payday = String(nextPayday || "").slice(0, 10);
  return payday > todayStr ? payday : addDaysToDateStr(todayStr, UPCOMING_FALLBACK_DAYS);
};

/**
 * First and last day of the Dashboard's Upcoming Bills for a year and a 1-12 month. The server sends
 * upcomingUntil for the current month only; every other month runs to its own last day.
 */
export const upcomingBillsRange = (year, month, upcomingUntil) => {
  const ym = `${year}-${String(month).padStart(2, "0")}`;
  const lastDay = new Date(Date.UTC(year, month, 0, 12)).getUTCDate();
  return { start: `${ym}-01`, end: upcomingUntil || `${ym}-${String(lastDay).padStart(2, "0")}` };
};
