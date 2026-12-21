(() => {
  const byId = id => document.getElementById(id);
  const lab = byId('workload');
  const sources = byId('work-sources');
  if (!lab || !sources) return;

  const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format;
  const sliders = [...lab.querySelectorAll('input[type=range]')];
  function calculate() {
    const [share, speed, volume] = sliders.map(input => {
      const value = input.value + (input.id === 'hours-speed' ? ' 倍' : '%');
      byId(input.id + '-value').value = value;
      input.setAttribute('aria-valuetext', value);
      return input.valueAsNumber;
    });
    const fixed = 100 - share;
    const sameVolume = fixed + share / speed;
    const total = sameVolume * volume / 100;
    const scale = Math.max(total, 100);
    byId('hours-before').style.width = (100 / scale * 100) + '%';
    byId('hours-after').style.width = (total / scale * 100) + '%';
    byId('hours-total').textContent = format(total);
    const change = Math.abs(total - 100) < 1e-7 ? '与原来持平' :
      (total > 100 ? '比原来多 ' : '比原来少 ') + format(Math.abs(total - 100)) + '%';
    byId('hours-answer').textContent = '每单节省 ' + format(100 - sameVolume) +
      '% 的工时。按现在的订单量，共需 ' + format(total) + ' 工时，' + change + '。';
    byId('hours-arithmetic').textContent = '（' + fixed + ' ＋ ' + share + ' ÷ ' +
      speed + '）× ' + volume + '% ≈ ' + format(total) + ' 工时';
  }
  lab.addEventListener('input', calculate);
  byId('hours-reset').addEventListener('click', () => {
    for (const slider of sliders) slider.value = slider.defaultValue;
    calculate();
  });
  calculate();
  lab.hidden = false;

  const input = byId('work-search');
  const status = byId('work-count');
  const groups = [...sources.querySelectorAll('details')];
  const normalize = text => text.normalize('NFKC').toLowerCase();
  const rows = new Map([...sources.querySelectorAll('li')].map(row =>
    [row, normalize(row.textContent + ' ' + (row.dataset.topics || ''))]));
  let previous = null;
  function filter() {
    const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    if (terms.length && !previous) previous = groups.filter(group => group.open);
    let count = 0;
    for (const [row, text] of rows) {
      row.hidden = !terms.every(term => text.includes(term));
      if (!row.hidden) count++;
    }
    for (const group of groups) {
      const matches = group.querySelectorAll('li:not([hidden])').length;
      group.querySelector('summary span').textContent = matches;
      group.hidden = matches === 0;
      if (terms.length) group.open = !group.hidden;
      else if (previous) group.open = previous.includes(group);
    }
    if (!terms.length) previous = null;
    status.textContent = count ? '找到 ' + count + ' 条' : '没找到，换个词试试。';
    byId('work-clear').hidden = !input.value;
  }
  function clearFilter() {
    input.value = '';
    filter();
  }
  input.addEventListener('input', filter);
  byId('work-clear').addEventListener('click', () => {
    clearFilter();
    input.focus();
  });
  byId('work-query').hidden = false;
  filter();

  // A detail can be collapsed or excluded by the last search when a citation is opened.
  function reveal(hash) {
    const row = byId(hash.slice(1));
    if (!row || !rows.has(row)) return;
    if (row.hidden) clearFilter();
    row.closest('details').open = true;
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('.work-ref');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey) reveal(link.hash);
  }, true);
  function followFragment() {
    reveal(location.hash);
    const row = byId(location.hash.slice(1));
    if (row && rows.has(row)) row.scrollIntoView();
  }
  window.addEventListener('hashchange', followFragment);
  followFragment();
})();
