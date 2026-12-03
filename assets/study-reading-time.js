"use strict";

const StudyReadingTime = (() => {
  const key = "ntou-cs-study-reading-time";
  const day = 86_400_000;
  const taipeiOffset = 8 * 3_600_000;
  const idle = 5 * 60_000;
  const tick = 5000;
  const longestTick = 15_000;
  const records = document.querySelector("#records-dialog");
  let reading = false, timer, sample, lastAction = 0, pending = [];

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
    for (const [period, duration] of Object.entries(totals(intervals()))) {
      records.querySelector('[data-reading-duration="' + period + '"]').textContent = format(duration);
    }
  }

  function sync(resume = true) {
    clearTimeout(timer);
    const wasActive = Boolean(sample);
    const now = Date.now(), clock = performance.now();
    if (sample) {
      const elapsed = now - sample.wall;
      const measured = clock - sample.clock;
      // Ignore jumps in the system clock or a suspended browser's long, missed ticks.
      if (elapsed > 0 && elapsed <= longestTick && measured <= longestTick && Math.abs(elapsed - measured) < 1000) {
        const end = Math.min(now, sample.wall + Math.floor(lastAction + idle - sample.clock));
        if (end > sample.wall) pending.push([sample.wall, end]);
      }
    }
    save();
    sample = resume && reading && !records.open && !document.hidden && document.hasFocus() && clock < lastAction + idle
      ? { wall: now, clock } : undefined;
    if (sample) timer = setTimeout(sync, tick);
    if (wasActive !== Boolean(sample)) document.dispatchEvent(new Event("study-reading-active"));
    paint();
  }

  function wake() {
    // Settle any previous period against the old idle deadline before extending it.
    if (!sample || performance.now() >= lastAction + idle) sync(false);
    lastAction = performance.now();
    if (!sample) sync();
  }

  for (const name of ["pointerdown", "keydown", "wheel"]) {
    document.addEventListener(name, event => {
      if (reading && event.isTrusted && !event.repeat && !records.open) wake();
    }, { passive: true });
  }
  document.addEventListener("visibilitychange", () => document.hidden ? sync(false) : wake());
  window.addEventListener("focus", wake);
  window.addEventListener("blur", () => sync(false));
  window.addEventListener("pagehide", () => sync(false));
  window.addEventListener("pageshow", wake);
  window.addEventListener("storage", event => { if (event.key === key) paint(); });
  records.addEventListener("close", () => reading ? wake() : paint());

  return {
    setReading(active) { reading = active; if (active) wake(); else sync(false); },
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
