// Madrid-time helpers. Everything the team sees and every "today" is Madrid time.
const TZ = 'Europe/Madrid';

export function madrid(d = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short',
    }).formatToParts(d).map(p => [p.type, p.value])
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  // offset = Madrid wall clock minus UTC
  const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, hour, minute);
  const offMin = Math.round((wall - Math.floor(d.getTime() / 60000) * 60000) / 60000);
  const sign = offMin >= 0 ? '+' : '-';
  const a = Math.abs(offMin);
  const offset = `${sign}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  return { date, hour, minute, offset, weekday, ms: d.getTime() };
}

export const today = () => madrid().date;

export function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
}

// Skip Sundays (nobody calls on Sunday).
export function workday(dateStr) {
  const d = new Date(dateStr + 'T12:00:00Z');
  return d.getUTCDay() === 0 ? addDays(dateStr, 1) : dateStr;
}

// ISO datetime at a Madrid wall-clock time on a date.
export function at(dateStr, hh, mm = 0) {
  const probe = madrid(new Date(`${dateStr}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00Z`));
  return `${dateStr}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00${probe.offset}`;
}

export function inMinutes(min) {
  const m = madrid(new Date(Date.now() + min * 60000));
  return at(m.date, m.hour, m.minute);
}

// Sales months from the manual: month 1 = 18 Dec – 17 Jan, etc.
export function salesMonths(start) {
  const out = [];
  let s = start;
  for (let i = 0; i < 3; i++) {
    const d = new Date(s + 'T12:00:00Z');
    d.setUTCMonth(d.getUTCMonth() + 1);
    const next = d.toISOString().slice(0, 10);
    out.push({ n: i + 1, start: s, end: addDays(next, -1) });
    s = next;
  }
  return out;
}

export function currentMonth(start, date = today()) {
  const ms = salesMonths(start);
  return ms.find(m => date >= m.start && date <= m.end) || (date < ms[0].start ? ms[0] : ms[ms.length - 1]);
}
