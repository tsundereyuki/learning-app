export function getBangkokDateString(date: Date = new Date()): string {
  // Format as YYYY-MM-DD in Asia/Bangkok timezone
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

/** The next Asia/Bangkok midnight (when daily quotas reset) as an ISO timestamp. */
export function getBangkokMidnightIso(date: Date = new Date()): string {
  // Bangkok is a fixed UTC+7 with no DST, so the next midnight is exactly 24h after today's.
  const todayMidnight = new Date(`${getBangkokDateString(date)}T00:00:00+07:00`);
  return new Date(todayMidnight.getTime() + 24 * 60 * 60 * 1000).toISOString();
}
