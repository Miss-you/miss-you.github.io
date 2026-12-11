(() => {
  'use strict';

  const unixInput = document.getElementById('unixInput');
  const dateInput = document.getElementById('dateInput');
  const isoResult = document.getElementById('isoResult');
  const localResult = document.getElementById('localResult');
  const unixSeconds = document.getElementById('unixSeconds');
  const unixMillis = document.getElementById('unixMillis');
  const btnToHuman = document.getElementById('btnToHuman');
  const btnToUnix = document.getElementById('btnToUnix');
  const btnNow = document.getElementById('btnNow');

  if (!unixInput || !dateInput || !isoResult || !localResult || !unixSeconds || !unixMillis || !btnToHuman || !btnToUnix || !btnNow) {
    return;
  }

  const toHuman = () => {
    const raw = unixInput.value.trim();
    if (!raw) return;
    let num = Number(raw);
    if (Number.isNaN(num)) return;
    if (raw.length === 10) num = num * 1000;
    const date = new Date(num);
    if (Number.isNaN(date.getTime())) return;

    dateInput.value = new Date(num - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    isoResult.textContent = date.toISOString();
    localResult.textContent = date.toLocaleString();
    unixSeconds.textContent = String(Math.floor(num / 1000));
    unixMillis.textContent = String(num);
  };

  const toUnix = () => {
    if (!dateInput.value) return;
    const date = new Date(dateInput.value);
    const ms = date.getTime();
    if (Number.isNaN(ms)) return;
    unixInput.value = String(Math.floor(ms / 1000));
    isoResult.textContent = date.toISOString();
    localResult.textContent = date.toLocaleString();
    unixSeconds.textContent = String(Math.floor(ms / 1000));
    unixMillis.textContent = String(ms);
  };

  const fillNow = () => {
    const now = Date.now();
    unixInput.value = String(Math.floor(now / 1000));
    dateInput.value = new Date(now - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    toHuman();
  };

  btnToHuman.addEventListener('click', toHuman);
  btnToUnix.addEventListener('click', toUnix);
  btnNow.addEventListener('click', fillNow);

  unixInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') toHuman();
  });
  dateInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') toUnix();
  });

  fillNow();
})();
