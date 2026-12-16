
"use strict";

(() => {
  const board = document.querySelector("#weekly-leaderboard");
  const endpoint = board.dataset.endpoint;
  if (!endpoint) return;
  const key = "ntou-cs-study-weekly-membership";
  const tab = crypto.randomUUID();
  const form = board.querySelector("form");
  const name = form.elements.nickname;
  const details = board.querySelector("details");
  const save = form.querySelector("[type=submit]");
  const leave = form.querySelector("[data-weekly-leave]");
  const feedback = form.querySelector("[role=status]");
  const boardStatus = board.querySelector("[data-weekly-status]");
  const rows = board.querySelector("ol");
  const period = board.querySelector("[data-weekly-period]");
  const date = new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", month: "numeric", day: "numeric" });
  let member = read(), busy = false, activeSent = false, beat, boardVisible = false, loading = false;
  let expires = 0, rollover, previous = [];

  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value && typeof value.key === "string" && typeof value.nickname === "string" ? value : null;
    } catch { return null; }
  }

  function store(value) {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
    member = value;
  }

  async function request(body) {
    const response = await fetch(endpoint, body ? {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body), keepalive: true, signal: AbortSignal.timeout(9000)
    } : { signal: AbortSignal.timeout(9000) });
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    return data;
  }

  function paintMember() {
    const joined = Boolean(member?.nickname);
    details.querySelector("summary").textContent = joined ? "我的排行暱稱" : "填暱稱加入";
    name.value = member?.nickname ?? "";
    leave.hidden = !joined;
    leave.textContent = "退出週榜";
    leave.removeAttribute("data-confirm");
  }

  function duration(minutes) {
    const hours = Math.floor(minutes / 60);
    return hours ? hours + " 小時 " + minutes % 60 + " 分鐘" : minutes + " 分鐘";
  }

  function paintBoard(entries) {
    if (entries.length === rows.children.length && entries.every((entry, index) => {
      const row = rows.children[index];
      return row.dataset.player === entry.nickname && Number(row.dataset.minutes) === entry.minutes;
    })) {
      boardStatus.textContent = entries.length ? "" : "本週還沒有人讀滿 1 分鐘。";
      return;
    }
    const keyFor = row => row.dataset.player;
    const before = StudyInterface.positions(rows, ":scope > li", keyFor);
    const oldRanks = [...before.keys()];
    rows.replaceChildren(...entries.map((entry, index) => {
      const row = document.createElement("li");
      row.dataset.player = entry.nickname;
      row.dataset.minutes = entry.minutes;
      const rank = document.createElement("span");
      rank.textContent = String(index + 1);
      rank.className = "weekly-rank";
      rank.setAttribute("aria-hidden", "true");
      const player = document.createElement("b");
      player.textContent = entry.nickname;
      player.dir = "auto";
      const time = document.createElement("span");
      time.textContent = duration(entry.minutes);
      row.append(rank, player, time);
      return row;
    }));
    if (!board.hidden) StudyCourseMotion.ranking(rows,before,oldRanks,keyFor);
    boardStatus.textContent = entries.length ? "" : "本週還沒有人讀滿 1 分鐘。";
  }

  async function loadBoard(force = false) {
    if ((!boardVisible && !force) || document.hidden || loading) return;
    loading = true;
    try {
      const data = await request();
      period.textContent = date.format(data.start) + "–" + date.format(data.end - 1);
      expires = data.end;
      previous = data.entries;
      paintBoard(previous);
      clearTimeout(rollover);
      if (expires > Date.now()) {
        rollover = setTimeout(() => {
          previous = [];
          rows.replaceChildren();
          period.textContent = "";
          boardStatus.textContent = "正在載入新一週的排行…";
          loadBoard();
        }, expires - Date.now());
      }
    } catch {
      if (Date.now() >= expires) {
        rows.replaceChildren();
        previous = [];
        period.textContent = "";
      }
      boardStatus.textContent = previous.length ? "暫時無法更新。" : "暫時無法載入週榜。";
    } finally { loading = false; }
  }

  function schedule(delay = 250) {
    clearTimeout(beat);
    if (member?.nickname) beat = setTimeout(pulse, delay);
  }

  async function pulse() {
    if (busy || !member?.nickname) return;
    const active = StudyReadingTime.isActive();
    if (!active && !activeSent) return;
    const credentials = member.key;
    activeSent = active;
    busy = true;
    const pauseOrContinue = () => {
      const current = StudyReadingTime.isActive();
      if (activeSent !== current) schedule();
      else if (current && member?.nickname) schedule(25_000);
    };
    try {
      await request({ action: "pulse", key: credentials, tab, active });
    } catch (error) {
      if (error.message === "not_joined" && member?.key === credentials) {
        try { store({ key: credentials, nickname: "" }); }
        catch { member = null; }
        activeSent = false;
        paintMember();
      }
    } finally {
      busy = false;
      pauseOrContinue();
    }
  }

  async function change(action) {
    if (save.disabled) return;
    save.disabled = leave.disabled = true;
    feedback.textContent = "";
    try {
      if (!member) store({ key: crypto.randomUUID(), nickname: "" });
      const credentials = member.key;
      if (action === "join") {
        const joined = await request({ action, key: credentials, nickname: name.value });
        store({ key: credentials, nickname: joined.nickname });
        feedback.textContent = "已加入。回到逐頁教學開始累計本週時間。";
        schedule();
      } else {
        await request({ action, key: credentials });
        store(null);
        activeSent = false;
        clearTimeout(beat);
        feedback.textContent = "已退出，這個暱稱已從本週排行移除。";
      }
      paintMember();
      loadBoard(true);
    } catch (error) {
      const messages = { name_used: "這個暱稱已有人使用，請換一個。", invalid: "請填 1 到 20 字的暱稱。", rate: "操作太頻繁，請稍後再試。" };
      feedback.textContent = messages[error.message] ?? "暫時無法儲存，請確認連線和瀏覽器儲存設定。";
    } finally {
      save.disabled = leave.disabled = false;
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    change("join");
  });
  leave.addEventListener("click", () => {
    if (leave.hasAttribute("data-confirm")) change("leave");
    else {
      leave.setAttribute("data-confirm", "");
      leave.textContent = "確認退出";
      feedback.textContent = "退出會移除這個暱稱在本週的成績。";
    }
  });
  details.addEventListener("toggle", () => { if (!details.open) paintMember(); });
  document.addEventListener("study-reading-active", () => schedule());
  function suspend() {
    clearTimeout(beat);
    if (member?.nickname && activeSent) {
      activeSent = false;
      request({ action: "pulse", key: member.key, tab, active: false }).catch(() => {});
    }
  }
  window.addEventListener("pagehide", suspend);
  document.addEventListener("freeze", suspend);
  window.addEventListener("online", () => { loadBoard(); schedule(); });
  window.addEventListener("storage", event => {
    if (event.key !== key) return;
    member = read();
    paintMember();
    schedule();
  });
  document.addEventListener("visibilitychange", () => {
    pulse();
    if (!document.hidden) loadBoard();
  });
  new IntersectionObserver(([entry]) => {
    boardVisible = entry.isIntersecting;
    loadBoard();
  }, { rootMargin: "160px" }).observe(board);
  window.setInterval(loadBoard, 45_000);
  paintMember();
})();
