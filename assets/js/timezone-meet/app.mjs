import {
  DEFAULT_TIMEZONES,
  EXTRA_TIMEZONES,
  TIME_PRESETS,
  MAX_COMPARE_TIMEZONES,
  SLOT_MINUTES,
  DAY_START_MINUTE,
  DAY_END_MINUTE,
  isValidTimeZone,
  isNonexistentLocalSlot,
  getTimeZoneLabel,
  getTimeZoneShortCode,
  getTimeZoneOffsetText,
  formatAxisComparison,
  formatMinuteOfDay,
  getDatePartsInTz,
  localToUtcSlot,
  utcSlotToLocal,
  buildSlotsForMinuteRange,
  mergeSlotsToRanges,
  encodeHash,
  decodeHash,
  computeOverlap,
  groupRangesByLocalDate,
  formatUtcSlotRange,
  formatWeekdayShort,
  formatMatchSummary,
  buildGoogleCalendarUrl,
  buildIcsContent,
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
  compareChips: el('compare-chips'),
  compareAddSelect: el('compare-add-select'),
  stepDateTitle: el('step-date-title'),
  dateHint: el('date-hint'),
  btnPrevMonth: el('btn-prev-month'),
  btnNextMonth: el('btn-next-month'),
  calMonthLabel: el('cal-month-label'),
  calGrid: el('cal-grid'),
  selectedDates: el('selected-dates'),
  stepSlotTitle: el('step-slot-title'),
  slotHint: el('slot-hint'),
  btnClearSlots: el('btn-clear-slots'),
  guestCandidates: el('guest-candidates'),
  guestCandidatesList: el('guest-candidates-list'),
  btnAcceptAll: el('btn-accept-all'),
  presetButtons: el('preset-buttons'),
  quickScope: el('quick-scope'),
  quickStart: el('quick-start'),
  quickEnd: el('quick-end'),
  btnQuickAdd: el('btn-quick-add'),
  slotLegend: el('slot-legend'),
  btnScrollMorning: el('btn-scroll-morning'),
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
  compareTzs: ['America/Los_Angeles', 'America/New_York'],
  selectedDates: [],
  viewYear: 2027,
  viewMonth: 1,
  didInitialScroll: false,
  drag: null, // { startRow, startCol, curRow, curCol, paintOn }
  buttonMap: new Map(), // `${row}:${col}` -> { btn, slot }
};

function activeTz() {
  return state.mode === 'initiator' ? state.initiatorTz : state.guestTz;
}

function activeSlots() {
  return state.mode === 'initiator' ? state.initiatorSlots : state.guestSlots;
}

function defaultCompareTzsFor(primaryTz, lockedTz) {
  const list = [];
  if (lockedTz && lockedTz !== primaryTz) list.push(lockedTz);
  for (const z of DEFAULT_TIMEZONES) {
    if (z.id !== primaryTz && !list.includes(z.id)) {
      list.push(z.id);
    }
    if (list.length >= MAX_COMPARE_TIMEZONES) break;
  }
  return list.slice(0, MAX_COMPARE_TIMEZONES);
}

function initFromHash() {
  const parsed = decodeHash(window.location.hash);
  state.didInitialScroll = false;
  if (parsed && parsed.initiatorSlots.length > 0) {
    state.mode = 'guest';
    state.initiatorTz = parsed.initiatorTz;
    state.initiatorSlots = new Set(parsed.initiatorSlots);
    state.hasReply = Boolean(parsed.guestTz && parsed.guestSlots.length > 0);
    state.guestTz = parsed.guestTz || defaultGuestTz(parsed.initiatorTz);
    state.guestSlots = new Set(parsed.guestSlots || []);
    state.compareTzs = defaultCompareTzsFor(state.guestTz, state.initiatorTz);
    syncGuestDatesFromInitiator();
  } else {
    state.mode = 'initiator';
    state.hasReply = false;
    state.initiatorTz = 'Asia/Shanghai';
    state.initiatorSlots = new Set();
    state.guestSlots = new Set();
    state.compareTzs = defaultCompareTzsFor(state.initiatorTz);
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
    tmp.className = 'sr-only';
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

function scrollGridToHour(hour = 8) {
  if (ui.gridScroll.hidden) return;
  const targetRow = ui.slotTable.querySelector(`tr[data-minute="${hour * 60}"]`);
  if (!targetRow) return;
  const topOffset = Math.max(0, targetRow.offsetTop - 40);
  ui.gridScroll.scrollTop = topOffset;
}

function renderHeader() {
  const isGuest = state.mode === 'guest';
  ui.btnNewInvite.hidden = !isGuest;
  ui.initiatorResult.hidden = isGuest;
  ui.guestResult.hidden = !isGuest;
  ui.guestCandidates.hidden = !isGuest;

  if (isGuest) {
    const initLabel = getTimeZoneLabel(state.initiatorTz);
    const initOffset = getTimeZoneOffsetText(state.initiatorTz);
    ui.heroLead.textContent = '朋友发来了一组候选时间。选好你的时区后，可直接点「我也行」响应整段，或在 24 小时网格里微调。';
    ui.modeBanner.hidden = false;
    ui.modeBanner.textContent = state.hasReply
      ? `已加载双方填写的时间（发起方：${initLabel} ${initOffset}，受邀方：${getTimeZoneLabel(state.guestTz)}）。`
      : `收到来自「${initLabel}（${initOffset}）」的邀约，共提供 ${state.initiatorSlots.size} 个半小时候选时段。`;
    ui.stepTzTitle.textContent = '选择你的时区（受邀方）';
    ui.dateHint.textContent = '已自动换算并标出对方候选时间落在你时区里的日期，也可在日历中补充其他日期。';
    ui.slotHint.textContent = '可直接点击上方「我也行」整段选中，或在下方 00:00–24:00 网格框选微调。';
    ui.stepResultTitle.textContent = '双方匹配结果';
    ui.resultHint.textContent = '只要你勾选的时间与对方有重叠，下方就会同时列出双方时区的对应时间。';
  } else {
    ui.heroLead.textContent = '选择你的时区和方便的时间段（00:00–24:00，30 分钟一格），生成链接发给朋友。对方打开后选自己的时区并确认方便时段，就能快速算出交集。';
    ui.modeBanner.hidden = true;
    ui.stepTzTitle.textContent = '选择你的时区（发起方）';
    ui.dateHint.textContent = '点击月历可多选日期，例如连续选三天。';
    ui.slotHint.textContent = '可用快捷按钮一键批量添加，或在下方网格按住拖动矩形框选（默认定位在 08:00）。';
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

  ui.tzCurrentHint.textContent = `当前主时区：${getTimeZoneLabel(current)}（${current} · ${getTimeZoneOffsetText(current, refMs)}）`;

  // Comparison timezone chips (multi-select, up to MAX_COMPARE_TIMEZONES)
  const lockedInitiator = state.mode === 'guest' && state.initiatorTz !== current ? state.initiatorTz : null;
  ui.compareChips.replaceChildren();
  if (state.compareTzs.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'tzm-hint';
    empty.textContent = '未添加对照时区';
    ui.compareChips.appendChild(empty);
  } else {
    for (const tzId of state.compareTzs) {
      const isLocked = tzId === lockedInitiator;
      const chip = document.createElement('span');
      chip.className = `tzm-compare-chip${isLocked ? ' is-initiator-locked' : ''}`;

      const code = document.createElement('span');
      code.className = 'tzm-compare-code';
      code.textContent = getTimeZoneShortCode(tzId);

      const label = document.createElement('span');
      label.textContent = getTimeZoneLabel(tzId);

      const offset = document.createElement('span');
      offset.className = 'tzm-compare-offset';
      offset.textContent = getTimeZoneOffsetText(tzId, refMs);

      chip.append(code, label, offset);

      if (isLocked) {
        const tag = document.createElement('span');
        tag.className = 'tzm-compare-tag';
        tag.textContent = '对方';
        chip.appendChild(tag);
      }

      const swapBtn = document.createElement('button');
      swapBtn.type = 'button';
      swapBtn.className = 'tzm-compare-swap';
      swapBtn.textContent = '设为主';
      swapBtn.setAttribute('aria-label', `将 ${getTimeZoneLabel(tzId)} 设为主时区`);
      swapBtn.addEventListener('click', () => changeTimeZone(tzId));
      chip.appendChild(swapBtn);

      if (!isLocked) {
        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'tzm-compare-remove';
        rmBtn.textContent = '×';
        rmBtn.setAttribute('aria-label', `移除对照时区 ${getTimeZoneLabel(tzId)}`);
        rmBtn.addEventListener('click', () => {
          state.compareTzs = state.compareTzs.filter((id) => id !== tzId);
          renderTimezones();
          renderSlotGrid();
          renderResults();
        });
        chip.appendChild(rmBtn);
      }

      ui.compareChips.appendChild(chip);
    }
  }

  // Add comparison timezone dropdown
  ui.compareAddSelect.replaceChildren();
  const canAddMore = state.compareTzs.length < MAX_COMPARE_TIMEZONES;
  ui.compareAddSelect.disabled = !canAddMore;
  const addPh = document.createElement('option');
  addPh.value = '';
  addPh.textContent = canAddMore ? '+ 添加对照时区…' : `已满 ${MAX_COMPARE_TIMEZONES} 个`;
  ui.compareAddSelect.appendChild(addPh);
  if (canAddMore) {
    const candidates = [...DEFAULT_TIMEZONES, ...EXTRA_TIMEZONES];
    if (browserTz && !candidates.some((z) => z.id === browserTz)) {
      candidates.unshift({ id: browserTz, label: `本地 (${browserTz})` });
    }
    const filtered = candidates.filter((z) => z.id !== current && !state.compareTzs.includes(z.id));
    for (const z of filtered) {
      const opt = document.createElement('option');
      opt.value = z.id;
      opt.textContent = `${z.label} (${getTimeZoneOffsetText(z.id, refMs)})`;
      ui.compareAddSelect.appendChild(opt);
    }
  }
}

function changeTimeZone(newTz) {
  if (!isValidTimeZone(newTz) || newTz === activeTz()) return;
  const prevTz = activeTz();
  if (state.mode === 'initiator') {
    state.initiatorTz = newTz;
    if (state.initiatorSlots.size > 0 && prevTz !== newTz) {
      const grouped = groupRangesByLocalDate(mergeSlotsToRanges(Array.from(state.initiatorSlots)), newTz);
      state.selectedDates = grouped.days.map((d) => d.dateStr);
      if (state.selectedDates.length > 0) {
        const [y, m] = state.selectedDates[0].split('-').map(Number);
        state.viewYear = y;
        state.viewMonth = m;
      }
    }
    // Swap previous primary into comparison list seamlessly.
    const nextCompare = state.compareTzs.filter((id) => id !== newTz);
    if (!nextCompare.includes(prevTz)) nextCompare.unshift(prevTz);
    state.compareTzs = nextCompare.slice(0, MAX_COMPARE_TIMEZONES);
  } else {
    state.guestTz = newTz;
    const nextCompare = state.compareTzs.filter((id) => id !== newTz);
    if (state.initiatorTz !== newTz && !nextCompare.includes(state.initiatorTz)) {
      nextCompare.unshift(state.initiatorTz);
    } else if (prevTz !== newTz && !nextCompare.includes(prevTz) && nextCompare.length < MAX_COMPARE_TIMEZONES) {
      nextCompare.push(prevTz);
    }
    state.compareTzs = nextCompare.slice(0, MAX_COMPARE_TIMEZONES);
    syncGuestDatesFromInitiator();
  }
  state.didInitialScroll = false;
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

function removeSelectedDate(dateStr) {
  state.selectedDates = state.selectedDates.filter((d) => d !== dateStr);
  const tz = activeTz();
  const target = activeSlots();
  for (const s of Array.from(target)) {
    if (utcSlotToLocal(s, tz).dateStr === dateStr) target.delete(s);
  }
  renderCalendar();
  renderQuickBar();
  renderGuestCandidates();
  renderSlotGrid();
  renderResults();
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
        removeSelectedDate(dateStr);
      } else {
        state.selectedDates = [...state.selectedDates, dateStr].sort();
        renderCalendar();
        renderQuickBar();
        renderSlotGrid();
      }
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
    remove.addEventListener('click', () => removeSelectedDate(d));
    chip.append(label, remove);
    ui.selectedDates.appendChild(chip);
  }
}

function getTargetDatesForQuickAdd() {
  if (state.selectedDates.length === 0) return [];
  const scope = ui.quickScope.value;
  if (scope === '__all__' || !state.selectedDates.includes(scope)) {
    return state.selectedDates;
  }
  return [scope];
}

function addMinuteRangeToActive(startMinute, endMinute) {
  const dates = getTargetDatesForQuickAdd();
  if (dates.length === 0) {
    setFeedback('请先在上方月历选择至少一个日期。');
    return;
  }
  if (endMinute <= startMinute) {
    setFeedback('结束时间需要晚于开始时间。');
    return;
  }
  const slots = buildSlotsForMinuteRange(dates, startMinute, endMinute, activeTz());
  const target = activeSlots();
  for (const s of slots) target.add(s);
  renderCalendar();
  renderGuestCandidates();
  refreshAllGridButtons();
  renderResults();
  const scopeText = dates.length === 1 ? `${dates[0].slice(5)}` : `${dates.length} 天`;
  setFeedback(`已添加 ${scopeText} 的 ${formatMinuteOfDay(startMinute)}–${formatMinuteOfDay(endMinute)}。`);
}

function initQuickTimeSelects() {
  if (ui.quickStart.options.length > 0) return;
  for (let m = DAY_START_MINUTE; m < DAY_END_MINUTE; m += SLOT_MINUTES) {
    const opt = document.createElement('option');
    opt.value = String(m);
    opt.textContent = formatMinuteOfDay(m);
    if (m === 9 * 60) opt.selected = true;
    ui.quickStart.appendChild(opt);
  }
  for (let m = DAY_START_MINUTE + SLOT_MINUTES; m <= DAY_END_MINUTE; m += SLOT_MINUTES) {
    const opt = document.createElement('option');
    opt.value = String(m);
    opt.textContent = formatMinuteOfDay(m);
    if (m === 12 * 60) opt.selected = true;
    ui.quickEnd.appendChild(opt);
  }
}

function renderQuickBar() {
  initQuickTimeSelects();
  const hasDates = state.selectedDates.length > 0;
  const prevScope = ui.quickScope.value;

  ui.quickScope.replaceChildren();
  const allOpt = document.createElement('option');
  allOpt.value = '__all__';
  allOpt.textContent = hasDates ? `全部已选 (${state.selectedDates.length} 天)` : '先选择日期';
  ui.quickScope.appendChild(allOpt);
  for (const d of state.selectedDates) {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = `仅 ${d.slice(5)} ${formatWeekdayShort(d)}`;
    if (prevScope === d) opt.selected = true;
    ui.quickScope.appendChild(opt);
  }

  ui.quickScope.disabled = !hasDates;
  ui.quickStart.disabled = !hasDates;
  ui.quickEnd.disabled = !hasDates;
  ui.btnQuickAdd.disabled = !hasDates;

  ui.presetButtons.replaceChildren();
  for (const preset of TIME_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tzm-preset-btn';
    btn.disabled = !hasDates;
    const label = document.createElement('span');
    label.textContent = preset.label;
    const span = document.createElement('small');
    span.textContent = `${String(preset.startMinute / 60).padStart(2, '0')}–${String(preset.endMinute / 60).padStart(2, '0')}`;
    btn.append(label, span);
    btn.addEventListener('click', () => addMinuteRangeToActive(preset.startMinute, preset.endMinute));
    ui.presetButtons.appendChild(btn);
  }
}

function ensureDatesVisibleForSlots(slots, tz) {
  let changed = false;
  const set = new Set(state.selectedDates);
  for (const s of slots) {
    const d = utcSlotToLocal(s, tz).dateStr;
    if (!set.has(d)) {
      set.add(d);
      changed = true;
    }
  }
  if (changed) {
    state.selectedDates = Array.from(set).sort();
  }
  return changed;
}

function downloadIcsFile(range) {
  const ics = buildIcsContent(range, {
    title: '跨时区约定会议',
    initiatorTz: state.initiatorTz,
    guestTz: state.guestTz,
  });
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `timezone-meet-${range[0]}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  setFeedback('已生成并下载 .ics 日历文件。');
}

function renderGuestCandidates() {
  if (state.mode !== 'guest') return;
  const initRanges = mergeSlotsToRanges(Array.from(state.initiatorSlots));
  ui.guestCandidatesList.replaceChildren();

  let allAccepted = initRanges.length > 0;
  for (const [start, end] of initRanges) {
    let rangeAccepted = true;
    for (let s = start; s < end; s += 1) {
      if (!state.guestSlots.has(s)) {
        rangeAccepted = false;
        allAccepted = false;
        break;
      }
    }

    const row = document.createElement('div');
    row.className = 'tzm-candidate-item';

    const textWrap = document.createElement('div');
    textWrap.className = 'tzm-candidate-text';

    const main = document.createElement('span');
    main.className = 'tzm-candidate-main';
    main.textContent = `${getTimeZoneLabel(state.guestTz)} ${formatUtcSlotRange([start, end], state.guestTz)}`;

    const sub = document.createElement('span');
    sub.className = 'tzm-candidate-sub';
    sub.textContent = state.initiatorTz === state.guestTz
      ? '与发起方同一时区'
      : `发起方 ${getTimeZoneLabel(state.initiatorTz)} ${formatUtcSlotRange([start, end], state.initiatorTz)}`;

    textWrap.append(main, sub);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tzm-candidate-btn${rangeAccepted ? ' is-accepted' : ''}`;
    btn.setAttribute('aria-pressed', String(rangeAccepted));
    btn.textContent = rangeAccepted ? '✓ 已选中' : '我也行';
    btn.addEventListener('click', () => {
      const added = [];
      for (let s = start; s < end; s += 1) {
        if (rangeAccepted) state.guestSlots.delete(s);
        else {
          state.guestSlots.add(s);
          added.push(s);
        }
      }
      const datesRestored = added.length > 0 && ensureDatesVisibleForSlots(added, state.guestTz);
      renderCalendar();
      renderGuestCandidates();
      if (datesRestored) {
        renderQuickBar();
        renderSlotGrid();
      } else {
        refreshAllGridButtons();
      }
      renderResults();
    });

    row.append(textWrap, btn);
    ui.guestCandidatesList.appendChild(row);
  }

  ui.btnAcceptAll.textContent = allAccepted ? '取消全选' : '全选对方时段';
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

function isInDragRect(row, col) {
  if (!state.drag) return false;
  const rMin = Math.min(state.drag.startRow, state.drag.curRow);
  const rMax = Math.max(state.drag.startRow, state.drag.curRow);
  const cMin = Math.min(state.drag.startCol, state.drag.curCol);
  const cMax = Math.max(state.drag.startCol, state.drag.curCol);
  return row >= rMin && row <= rMax && col >= cMin && col <= cMax;
}

function updateSlotButtonVisual(btn, slot, row, col) {
  btn.classList.remove(
    'is-initiator-selected',
    'is-initiator-only',
    'is-guest-only',
    'is-overlap',
    'is-preview-add',
    'is-preview-remove'
  );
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

  if (row !== undefined && col !== undefined && isInDragRect(row, col)) {
    btn.classList.add(state.drag.paintOn ? 'is-preview-add' : 'is-preview-remove');
  }
}

function refreshAllGridButtons() {
  for (const [key, entry] of state.buttonMap.entries()) {
    const [r, c] = key.split(':').map(Number);
    updateSlotButtonVisual(entry.btn, entry.slot, r, c);
  }
}

function commitDragRect() {
  if (!state.drag) return;
  const { paintOn } = state.drag;
  const target = activeSlots();
  for (const [key, entry] of state.buttonMap.entries()) {
    const [r, c] = key.split(':').map(Number);
    if (isInDragRect(r, c)) {
      if (paintOn) target.add(entry.slot);
      else target.delete(entry.slot);
    }
  }
  state.drag = null;
  renderCalendar();
  renderGuestCandidates();
  refreshAllGridButtons();
  renderResults();
}

function renderSlotGrid() {
  renderLegend();
  state.buttonMap.clear();
  if (state.selectedDates.length === 0) {
    ui.gridEmpty.hidden = false;
    ui.gridScroll.hidden = true;
    ui.btnScrollMorning.hidden = true;
    return;
  }
  ui.gridEmpty.hidden = true;
  ui.gridScroll.hidden = false;
  ui.btnScrollMorning.hidden = false;

  const tz = activeTz();
  const compareList = state.compareTzs;
  const refDateStr = state.selectedDates[0];
  const table = ui.slotTable;
  table.replaceChildren();

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  compareList.forEach((cTz) => {
    const th = document.createElement('th');
    th.className = 'tzm-compare-col';
    th.scope = 'col';
    th.textContent = getTimeZoneShortCode(cTz);
    th.title = getTimeZoneLabel(cTz);
    headRow.appendChild(th);
  });
  const corner = document.createElement('th');
  corner.className = 'tzm-time-col';
  corner.textContent = getTimeZoneShortCode(tz);
  corner.title = `主时区：${getTimeZoneLabel(tz)}`;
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
  let rowIndex = 0;
  for (let min = DAY_START_MINUTE; min < DAY_END_MINUTE; min += SLOT_MINUTES) {
    const tr = document.createElement('tr');
    tr.dataset.minute = String(min);
    if (min % 60 === 0) tr.classList.add('is-hour-start');

    const refSlot = localToUtcSlot(refDateStr, min, tz);
    compareList.forEach((cTz) => {
      const cTh = document.createElement('th');
      cTh.className = 'tzm-compare-cell';
      if (min % 60 === 0) {
        const cmp = formatAxisComparison(refSlot, refDateStr, cTz);
        if (cmp.isNight) cTh.classList.add('is-night');
        cTh.textContent = cmp.timeStr;
        if (cmp.dayDiff !== 0) {
          const badge = document.createElement('sup');
          badge.className = 'tzm-day-badge';
          badge.textContent = cmp.dayDiff > 0 ? `+${cmp.dayDiff}` : String(cmp.dayDiff);
          cTh.appendChild(badge);
        }
      }
      tr.appendChild(cTh);
    });

    const timeTh = document.createElement('th');
    timeTh.scope = 'row';
    timeTh.className = 'tzm-time-label';
    timeTh.textContent = min % 60 === 0 ? formatMinuteOfDay(min) : ':30';
    tr.appendChild(timeTh);

    const currentRow = rowIndex;
    state.selectedDates.forEach((dateStr, colIndex) => {
      const td = document.createElement('td');
      const slot = localToUtcSlot(dateStr, min, tz);
      const nonexistent = isNonexistentLocalSlot(dateStr, min, tz);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tzm-slot-btn';
      btn.dataset.slot = String(slot);
      btn.setAttribute('aria-label', `${dateStr} ${formatMinuteOfDay(min)}–${formatMinuteOfDay(min + SLOT_MINUTES)}`);
      if (nonexistent) {
        btn.disabled = true;
        btn.textContent = '夏令时';
        btn.title = '夏令时切换，此时段在当地不存在';
        td.appendChild(btn);
        tr.appendChild(td);
        return;
      }
      updateSlotButtonVisual(btn, slot, currentRow, colIndex);
      state.buttonMap.set(`${currentRow}:${colIndex}`, { btn, slot });

      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        const nextOn = !activeSlots().has(slot);
        state.drag = {
          startRow: currentRow,
          startCol: colIndex,
          curRow: currentRow,
          curCol: colIndex,
          paintOn: nextOn,
        };
        refreshAllGridButtons();
      });

      btn.addEventListener('pointerenter', () => {
        if (!state.drag) return;
        state.drag.curRow = currentRow;
        state.drag.curCol = colIndex;
        refreshAllGridButtons();
      });

      btn.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          const target = activeSlots();
          if (target.has(slot)) target.delete(slot);
          else target.add(slot);
          renderCalendar();
          renderGuestCandidates();
          refreshAllGridButtons();
          renderResults();
        }
      });

      td.appendChild(btn);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
    rowIndex += 1;
  }
  table.appendChild(tbody);

  if (!state.didInitialScroll) {
    state.didInitialScroll = true;
    window.requestAnimationFrame(() => scrollGridToHour(8));
  }
}

function renderResults() {
  if (state.mode === 'initiator') {
    const ranges = mergeSlotsToRanges(Array.from(state.initiatorSlots));
    ui.initiatorSummary.replaceChildren();
    if (ranges.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'tzm-empty';
      empty.textContent = '尚未选择时间段。可用上方快捷按钮批量添加，或在网格里框选。';
      ui.initiatorSummary.appendChild(empty);
      ui.shareUrlInput.value = '';
      ui.btnCopyShare.disabled = true;
      return;
    }

    const otherTzs = state.compareTzs;
    for (const r of ranges) {
      const item = document.createElement('div');
      item.className = 'tzm-summary-item';

      const primary = document.createElement('span');
      primary.className = 'tzm-summary-primary';
      primary.textContent = `${getTimeZoneLabel(state.initiatorTz)} ${formatUtcSlotRange(r, state.initiatorTz)}`;

      const secondary = document.createElement('span');
      secondary.className = 'tzm-summary-secondary';
      secondary.textContent = otherTzs.length > 0
        ? otherTzs.map((tz) => `${getTimeZoneLabel(tz)} ${formatUtcSlotRange(r, tz)}`).join(' · ')
        : '未添加对照时区';

      const body = document.createElement('div');
      body.className = 'tzm-summary-body';
      body.append(primary, secondary);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'tzm-range-remove';
      delBtn.setAttribute('aria-label', `删除 ${formatUtcSlotRange(r, state.initiatorTz)}`);
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        for (let s = r[0]; s < r[1]; s += 1) state.initiatorSlots.delete(s);
        renderCalendar();
        refreshAllGridButtons();
        renderResults();
      });

      item.append(body, delBtn);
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
        ? '在上方「对方候选时段」点「我也行」，或在网格里框选你方便的时间。'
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

      const body = document.createElement('div');
      body.className = 'tzm-summary-body';
      body.append(primary, secondary);

      const exportRow = document.createElement('div');
      exportRow.className = 'tzm-export-actions';

      const rangeLabel = formatUtcSlotRange(r, state.guestTz);

      const gcalLink = document.createElement('a');
      gcalLink.className = 'tzm-cal-export-link';
      gcalLink.href = buildGoogleCalendarUrl(r, {
        title: '跨时区约定会议',
        initiatorTz: state.initiatorTz,
        guestTz: state.guestTz,
      });
      gcalLink.target = '_blank';
      gcalLink.rel = 'noopener noreferrer';
      gcalLink.setAttribute('aria-label', `将 ${rangeLabel} 添加到 Google 日历`);
      gcalLink.textContent = '添加到 Google 日历 ↗';

      const icsBtn = document.createElement('button');
      icsBtn.type = 'button';
      icsBtn.className = 'tzm-cal-export-btn';
      icsBtn.setAttribute('aria-label', `下载 ${rangeLabel} 的 .ics 日历文件`);
      icsBtn.textContent = '下载 .ics';
      icsBtn.addEventListener('click', () => downloadIcsFile(r));

      exportRow.append(gcalLink, icsBtn);
      item.append(body, meta, exportRow);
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
  renderGuestCandidates();
  renderQuickBar();
  renderSlotGrid();
  renderResults();
}

function bindEvents() {
  ui.tzSelect.addEventListener('change', (e) => {
    const tz = e.target.value;
    if (tz) changeTimeZone(tz);
  });

  ui.compareAddSelect.addEventListener('change', (e) => {
    const tz = e.target.value;
    if (tz && isValidTimeZone(tz) && tz !== activeTz() && !state.compareTzs.includes(tz) && state.compareTzs.length < MAX_COMPARE_TIMEZONES) {
      state.compareTzs = [...state.compareTzs, tz];
      renderTimezones();
      renderSlotGrid();
      renderResults();
    }
    e.target.value = '';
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
    renderGuestCandidates();
    refreshAllGridButtons();
    renderResults();
  });

  ui.btnQuickAdd.addEventListener('click', () => {
    addMinuteRangeToActive(Number(ui.quickStart.value), Number(ui.quickEnd.value));
  });

  ui.btnScrollMorning.addEventListener('click', () => scrollGridToHour(8));

  ui.btnAcceptAll.addEventListener('click', () => {
    const initArr = Array.from(state.initiatorSlots);
    const allAccepted = initArr.length > 0 && initArr.every((s) => state.guestSlots.has(s));
    let datesRestored = false;
    if (allAccepted) {
      for (const s of initArr) state.guestSlots.delete(s);
    } else {
      for (const s of initArr) state.guestSlots.add(s);
      datesRestored = ensureDatesVisibleForSlots(initArr, state.guestTz);
    }
    renderCalendar();
    renderGuestCandidates();
    if (datesRestored) {
      renderQuickBar();
      renderSlotGrid();
    } else {
      refreshAllGridButtons();
    }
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
    if (state.drag) commitDragRect();
  });

  window.addEventListener('pointercancel', () => {
    if (state.drag) {
      state.drag = null;
      refreshAllGridButtons();
    }
  });

  window.addEventListener('blur', () => {
    if (state.drag) {
      state.drag = null;
      refreshAllGridButtons();
    }
  });

  window.addEventListener('hashchange', () => {
    initFromHash();
    renderAll();
  });
}

initFromHash();
bindEvents();
renderAll();
