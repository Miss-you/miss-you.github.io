import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_TIMEZONES,
  SLOT_MINUTES,
  DAY_START_MINUTE,
  DAY_END_MINUTE,
  SLOTS_PER_DAY,
  TIME_PRESETS,
  MAX_COMPARE_TIMEZONES,
  isValidTimeZone,
  isNonexistentLocalSlot,
  getTimeZoneShortCode,
  formatAxisComparison,
  localToUtcSlot,
  utcSlotToLocal,
  buildSlotsForMinuteRange,
  mergeSlotsToRanges,
  expandRangesToSlots,
  encodeHash,
  decodeHash,
  computeOverlap,
  groupRangesByLocalDate,
  formatUtcSlotRange,
  formatMatchSummary,
  formatIcsUtcStamp,
  buildGoogleCalendarUrl,
  buildIcsContent,
  getCalendarGrid,
} from '../assets/js/timezone-meet/core.mjs';

test('DEFAULT_TIMEZONES lists Beijing, Los Angeles, and New York first', () => {
  assert.deepEqual(
    DEFAULT_TIMEZONES.map((z) => z.id),
    ['Asia/Shanghai', 'America/Los_Angeles', 'America/New_York']
  );
  assert.equal(SLOT_MINUTES, 30);
  assert.equal(DAY_START_MINUTE, 0);
  assert.equal(DAY_END_MINUTE, 24 * 60);
  assert.equal(SLOTS_PER_DAY, 48);
  assert.equal(TIME_PRESETS.length, 5);
});

test('buildSlotsForMinuteRange expands across multiple dates cleanly', () => {
  const slots = buildSlotsForMinuteRange(['2027-01-01', '2027-01-02'], 9 * 60, 11 * 60, 'Asia/Shanghai');
  // 2 hours = 4 half-hour slots per day * 2 days = 8 slots
  assert.equal(slots.length, 8);
  assert.deepEqual(mergeSlotsToRanges(slots).length, 2);
  // Inverted range produces empty list
  assert.deepEqual(buildSlotsForMinuteRange(['2027-01-01'], 12 * 60, 10 * 60, 'Asia/Shanghai'), []);
});

test('localToUtcSlot and utcSlotToLocal convert across year boundary accurately', () => {
  // 2027-01-01 09:00 Asia/Shanghai (UTC+8) = 2026-12-31 17:00 America/Los_Angeles (PST UTC-8)
  const slot = localToUtcSlot('2027-01-01', 9 * 60, 'Asia/Shanghai');
  const bj = utcSlotToLocal(slot, 'Asia/Shanghai');
  const la = utcSlotToLocal(slot, 'America/Los_Angeles');
  const ny = utcSlotToLocal(slot, 'America/New_York');

  assert.equal(bj.dateStr, '2027-01-01');
  assert.equal(bj.minuteOfDay, 9 * 60);

  assert.equal(la.dateStr, '2026-12-31');
  assert.equal(la.minuteOfDay, 17 * 60);

  assert.equal(ny.dateStr, '2026-12-31');
  assert.equal(ny.minuteOfDay, 20 * 60);
});

test('handles summer DST offsets for Los Angeles and New York', () => {
  // 2027-07-01 21:00 Asia/Shanghai (UTC+8) = 2027-07-01 06:00 PDT (UTC-7) = 2027-07-01 09:00 EDT (UTC-4)
  const slot = localToUtcSlot('2027-07-01', 21 * 60, 'Asia/Shanghai');
  const la = utcSlotToLocal(slot, 'America/Los_Angeles');
  const ny = utcSlotToLocal(slot, 'America/New_York');

  assert.equal(la.dateStr, '2027-07-01');
  assert.equal(la.minuteOfDay, 6 * 60);

  assert.equal(ny.dateStr, '2027-07-01');
  assert.equal(ny.minuteOfDay, 9 * 60);
});

test('handles 30-minute boundary round-trip', () => {
  const slot = localToUtcSlot('2027-01-02', 21 * 60 + 30, 'Asia/Shanghai');
  const bj = utcSlotToLocal(slot, 'Asia/Shanghai');
  assert.equal(bj.dateStr, '2027-01-02');
  assert.equal(bj.minuteOfDay, 21 * 60 + 30);
});

test('mergeSlotsToRanges merges consecutive slots and deduplicates', () => {
  const ranges = mergeSlotsToRanges([105, 100, 101, 102, 100, 110, 111]);
  assert.deepEqual(ranges, [
    [100, 103],
    [105, 106],
    [110, 112],
  ]);
  assert.deepEqual(expandRangesToSlots(ranges), [100, 101, 102, 105, 110, 111]);
});

test('encodeHash and decodeHash round-trip initiator and guest payloads', () => {
  const slot1 = localToUtcSlot('2027-01-01', 9 * 60, 'Asia/Shanghai');
  const slot2 = localToUtcSlot('2027-01-01', 9 * 60 + 30, 'Asia/Shanghai');
  const slot3 = localToUtcSlot('2027-01-02', 20 * 60, 'Asia/Shanghai');
  const hash = encodeHash({
    initiatorTz: 'Asia/Shanghai',
    initiatorSlots: [slot1, slot2, slot3],
    guestTz: 'America/Los_Angeles',
    guestSlots: [slot2],
  });

  assert.ok(hash.startsWith('#data=v1.'));
  const decoded = decodeHash(hash);
  assert.equal(decoded.initiatorTz, 'Asia/Shanghai');
  assert.deepEqual(decoded.initiatorSlots, [slot1, slot2, slot3]);
  assert.equal(decoded.guestTz, 'America/Los_Angeles');
  assert.deepEqual(decoded.guestSlots, [slot2]);
});

test('decodeHash handles invalid, non-base36, and unsafe integer hashes gracefully', () => {
  assert.equal(decodeHash(''), null);
  assert.equal(decodeHash('#data=garbage'), null);
  assert.equal(decodeHash('#data=v1.Invalid_TZ.1-2'), null);
  // Crafted unsafe integer (> MAX_SAFE_INTEGER) must be rejected, not loop forever
  assert.equal(decodeHash('#data=v1.UTC.2gosa7pa2gvg-2gosa7pa2gvi'), null);
  // Trailing non-base36 garbage must be rejected
  assert.equal(decodeHash('#data=v1.UTC.1-2foo'), null);
  assert.equal(isValidTimeZone('Asia/Shanghai'), true);
  assert.equal(isValidTimeZone('Mars/Olympus'), false);
});

test('isNonexistentLocalSlot detects DST spring-forward gap without disabling :45 offset zones', () => {
  // 2027-03-14 02:00 does not exist in America/Los_Angeles
  assert.equal(isNonexistentLocalSlot('2027-03-14', 2 * 60, 'America/Los_Angeles'), true);
  assert.equal(isNonexistentLocalSlot('2027-03-14', 3 * 60, 'America/Los_Angeles'), false);
  assert.equal(isNonexistentLocalSlot('2027-01-01', 2 * 60, 'Asia/Shanghai'), false);
  // Asia/Kathmandu (UTC+5:45) must not be falsely disabled as DST gap
  assert.equal(isNonexistentLocalSlot('2027-01-01', 9 * 60, 'Asia/Kathmandu'), false);
  // buildSlotsForMinuteRange skips nonexistent 02:00-03:00 slots instead of spilling to 03:00-04:00
  const slots = buildSlotsForMinuteRange(['2027-03-14'], 1 * 60, 3 * 60, 'America/Los_Angeles');
  assert.equal(slots.length, 2); // Only 01:00 and 01:30 PST
});

test('buildGoogleCalendarUrl and buildIcsContent encode exact UTC instants', () => {
  // 2027-01-01 09:00-10:00 BJ = 2027-01-01 01:00-02:00 UTC
  const start = localToUtcSlot('2027-01-01', 9 * 60, 'Asia/Shanghai');
  const range = [start, start + 2];
  assert.equal(formatIcsUtcStamp(start * 30 * 60 * 1000), '20270101T010000Z');

  const gcalUrl = buildGoogleCalendarUrl(range, {
    title: '跨时区讨论',
    initiatorTz: 'Asia/Shanghai',
    guestTz: 'America/Los_Angeles',
  });
  assert.ok(gcalUrl.startsWith('https://calendar.google.com/calendar/render?'));
  assert.ok(gcalUrl.includes('dates=20270101T010000Z%2F20270101T020000Z'));

  const ics = buildIcsContent(range, {
    title: '跨时区讨论',
    initiatorTz: 'Asia/Shanghai',
    guestTz: 'America/Los_Angeles',
    nowMs: Date.UTC(2026, 11, 29, 4, 0, 0),
  });
  assert.ok(ics.includes('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes(`UID:tzm-${start}-${start + 2}@yousali.me\r\n`));
  assert.ok(ics.includes('DTSTART:20270101T010000Z\r\n'));
  assert.ok(ics.includes('DTEND:20270101T020000Z\r\n'));
  assert.ok(ics.includes('DTSTAMP:20261229T040000Z\r\n'));
  assert.ok(ics.includes('SUMMARY:跨时区讨论\r\n'));
  assert.ok(ics.includes('DESCRIPTION:'));
  assert.ok(ics.includes('yousali.me/tools/timezone-meet'));
  assert.ok(ics.includes('END:VCALENDAR\r\n'));
});

test('formatUtcSlotRange handles single-day midnight and multi-day midnight accurately', () => {
  // Single day 00:00-24:00
  const jan1 = localToUtcSlot('2027-01-01', 0, 'Asia/Shanghai');
  assert.equal(formatUtcSlotRange([jan1, jan1 + 48], 'Asia/Shanghai'), '2027-01-01 00:00–24:00');
  // Two full days Jan 1 00:00 - Jan 3 00:00 (must NOT print Jan 3 24:00)
  assert.equal(formatUtcSlotRange([jan1, jan1 + 96], 'Asia/Shanghai'), '2027-01-01 00:00 – 2027-01-03 00:00');
});

test('computeOverlap returns sorted intersection slots and merged ranges', () => {
  const res = computeOverlap([10, 11, 12, 20, 21], [11, 12, 13, 21]);
  assert.deepEqual(res.slots, [11, 12, 21]);
  assert.deepEqual(res.ranges, [
    [11, 13],
    [21, 22],
  ]);
});

test('groupRangesByLocalDate splits ranges across midnight', () => {
  // 2027-01-01 23:00 to 2027-01-02 01:00 in Asia/Shanghai (4 half-hour slots)
  const start = localToUtcSlot('2027-01-01', 23 * 60, 'Asia/Shanghai');
  const grouped = groupRangesByLocalDate([[start, start + 4]], 'Asia/Shanghai');
  assert.equal(grouped.days.length, 2);
  assert.equal(grouped.days[0].dateStr, '2027-01-01');
  assert.equal(grouped.days[0].ranges[0].startMinute, 23 * 60);
  assert.equal(grouped.days[0].ranges[0].endMinute, 24 * 60);
  assert.equal(grouped.days[1].dateStr, '2027-01-02');
  assert.equal(grouped.days[1].ranges[0].startMinute, 0);
  assert.equal(grouped.days[1].ranges[0].endMinute, 60);
});

test('formatUtcSlotRange and formatMatchSummary show both timezones', () => {
  const start = localToUtcSlot('2027-01-01', 10 * 60, 'Asia/Shanghai');
  const range = [start, start + 2]; // 10:00–11:00 BJ = 2026-12-31 18:00–19:00 LA
  const text = formatUtcSlotRange(range, 'Asia/Shanghai');
  assert.equal(text, '2027-01-01 10:00–11:00');

  const summary = formatMatchSummary([range], 'Asia/Shanghai', 'America/Los_Angeles');
  assert.ok(summary.includes('2027-01-01 10:00–11:00'));
  assert.ok(summary.includes('2026-12-31 18:00–19:00'));
  assert.ok(summary.includes('北京'));
  assert.ok(summary.includes('洛杉矶'));
});

test('formatAxisComparison reports day offset and night hours accurately', () => {
  assert.equal(MAX_COMPARE_TIMEZONES, 3);
  assert.equal(getTimeZoneShortCode('Asia/Shanghai'), 'BJ');
  assert.equal(getTimeZoneShortCode('America/Los_Angeles'), 'LA');
  assert.equal(getTimeZoneShortCode('America/New_York'), 'NY');

  // 2027-01-01 09:00 BJ = 2026-12-31 17:00 LA (-1 day, awake)
  const slotMorning = localToUtcSlot('2027-01-01', 9 * 60, 'Asia/Shanghai');
  const laMorning = formatAxisComparison(slotMorning, '2027-01-01', 'America/Los_Angeles');
  assert.equal(laMorning.timeStr, '17:00');
  assert.equal(laMorning.dayDiff, -1);
  assert.equal(laMorning.isNight, false);

  // 2027-01-01 20:00 BJ = 2027-01-01 04:00 LA (same day, night sleeping hour)
  const slotEvening = localToUtcSlot('2027-01-01', 20 * 60, 'Asia/Shanghai');
  const laNight = formatAxisComparison(slotEvening, '2027-01-01', 'America/Los_Angeles');
  assert.equal(laNight.timeStr, '04:00');
  assert.equal(laNight.dayDiff, 0);
  assert.equal(laNight.isNight, true);
});

test('getCalendarGrid produces Monday-first 2027-01 calendar', () => {
  // 2027-01-01 is a Friday (index 4 in Mon-first week)
  const grid = getCalendarGrid(2027, 1);
  assert.equal(grid.length, 35);
  assert.equal(grid[0], null);
  assert.equal(grid[3], null);
  assert.equal(grid[4], '2027-01-01');
  assert.equal(grid[34], '2027-01-31');
});
