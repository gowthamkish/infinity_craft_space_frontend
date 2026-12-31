// Festival banner dates — evergreen, no stale hard-coded year.
//
// Two kinds of festival:
//  - Computable every year: fixed calendar dates (Independence Day,
//    Christmas, New Year) and nth-weekday dates (Mother's Day = 2nd Sunday
//    of May, Father's Day = 3rd Sunday of June). These roll over forever.
//  - Lunar / panchang dates (Diwali, Raksha Bandhan, Eid, …): these cannot
//    be derived from the Gregorian calendar, so they are listed with
//    explicit known dates only. When the last listed date passes, that
//    festival simply stops appearing — we never guess a future date.
//    Add the next year's verified dates here when they are announced.

const DAY_MS = 24 * 60 * 60 * 1000;

// nth weekday of a month: weekday 0=Sunday … 6=Saturday, month 0-based.
export function nthWeekdayOfMonth(year, month, weekday, n) {
  const first = new Date(year, month, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + offset + (n - 1) * 7);
}

export const COMPUTABLE_FESTIVALS = [
  { name: "Mother's Day", emoji: "💐", query: "Mother", dateForYear: (y) => nthWeekdayOfMonth(y, 4, 0, 2) },
  { name: "Father's Day", emoji: "👔", query: "Father", dateForYear: (y) => nthWeekdayOfMonth(y, 5, 0, 3) },
  { name: "Independence Day", emoji: "🇮🇳", query: "Independence", dateForYear: (y) => new Date(y, 7, 15) },
  { name: "Christmas", emoji: "🎄", query: "Christmas", dateForYear: (y) => new Date(y, 11, 25) },
  { name: "New Year", emoji: "🎉", query: "New Year", dateForYear: (y) => new Date(y, 0, 1) },
];

// Explicit known dates for lunar festivals (month is 0-based).
// 2026 dates carried over from the previous banner; add verified future
// dates here — do not extrapolate.
export const DATED_FESTIVALS = [
  { name: "Buddha Purnima", emoji: "🙏", query: "Buddha Purnima", dates: [[2026, 4, 23]] },
  { name: "Eid al-Adha", emoji: "🌙", query: "Eid", dates: [[2026, 5, 6]] },
  { name: "Raksha Bandhan", emoji: "🪢", query: "Rakhi", dates: [[2026, 7, 9]] },
  { name: "Ganesh Chaturthi", emoji: "🐘", query: "Ganesh", dates: [[2026, 8, 14]] },
  { name: "Dussehra", emoji: "🏹", query: "Dussehra", dates: [[2026, 9, 2]] },
  { name: "Diwali", emoji: "🪔", query: "Diwali", dates: [[2026, 9, 20]] },
];

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Next occurrence (today counts) of one festival definition, or null. */
export function nextOccurrence(festival, now = new Date()) {
  const today = startOfDay(now);
  let candidates = [];
  if (festival.dateForYear) {
    candidates = [festival.dateForYear(today.getFullYear()), festival.dateForYear(today.getFullYear() + 1)];
  } else if (festival.dates) {
    candidates = festival.dates.map(([y, m, d]) => new Date(y, m, d));
  }
  const upcoming = candidates
    .map(startOfDay)
    .filter((d) => d >= today)
    .sort((a, b) => a - b)[0];
  if (!upcoming) return null;
  return {
    name: festival.name,
    emoji: festival.emoji,
    query: festival.query,
    date: upcoming,
    days: Math.round((upcoming - today) / DAY_MS),
  };
}

/**
 * The soonest festival within `windowDays` (default 45), or null when the
 * next one is further away — the banner hides rather than showing a stale
 * or far-off date.
 */
export function getUpcomingFestival(now = new Date(), windowDays = 45) {
  const all = [...COMPUTABLE_FESTIVALS, ...DATED_FESTIVALS]
    .map((f) => nextOccurrence(f, now))
    .filter(Boolean)
    .sort((a, b) => a.days - b.days);
  const next = all[0];
  return next && next.days <= windowDays ? next : null;
}

/**
 * Happy New Year banner window: 27 Dec – 7 Jan every year.
 * Starts after Christmas so the two banners never compete, and expires
 * automatically after 7 Jan — never a stale greeting. Returns the year
 * being welcomed and whether we are before ("eve") or on/after ("new")
 * 1 January, or null outside the window.
 */
export function getNewYearBanner(now = new Date()) {
  const month = now.getMonth(); // 0-based
  const day = now.getDate();
  if (month === 11 && day >= 27) {
    return { year: now.getFullYear() + 1, phase: "eve" };
  }
  if (month === 0 && day <= 7) {
    return { year: now.getFullYear(), phase: "new" };
  }
  return null;
}
