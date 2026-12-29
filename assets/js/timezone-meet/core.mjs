export const SLOT_MINUTES = 30;
export const SLOT_MS = SLOT_MINUTES * 60 * 1000;
export const DAY_START_MINUTE = 0;
export const DAY_END_MINUTE = 24 * 60;
export const SLOTS_PER_DAY = (DAY_END_MINUTE - DAY_START_MINUTE) / SLOT_MINUTES;

export const TIME_PRESETS = [
  { id: 'morning', label: '上午', startMinute: 8 * 60, endMinute: 12 * 60 },
  { id: 'afternoon', label: '下午', startMinute: 13 * 60, endMinute: 18 * 60 },
  { id: 'evening', label: '晚上', startMinute: 19 * 60, endMinute: 23 * 60 },
  { id: 'daytime', label: '白天', startMinute: 8 * 60, endMinute: 22 * 60 },
  { id: 'allday', label: '全天', startMinute: 0, endMinute: 24 * 60 },
];

export const DEFAULT_TIMEZONES = [
  { id: 'Asia/Shanghai', label: '北京', short: 'CST / UTC+8', code: 'BJ' },
  { id: 'America/Los_Angeles', label: '洛杉矶', short: 'PT', code: 'LA' },
  { id: 'America/New_York', label: '纽约', short: 'ET', code: 'NY' },
];

export const EXTRA_TIMEZONES = [
  { id: 'Asia/Tokyo', label: '东京', code: 'TYO' },
  { id: 'Asia/Singapore', label: '新加坡', code: 'SG' },
  { id: 'Asia/Hong_Kong', label: '香港', code: 'HK' },
  { id: 'Asia/Taipei', label: '台北', code: 'TPE' },
  { id: 'Asia/Seoul', label: '首尔', code: 'SEL' },
  { id: 'Europe/London', label: '伦敦', code: 'LON' },
  { id: 'Europe/Paris', label: '巴黎', code: 'PAR' },
  { id: 'Europe/Berlin', label: '柏林', code: 'BER' },
  { id: 'America/Chicago', label: '芝加哥', code: 'CHI' },
  { id: 'America/Toronto', label: '多伦多', code: 'TOR' },
  { id: 'America/Vancouver', label: '温哥华', code: 'VAN' },
  { id: 'Australia/Sydney', label: '悉尼', code: 'SYD' },
  { id: 'UTC', label: 'UTC', code: 'UTC' },
];

export const MAX_COMPARE_TIMEZONES = 3;

const ALL_KNOWN_TZ_LABELS = new Map(
  [...DEFAULT_TIMEZONES, ...EXTRA_TIMEZONES].map((z) => [z.id, z.label])
);

const ALL_KNOWN_TZ_CODES = new Map(
  [...DEFAULT_TIMEZONES, ...EXTRA_TIMEZONES].map((z) => [z.id, z.code])
);

const formatterCache = new Map();

function getFormatter(timeZone) {
  let fmt = formatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    formatterCache.set(timeZone, fmt);
  }
  return fmt;
}

export function isValidTimeZone(tz) {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
  try {
    getFormatter(tz);
    return true;
  } catch {
    return false;
  }
}

export function getTimeZoneLabel(tz) {
  return ALL_KNOWN_TZ_LABELS.get(tz) || tz;
}

export function getTimeZoneShortCode(tz) {
  const known = ALL_KNOWN_TZ_CODES.get(tz);
  if (known) return known;
  const parts = String(tz).split('/');
  const city = parts[parts.length - 1].replace(/_/g, ' ');
  return city.slice(0, 3).toUpperCase();
}

function dateDiffDays(aStr, bStr) {
  const a = parseDateStr(aStr);
  const b = parseDateStr(bStr);
  const diffMs = Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day);
  return Math.round(diffMs / (24 * 60 * 60 * 1000));
}

/**
 * Format a UTC slot in `compareTz` relative to `refDateStr` (the primary timezone's date).
 * Returns `{ timeStr, dayDiff, isNight }` for compact multi-timezone axis labels.
 */
export function formatAxisComparison(utcSlot, refDateStr, compareTz) {
  const local = utcSlotToLocal(utcSlot, compareTz);
  const dayDiff = dateDiffDays(refDateStr, local.dateStr);
  const hour = Math.floor(local.minuteOfDay / 60);
  return {
    timeStr: formatMinuteOfDay(local.minuteOfDay),
    dayDiff,
    isNight: hour >= 0 && hour < 7,
  };
}

export function getTimeZoneOffsetText(tz, refMs = Date.now()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date(refMs));
    const found = parts.find((p) => p.type === 'timeZoneName');
    return found ? found.value : '';
  } catch {
    return '';
  }
}

export function formatMinuteOfDay(minute) {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(minute)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDatePartsInTz(epochMs, timeZone) {
  const parts = getFormatter(timeZone).formatToParts(new Date(epochMs));
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = Number(part.value);
  }
  // Intl may emit hour === 24 at midnight in some environments.
  const hour = map.hour === 24 ? 0 : map.hour;
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour,
    minute: map.minute,
    dateStr: `${map.year}-${String(map.month).padStart(2, '0')}-${String(map.day).padStart(2, '0')}`,
    minuteOfDay: hour * 60 + map.minute,
  };
}

function parseDateStr(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr));
  if (!match) throw new Error(`Invalid date string: ${dateStr}`);
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

/**
 * Convert a local wall-clock date + minuteOfDay in `timeZone` to an integer
 * UTC 30-minute slot index. Uses two-pass offset refinement for DST accuracy.
 */
export function localToUtcSlot(dateStr, minuteOfDay, timeZone) {
  const { year, month, day } = parseDateStr(dateStr);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);

  let guessMs = naiveUtcMs;
  for (let i = 0; i < 3; i += 1) {
    const local = getDatePartsInTz(guessMs, timeZone);
    const localAsUtcMs = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, 0, 0);
    const diffMs = naiveUtcMs - localAsUtcMs;
    if (diffMs === 0) break;
    guessMs += diffMs;
  }
  return Math.round(guessMs / SLOT_MS);
}

export function utcSlotToLocal(utcSlot, timeZone) {
  return getDatePartsInTz(utcSlot * SLOT_MS, timeZone);
}

/**
 * Expand a local [startMinute, endMinute) interval across one or more dates
 * into integer UTC 30-minute slot indices.
 */
export function buildSlotsForMinuteRange(dateStrs, startMinute, endMinute, timeZone) {
  if (!Array.isArray(dateStrs) || dateStrs.length === 0) return [];
  if (!Number.isFinite(startMinute) || !Number.isFinite(endMinute) || endMinute <= startMinute) {
    return [];
  }
  const start = Math.max(DAY_START_MINUTE, startMinute);
  const end = Math.min(DAY_END_MINUTE, endMinute);
  const out = [];
  for (const dateStr of dateStrs) {
    for (let m = start; m < end; m += SLOT_MINUTES) {
      if (isNonexistentLocalSlot(dateStr, m, timeZone)) continue;
      out.push(localToUtcSlot(dateStr, m, timeZone));
    }
  }
  return Array.from(new Set(out)).sort((a, b) => a - b);
}

export function mergeSlotsToRanges(slots) {
  if (!Array.isArray(slots) || slots.length === 0) return [];
  const unique = Array.from(new Set(slots.filter((n) => Number.isInteger(n)))).sort((a, b) => a - b);
  const ranges = [];
  for (const s of unique) {
    const last = ranges[ranges.length - 1];
    if (last && s === last[1]) {
      last[1] = s + 1;
    } else {
      ranges.push([s, s + 1]);
    }
  }
  return ranges;
}

export function expandRangesToSlots(ranges) {
  if (!Array.isArray(ranges)) return [];
  const slots = [];
  for (const pair of ranges) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    const [start, end] = pair;
    if (!Number.isInteger(start) || !Number.isInteger(end) || end <= start) continue;
    for (let s = start; s < end; s += 1) slots.push(s);
  }
  return Array.from(new Set(slots)).sort((a, b) => a - b);
}

function encodeRanges(ranges) {
  return ranges
    .map(([start, end]) => `${start.toString(36)}-${end.toString(36)}`)
    .join(',');
}

const MAX_DECODED_RANGES = 200;
const MAX_SLOT_INDEX = 10_000_000; // Well past year 2500
const BASE36_RE = /^[0-9a-z]+$/i;

function decodeRanges(raw) {
  if (!raw) return [];
  const tokens = raw.split(',');
  if (tokens.length > MAX_DECODED_RANGES) return null;
  const ranges = [];
  for (const token of tokens) {
    const parts = token.split('-');
    if (parts.length !== 2) return null;
    if (!BASE36_RE.test(parts[0]) || !BASE36_RE.test(parts[1])) return null;
    const start = parseInt(parts[0], 36);
    const end = parseInt(parts[1], 36);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) return null;
    if (start < 0 || end <= start || end > MAX_SLOT_INDEX) return null;
    // Guard against abusive URL payloads expanding huge slot counts.
    if (end - start > 48 * 62) return null;
    ranges.push([start, end]);
  }
  return ranges;
}

function encodeTzToken(tz) {
  return encodeURIComponent(tz);
}

function decodeTzToken(token) {
  try {
    const tz = decodeURIComponent(token);
    return isValidTimeZone(tz) ? tz : null;
  } catch {
    return null;
  }
}

export function encodeHash({ initiatorTz, initiatorSlots, guestTz, guestSlots }) {
  const initRanges = mergeSlotsToRanges(initiatorSlots);
  const parts = [`v1.${encodeTzToken(initiatorTz)}.${encodeRanges(initRanges)}`];
  if (guestTz && isValidTimeZone(guestTz) && Array.isArray(guestSlots) && guestSlots.length > 0) {
    const gRanges = mergeSlotsToRanges(guestSlots);
    parts.push(`r=${encodeTzToken(guestTz)}.${encodeRanges(gRanges)}`);
  }
  return `#data=${parts.join('&')}`;
}

export function decodeHash(hash) {
  if (typeof hash !== 'string' || !hash) return null;
  const trimmed = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!trimmed.startsWith('data=')) return null;
  const payload = trimmed.slice(5);
  const segments = payload.split('&');
  const main = segments[0];
  if (!main || !main.startsWith('v1.')) return null;

  const firstDot = main.indexOf('.', 3);
  if (firstDot === -1) return null;
  const initiatorTz = decodeTzToken(main.slice(3, firstDot));
  if (!initiatorTz) return null;
  const initRanges = decodeRanges(main.slice(firstDot + 1));
  if (initRanges === null) return null;

  let guestTz = null;
  let guestSlots = [];
  for (let i = 1; i < segments.length; i += 1) {
    const seg = segments[i];
    if (!seg.startsWith('r=')) continue;
    const body = seg.slice(2);
    const dot = body.indexOf('.');
    if (dot === -1) return null;
    const tz = decodeTzToken(body.slice(0, dot));
    const ranges = decodeRanges(body.slice(dot + 1));
    if (!tz || ranges === null) return null;
    guestTz = tz;
    guestSlots = expandRangesToSlots(ranges);
  }

  return {
    initiatorTz,
    initiatorSlots: expandRangesToSlots(initRanges),
    guestTz,
    guestSlots,
  };
}

export function computeOverlap(slotsA, slotsB) {
  const setA = new Set(Array.isArray(slotsA) ? slotsA : []);
  const common = Array.from(new Set((Array.isArray(slotsB) ? slotsB : []).filter((s) => setA.has(s))))
    .sort((a, b) => a - b);
  return {
    slots: common,
    ranges: mergeSlotsToRanges(common),
  };
}

export function groupRangesByLocalDate(ranges, timeZone) {
  const slots = expandRangesToSlots(ranges);
  const byDate = new Map();

  for (const slot of slots) {
    const local = utcSlotToLocal(slot, timeZone);
    let list = byDate.get(local.dateStr);
    if (!list) {
      list = [];
      byDate.set(local.dateStr, list);
    }
    list.push(local.minuteOfDay);
  }

  const days = Array.from(byDate.keys())
    .sort()
    .map((dateStr) => {
      const mins = byDate.get(dateStr).sort((a, b) => a - b);
      const dayRanges = [];
      for (const m of mins) {
        const last = dayRanges[dayRanges.length - 1];
        if (last && m === last.endMinute) {
          last.endMinute = m + SLOT_MINUTES;
        } else {
          dayRanges.push({ startMinute: m, endMinute: m + SLOT_MINUTES });
        }
      }
      return { dateStr, ranges: dayRanges };
    });

  return { days };
}

export function isNonexistentLocalSlot(dateStr, minuteOfDay, timeZone) {
  const slot = localToUtcSlot(dateStr, minuteOfDay, timeZone);
  const back = utcSlotToLocal(slot, timeZone);
  if (back.dateStr === dateStr && back.minuteOfDay === minuteOfDay) return false;
  // For :15/:45 offset zones (e.g. Asia/Kathmandu UTC+5:45), localToUtcSlot rounds to the nearest 30-min slot.
  const { year, month, day } = parseDateStr(dateStr);
  const targetMs = Date.UTC(year, month - 1, day, Math.floor(minuteOfDay / 60), minuteOfDay % 60);
  const backMs = Date.UTC(back.year, back.month - 1, back.day, Math.floor(back.minuteOfDay / 60), back.minuteOfDay % 60);
  const diffMin = Math.abs(backMs - targetMs) / 60000;
  return diffMin >= SLOT_MINUTES;
}

export function formatIcsUtcStamp(epochMs) {
  const iso = new Date(epochMs).toISOString();
  return iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(text) {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function buildEventDetails([startSlot, endSlot], initiatorTz, guestTz) {
  const lines = [];
  if (initiatorTz) {
    lines.push(`${getTimeZoneLabel(initiatorTz)}：${formatUtcSlotRange([startSlot, endSlot], initiatorTz)}`);
  }
  if (guestTz && guestTz !== initiatorTz) {
    lines.push(`${getTimeZoneLabel(guestTz)}：${formatUtcSlotRange([startSlot, endSlot], guestTz)}`);
  }
  lines.push('由 yousali.me/tools/timezone-meet 生成');
  return lines.join('\n');
}

export function buildGoogleCalendarUrl(range, { title = '跨时区约定会议', initiatorTz, guestTz } = {}) {
  const [startSlot, endSlot] = range;
  const start = formatIcsUtcStamp(startSlot * SLOT_MS);
  const end = formatIcsUtcStamp(endSlot * SLOT_MS);
  const details = buildEventDetails(range, initiatorTz, guestTz);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${start}/${end}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(range, { title = '跨时区约定会议', initiatorTz, guestTz, nowMs = Date.now() } = {}) {
  const [startSlot, endSlot] = range;
  const start = formatIcsUtcStamp(startSlot * SLOT_MS);
  const end = formatIcsUtcStamp(endSlot * SLOT_MS);
  const stamp = formatIcsUtcStamp(nowMs);
  const uid = `tzm-${startSlot}-${endSlot}@yousali.me`;
  const details = buildEventDetails(range, initiatorTz, guestTz);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yousa Driven Development//Timezone Meet//ZH',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(details)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function formatUtcSlotRange([startSlot, endSlot], timeZone) {
  const start = utcSlotToLocal(startSlot, timeZone);
  const end = utcSlotToLocal(endSlot, timeZone);
  const startTime = formatMinuteOfDay(start.minuteOfDay);
  const endsAtNextMidnight = end.minuteOfDay === 0 && isNextDay(start.dateStr, end.dateStr);
  if (start.dateStr === end.dateStr || endsAtNextMidnight) {
    const endTime = endsAtNextMidnight ? '24:00' : formatMinuteOfDay(end.minuteOfDay);
    return `${start.dateStr} ${startTime}–${endTime}`;
  }
  return `${start.dateStr} ${startTime} – ${end.dateStr} ${formatMinuteOfDay(end.minuteOfDay)}`;
}

function isNextDay(a, b) {
  const da = parseDateStr(a);
  const db = parseDateStr(b);
  const diff = Date.UTC(db.year, db.month - 1, db.day) - Date.UTC(da.year, da.month - 1, da.day);
  return diff === 24 * 60 * 60 * 1000;
}

export function formatWeekdayShort(dateStr) {
  const { year, month, day } = parseDateStr(dateStr);
  const wd = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][wd];
}

export function formatMatchSummary(overlapRanges, initiatorTz, guestTz) {
  if (!Array.isArray(overlapRanges) || overlapRanges.length === 0) {
    return '暂无双方重叠的可用时间。';
  }
  const initLabel = getTimeZoneLabel(initiatorTz);
  const guestLabel = getTimeZoneLabel(guestTz);
  const lines = ['跨时区约时间 · 双方共同可用时段：'];
  for (const range of overlapRanges) {
    const durationMin = (range[1] - range[0]) * SLOT_MINUTES;
    const durationText = durationMin >= 60
      ? `${(durationMin / 60).toFixed(durationMin % 60 === 0 ? 0 : 1)} 小时`
      : `${durationMin} 分钟`;
    const initStr = formatUtcSlotRange(range, initiatorTz);
    const guestStr = formatUtcSlotRange(range, guestTz);
    if (initiatorTz === guestTz) {
      lines.push(`- ${initStr}（${initLabel}，${durationText}）`);
    } else {
      lines.push(`- ${initLabel} ${initStr} / ${guestLabel} ${guestStr}（${durationText}）`);
    }
  }
  return lines.join('\n');
}

export function getCalendarGrid(year, month) {
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6.
  const leadingBlanks = (firstDay.getUTCDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < leadingBlanks; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function shiftMonth(year, month, delta) {
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
}
