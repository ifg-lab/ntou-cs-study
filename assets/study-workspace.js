"use strict";

const StudyWorkspace = (() => {
  const key = "ntou-study-workspace-v1";
  const empty = () => ({ clips: {}, attempts: {}, confidence: {}, plan: [], resume: null, pageEdition: abstractionEdition });
  const object = value => value && typeof value === "object" && !Array.isArray(value);
  const copy = value => JSON.parse(JSON.stringify(value));
  const route = value => typeof value === "string" && /^#[a-z0-9][a-z0-9/%_()-]{0,1800}$/i.test(value);
  const label = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
  const time = value => Number.isFinite(value) && value > 0 ? Math.min(value, Date.now()) : 0;

  function normalize(value) {
    const next = empty();
    if (!object(value)) return next;
    const legacy = value.pageEdition !== abstractionEdition;
    const migratedHref = href => legacy ? href.replace(/^(#(?:chapter-07|lecture-08)\/learn\/[^/]*\/)(\d+)(?=\/|$)/,
      (_, prefix, page) => prefix + abstractionPageFromLegacy(Number(page))) : href;
    for (const [id, entry] of Object.entries(value.clips ?? {}).slice(0, 500)) {
      if (!/^[a-f0-9-]{36}$/.test(id) || !object(entry) || !route(entry.href)) continue;
      const quote = label(entry.quote, 1600);
      const source = label(entry.source, 100);
      const href = migratedHref(entry.href);
      const sourceLabel = href !== entry.href ? source.replace(/\bp\.(\d+)\b/, (_, page) =>
        "p." + abstractionPageFromLegacy(Number(page))) : source;
      const region = Array.isArray(entry.region) && entry.region.length === 4 &&
        entry.region.every(value => typeof value === "number" && value >= 0 && value <= 1) &&
        entry.region[0] < entry.region[2] && entry.region[1] < entry.region[3] ? entry.region : null;
      const storedPageKey = typeof entry.pageKey === "string" && /^lecture-0[1-9]\/[1-9]\d{0,2}$/.test(entry.pageKey) ? entry.pageKey : "";
      const pageKey = legacy ? storedPageKey.replace(/^lecture-08\/(\d+)$/, (_, n) =>
        "lecture-08/" + abstractionPageFromLegacy(Number(n))) : storedPageKey;
      if ((quote || (region && pageKey)) && sourceLabel) next.clips[id] = {
        quote: quote || "投影片截取", source: sourceLabel, note: label(entry.note, 800), href,
        ...(region && pageKey ? { region, pageKey } : {}),
        ...(entry.kind === "region" && region && pageKey ? { kind: "region" } : {})
      };
    }
    for (const [id, entry] of Object.entries(value.attempts ?? {}).slice(0, 1000)) {
      if (!/^[a-z0-9:/()._-]{1,180}$/i.test(id) || !object(entry) || !time(entry.at)) continue;
      const answers = Array.isArray(entry.answers) ? entry.answers.slice(0, 26).map(value => label(value, 3000)) : [];
      const checks = Array.isArray(entry.checks) ? [...new Set(entry.checks.filter(value => Number.isInteger(value) && value >= 0 && value < 24))] : [];
      next.attempts[id] = { answers, checks, at: time(entry.at) };
    }
    for (const [id, entry] of Object.entries(value.confidence ?? {}).slice(0, 3000)) {
      if (/^lecture-0[1-9]\/practice-[1-9]\d{0,3}$/.test(id) && object(entry) && time(entry.at) &&
          ["guess", "sure", "unmarked"].includes(entry.choice)) {
        next.confidence[id] = { choice: entry.choice, correct: entry.correct === true, at: time(entry.at) };
      }
    }
    if (Array.isArray(value.plan)) next.plan = [...new Set(value.plan.filter(id => typeof id === "string" &&
      /^(?:clip:[a-f0-9-]{36}|lecture-0[1-9]:[a-z-]+:[a-z0-9/%():_.!~*'-]{1,750})$/i.test(id)))].slice(0, 500);
    const resume = value.resume;
    if (object(resume) && route(resume.href) && label(resume.title, 140) && time(resume.at)) {
      next.resume = { href: migratedHref(resume.href), title: label(resume.title, 140), at: time(resume.at) };
    }
    return next;
  }

  let state = empty();
  try { state = normalize(JSON.parse(localStorage.getItem(key))); } catch {}
  function write() {
    try { localStorage.setItem(key, JSON.stringify(state)); return true; } catch { return false; }
  }
  function remember(href, title) {
    if (!route(href) || !title) return;
    state.resume = { href, title: label(title, 140), at: Date.now() };
    write();
  }

  function restore(value, merge) {
    if (value === undefined) return () => {};
    const before = state;
    const next = normalize(value);
    if (merge) {
      next.clips = { ...state.clips, ...next.clips };
      const attempts = { ...state.attempts };
      for (const [id, attempt] of Object.entries(next.attempts)) {
        if (!attempts[id] || attempts[id].at <= attempt.at) attempts[id] = attempt;
      }
      next.attempts = attempts;
      const confidence = { ...state.confidence };
      for (const [id, entry] of Object.entries(next.confidence)) {
        if ((confidence[id]?.at ?? 0) <= entry.at) confidence[id] = entry;
      }
      next.confidence = confidence;
      next.plan = [...new Set([...state.plan, ...next.plan])];
      if ((state.resume?.at ?? 0) > (next.resume?.at ?? 0)) next.resume = state.resume;
    }
    state = normalize(next);
    if (!write()) { state = before; return null; }
    return () => { state = before; write(); };
  }

  function saveClip(entry) {
    const id = crypto.randomUUID();
    const next = normalize({ pageEdition: abstractionEdition, clips: { [id]: entry } }).clips[id];
    if (!next || Object.keys(state.clips).length >= 500) return null;
    state.clips[id] = next;
    if (write()) return id;
    delete state.clips[id];
    return null;
  }
  function editClip(id, note) {
    const before = state.clips[id];
    if (!before) return false;
    state.clips[id] = { ...before, note: label(note, 800) };
    if (write()) return true;
    state.clips[id] = before;
    return false;
  }

  function removeClip(id) {
    const before = state.clips[id], plan = state.plan;
    delete state.clips[id];
    state.plan = plan.filter(item => item !== "clip:" + id);
    if (write()) return true;
    state.clips[id] = before;
    state.plan = plan;
    return false;
  }
  function stepTools(root, source, replay) {
    const tray = document.createElement("div");
    tray.className = "workspace-experiment";
    tray.innerHTML = '<button class="utility" type="button" data-work-share>複製步驟連結</button>' +
      '<button class="utility" type="button" data-work-replay>重播這一步</button><span role="status"></span>';
    root.append(tray);
    const share = tray.querySelector("[data-work-share]");
    const repeat = tray.querySelector("[data-work-replay]");
    const status = tray.querySelector("[role=status]");
    let href = "";
    share.onclick = async () => {
      const url = new URL(location.pathname + href, location.origin).href;
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = "已複製步驟連結。";
      } catch {
        const field = document.createElement("input");
        field.className = "field";
        field.readOnly = true;
        field.setAttribute("aria-label", "步驟連結");
        field.value = url;
        status.replaceChildren(field);
        field.select();
      }
    };
    repeat.onclick = replay;
    return (index, fields, changed, customized = false) => {
      href = source.path + "/step/" + (index + 1) + (fields.length ? "/" + fields.join("-") : "");
      share.disabled = customized;
      repeat.disabled = index === 0;
      status.textContent = customized ? "自訂測資可重播。恢復範例後即可分享連結。" : "";
      if (changed && !customized) remember(href, source.title + " · 第 " + (index + 1) + " 步");
    };
  }

  return {
    stepTools, normalize, exportData: () => copy(state), restore, remember,
    resume: () => state.resume, clips: () => state.clips, saveClip, editClip, removeClip,
    plan: () => [...state.plan],
    setPlan(items) { const before = state.plan; state.plan = items.slice(0, 500); if (write()) return true; state.plan = before; return false; },
    attempt: id => state.attempts[id],
    confidence: (course, question) => state.confidence[course + "/" + question],
    saveConfidence(course, question, choice, correct) {
      const id = course + "/" + question;
      state.confidence[id] = { choice, correct, at: Date.now() };
      write();
    },
    saveAttempt(id, answers, checks) {
      const before = state.attempts;
      if (!/^[a-z0-9:/()._-]{1,180}$/i.test(id)) return false;
      state.attempts = { [id]: { answers, checks, at: Date.now() }, ...Object.fromEntries(
        Object.entries(before).filter(([key]) => key !== id).slice(0, 999)) };
      if (write()) return true;
      state.attempts = before;
      return false;
    }
  };
})();
