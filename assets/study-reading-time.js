"use strict";

const StudyReadingTime = (() => {
  const key = "ntou-cs-study-reading-time";
  const pauseKey = "ntou-cs-study-reading-paused";
  const day = 86_400_000;
  const taipeiOffset = 8 * 3_600_000;
  const tick = 5000;
  // Browsers may reduce background timer frequency to about one tick per minute.
  const longestTick = 90_000;
  const records = document.querySelector("#records-dialog");
  const toggle = records.querySelector("[data-reading-toggle]");
  const status = records.querySelector("[data-reading-status]");
  let reading = false, suspended = false, paused = readPause(), timer, sample, pending = [];

  function readPause() {
    try { return localStorage.getItem(pauseKey) === "1"; }
    catch { return false; }
  }

  function union(intervals) {
    const merged = [];
    for (const [start, end] of intervals.slice().sort((a, b) => a[0] - b[0])) {
      const previous = merged.at(-1);
      if (previous && start <= previous[1]) previous[1] = Math.max(previous[1], end);
      else merged.push([start, end]);
    }
    return merged;
  }

  function normalize(value) {
    if (!Array.isArray(value) || value.length > 250_000 || value.some(interval =>
      !Array.isArray(interval) || interval.length !== 2 ||
      !interval.every(Number.isSafeInteger) || interval[0] < 0 ||
      interval[1] <= interval[0] || interval[1] > 8.64e15)) {
      throw new Error("備份的閱讀時間格式有誤。");
    }
    return union(value);
  }

  function read() {
    try { return normalize(JSON.parse(localStorage.getItem(key) ?? "[]")); }
    catch { return []; }
  }

  function save() {
    if (!pending.length) return true;
    try {
      localStorage.setItem(key, JSON.stringify(union([...read(), ...pending])));
      pending = [];
      return true;
    } catch { return false; }
  }

  function totals(intervals, now = Date.now()) {
    const dayIndex = Math.floor((now + taipeiOffset) / day);
    const today = dayIndex * day - taipeiOffset;
    // 1970-01-01 is Thursday. Find the preceding Monday in Taipei time.
    const monday = today - ((dayIndex + 3) % 7 + 7) % 7 * day;
    const sum = { today: 0, week: 0, lifetime: 0 };
    for (const [start, finish] of intervals) {
      const end = Math.min(finish, now);
      sum.today += Math.max(0, end - Math.max(start, today));
      sum.week += Math.max(0, end - Math.max(start, monday));
      sum.lifetime += Math.max(0, end - start);
    }
    return sum;
  }

  function format(ms) {
    if (ms > 0 && ms < 60_000) return "不到 1 分鐘";
    const minutes = Math.floor(ms / 60_000);
    const hours = Math.floor(minutes / 60);
    return hours ? hours.toLocaleString("zh-TW") + " 小時 " + minutes % 60 + " 分鐘" : minutes + " 分鐘";
  }

  const intervals = () => union([...read(), ...pending]);

  function paint() {
    if (!records.open) return;
    const label = paused ? "已暫停" : sample ? "計時中" : "開啟逐頁教學後開始計時";
    if (status.textContent !== label) status.textContent = label;
    toggle.textContent = paused ? "繼續計時" : "暫停計時";
    for (const [period, duration] of Object.entries(totals(intervals()))) {
      records.querySelector('[data-reading-duration="' + period + '"]').textContent = format(duration);
    }
  }

  function sync() {
    clearTimeout(timer);
    const wasActive = Boolean(sample);
    const now = Date.now(), clock = performance.now();
    if (sample) {
      const elapsed = now - sample.wall;
      const measured = clock - sample.clock;
      // Ignore jumps in the system clock or a suspended browser's long, missed ticks.
      if (elapsed > 0 && elapsed <= longestTick && measured <= longestTick && Math.abs(elapsed - measured) < 1000) {
        pending.push([sample.wall, now]);
      }
    }
    save();
    sample = reading && !paused && !suspended ? { wall: now, clock } : undefined;
    if (sample) timer = setTimeout(sync, tick);
    if (wasActive !== Boolean(sample)) document.dispatchEvent(new Event("study-reading-active"));
    paint();
  }

  function suspend() {
    suspended = true;
    sync();
  }

  function restore() {
    suspended = false;
    sync();
  }

  toggle.addEventListener("click", () => {
    paused = !paused;
    try { localStorage.setItem(pauseKey, paused ? "1" : "0"); }
    catch { /* The control also works for this tab when storage is unavailable. */ }
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("freeze", suspend);
  document.addEventListener("resume", restore);
  window.addEventListener("pagehide", suspend);
  window.addEventListener("pageshow", restore);
  window.addEventListener("storage", event => {
    if (event.key === pauseKey || event.key === null) {
      paused = readPause();
      sync();
    } else if (event.key === key) paint();
  });

  return {
    setReading(active) { reading = active; sync(); },
    refresh: sync,
    isActive: () => Boolean(sample),
    exportData() { sync(); return intervals(); },
    merge(value) {
      if (value?.length) pending = union([...pending, ...value]);
      const stored = save();
      paint();
      return stored;
    },
    normalize, totals, format
  };
})();
