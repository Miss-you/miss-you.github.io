import {
  DEFAULT_TIMEZONES,
  EXTRA_TIMEZONES,
  SLOT_MINUTES,
  DAY_START_MINUTE,
  DAY_END_MINUTE,
  isValidTimeZone,
  getTimeZoneLabel,
  getTimeZoneOffsetText,
  formatMinuteOfDay,
  getDatePartsInTz,
  localToUtcSlot,
  utcSlotToLocal,
  mergeSlotsToRanges,
  encodeHash,
  decodeHash,
  computeOverlap,
  groupRangesByLocalDate,
  formatUtcSlotRange,
  formatWeekdayShort,
  formatMatchSummary,
  getCalendarGrid,
  shiftMonth,
} from './core.mjs';

const el = (id) => document.getElementById(id);

const ui = {
  btnNewInvite: el('btn-new-invite'),
  heroLead: el('hero-lead'),
  modeBanner: el('mode-banner'),
  stepTzTitle: el('step-tz-title'),
  tzCurrentHint: el('tz-current-hint'),
  tzPills: el('tz-pills'),
  tzSelect: el('tz-select'),
  stepDateTitle: el('step-date-title'),
  dateHint: el('date-hint'),
  btnPrevMonth: el('btn-prev-month'),
  btnNextMonth: el('btn-next-month'),
  calMonthLabel: el('cal-month-label'),
  calGrid: el('cal-grid'),
  selectedDates: el('selected-dates'),
  offWindowNote: el('off-window-note'),
  stepSlotTitle: el('step-slot-title'),
  slotHint: el('slot-hint'),
  btnClearSlots: el('btn-clear-slots'),
  slotLegend: el('slot-legend'),
  gridEmpty: el('grid-empty'),
  gridScroll: el('grid-scroll'),
  slotTable: el('slot-table'),
  stepResultTitle: el('step-result-title'),
  resultHint: el('result-hint'),
  initiatorResult: el('initiator-result'),
  initiatorSummary: el('initiator-summary'),
  shareUrlInput: el('share-url-input'),
  btnCopyShare: el('btn-copy-share'),
  guestResult: el('guest-result'),
  matchSummary: el('match-summary'),
  btnCopySummary: el('btn-copy-summary'),
  btnCopyReply: el('btn-copy-reply'),
  copyFeedback: el('copy-feedback'),
};

function detectBrowserTz() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidTimeZone(tz) ? tz : 'Asia/Shanghai';
  } catch {
    return 'Asia/Shanghai';
  }
}

function defaultGuestTz(initiatorTz) {
  const browser = detectBrowserTz();
  if (browser !== initiatorTz) return browser;
  return initiatorTz === 'Asia/Shanghai' ? 'America/Los_Angeles' : 'Asia/Shanghai';
}

const todayLocal = (tz) => getDatePartsInTz(Date.now(), tz);

const state = {
  mode: 'initiator', // 'initiator' | 'guest'
  hasReply: false,
  initiatorTz: 'Asia/Shanghai',
  initiatorSlots: new Set(),
  guestTz: 'America/Los_Angeles',
  guestSlots: new Set(),
  selectedDates: [],
  viewYear: 2027,
  viewMonth: 1,
  dragging: false,
  dragPaintOn: true,
};

function activeTz() {
  return state.mode === 'initiator' ? state.initiatorTz : state.guestTz;
}

function activeSlots() {
  return state.mode === 'initiator' ? state.initiatorSlots : state.guestSlots;
}

function initFromHash() {
  const parsed = decodeHash(window.location.hash);
  if (parsed && parsed.initiatorSlots.length > 0) {
    state.mode = 'guest';
    state.initiatorTz = parsed.initiatorTz;
    state.initiatorSlots = new Set(parsed.initiatorSlots);
    state.hasReply = Boolean(parsed.guestTz && parsed.guestSlots.length > 0);
    state.guestTz = parsed.guestTz || defaultGuestTz(parsed.initiatorTz);
    state.guestSlots = new Set(parsed.guestSlots || []);
    syncGuestDatesFromInitiator();
  } else {
    state.mode = 'initiator';
    state.hasReply = false;
    state.initiatorTz = 'Asia/Shanghai';
    state.initiatorSlots = new Set();
    state.guestSlots = new Set();
    const now = todayLocal(state.initiatorTz);
    state.viewYear = now.year;
    state.viewMonth = now.month;
    state.selectedDates = [];
  }
}

function syncGuestDatesFromInitiator() {
  const grouped = groupRangesByLocalDate(mergeSlotsToRanges(Array.from(state.initiatorSlots)), state.guestTz);
  const dates = new Set(grouped.days.map((d) => d.dateStr));
  for (const s of state.guestSlots) {
    dates.add(utcSlotToLocal(s, state.guestTz).dateStr);
  }
  state.selectedDates = Array.from(dates).sort();
  if (state.selectedDates.length > 0) {
    const [y, m] = state.selectedDates[0].split('-').map(Number);
    state.viewYear = y;
    state.viewMonth = m;
  } else {
    const now = todayLocal(state.guestTz);
    state.viewYear = now.year;
    state.viewMonth = now.month;
  }
}

function setFeedback(msg) {
  ui.copyFeedback.textContent = msg;
  if (msg) {
    window.clearTimeout(setFeedback._timer);
    setFeedback._timer = window.setTimeout(() => {
      ui.copyFeedback.textContent = '';
    }, 3200);
  }
}

async function copyText(text, successMsg) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    setFeedback(successMsg);
  } catch {
    const tmp = document.createElement('textarea');
    tmp.value = text;
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    try {
      document.execCommand('copy');
      setFeedback(successMsg);
    } catch {
      setFeedback('自动复制失败，请手动选中复制。');
    }
    tmp.remove();
  }
}

function buildShareUrl(includeGuest) {
  const base = `${window.location.origin}${window.location.pathname}`;
  const hash = encodeHash({
    initiatorTz: state.initiatorTz,
    initiatorSlots: Array.from(state.initiatorSlots),
    guestTz: includeGuest ? state.guestTz : undefined,
    guestSlots: includeGuest ? Array.from(state.guestSlots) : undefined,
  });
  return `${base}${hash}`;
}

function renderHeader() {
  const isGuest = state.mode === 'guest';
  ui.btnNewInvite.hidden = !isGuest;
  ui.initiatorResult.hidden = isGuest;
  ui.guestResult.hidden = !isGuest;

  if (isGuest) {
    const initLabel = getTimeZoneLabel(state.initiatorTz);
    const initOffset = getTimeZoneOffsetText(state.initiatorTz);
    ui.heroLead.textContent = '朋友发来了一组候选时间。选择你的时区并勾选你方便的时间段，下方会自动找出双方共同可用的时间。';
    ui.modeBanner.hidden = false;
    ui.modeBanner.textContent = state.hasReply
      ? `已加载双方填写的时间（发起方：${initLabel} ${initOffset}，受邀方：${getTimeZoneLabel(state.guestTz)}）。`
      : `收到来自「${initLabel}（${initOffset}）」的邀约，共提供 ${state.initiatorSlots.size} 个半小时候选时段。`;
    ui.stepTzTitle.textContent = '选择你的时区（受邀方）';
    ui.dateHint.textContent = '已自动换算并标出对方候选时间落在你时区里的日期，也可在日历中补充其他日期。';
    ui.stepResultTitle.textContent = '双方匹配结果';
    ui.resultHint.textContent = '只要你勾选的时间与对方有重叠，下方就会同时列出双方时区的对应时间。';
  } else {
    ui.heroLead.textContent = '选择你的时区和方便的时间段（早上 8 点到晚上 10 点，30 分钟一格），生成链接发给朋友。对方打开后选自己的时区和时间，就能找出双方都合适的时间。';
    ui.modeBanner.hidden = true;
    ui.stepTzTitle.textContent = '选择你的时区（发起方）';
    ui.dateHint.textContent = '点击月历可多选日期，例如连续选三天。';
    ui.stepResultTitle.textContent = '生成分享链接';
    ui.resultHint.textContent = '把链接发给朋友，对方选好时间后会自动匹配双方重叠时段。';
  }
}

function renderTimezones() {
  const current = activeTz();
  const refMs = state.selectedDates.length > 0
    ? localToUtcSlot(state.selectedDates[0], 12 * 60, current) * SLOT_MINUTES * 60 * 1000
    : Date.now();

  ui.tzPills.replaceChildren();
  for (const tz of DEFAULT_TIMEZONES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tzm-pill';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(current === tz.id));
    const name = document.createElement('span');
    name.textContent = tz.label;
    const offset = document.createElement('small');
    offset.textContent = getTimeZoneOffsetText(tz.id, refMs);
    btn.append(name, offset);
    btn.addEventListener('click', () => changeTimeZone(tz.id));
    ui.tzPills.appendChild(btn);
  }

  ui.tzSelect.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = '更多时区…';
  ui.tzSelect.appendChild(placeholder);

  const browserTz = detectBrowserTz();
  const options = [];
  if (!DEFAULT_TIMEZONES.some((z) => z.id === browserTz) && !EXTRA_TIMEZONES.some((z) => z.id === browserTz)) {
    options.push({ id: browserTz, label: `本地 (${browserTz})` });
  }
  for (const z of EXTRA_TIMEZONES) options.push(z);

  for (const optData of options) {
    const opt = document.createElement('option');
    opt.value = optData.id;
    opt.textContent = `${optData.label} (${getTimeZoneOffsetText(optData.id, refMs)})`;
    if (current === optData.id) opt.selected = true;
    ui.tzSelect.appendChild(opt);
  }

  ui.tzCurrentHint.textContent = `当前时区：${getTimeZoneLabel(current)}（${current} · ${getTimeZoneOffsetText(current, refMs)}）`;
}

function changeTimeZone(newTz) {
  if (!isValidTimeZone(newTz) || newTz === activeTz()) return;
  if (state.mode === 'initiator') {
    const prevTz = state.initiatorTz;
    state.initiatorTz = newTz;
    // Refresh visible dates if user already selected slots so they stay visible under the new timezone.
    if (state.initiatorSlots.size > 0 && prevTz !== newTz) {
      const grouped = groupRangesByLocalDate(mergeSlotsToRanges(Array.from(state.initiatorSlots)), newTz);
      state.selectedDates = grouped.days.map((d) => d.dateStr);
      if (state.selectedDates.length > 0) {
        const [y, m] = state.selectedDates[0].split('-').map(Number);
        state.viewYear = y;
        state.viewMonth = m;
      }
    }
  } else {
    state.guestTz = newTz;
    syncGuestDatesFromInitiator();
  }
  renderAll();
}

function getInitiatorDatesInActiveTz() {
  if (state.mode !== 'guest') return new Set();
  const grouped = groupRangesByLocalDate(mergeSlotsToRanges(Array.from(state.initiatorSlots)), state.guestTz);
  return new Set(grouped.days.map((d) => d.dateStr));
}

function getDatesWithSelectedSlots() {
  const tz = activeTz();
  const set = new Set();
  for (const s of activeSlots()) {
    set.add(utcSlotToLocal(s, tz).dateStr);
  }
  return set;
}

function renderCalendar() {
  ui.calMonthLabel.textContent = `${state.viewYear} 年 ${state.viewMonth} 月`;
  const grid = getCalendarGrid(state.viewYear, state.viewMonth);
  const todayStr = todayLocal(activeTz()).dateStr;
  const selectedSet = new Set(state.selectedDates);
  const initiatorDateSet = getInitiatorDatesInActiveTz();
  const slotDateSet = getDatesWithSelectedSlots();

  ui.calGrid.replaceChildren();
  for (const dateStr of grid) {
    if (!dateStr) {
      const blank = document.createElement('span');
      blank.className = 'tzm-cal-blank';
      blank.setAttribute('aria-hidden', 'true');
      ui.calGrid.appendChild(blank);
      continue;
    }
    const dayNum = Number(dateStr.slice(8, 10));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tzm-cal-day';
    btn.textContent = String(dayNum);
    btn.setAttribute('aria-label', `${dateStr} ${formatWeekdayShort(dateStr)}`);
    btn.setAttribute('aria-pressed', String(selectedSet.has(dateStr)));
    if (dateStr === todayStr) btn.classList.add('is-today');
    if (selectedSet.has(dateStr)) btn.classList.add('is-selected');
    if (initiatorDateSet.has(dateStr)) btn.classList.add('has-initiator');
    if (slotDateSet.has(dateStr)) btn.classList.add('has-slots');

    btn.addEventListener('click', () => {
      if (selectedSet.has(dateStr)) {
        state.selectedDates = state.selectedDates.filter((d) => d !== dateStr);
      } else {
        state.selectedDates = [...state.selectedDates, dateStr].sort();
      }
      renderCalendar();
      renderSlotGrid();
    });
    ui.calGrid.appendChild(btn);
  }

  ui.selectedDates.replaceChildren();
  for (const d of state.selectedDates) {
    const chip = document.createElement('span');
    chip.className = 'tzm-date-chip';
    const label = document.createElement('span');
    label.textContent = `${d.slice(5)} ${formatWeekdayShort(d)}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.setAttribute('aria-label', `移除 ${d}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => {
      state.selectedDates = state.selectedDates.filter((x) => x !== d);
      renderCalendar();
      renderSlotGrid();
    });
    chip.append(label, remove);
    ui.selectedDates.appendChild(chip);
  }

  if (state.mode === 'guest') {
    const ranges = mergeSlotsToRanges(Array.from(state.initiatorSlots));
    const grouped = groupRangesByLocalDate(ranges, state.guestTz);
    const offItems = [];
    for (const day of grouped.days) {
      for (const r of day.ranges) {
        if (r.startMinute < DAY_START_MINUTE || r.endMinute > DAY_END_MINUTE) {
          offItems.push(`${day.dateStr.slice(5)} ${formatMinuteOfDay(r.startMinute)}–${formatMinuteOfDay(r.endMinute)}`);
        }
      }
    }
    if (offItems.length > 0) {
      ui.offWindowNote.hidden = false;
      ui.offWindowNote.textContent = `提示：换算到你的时区后，对方有部分候选时间落在 08:00–22:00 以外：${offItems.join('、')}。`;
    } else {
      ui.offWindowNote.hidden = true;
    }
  } else {
    ui.offWindowNote.hidden = true;
  }
}

function renderLegend() {
  ui.slotLegend.replaceChildren();
  const items = state.mode === 'guest'
    ? [
        ['tzm-swatch--initiator', '对方 OK'],
        ['tzm-swatch--guest', '我 OK'],
        ['tzm-swatch--overlap', '双方都 OK（匹配）'],
      ]
    : [
        ['tzm-swatch', '未选'],
        ['tzm-swatch--accent', '我方便的时段'],
      ];
  for (const [cls, text] of items) {
    const wrap = document.createElement('span');
    wrap.className = 'tzm-legend-item';
    const sw = document.createElement('span');
    sw.className = `tzm-swatch ${cls === 'tzm-swatch' ? '' : cls}`.trim();
    const label = document.createElement('span');
    label.textContent = text;
    wrap.append(sw, label);
    ui.slotLegend.appendChild(wrap);
  }
}

function applySlotState(slot, selected) {
  const target = activeSlots();
  if (selected) target.add(slot);
  else target.delete(slot);
}

function updateSlotButtonVisual(btn, slot) {
  btn.classList.remove('is-initiator-selected', 'is-initiator-only', 'is-guest-only', 'is-overlap');
  const inInit = state.initiatorSlots.has(slot);
  const inGuest = state.guestSlots.has(slot);
  if (state.mode === 'initiator') {
    btn.setAttribute('aria-pressed', String(inInit));
    btn.textContent = inInit ? 'OK' : '';
    if (inInit) btn.classList.add('is-initiator-selected');
  } else {
    btn.setAttribute('aria-pressed', String(inGuest));
    if (inInit && inGuest) {
      btn.classList.add('is-overlap');
      btn.textContent = '✓ 匹配';
    } else if (inGuest) {
      btn.classList.add('is-guest-only');
      btn.textContent = '我OK';
    } else if (inInit) {
      btn.classList.add('is-initiator-only');
      btn.textContent = '对方OK';
    } else {
      btn.textContent = '';
    }
  }
}

function renderSlotGrid() {
  renderLegend();
  if (state.selectedDates.length === 0) {
    ui.gridEmpty.hidden = false;
    ui.gridScroll.hidden = true;
    return;
  }
  ui.gridEmpty.hidden = true;
  ui.gridScroll.hidden = false;

  const tz = activeTz();
  const table = ui.slotTable;
  table.replaceChildren();

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  const corner = document.createElement('th');
  corner.className = 'tzm-time-col';
  corner.textContent = '时间';
  headRow.appendChild(corner);

  for (const dateStr of state.selectedDates) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = `${dateStr.slice(5)} ${formatWeekdayShort(dateStr)}`;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (let min = DAY_START_MINUTE; min < DAY_END_MINUTE; min += SLOT_MINUTES) {
    const tr = document.createElement('tr');
    if (min % 60 === 0) tr.classList.add('is-hour-start');

    const timeTh = document.createElement('th');
    timeTh.scope = 'row';
    timeTh.className = 'tzm-time-label';
    timeTh.textContent = min % 60 === 0 ? formatMinuteOfDay(min) : ':30';
    tr.appendChild(timeTh);

    for (const dateStr of state.selectedDates) {
      const td = document.createElement('td');
      const slot = localToUtcSlot(dateStr, min, tz);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tzm-slot-btn';
      btn.dataset.slot = String(slot);
      btn.setAttribute('aria-label', `${dateStr} ${formatMinuteOfDay(min)}–${formatMinuteOfDay(min + SLOT_MINUTES)}`);
      updateSlotButtonVisual(btn, slot);

      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        state.dragging = true;
        const nextOn = !activeSlots().has(slot);
        state.dragPaintOn = nextOn;
        applySlotState(slot, nextOn);
        updateSlotButtonVisual(btn, slot);
        renderResults();
      });

      btn.addEventListener('pointerenter', () => {
        if (!state.dragging) return;
        applySlotState(slot, state.dragPaintOn);
        updateSlotButtonVisual(btn, slot);
        renderResults();
      });

      btn.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          const nextOn = !activeSlots().has(slot);
          applySlotState(slot, nextOn);
          updateSlotButtonVisual(btn, slot);
          renderResults();
        }
      });

      td.appendChild(btn);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
}

function renderResults() {
  if (state.mode === 'initiator') {
    const ranges = mergeSlotsToRanges(Array.from(state.initiatorSlots));
    ui.initiatorSummary.replaceChildren();
    if (ranges.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'tzm-empty';
      empty.textContent = '尚未选择时间段。请在上表点选至少一格（30 分钟）。';
      ui.initiatorSummary.appendChild(empty);
      ui.shareUrlInput.value = '';
      ui.btnCopyShare.disabled = true;
      return;
    }

    const otherTzs = DEFAULT_TIMEZONES.map((z) => z.id).filter((id) => id !== state.initiatorTz);
    for (const r of ranges) {
      const item = document.createElement('div');
      item.className = 'tzm-summary-item';
      const primary = document.createElement('span');
      primary.className = 'tzm-summary-primary';
      primary.textContent = `${getTimeZoneLabel(state.initiatorTz)} ${formatUtcSlotRange(r, state.initiatorTz)}`;

      const secondary = document.createElement('span');
      secondary.className = 'tzm-summary-secondary';
      secondary.textContent = otherTzs
        .map((tz) => `${getTimeZoneLabel(tz)} ${formatUtcSlotRange(r, tz)}`)
        .join(' · ');

      item.append(primary, secondary);
      ui.initiatorSummary.appendChild(item);
    }

    ui.shareUrlInput.value = buildShareUrl(false);
    ui.btnCopyShare.disabled = false;
  } else {
    const overlap = computeOverlap(
      Array.from(state.initiatorSlots),
      Array.from(state.guestSlots)
    );
    ui.matchSummary.replaceChildren();

    if (overlap.ranges.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'tzm-empty';
      empty.textContent = state.guestSlots.size === 0
        ? '请在上表中勾选你方便的时间段（带有虚线底色的「对方OK」时段可直接匹配）。'
        : '目前没有重叠的时间段，试试调整一下你的勾选范围。';
      ui.matchSummary.appendChild(empty);
      ui.btnCopySummary.disabled = true;
      ui.btnCopyReply.disabled = state.guestSlots.size === 0;
      return;
    }

    for (const r of overlap.ranges) {
      const item = document.createElement('div');
      item.className = 'tzm-summary-item tzm-summary-item--overlap';

      const primary = document.createElement('span');
      primary.className = 'tzm-summary-primary';
      primary.textContent = `${getTimeZoneLabel(state.guestTz)} ${formatUtcSlotRange(r, state.guestTz)}`;

      const secondary = document.createElement('span');
      secondary.className = 'tzm-summary-secondary';
      secondary.textContent = state.initiatorTz === state.guestTz
        ? '双方同一时区'
        : `对应 ${getTimeZoneLabel(state.initiatorTz)} ${formatUtcSlotRange(r, state.initiatorTz)}`;

      const durationMin = (r[1] - r[0]) * SLOT_MINUTES;
      const meta = document.createElement('span');
      meta.className = 'tzm-summary-meta';
      meta.textContent = durationMin >= 60
        ? `${(durationMin / 60).toFixed(durationMin % 60 === 0 ? 0 : 1)}h`
        : `${durationMin}m`;

      item.append(primary, secondary, meta);
      ui.matchSummary.appendChild(item);
    }

    ui.btnCopySummary.disabled = false;
    ui.btnCopyReply.disabled = false;
  }
}

function renderAll() {
  renderHeader();
  renderTimezones();
  renderCalendar();
  renderSlotGrid();
  renderResults();
}

function bindEvents() {
  ui.tzSelect.addEventListener('change', (e) => {
    const tz = e.target.value;
    if (tz) changeTimeZone(tz);
  });

  ui.btnPrevMonth.addEventListener('click', () => {
    const next = shiftMonth(state.viewYear, state.viewMonth, -1);
    state.viewYear = next.year;
    state.viewMonth = next.month;
    renderCalendar();
  });

  ui.btnNextMonth.addEventListener('click', () => {
    const next = shiftMonth(state.viewYear, state.viewMonth, 1);
    state.viewYear = next.year;
    state.viewMonth = next.month;
    renderCalendar();
  });

  ui.btnClearSlots.addEventListener('click', () => {
    activeSlots().clear();
    renderCalendar();
    renderSlotGrid();
    renderResults();
  });

  ui.btnCopyShare.addEventListener('click', () => {
    copyText(buildShareUrl(false), '已复制分享链接，发给朋友即可。');
  });

  ui.btnCopySummary.addEventListener('click', () => {
    const overlap = computeOverlap(
      Array.from(state.initiatorSlots),
      Array.from(state.guestSlots)
    );
    const text = formatMatchSummary(overlap.ranges, state.initiatorTz, state.guestTz);
    copyText(text, '已复制匹配结果摘要。');
  });

  ui.btnCopyReply.addEventListener('click', () => {
    copyText(buildShareUrl(true), '已复制确认链接，发回对方即可查看双方选择。');
  });

  ui.btnNewInvite.addEventListener('click', () => {
    window.history.replaceState(null, '', window.location.pathname);
    initFromHash();
    renderAll();
    setFeedback('');
  });

  window.addEventListener('pointerup', () => {
    if (state.dragging) {
      state.dragging = false;
      renderCalendar();
    }
  });

  window.addEventListener('pointercancel', () => {
    state.dragging = false;
  });

  window.addEventListener('hashchange', () => {
    initFromHash();
    renderAll();
  });
}

initFromHash();
bindEvents();
renderAll();
