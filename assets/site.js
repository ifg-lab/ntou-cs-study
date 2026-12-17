"use strict";

const StudySite = (() => {
  const storageKey = "ntou-cs-study-v1";
  const backupFormat = "ntou-cs-study";
  const main = document.querySelector("#main");
  const home = document.querySelector("#home");
  const homeProgress = document.querySelector("#home-progress");
  const homeProgressList = document.querySelector("#home-progress-list");
  const homeMistakesLink = document.querySelector("#home-mistakes-link");
  const lecture = document.querySelector("#lecture");
  const loading = document.querySelector("#lecture-loading");
  const studio = document.querySelector("#study-studio");
  const review = document.querySelector("#review");
  const pastExams = document.querySelector("#past-exams");
  const community = document.querySelector("#community");
  const account = document.querySelector("#account");
  const reviewLink = document.querySelector("#review-link");
  const reviewStatus = document.querySelector("#review-status-filter");
  const reviewCourse = document.querySelector("#review-course");
  const reviewType = document.querySelector("#review-type");
  const reviewItems = document.querySelector("#review-items");
  const reviewCount = document.querySelector("#review-count");
  const reviewEmpty = document.querySelector("#review-empty");
  const reviewAnnouncement = document.querySelector("#review-announcement");
  const topNav = document.querySelector("#top-nav");
  const dialog = document.querySelector("#records-dialog");
  const fileInput = document.querySelector("#records-file");
  const recordStatus = document.querySelector("#records-status");
  const applyRecord = document.querySelector("#records-apply");
  const dataset = new Map();
  const courseStudies = new Map();
  const courseLessons = new Map();
  const courseTranslations = new Map();
  const resources = new Map();
  const progressChecks = new Set();
  const publishedCourses = studyCatalog.filter(entry => !entry.pending);
  const reviewTypes = { page: "教材頁", term: "術語", question: "練習題", exam: "考古題", writing: "考場寫法" };
  const writingRatings = { ready: "寫得出來", partial: "漏了重點", stuck: "不會寫" };
  const examReviewId = new RegExp(`^${examPaperIdPattern}/[1-9]\\d?(?:/[a-z])?$`);
  let lectureView;
  let currentCourse;
  let saved = readProgress();
  let routing = 0;
  let importRevision = 0;
  let pendingImport;
  let recordAccount = "";
  let pendingLessonExam;

  const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const technicalSpans = /(?:0x[0-9a-f]+|0b[01]+|(?:\d{1,3}\.){3}\d{1,3}(?:\/\d{1,2})?|(?:[01]{4} ){1,3}[01]{4}|[01]{8,})(?!\w|\.\d)|!=|<=|>=|==|&&|\|\|/gi;
  function formatTechnical(value) {
    const content = String(value ?? "");
    let cursor = 0, result = "";
    for (const match of content.matchAll(technicalSpans)) {
      if (/^\d/.test(match[0]) && /[\w.]/.test(content.charAt(match.index - 1))) continue;
      result += escape(content.slice(cursor, match.index));
      result += '<code class="study-technical">' + escape(match[0]) + "</code>";
      cursor = match.index + match[0].length;
    }
    return result + escape(content.slice(cursor));
  }
  const blankProgress = firstPage => ({ done: [], practice: {}, guide: {}, lastPage: firstPage, exam: null, review: [], notes: {} });
  const getProgress = id => saved[id] ??= {
    ...blankProgress(publishedCourses.find(entry => entry.id === id)?.firstPage ?? 1),
    ...(id === "lecture-08" ? { pageEdition: abstractionEdition } : {})
  };

  function record(value) {
    return value && typeof value === "object" && !Array.isArray(value);
  }

  function timestamp(value) {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }

  function normalizeReview(items, entry, pageExists) {
    const valid = new Map();
    for (const item of items) {
      if (!record(item) || !Object.hasOwn(reviewTypes, item.type) || typeof item.title !== "string") continue;
      const title = item.title.trim().slice(0, 600);
      if (!title) continue;
      const { type, id } = item;
      if (entry.pending && type !== "exam") continue;
      if (type === "exam" && (typeof id !== "string" || !examReviewId.test(id))) continue;
      const originalPage = pageExists(item.page) ? item.page : null;
      const [page = null] = type === "exam" ? examReviewPages(id, Number(entry.number), originalPage) : [originalPage];
      if ((type === "page" || type === "writing") && (page === null || id !== String(page))) continue;
      if (type === "writing" && (typeof item.rating !== "string" || !Object.hasOwn(writingRatings, item.rating))) continue;
      if (type === "term" && (typeof id !== "string" || !id.trim() || id.length > 200 || /[\uD800-\uDFFF]/u.test(id))) continue;
      if (type === "question" && (typeof id !== "string" || !/^practice-[1-9]\d*$/.test(id) ||
        Number(id.slice(9)) > entry.questions)) continue;
      valid.set(`${type}:${id}`, {
        type, id, title, page, addedAt: timestamp(item.addedAt) ?? 0, mastered: item.mastered === true,
        ...(type === "writing" ? { rating: item.rating } : {})
      });
    }
    return [...valid.values()];
  }

  function normalizeProgress(value, entry) {
    if (!record(value) || !Array.isArray(value.done) || !record(value.practice)) {
      throw new Error("這份檔案缺少已讀頁或練習紀錄。");
    }
    if (entry.id === "lecture-08" && value.pageEdition !== abstractionEdition) {
      const move = abstractionPageFromLegacy;
      value = {
        ...value,
        done: value.done.map(move),
        lastPage: move(value.lastPage),
        notes: Object.fromEntries(Object.entries(record(value.notes) ? value.notes : {}).map(([page, note]) =>
          [move(Number(page)), note])),
        review: Array.isArray(value.review) ? value.review.map(item => {
          if (!record(item) || item.type === "exam") return item;
          const page = move(item.page);
          const id = ["page", "writing"].includes(item.type) ? String(page) : item.id;
          return { ...item, page, id };
        }) : value.review
      };
    }
    const firstPage = entry.firstPage ?? 1;
    const lastPage = entry.lastPage ?? firstPage + entry.pages - 1;
    const pageExists = page => Number.isInteger(page) && page >= firstPage && page <= lastPage && !entry.omittedPages?.includes(page);
    let resumePage = value.lastPage;
    if (entry.omittedPages?.includes(resumePage)) {
      resumePage = Math.min(resumePage, lastPage);
      while (resumePage < lastPage && entry.omittedPages.includes(resumePage)) resumePage += 1;
    }
    const done = [...new Set(value.done.filter(pageExists))];
    const acceptedAnswers = answers => Object.fromEntries(Object.entries(answers).filter(([id, answer]) =>
      /^practice-[1-9]\d*$/.test(id) && Number(id.slice(9)) <= entry.questions &&
      Number.isInteger(answer) && answer >= 0 && answer < 4
    ));
    let exam = null;
    if (record(value.exam) && record(value.exam.answers) && record(value.exam.rubric)) {
      const answers = Object.fromEntries(Object.entries(value.exam.answers).filter(([key, answer]) =>
        /^q\d+-\d+(?:-[a-z][a-z0-9-]*)?$/.test(key) && typeof answer === "string"
      ).map(([key, answer]) => [key, answer.slice(0, 4500)]));
      const rubric = Object.fromEntries(Object.entries(value.exam.rubric).filter(([key, score]) =>
        /^q\d+-\d+-r\d+$/.test(key) && Number.isInteger(score) && score >= 0 && score <= 10
      ));
      exam = {
        answers, rubric, deadline: timestamp(value.exam.deadline), submitted: timestamp(value.exam.submitted)
      };
      if (value.exam.version === 2) exam.version = 2;
      if (value.exam.expanded === true) exam.expanded = true;
      if (value.exam.form === "english") exam.form = "english";
    }
    return {
      ...(entry.id === "lecture-08" ? { pageEdition: abstractionEdition } : {}),
      done, practice: acceptedAnswers(value.practice), guide: record(value.guide) ? acceptedAnswers(value.guide) : {},
      lastPage: pageExists(resumePage) ? resumePage : firstPage,
      lastReadAt: timestamp(value.lastReadAt), exam,
      review: Array.isArray(value.review) ? normalizeReview(value.review, entry, pageExists) : [],
      notes: Object.fromEntries(Object.entries(record(value.notes) ? value.notes : {}).flatMap(([id, note]) => {
        if (String(Number(id)) !== id || !pageExists(Number(id)) || typeof note?.text !== "string" || !note.text.trim()) return [];
        return [[id, {
          title: typeof note.title === "string" ? note.title.trim().slice(0, 180) : "",
          text: note.text.trim().slice(0, 500), updatedAt: timestamp(note.updatedAt) ?? 0
        }]];
      }))
    };
  }

  // Move an old bookmark once, without moving the rest of its chapter's data.
  // A question taught in two chapters still has one shared mastery state.
  function migrateArchiveReviews(courses) {
    if (!record(courses)) return courses;
    const ids = new Map(studyCatalog.map(entry => [Number(entry.number), entry.id]));
    const result = { ...courses };
    const incoming = new Map();
    for (const { id } of studyCatalog) {
      const source = courses[id];
      if (!Array.isArray(source?.review)) continue;
      const review = source.review.filter(item => {
        if (item?.type !== "exam" || typeof item.id !== "string" || !examReviewId.test(item.id)) return true;
        const destination = ids.get(examReviewHome(item.id)?.lecture);
        if (!destination || destination === id) return true;
        if (!incoming.has(destination)) incoming.set(destination, []);
        incoming.get(destination).push(item);
        return false;
      });
      if (review.length !== source.review.length) result[id] = { ...source, review };
    }
    for (const [id, moved] of incoming) {
      const target = result[id] ?? { done: [], practice: {} };
      const review = Array.isArray(target.review) ? [...target.review] : [];
      const positions = new Map();
      review.forEach((item, index) => {
        if (item?.type === "exam") positions.set(item.id, index);
      });
      for (const item of moved) {
        const index = positions.get(item.id);
        if (index === undefined) {
          positions.set(item.id, review.length);
          review.push(item);
        } else if (timestamp(item.addedAt) > timestamp(review[index].addedAt)) {
          review[index] = item;
        }
      }
      result[id] = { ...target, review };
    }
    return result;
  }

  function readProgress(key = storageKey) {
    const result = {};
    try {
      const data = migrateArchiveReviews(JSON.parse(localStorage.getItem(key) ?? "{}"));
      for (const entry of studyCatalog) {
        if (!record(data?.[entry.id])) continue;
        try {
          result[entry.id] = normalizeProgress(data[entry.id], entry);
        } catch {
          // A damaged record for one course must not hide the other records.
        }
      }
    } catch {
      // Browsers can disable storage for locally opened files.
    }
    return result;
  }

  function persist() {
    StudyCommunity.progressChanged();
    return storeProgress();
  }

  const accountStorageKey = id => `${storageKey}:account:${id}`;

  function storeProgress() {
    try {
      localStorage.setItem(recordAccount ? accountStorageKey(recordAccount) : storageKey, JSON.stringify(saved));
      return true;
    } catch {
      return false;
    }
  }

  function useAccount(id) {
    if (recordAccount === id) return;
    recordAccount = id;
    saved = readProgress(id ? accountStorageKey(id) : storageKey);
    if (community.hidden && account.hidden) navigate(false, false);
  }

  function applySyncedCourse(id, entry, remote) {
    const current = getProgress(id);
    Object.assign(current, normalizeProgress({ ...current, ...remote }, entry));
    storeProgress();
    if (!home.hidden) paintHomeCourses();
    if (!review.hidden) paintReview();
    if (currentCourse?.id === id && !lecture.hidden) lectureView.refreshProgress();
  }

  function soundEnabled() {
    return StudyPreferences.get("sound") === "on";
  }

  function setSound(enabled) {
    StudyPreferences.set("sound", enabled ? "on" : "off");
  }

  const chapterForRoute = segment => studyCatalog.find(entry => entry.slug === segment || entry.id === segment);

  function courseLink(id, ...path) {
    const chapter = chapterForRoute(id);
    if (id === "discussion" && path.length) path[0] = chapterForRoute(path[0])?.slug ?? path[0];
    return "#" + [chapter?.slug ?? id, ...path].map(encodeURIComponent).join("/");
  }

  function rememberLessonExam(destination, context) {
    const origin = { source: location.hash, destination, ...context };
    history.replaceState({ ...history.state, lessonExamReturn: origin }, "");
    pendingLessonExam = origin;
  }

  const catalogNavigation = (current, section) => `<a href="#courses"${section === "courses" ? ' aria-current="location"' : ""}>課程目錄</a>
    <a href="#past-exams"${current === "past-exams" ? ' aria-current="page"' : ""}>考古題</a>
    <a href="#past-exams/mock"${current === "mock" ? ' aria-current="page"' : ""}>模擬小考</a>
    <a href="#studio"${current === "studio" ? ' aria-current="page"' : ""}>學習工作台</a>`;

  function findReview(courseId, type, id) {
    return saved[courseId]?.review.find(item => item.type === type && item.id === id);
  }

  function saveNote(courseId, page, title, text) {
    const { notes } = getProgress(courseId);
    if (text) notes[page] = { title: title.slice(0, 180), text: text.slice(0, 500), updatedAt: Date.now() };
    else delete notes[page];
    const stored = persist();
    if (currentCourse?.id === courseId && !lecture.hidden) lectureView?.refreshNote(courseId, page);
    return stored;
  }

  function updateReview(courseId, item, action) {
    const progress = getProgress(courseId);
    const previous = findReview(courseId, item.type, item.id);
    let message;
    if (action === "remove") {
      progress.review = progress.review.filter(entry => entry !== previous);
      message = "已從複習清單移除。";
    } else if (action === "status" && previous) {
      previous.mastered = !previous.mastered;
      message = previous.mastered ? "已標為掌握。" : "已移回待複習。";
    } else if (action === "rate" && item.type === "writing" && Object.hasOwn(writingRatings, item.rating)) {
      const rating = { ...item, addedAt: Date.now(), mastered: item.rating === "ready" };
      if (previous) Object.assign(previous, rating);
      else progress.review.push(rating);
      return persist();
    } else if (action === "add" && !previous) {
      progress.review.push({ ...item, addedAt: Date.now(), mastered: false });
      message = "已加入複習清單。";
    } else return;
    const stored = persist();
    reviewAnnouncement.textContent = stored ? message : `${message}瀏覽器無法儲存這次變更。`;
    return stored;
  }

  function reviewPath(courseId, item) {
    if (item.type === "page" || item.type === "note") return courseLink(courseId, "learn", "", item.page);
    if (item.type === "writing") return courseLink(courseId, "learn", "", item.page, "exam-writing");
    if (item.type === "term") return courseLink(courseId, "terms", item.id, item.page ?? "");
    if (item.type === "exam") return courseLink("past-exams", "retry", ...item.id.split("/"));
    return courseLink(courseId, "practice", "all", item.id);
  }

  function reviewPageLabel(course, item) {
    const [from, to] = item.type === "exam" ? examReviewPages(item.id, Number(course.number), item.page) : [item.page, item.page];
    return from ? ` · p.${from}${to !== from ? `–${to}` : ""}` : "";
  }

  function reviewDue(item) {
    if (item.type === "note" || (item.mastered && item.type !== "writing")) return Infinity;
    const days = item.mastered ? 7 : item.type === "writing" && item.rating === "partial" ? 2 : 0;
    return item.addedAt + days * 86_400_000;
  }

  function paintReview() {
    const now = Date.now();
    const dueLabel = item => {
      const due = reviewDue(item);
      if (!Number.isFinite(due)) return "";
      return due <= now ? "現在可複習" : `${new Intl.DateTimeFormat("zh-TW", { month:"numeric", day:"numeric" }).format(due)} 再複習`;
    };
    const all = studyCatalog.flatMap(course => {
      const progress = saved[course.id];
      if (!progress) return [];
      const notes = Object.entries(progress.notes).map(([id, note]) => ({
        type: "note", id, page: Number(id), title: note.title || `p.${id} 筆記`, text: note.text, addedAt: note.updatedAt
      }));
      return [...progress.review, ...notes].map(item => ({ course, item }));
    });
    const list = all.filter(({ course, item }) => {
      return (reviewCourse.value === "all" || reviewCourse.value === course.id) &&
        (reviewType.value === "all" || reviewType.value === item.type) &&
        (reviewStatus.value === "due" ? reviewDue(item) <= now :
          reviewStatus.value === "all" || (item.type === "note" ? reviewStatus.value === "pending" :
          item.mastered === (reviewStatus.value === "mastered")));
    }).sort((first, second) => {
      const priority = item => item.type === "writing" && item.rating === "stuck" && !item.mastered ? 0 : reviewDue(item) <= now ? 1 : 2;
      return priority(first.item) - priority(second.item) || reviewDue(first.item) - reviewDue(second.item) ||
        second.item.addedAt - first.item.addedAt;
    });
    const studyPlanEntries = [...all];
    const planned = new Set(StudyWorkspace.plan());
    for (const course of publishedCourses) {
      const progress = saved[course.id];
      if (!Object.keys(progress?.practice ?? {}).length) continue;
      const data = dataset.get(course.id);
      if (!data) {
        if (!progressChecks.has(course.id)) {
          progressChecks.add(course.id);
          loadCourseData(course).then(() => {
            if (!review.hidden) paintReview();
            if (!home.hidden) paintHomeProgress();
          }).catch(() => progressChecks.delete(course.id));
        }
        continue;
      }
      for (const question of data.practice) {
        const wrong = question.options[progress.practice[question.id]]?.correct === false;
        if ((!wrong && !planned.has(`${course.id}:question:${question.id}`)) ||
            progress.review.some(item => item.type === "question" && item.id === question.id)) continue;
        studyPlanEntries.push({ course, item: { ...question, type: "question", title: question.prompt, wrong } });
      }
    }
    paintStudyPlan(studyPlanEntries);
    const noteCount = all.filter(({ item }) => item.type === "note").length;
    const dueCount = all.filter(({ item }) => reviewDue(item) <= now).length;
    reviewCount.textContent = `${dueCount} 項到期 · ${all.filter(({ item }) => item.type !== "note" && !item.mastered).length} 項待複習${noteCount ? ` · ${noteCount} 則筆記` : ""} · 顯示 ${list.length} / ${all.length} 項`;
    reviewEmpty.hidden = Boolean(list.length);
    reviewEmpty.innerHTML = all.length ? "<p>這個篩選條件下沒有項目。</p>" :
      '<p>清單目前是空的。「加入複習」的項目和教材頁儲存的筆記會出現在這裡。</p><a class="btn secondary" href="#courses">前往課程目錄</a>';
    const keyFor = row => JSON.stringify([row.dataset.course, row.dataset.type, row.dataset.id]);
    const previousRows = StudyInterface.positions(reviewItems, ".review-item", keyFor);
    reviewItems.innerHTML = list.map(({ course, item }) =>
      `<li class="review-item" data-course="${course.id}" data-type="${item.type}" data-id="${escape(item.id)}">
        <div class="review-item-copy">
          <p>${escape(course.label)} · ${item.wrong ? "選擇題錯題" : reviewTypes[item.type] ?? "筆記"}${reviewPageLabel(course, item)}${item.mastered ? " · 已掌握" : ""}</p>
          <a class="review-item-link" href="${reviewPath(course.id, item)}">${escape(item.title)}</a>
          ${item.type === "writing" ? `<p class="review-writing-rating">上次自評 · ${writingRatings[item.rating]} · ${dueLabel(item)}</p>` : ""}
          ${item.type === "note" ? `<p class="review-note-text">${escape(item.text)}</p>` : ""}
        </div>
        ${item.type === "note" ? "" : `<div class="review-item-actions">
          <button class="btn secondary" type="button" data-review-action="status">${item.mastered ? "移回待複習" : "標為已掌握"}</button>
          <button class="utility" type="button" data-review-action="remove">移除</button>
        </div>`}
      </li>`).join("");
    StudyInterface.moveRows(reviewItems, previousRows, ".review-item", keyFor);
  }

  function paintStudyPlan(reviewEntries) {
    const root = document.querySelector("#review-workspace");
    const entries = reviewEntries.map(({ course, item }) => ({
      id: `${course.id}:${item.type}:${encodeURIComponent(item.id)}`, href: reviewPath(course.id, item),
      title: item.title, source: `${course.label} · ${item.wrong ? "選擇題錯題" : reviewTypes[item.type] ?? "筆記"}`, note: item.type === "note" ? item.text : ""
    }));
    for (const [id, clip] of Object.entries(StudyWorkspace.clips())) {
      entries.push({ id: "clip:" + id, title: clip.quote.slice(0, 36) + (clip.quote.length > 36 ? "…" : ""), ...clip });
    }
    const byId = new Map(entries.map(item => [item.id, item]));
    const ordered = StudyWorkspace.plan().filter(id => byId.has(id));
    const remaining = entries.filter(item => !ordered.includes(item.id));
    root.innerHTML = `<section class="workspace-panel workspace-plan"><header class="workspace-heading"><h2>考前清單</h2>
      ${ordered.length ? '<button type="button" class="utility" data-work-plan="print">列印摘要</button>' : ""}</header>
      ${remaining.length ? `<label>加入收藏、錯題或便條 <select class="field" aria-label="挑選複習項目">${remaining.map(item =>
        `<option value="${escape(item.id)}">${escape(item.source)} · ${escape(item.title)}</option>`).join("")}</select></label>
        <button class="utility" type="button" data-work-plan="add">加入考前清單</button>` : ""}
      ${ordered.length ? `<ol>${ordered.map((id, index) => {const item = byId.get(id); return `<li><div>
        <a href="${escape(item.href)}">${escape(item.title)}</a><span class="workspace-actions">
        <button type="button" class="utility" data-work-plan="up" data-index="${index}" aria-label="往前移動 ${escape(item.title)}"${index ? "" : " disabled"}>↑</button>
        <button type="button" class="utility" data-work-plan="down" data-index="${index}" aria-label="往後移動 ${escape(item.title)}"${index + 1 < ordered.length ? "" : " disabled"}>↓</button>
        <button type="button" class="utility" data-work-plan="remove" data-index="${index}">移除</button></span></div></li>`; }).join("")}</ol>` :
        "<p>從複習清單挑幾項，排出考前要看的順序。</p>"}
      <p role="status"></p></section>
      ${entries.some(item => item.quote) ? `<section class="workspace-panel"><h2>文字便條</h2><ul class="workspace-clips">
        ${entries.filter(item => item.quote).map(item => `<li><a href="${escape(item.href)}">${escape(item.source)}</a>
          <blockquote class="workspace-inset"><strong>引用原文</strong><br>${escape(item.quote)}</blockquote>
          ${item.note ? `<p><strong>我的想法</strong><br>${escape(item.note)}</p>` : ""}
          <button type="button" class="utility" data-work-plan="delete-clip" data-clip-id="${item.id.slice(5)}">刪除便條</button></li>`).join("")}</ul></section>` : ""}`;
    root.onclick = event => {
      const control = event.target.closest("[data-work-plan]");
      if (!control) return;
      const action = control.dataset.workPlan;
      const index = Number(control.dataset.index);
      if (action === "print") {
        const sheet = document.createElement("section");
        sheet.id = "workspace-print-sheet";
        sheet.hidden = true;
        sheet.innerHTML = `<h1>計算機概論考前清單</h1><ol>${ordered.map(id => {const item = byId.get(id); return `<li><h2>${escape(item.title)}</h2><p>${escape(item.source)}</p>${item.quote ? `<blockquote>${escape(item.quote)}</blockquote>` : ""}
          ${item.note ? `<p>${escape(item.note)}</p>` : ""}</li>`; }).join("")}</ol>`;
        document.body.append(sheet);
        document.body.classList.add("workspace-print");
        try { window.print(); } finally { document.body.classList.remove("workspace-print"); sheet.remove(); }
        return;
      }
      let stored;
      if (action === "delete-clip") {
        if (control.dataset.confirm !== "true") { control.dataset.confirm = "true"; control.textContent = "確認刪除便條"; return; }
        stored = StudyWorkspace.removeClip(control.dataset.clipId);
      } else {
        if (action === "add") ordered.push(root.querySelector("select").value);
        else if (action === "remove") ordered.splice(index, 1);
        else {
          const target = index + (action === "up" ? -1 : 1);
          [ordered[target], ordered[index]] = [ordered[index], ordered[target]];
        }
        stored = StudyWorkspace.setPlan(ordered);
      }
      if (stored) {
        paintStudyPlan(reviewEntries);
        const fallback = root.querySelector("select, button") ?? root.querySelector("h2");
        if (!fallback.matches("select, button")) fallback.tabIndex = -1;
        (root.querySelector(`[data-work-plan="${action}"][data-index="${Math.min(index, ordered.length - 1)}"]:not(:disabled)`)
          ?? fallback).focus({ preventScroll: true });
      } else root.querySelector("[role=status]").textContent = "無法儲存，請檢查瀏覽器儲存空間。";
    };
  }

  reviewCourse.innerHTML = '<option value="all">全部章次</option>' + studyCatalog.map(entry =>
    `<option value="${entry.id}">${escape(entry.label)} · ${escape(entry.title)}</option>`).join("");
  review.querySelector("#review-filters").addEventListener("change", paintReview);
  reviewItems.addEventListener("click", event => {
    const button = event.target.closest("[data-review-action]");
    if (!button) return;
    const row = button.closest(".review-item");
    const { course, type, id } = row.dataset;
    const index = [...reviewItems.children].indexOf(row);
    const action = button.dataset.reviewAction;
    const depart = StudyCourseMotion.departure(row);
    updateReview(course, { type, id }, action);
    paintReview();
    const matching = [...reviewItems.children].find(item =>
      item.dataset.course === course && item.dataset.type === type && item.dataset.id === id);
    if (!matching) depart();
    const next = reviewItems.children[Math.min(index, reviewItems.children.length - 1)];
    (matching?.querySelector('[data-review-action="status"]') || next?.querySelector("a") || reviewStatus).focus();
  });

  const lectureStatus = entry => entry.pending ? "教材準備中" : entry.partial ? "部分教材已上架" : "已上架";

  function hasReadingProgress(entry, value) {
    return Boolean(value && (value.lastReadAt || value.lastPage > (entry.firstPage ?? 1) || value.done.length));
  }

  function paintHomeProgress() {
    const entries = publishedCourses.filter(entry => {
      const value = saved[entry.id];
      return hasReadingProgress(entry, value) || Object.keys(value?.practice ?? {}).length > 0;
    }).sort((a, b) => (saved[b.id].lastReadAt ?? 0) - (saved[a.id].lastReadAt ?? 0));
    let wrongTotal = 0;
    let countPending = false;
    const recent = StudyWorkspace.resume();
    document.querySelector("#home-workspace").innerHTML = recent ? `<section class="workspace-panel workspace-heading">
      <div><p class="workspace-kicker">上次做到這裡</p><strong>${escape(recent.title)}</strong></div>
      <a class="btn secondary" href="${escape(recent.href)}">繼續 →</a></section>` : "";
    homeProgress.hidden = !entries.length && !recent;
    homeProgressList.innerHTML = entries.map(entry => {
      const value = saved[entry.id];
      const course = dataset.get(entry.id);
      const attempted = Object.keys(value.practice).length;
      if (attempted && !course && !progressChecks.has(entry.id)) {
        progressChecks.add(entry.id);
        loadCourseData(entry).then(() => { if (!home.hidden) paintHomeProgress(); if (!review.hidden) paintReview(); }).catch(() => progressChecks.delete(entry.id));
      }
      const wrong = course?.practice.filter(question => question.options[value.practice[question.id]]?.correct === false).length;
      wrongTotal += wrong ?? 0;
      countPending ||= attempted > 0 && wrong === undefined;
      const wrongLink = wrong > 0 || (attempted > 0 && wrong === undefined)
        ? `<a class="home-progress-mistakes" href="${courseLink(entry.id, "practice", "all", "wrong")}">${wrong === undefined ? "查看錯題" : `回練 ${wrong} 題錯題`} <span aria-hidden="true">→</span></a>` : "";
      return `<li><div><strong>${escape(entry.label)} · ${escape(entry.title)}</strong><p>${value.done.length}／${entry.pages} 頁已讀${wrong === 0 && attempted ? " · 目前沒有錯題" : ""}</p></div>
        <div class="home-progress-links">${hasReadingProgress(entry, value) ? `<a href="${courseLink(entry.id, "learn", "", value.lastPage)}">續讀 p.${value.lastPage}</a>` : ""}${wrongLink}</div></li>`;
    }).join("");
    homeMistakesLink.hidden = wrongTotal === 0 && !countPending;
    homeMistakesLink.textContent = countPending ? "查看待複習的錯題" : `${wrongTotal} 題錯題待複習`;
  }

  function bindCatalogMode() {
    const key = "ntou-cs-study-catalog-mode";
    const list = document.querySelector("#course-list");
    const controls = document.querySelectorAll("[data-catalog-mode]");
    function select(mode) {
      list.dataset.mode = mode === "list" ? "list" : "cards";
      for (const button of controls) button.setAttribute("aria-pressed", String(button.dataset.catalogMode === list.dataset.mode));
    }
    try { select(localStorage.getItem(key)); } catch { select("cards"); }
    for (const button of controls) button.addEventListener("click", () => {
      if (button.dataset.catalogMode === list.dataset.mode) return;
      select(button.dataset.catalogMode);
      StudyUiMotion.catalog();
      try { localStorage.setItem(key, list.dataset.mode); } catch { /* Keep the choice for this tab. */ }
    });
  }

  function paintHomeCourses() {
    paintHomeProgress();
    const entries = [...studyCatalog].sort((first, second) => Number(first.number) - Number(second.number));
    const resumable = publishedCourses.filter(entry => hasReadingProgress(entry, saved[entry.id]))
      .sort((first, second) => (saved[second.id].lastReadAt ?? 0) - (saved[first.id].lastReadAt ?? 0));
    const resume = document.querySelector("#resume-study");
    const recent = resumable[0];
    resume.hidden = !recent;
    document.querySelector(".home-demo-link").hidden = Boolean(recent);
    const browse = document.querySelector("#browse-courses");
    browse.classList.toggle("light", !recent);
    browse.classList.toggle("ghost", Boolean(recent));
    if (recent) {
      const page = saved[recent.id].lastPage;
      resume.replaceChildren(`續讀 ${recent.title} · p.${page} `);
      const arrow = document.createElement("span");
      arrow.textContent = "→";
      arrow.setAttribute("aria-hidden", "true");
      resume.append(arrow);
      resume.href = courseLink(recent.id, "learn", "", page);
    }
    const total = key => publishedCourses.reduce((sum, entry) => sum + (entry[key] ?? 0), 0);
    const pages = total("pages");
    const read = publishedCourses.reduce((sum, entry) => sum + (saved[entry.id]?.done.length ?? 0), 0);
    document.querySelector("#course-totals").innerHTML =
      `<span><b>${pages}</b> 頁教材</span><span><b>${total("activities")}</b> 個互動實驗</span><span><b>${total("questions")}</b> 道練習題</span>`;
    const summary = document.querySelector("#course-index-summary");
    summary.toggleAttribute("data-started", read > 0);
    summary.textContent = read
      ? `已讀 ${read} / ${pages} 頁` : `共 ${publishedCourses.length} 章`;
    const courseList = document.querySelector("#course-list");
    courseList.innerHTML = entries.map(entry => {
      const progress = saved[entry.id];
      const to = (...path) => courseLink(entry.id, ...path);
      const id = escape(entry.id);
      const resumePage = hasReadingProgress(entry, progress) ? progress.lastPage : null;
      const completed = Math.min(entry.pages ?? 0, progress?.done.length ?? 0);
      return `<li class="course-entry${entry.pending ? "" : " is-published"}" data-study-chapter="${id}">
        <a class="course-card" href="${to("overview")}" aria-labelledby="${id}-label ${id}-name">
          <canvas class="course-art" data-art-chapter="${entry.number}" width="168" height="100" aria-hidden="true"></canvas>
          <span id="${id}-label" class="course-label" lang="en">${escape(entry.label)}</span>
          <div class="course-card-name">
            <h3 id="${id}-name">${escape(entry.title)}</h3>
            <span lang="en">${escape(entry.english)}</span>
          </div>
          ${entry.pending ? `<span class="course-status">${lectureStatus(entry)}</span>` : `
            <span class="course-completion"><span>${completed ? `已讀 ${completed} / ${entry.pages} 頁` : `${entry.pages} 頁`}</span>
              <progress value="${completed}" max="${entry.pages}" aria-label="閱讀進度"></progress></span>`}
        </a>
        ${entry.pending ? "" : `<div class="course-shortcuts" role="group" aria-label="${escape(entry.title)} 快捷入口">
          <a href="${to("learn", "", resumePage ?? entry.firstPage ?? 1)}">${resumePage ? `續讀 p.${resumePage}` : "開始閱讀"}</a>
          ${entry.activities ? `<a href="${to("activities")}">互動實驗</a>` : ""}
          ${entry.questions ? `<a href="${to("practice")}">選擇練習</a>` : ""}
        </div>`}
      </li>`;
    }).join("");
    StudyArt.observe(courseList);
  }

  function bindHomeDemo() {
    const demo = document.querySelector(".home-demo");
    const button = demo.querySelector("[data-home-demo-step]");
    const status = demo.querySelector("[data-home-demo-status]");
    const cells = [...demo.querySelector("[data-home-demo-values]").children];
    const meter = demo.querySelector("[data-home-demo-meter]");
    let frames, step = 0;
    button.addEventListener("click", async () => {
      if (!frames) {
        button.setAttribute("aria-busy", "true");
        if (demo.hasAttribute("data-loading")) return;
        demo.setAttribute("data-loading", "");
        try {
          await loadResource("assets/studio-trace-models.js?v=1");
          frames = StudyTraceModels.binary([2, 4, 7, 9], 9);
        } catch {
          status.textContent = "無法載入示範。可以再按一次，或直接開啟完整實驗。";
          return;
        } finally {
          demo.removeAttribute("data-loading");
          button.removeAttribute("aria-busy");
        }
      }
      step = (step + 1) % frames.length;
      const frame = frames[step];
      cells.forEach((cell, index) => {
        const state = frame.result === index ? "found" : frame.question && frame.mid === index ? "compare" :
          index < frame.l || (index >= frame.r && index !== frame.mid) ? "out" : "";
        cell.dataset.demoState = state;
      });
      meter.style.setProperty("--demo-progress", step / (frames.length - 1));
      status.textContent = frame.rule ? frame.rule + "。" : step ? frame.title + "。" : "按下一步，重新找一次 9。";
      button.textContent = step === frames.length - 1 ? "再試一次 ↻" : "下一步 →";
      StudyUiMotion.binaryStep(cells);
    });
  }

  function showPlaceholder(entry, move) {
    document.documentElement.dataset.view = "home";
    document.title = `${entry.label} · ${entry.english}｜海洋大學計算機概論`;
    topNav.innerHTML = catalogNavigation();
    loading.innerHTML = `<section class="placeholder-card" aria-labelledby="placeholder-title">
      <p class="course-label" lang="en">${escape(entry.label)}</p>
      <h1 id="placeholder-title" lang="en" tabindex="-1">${escape(entry.english)}</h1>
      <p class="course-status">${lectureStatus(entry)}</p>
      <p class="placeholder-note">教材還在準備，完成後會在這裡上架。</p>
      ${entry.sourcePdf ? `<a class="btn" href="${escape(entry.sourcePdf)}" target="_blank" rel="noopener noreferrer">開啟老師講義 PDF <span aria-hidden="true">↗</span></a>` : ""}
      <a class="btn secondary" href="${courseLink(entry.id, "past-exams")}">${escape(entry.label)} 考古題</a>
      <a class="btn secondary" href="#courses"><span aria-hidden="true">←</span> 回課程目錄</a>
    </section>`;
    loading.hidden = false;
    if (move) {
      loading.querySelector("h1").focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  function loadResource(url, style = false) {
    if (resources.has(url)) return resources.get(url);
    const element = document.createElement(style ? "link" : "script");
    if (style) {
      element.rel = "stylesheet";
      element.href = url;
    } else {
      element.src = url;
    }
    const promise = new Promise((resolve, reject) => {
      element.onload = resolve;
      element.onerror = () => {
        element.remove();
        resources.delete(url);
        reject(new Error(`Unable to load ${url}`));
      };
    });
    resources.set(url, promise);
    document.head.append(element);
    return promise;
  }

  async function loadExamSources() {
    await Promise.all([
      loadResource("assets/past-exam-data.js?v=quiz4-2026"),
      loadResource("assets/exam-transcripts.js?v=2"),
      loadResource("assets/midterm-2026.js?v=exam-map")
    ]);
    return [studyMidterm2026, ...studyPastExams];
  }

  async function loadPastExams() {
    if (typeof StudyPastExams !== "undefined") return;
    await Promise.all([
      loadExamSources().then(() => loadResource("assets/exam-solutions.js?v=studio")),
      loadResource("assets/exam-figures.js?v=quiz4-2026"), loadResource("assets/exam-interactions.js?v=worked"),
      loadResource("assets/midterm-tools.js?v=quiz4-2026"), loadResource("assets/exam-topics.js?v=quiz4-2026"),
      loadResource("assets/studio-exam.js?v=1"), loadResource("assets/studio-bilingual.js?v=1")
    ]);
    await loadResource("assets/past-exams.js?v=quiz4-2026");
  }

  async function loadSlideInk() {
    await loadResource("assets/slide-ink.js?v=abstraction-78");
    return StudySlideInk;
  }

  const courseDataVersions = { "lecture-02": "answer-conditions", "lecture-05": "packet-lab", "lecture-06": "path-and-loop", "lecture-07": "path-and-loop", "lecture-08": abstractionEdition, "lecture-09": "database-reading" };
  const loadCourseData = entry => loadResource(`assets/${entry.id}/data.js?v=${courseDataVersions[entry.id] ?? "chapters"}`);

  async function loadActivities(entry, withSpatial) {
    const version = ["lecture-04", "lecture-05", "lecture-06", "lecture-07"].includes(entry.id) ? "motion-study" : entry.id === "lecture-08" ? abstractionEdition : "study-edition";
    const hasFirstSpatialRelease = ["lecture-03", "lecture-05", "lecture-06", "lecture-07"].includes(entry.id);
    await Promise.all([
      loadResource("assets/activity-guides.js?v=1"),
      loadResource("assets/activities.js?v=journey"),
      withSpatial && loadResource("assets/spatial-labs.css?v=2", true),
      withSpatial && loadResource("assets/spatial-labs.js?v=journey"),
      withSpatial && loadResource("assets/spatial-scenes.js?v=2").then(() => Promise.all([
        hasFirstSpatialRelease && loadResource(`assets/${entry.id}/spatial.js?v=1`),
        entry.chapter < 7 && loadResource(`assets/${entry.id}/spatial-expansion.js?v=1`)
      ])),
      entry.id === "lecture-07" && loadResource("assets/lecture-07/compiler.js?v=programming-challenges"),
      entry.id === "lecture-07" && loadResource("assets/lecture-07/challenges.js?v=3")
        .then(() => loadResource("assets/lecture-07/tree-exam.js?v=1")),
      entry.id === "lecture-07" && loadResource("assets/lecture-07/trace-labs.js?v=spatial-labs"),
      entry.id === "lecture-06" && loadResource("assets/lecture-06/counterexample.js?v=1"),
      entry.id === "lecture-06" && loadResource("assets/lecture-06/bfs-practice.js?v=reading-layout"),
      entry.id === "lecture-07" && loadResource("assets/lecture-07/pseudocode-lab.js?v=reading-layout"),
      entry.id === "lecture-08" && withSpatial && loadResource("assets/lecture-08/labs.css?v=1", true)
    ]);
    await loadResource(`assets/${entry.id}/activities.js?v=${version}`);
    if (entry.id === "lecture-05") {
      await Promise.all([
        loadResource("assets/lecture-05/packet-lab.css?v=2", true),
        loadResource("assets/lecture-05/packet-traces.js?v=2"),
        loadResource("assets/lecture-05/packet-devices.js?v=1")
      ]);
      await loadResource("assets/lecture-05/packet-lab.js?v=motion-study");
    }
  }

  async function loadCourseContent(entry, { indexOnly = false } = {}) {
    const examPractice = !indexOnly && ["lecture-06","lecture-07"].includes(entry.id);
    await Promise.all([
      loadCourseData(entry),
      entry.study && !entry.inlineStudy && loadResource(`assets/${entry.id}/study.js?v=answer-conditions`),
      !indexOnly && entry.reading && loadResource(`assets/${entry.id}/reading.js?v=source-audit`),
      !indexOnly && entry.translations && loadResource(`assets/${entry.id}/translations.js?v=${entry.translations}`),
      examPractice && loadResource("assets/programming-labs.css?v=journey", true),
      examPractice && loadResource("assets/quick-review.js?v=journey"),
      !indexOnly && entry.id === "lecture-06" && loadResource("assets/lecture-06/labs.css?v=study-motion", true),
      !indexOnly && entry.id === "lecture-06" && loadResource("assets/exam-figures.js?v=quiz4-2026"),
      entry.activities && loadActivities(entry, !indexOnly)
    ]);
    const course = dataset.get(entry.id);
    const study = courseStudies.get(entry.id);
    const activities = entry.activities ? StudyActivities.list(entry.id) : [];
    if (!course || (entry.study && !study) || activities.length !== (entry.activities ?? 0)) {
      throw new Error(`Course content did not initialize: ${entry.id}`);
    }
    return { course, study, activities };
  }

  function revealCourse(entry, segments, move, trackReading) {
    currentCourse = entry;
    lecture.hidden = false;
    loading.hidden = true;
    document.documentElement.dataset.view = "lecture";
    const data = dataset.get(entry.id);
    const study = courseStudies.get(entry.id);
    const lessons = courseLessons.get(entry.id);
    const translations = courseTranslations.get(entry.id);
    const courseStudy = {
      ...study,
      lessons: { ...study?.lessons, ...lessons },
      translations: { ...study?.translations, ...translations }
    };
    const origin = history.state?.lessonExamReturn;
    lectureView.show(data, segments, move, courseStudy, trackReading, origin?.source === location.hash ? origin : undefined);
    StudyReadingTime.setReading(document.querySelector("#lecture-view").dataset.section === "learn");
  }

  async function navigate(move = true, trackReading = true) {
    if (pendingLessonExam) {
      if (location.hash === pendingLessonExam.destination) {
        history.replaceState({ ...history.state, examFromLesson: pendingLessonExam }, "");
      }
      pendingLessonExam = undefined;
    }
    const [routeId, ...segments] = location.hash.slice(1).split("/").map(value => {
      try { return decodeURIComponent(value); } catch { return value; }
    });
    if (routeId === "main") {
      main.focus({ preventScroll: true });
      return;
    }
    StudyReadingTime.setReading(false);
    const revision = ++routing;
    const entry = chapterForRoute(routeId);
    const id = entry?.id ?? routeId;
    const discussionChapter = id === "discussion" ? chapterForRoute(segments[0]) : undefined;
    if (entry && routeId !== entry.slug) history.replaceState(history.state, "", courseLink(entry.id, ...segments));
    if (discussionChapter) {
      if (segments[0] !== discussionChapter.slug) history.replaceState(history.state, "", courseLink(id, ...segments));
      segments[0] = discussionChapter.id;
    }
    const examLecture = segments[0] === "past-exams" ? entry : undefined;
    if (examLecture) pastExams.dataset.studyChapter = examLecture.id;
    else delete pastExams.dataset.studyChapter;
    community.hidden = id !== "discussion" || !StudyCommunity.enabled;
    account.hidden = id !== "account" || !StudyCommunity.enabled;
    review.hidden = id !== "review";
    pastExams.hidden = id !== "past-exams" && !examLecture;
    StudyStudio.leave();
    studio.hidden = id !== "studio";
    if (studio.hidden) studio.replaceChildren();
    if (review.hidden) reviewLink.removeAttribute("aria-current");
    document.querySelector("#discussion-link").removeAttribute("aria-current");
    document.querySelector("#account-button").removeAttribute("aria-current");
    if (!account.hidden) {
      lectureView?.leave();
      currentCourse = undefined;
      lecture.hidden = loading.hidden = home.hidden = true;
      document.documentElement.dataset.view = "home";
      document.title = "我的帳號｜海洋大學計算機概論";
      topNav.innerHTML = catalogNavigation();
      document.querySelector("#account-button").setAttribute("aria-current", "page");
      if (move) StudyCommunity.showAccount();
      return;
    }
    if (!community.hidden) {
      lectureView?.leave();
      currentCourse = undefined;
      lecture.hidden = loading.hidden = home.hidden = true;
      document.documentElement.dataset.view = "home";
      document.title = "課程討論｜海洋大學計算機概論";
      topNav.innerHTML = catalogNavigation();
      document.querySelector("#discussion-link").setAttribute("aria-current", "page");
      StudyCommunity.showDiscussion(segments, move);
      return;
    }
    if (!studio.hidden) {
      lectureView?.leave();
      currentCourse = undefined;
      lecture.hidden = loading.hidden = home.hidden = true;
      document.documentElement.dataset.view = "home";
      topNav.innerHTML = catalogNavigation("studio");
      const [area, mode] = segments;
      const module = Object.hasOwn(StudyStudio.modules, area) ? StudyStudio.modules[area] : undefined;
      studio.innerHTML = '<p class="site-message" role="status">正在載入學習工作台…</p>';
      try {
        if (module) {
          const version = { trace: abstractionEdition, booklet: "database-systems", diagnosis: abstractionEdition }[area] ?? "motion-study";
          await loadResource(`assets/${module}.js?v=${version}`);
        }
        if (area === "exam" || area === "booklet") await loadPastExams();
        if (area === "booklet") await loadResource("assets/studio-booklet.css?v=1", true);
        if (area === "trace") await Promise.all([
          loadResource("assets/studio-trace-models.js?v=1"),
          loadResource("assets/studio-trace.css?v=1", true)
        ]);
        if (area === "notes") await loadSlideInk();
        if (revision !== routing) return;
        const heading = StudyStudio.render(studio, area, mode, escape);
        if (move) {
          heading.focus({ preventScroll: true });
          window.scrollTo(0, 0);
        }
      } catch (error) {
        if (revision !== routing) return;
        studio.innerHTML = '<div class="site-message"><p role="status">工作台載入失敗。</p><button class="utility" type="button">重試</button></div>';
        studio.querySelector("button").onclick = () => navigate(false);
        console.error(error);
      }
      return;
    }
    if (!pastExams.hidden) {
      lectureView?.leave();
      currentCourse = undefined;
      lecture.hidden = loading.hidden = home.hidden = true;
      document.documentElement.dataset.view = "home";
      const examSegments = examLecture ? segments.slice(1) : segments;
      const [examView, questionView] = examSegments;
      const specialTitle = { "cross-year": "跨年份題本", topics: "考點索引", range: "依頁碼練原題", retry: "重做考古題", plan: "考前練習" };
      if (examLecture && examView === "page" && /^\d+$/.test(questionView)) {
        specialTitle.page = `p.${Number(questionView)} 相關考古題`;
      }
      const isMock = examView === "mock" || questionView === "mock";
      const special = Object.hasOwn(specialTitle, examView);
      const pageTitle = special ? specialTitle[examView] : isMock ? "模擬小考" : "考古題";
      const heading = examLecture ? `${examLecture.label} ${pageTitle}` : pageTitle === "考古題" ? "歷年考古題" : pageTitle;
      document.title = `${heading}｜海洋大學計算機概論`;
      topNav.innerHTML = examLecture ? `<a href="#courses">課程目錄</a>
        <a href="${courseLink(examLecture.id, "overview")}">回 ${escape(examLecture.label)}</a>
        <a href="${courseLink(examLecture.id, "past-exams")}" ${special ? "" : 'aria-current="page"'}>本章考古題</a>
        <a href="#past-exams">全部考古題</a>` : catalogNavigation(isMock ? "mock" : id);
      const title = pastExams.querySelector("h1");
      title.textContent = heading;
      title.nextElementSibling.hidden = isMock || special;
      title.nextElementSibling.textContent = examLecture ? `${examLecture.title} · 按教材順序查閱本章原題，或切換到考卷順序。`
        : "依年份、考試場次和原題號查閱，點開題目下方可看中文詳解。";
      const content = pastExams.querySelector("#past-exams-content");
      if (move) {
        title.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }
      try {
        if (typeof StudyPastExams === "undefined") {
          content.innerHTML = '<p class="site-message" role="status">正在載入考古題…</p>';
          await loadPastExams();
        }
        const origin = history.state?.examFromLesson;
        if (revision === routing) {
          StudyPastExams.show(content, examSegments, examLecture,
            origin?.destination === location.hash ? origin : undefined);
          if (move && !/^\d+$/.test(questionView ?? "")) StudyUiMotion.page(pastExams);
        }
      } catch (error) {
        if (revision !== routing) return;
        content.innerHTML = '<div class="site-message"><p role="status">考古題載入失敗。</p><button class="btn secondary" type="button">重試</button></div>';
        content.querySelector("button").addEventListener("click", () => navigate(false));
        console.error(error);
      }
      return;
    }
    if (id === "review") {
      lectureView?.leave();
      currentCourse = undefined;
      lecture.hidden = loading.hidden = home.hidden = true;
      document.documentElement.dataset.view = "home";
      document.title = "我的複習清單｜海洋大學計算機概論";
      topNav.innerHTML = catalogNavigation();
      reviewLink.setAttribute("aria-current", "page");
      if (move) {
        reviewType.value = ["exam", "writing"].includes(segments[0]) ? segments[0] : "all";
        if (segments[0] === "writing") reviewStatus.value = "pending";
      }
      paintReview();
      if (move) {
        review.querySelector("h1").focus({ preventScroll: true });
        window.scrollTo(0, 0);
        StudyUiMotion.page(review);
      }
      return;
    }
    if (!entry) {
      lectureView?.leave();
      currentCourse = undefined;
      lecture.hidden = true;
      loading.hidden = true;
      home.hidden = false;
      document.documentElement.dataset.view = "home";
      document.title = "海洋大學計算機概論｜課程複習站";
      topNav.innerHTML = catalogNavigation("home", id);
      paintHomeCourses();
      if (["home-start", "courses", "updates", "weekly-leaderboard"].includes(id) || (id === "home-progress" && !homeProgress.hidden)) {
        const heading = document.getElementById(`${id}-title`);
        heading.focus({ preventScroll: true });
        const destination = id === "home-start" ? document.getElementById(id) : heading;
        destination.scrollIntoView({ block: "start" });
      } else if (move) {
        main.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }
      return;
    }
    home.hidden = true;
    if (currentCourse?.id === id) {
      revealCourse(entry, segments, move, trackReading);
      return;
    }
    lectureView?.leave();
    currentCourse = undefined;
    lecture.hidden = true;
    if (entry.pending) {
      showPlaceholder(entry, move);
      return;
    }
    loading.hidden = false;
    document.documentElement.dataset.view = "lecture";
    loading.innerHTML = `<p class="site-message" role="status">正在載入 ${escape(entry.label)}…</p>`;
    try {
      await Promise.all([
        loadResource("assets/lecture.css?v=reader-position", true),
        Promise.all([
          loadSlideInk().then(() => loadResource("assets/slide-viewer.js?v=motion-study")),
          loadResource("assets/slide-text.js?v=abstraction-78"), loadResource("assets/concept-checks.js?v=database-systems"),
          loadResource("assets/page-ai-config.js?v=2"), loadResource("assets/page-study.js?v=motion-study"),
          loadResource("assets/exam-writing.js?v=source-audit"), loadExamSources()
        ]).then(() => loadResource("assets/lecture.js?v=abstraction-78")),
        loadCourseContent(entry)
      ]);
      if (revision !== routing) return;
      if (!lectureView) throw new Error("Lecture view did not initialize.");
      revealCourse(entry, segments, move, trackReading);
    } catch (error) {
      if (revision !== routing) return;
      currentCourse = undefined;
      lecture.hidden = true;
      loading.hidden = false;
      loading.innerHTML = `<div class="site-message"><p role="status">課程載入失敗。請確認整個網站資料夾都已解壓縮。</p>
        <button class="btn secondary" type="button">重試載入</button> <a class="btn secondary" href="#home">回首頁</a></div>`;
      loading.querySelector("button").addEventListener("click", () => navigate());
      console.error(error);
    }
  }

  function showRecordStatus(message, error = false) {
    recordStatus.textContent = message;
    recordStatus.toggleAttribute("data-error", error);
  }

  function clearImport() {
    importRevision++;
    pendingImport = undefined;
    applyRecord.hidden = true;
    dialog.querySelector("#records-preview").hidden = true;
    dialog.querySelector("#records-mode").value = "merge";
    fileInput.value = "";
  }

  document.querySelector("#study-records").addEventListener("click", () => {
    clearImport();
    showRecordStatus("");
    dialog.showModal();
    StudyReadingTime.refresh();
    StudyUiMotion.readingWeek(dialog);
    StudyCourseMotion.count(dialog, "[data-reading-duration]");
  });
  dialog.addEventListener("close", clearImport);
  document.querySelector("#records-export").addEventListener("click", async () => {
    const examDrafts = StudyExamDrafts.exportDrafts();
    const workspace = StudyWorkspace.exportData();
    const readingTime = StudyReadingTime.exportData();
    let inkSheets;
    try { inkSheets = await (await loadSlideInk()).exportSheets(); }
    catch { showRecordStatus("未能讀取手寫筆記，請重試匯出。", true); return; }
    if (!Object.keys(saved).length && !Object.keys(examDrafts).length && !Object.keys(inkSheets).length &&
        !readingTime.length && !workspace.resume && !workspace.plan.length && !Object.keys(workspace.clips).length && !Object.keys(workspace.attempts).length && !Object.keys(workspace.confidence).length) {
      showRecordStatus("目前沒有可匯出的學習紀錄。");
      return;
    }
    const content = JSON.stringify({ format: backupFormat, version: 1, courses: saved, examDrafts, inkSheets, inkEdition: abstractionEdition, workspace, readingTime });
    const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
    const download = document.createElement("a");
    download.href = url;
    const now = new Date();
    const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map(value => String(value).padStart(2, "0")).join("-");
    download.download = `海洋大學計算機概論學習紀錄-${date}.json`;
    dialog.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showRecordStatus("已下載學習紀錄。");
  });
  document.querySelector("#records-import").addEventListener("click", () => fileInput.click());
  const dropzone = document.querySelector("#records-dropzone");
  for (const type of ["dragover", "dragleave", "drop"]) dropzone.addEventListener(type, event => {
    event.preventDefault();
    dropzone.toggleAttribute("data-dragging", type === "dragover");
    if (type === "drop") {
      if (event.dataTransfer.files.length === 1) previewImport(event.dataTransfer.files[0]);
      else {
        clearImport();
        showRecordStatus("請一次匯入一份學習紀錄檔案。", true);
      }
    }
  });
  fileInput.addEventListener("change", () => previewImport(fileInput.files[0]));
  async function previewImport(file) {
    clearImport();
    if (!file) return;
    const revision = importRevision;
    try {
      if (file.size > 48_000_000) throw new Error("檔案超出 48 MB。請選擇本網站匯出的 JSON 檔。");
      const backup = JSON.parse(await file.text());
      if (revision !== importRevision) return;
      if (backup?.format !== backupFormat || backup.version !== 1 || !record(backup.courses)) {
        throw new Error("請選擇本網站匯出的學習紀錄 JSON。");
      }
      const examDrafts = StudyExamDrafts.prepareImport(backup.examDrafts);
      const draftCount = Object.keys(examDrafts).length;
      const readingTime = backup.readingTime === undefined ? [] : StudyReadingTime.normalize(backup.readingTime);
      const inkSheets = backup.inkSheets === undefined ? {} : (await loadSlideInk()).validateSheets(backup.inkSheets, backup.inkEdition);
      if (revision !== importRevision) return;
      const inkCount = Object.keys(inkSheets).length;
      const courses = migrateArchiveReviews(backup.courses);
      const included = studyCatalog.filter(entry => Object.hasOwn(courses, entry.id));
      if (backup.workspace !== undefined && !record(backup.workspace)) throw new Error("備份的考前清單格式有誤。");
      const workspace = backup.workspace === undefined ? undefined : StudyWorkspace.normalize(backup.workspace);
      const clips = Object.keys(workspace?.clips ?? {}).length;
      const attempts = Object.keys(workspace?.attempts ?? {}).length;
      const confidence = Object.keys(workspace?.confidence ?? {}).length;
      if (!included.length && !draftCount && !inkCount && !clips && !attempts && !confidence && !readingTime.length && !workspace?.plan.length && !workspace?.resume)
        throw new Error("檔案裡沒有這個網站的學習紀錄。");
      const normalized = Object.fromEntries(included.map(entry => [entry.id, normalizeProgress(courses[entry.id], entry)]));
      const summary = included.map(entry => {
        const progress = normalized[entry.id];
        const { done, practice, exam, review, notes } = progress;
        const hasReview = Array.isArray(courses[entry.id].review);
        const hasNotes = record(courses[entry.id].notes);
        if (!hasReview) delete progress.review;
        if (!hasNotes) delete progress.notes;
        return `${entry.label}（${done.length} 頁已讀、${Object.keys(practice).length} 題作答${exam ? "、1 份小考" : ""}${hasReview ? `、${review.length} 項複習清單` : ""}${hasNotes ? `、${Object.keys(notes).length} 則筆記` : ""}）`;
      });
      if (draftCount) summary.push(`${draftCount} 份模擬小考作答紀錄`);
      if (inkCount) summary.push(`${inkCount} 張手寫筆記`);
      if (clips) summary.push(`${clips} 則文字便條`);
      if (attempts) summary.push(`${attempts} 題過去的問答作答`);
      if (confidence) summary.push(`${confidence} 題作答把握紀錄`);
      if (workspace?.plan.length) summary.push(`${workspace.plan.length} 項考前清單`);
      if (workspace?.resume) summary.push("1 個上次使用位置");
      if (readingTime.length) summary.push("累計閱讀時間 " + StudyReadingTime.format(StudyReadingTime.totals(readingTime).lifetime) + "（合併重疊時段）");
      pendingImport = { courses: normalized, examDrafts, inkSheets, workspace, readingTime };
      const preview = dialog.querySelector("#records-preview");
      preview.querySelector("ul").innerHTML = summary.map(item => `<li>${escape(item)}</li>`).join("");
      preview.hidden = false;
      showRecordStatus("已讀取檔案。確認下方內容後再套用。");
      applyRecord.hidden = false;
    } catch (error) {
      if (revision !== importRevision) return;
      showRecordStatus(error instanceof SyntaxError ? "無法讀取 JSON。請選擇本網站匯出的學習紀錄。" : error.message, true);
    }
  }
  applyRecord.addEventListener("click", async () => {
    const next = pendingImport;
    if (!next || applyRecord.disabled) return;
    applyRecord.disabled = true;
    try {
      const merge = dialog.querySelector("#records-mode").value === "merge";
      let localInk = {};
      if (merge && Object.keys(next.inkSheets).length) {
        try { localInk = await StudySlideInk.exportSheets(); }
        catch { showRecordStatus("無法讀取本機手寫筆記。", true); return; }
        if (pendingImport !== next) return;
      }
      const importedDrafts = merge ? Object.fromEntries(Object.entries(next.examDrafts).filter(([id]) => {
        const current = StudyExamDrafts.load(id);
        return !current?.submitted && !Object.keys(current?.answers ?? {}).length && !Object.keys(current?.scores ?? {}).length &&
          !Object.values(current?.sketches ?? {}).some(strokes => strokes.length);
      })) : next.examDrafts;
      const rollbackDrafts = StudyExamDrafts.restore(importedDrafts);
      if (!rollbackDrafts) {
        showRecordStatus("無法儲存模擬小考紀錄，請確認瀏覽器儲存空間後再試。", true);
        return;
      }
      const rollbackWorkspace = StudyWorkspace.restore(next.workspace, merge);
      if (!rollbackWorkspace) {
        rollbackDrafts();
        showRecordStatus("無法匯入考前清單，請檢查瀏覽器儲存空間。", true);
        return;
      }
      const ink = Object.keys(next.inkSheets).length
        ? merge ? Object.fromEntries(Object.entries(next.inkSheets).filter(([id]) => !Object.hasOwn(localInk, id))) : next.inkSheets : {};
      if (Object.keys(ink).length && !await StudySlideInk.restoreSheets(ink)) {
        rollbackWorkspace();
        rollbackDrafts();
        showRecordStatus("無法儲存手寫筆記，請確認瀏覽器的儲存空間。", true);
        return;
      }
      for (const [courseId, progress] of Object.entries(next.courses)) {
        const current = saved[courseId];
        if (merge && current) {
          const [latest, other] = (current.lastReadAt ?? 0) >= (progress.lastReadAt ?? 0) ? [current, progress] : [progress, current];
          const combinedReview = new Map([...(progress.review ?? []), ...current.review].map(item => [`${item.type}:${item.id}`, item]));
          const notes = { ...current.notes };
          for (const [id, entry] of Object.entries(progress.notes ?? {})) if ((notes[id]?.updatedAt ?? -1) < entry.updatedAt) notes[id] = entry;
          saved[courseId] = { ...current, lastPage: latest.lastPage, lastReadAt: latest.lastReadAt ?? other.lastReadAt,
            done: [...new Set([...current.done, ...progress.done])], practice: { ...progress.practice, ...current.practice },
            guide: { ...progress.guide, ...current.guide }, exam: current.exam ?? progress.exam, review: [...combinedReview.values()], notes };
        } else saved[courseId] = { ...progress, review: progress.review ?? current?.review ?? [], notes: progress.notes ?? current?.notes ?? {} };
      }
      clearImport();
      const timeStored = StudyReadingTime.merge(next.readingTime);
      const stored = persist() && timeStored;
      navigate(false);
      showRecordStatus(stored ? "已套用學習紀錄。" : "已套用到這次瀏覽。瀏覽器無法儲存，關閉前請先匯出。", !stored);
    } finally { applyRecord.disabled = false; }
  });

  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    (lecture.hidden ? main : document.querySelector("#lecture-view")).focus();
  });

  function setupMobileHeader() {
    const mobile = matchMedia("(max-width: 650px)");
    const more = document.querySelector("#header-more");
    const resources = document.querySelector("#header-resources");
    const courseToggle = document.querySelector("#course-nav-toggle");
    const courseCurrent = document.querySelector("#course-nav-current");
    const expanded = () => more.getAttribute("aria-expanded") === "true";
    const courseExpanded = () => courseToggle.getAttribute("aria-expanded") === "true";
    const chapterTools = () => topNav.querySelector(".chapter-tools[open]");
    function closeChapterTools(restoreFocus = false) {
      const tools = chapterTools();
      if (!tools) return false;
      tools.open = false;
      if (restoreFocus) tools.querySelector("summary").focus();
      return true;
    }
    let openedDialog;

    function close(restoreFocus = false) {
      more.setAttribute("aria-expanded", "false");
      if (restoreFocus && mobile.matches) more.focus();
    }

    function closeCourse(restoreFocus = false) {
      courseToggle.setAttribute("aria-expanded", "false");
      closeChapterTools();
      if (restoreFocus && mobile.matches) courseToggle.focus();
    }

    courseToggle.addEventListener("click", () => {
      if (courseExpanded()) { closeCourse(); return; }
      close();
      courseToggle.setAttribute("aria-expanded", "true");
      const active = topNav.querySelector("[aria-current]");
      (active?.closest(".chapter-tools")?.querySelector("summary") ?? active ?? topNav.querySelector("a"))?.focus();
    });
    topNav.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link) return;
      if (courseExpanded()) closeCourse(link.hash === location.hash);
      else closeChapterTools(link.hash === location.hash);
    });
    more.addEventListener("click", () => {
      if (expanded()) { close(); return; }
      closeCourse();
      more.setAttribute("aria-expanded", "true");
      resources.querySelector("a:not([hidden]), button:not([hidden])")?.focus();
    });
    resources.addEventListener("click", event => {
      if (!expanded()) return;
      const action = event.target.closest("a, button");
      if (!action) return;
      if (action.id === "study-records") openedDialog = dialog;
      if (action.hasAttribute("data-open-preferences")) openedDialog = document.querySelector("#preferences-dialog");
      close();
    });
    for (const modal of [dialog, document.querySelector("#preferences-dialog")]) {
      modal.addEventListener("close", () => {
        if (openedDialog !== modal) return;
        openedDialog = undefined;
        if (mobile.matches) more.focus();
      });
    }
    document.addEventListener("click", event => {
      if (expanded() && !more.contains(event.target) && !resources.contains(event.target)) close();
      if (courseExpanded() && !courseToggle.contains(event.target) && !topNav.contains(event.target)) closeCourse();
      if (!chapterTools()?.contains(event.target)) closeChapterTools();
    });
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog:modal")) return;
      if (expanded()) { event.preventDefault(); close(true); }
      else if (closeChapterTools(true)) event.preventDefault();
      else if (courseExpanded()) { event.preventDefault(); closeCourse(true); }
    });
    window.addEventListener("hashchange", () => { close(); closeCourse(); });

    function revealCurrentTab() {
      const active = topNav.querySelector("[aria-current]");
      courseCurrent.textContent = active?.textContent ?? "";
      if (!mobile.matches || document.documentElement.dataset.view === "lecture") return;
      if (!active) { topNav.scrollLeft = 0; return; }
      const strip = topNav.getBoundingClientRect();
      const current = active.getBoundingClientRect();
      if (current.left < strip.left) topNav.scrollLeft += current.left - strip.left;
      else if (current.right > strip.right) topNav.scrollLeft += current.right - strip.right;
    }
    new MutationObserver(() => requestAnimationFrame(revealCurrentTab)).observe(topNav, { childList: true });
    mobile.addEventListener("change", () => { close(); closeCourse(); revealCurrentTab(); });
    revealCurrentTab();
  }

  function setupHomeScroll() {
    const intro = home.querySelector(".home-intro");
    const hero = home.querySelector(".home-hero");
    const content = home.querySelector(".home-content");
    const courseList = home.querySelector("#course-list");
    const header = document.querySelector(".site-header");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const clamp = value => Math.min(1, Math.max(0, value));
    let frame = 0;

    function paint() {
      frame = 0;
      if (home.hidden || StudyPreferences.motionReduced()) return;
      const stage = intro.getBoundingClientRect();
      const viewport = window.innerHeight;
      const headerBottom = header.getBoundingClientRect().bottom;
      const scroll = headerBottom - stage.top;
      const travel = stage.height - hero.getBoundingClientRect().height;
      const listTop = courseList.getBoundingClientRect().top;
      const coverProgress = travel > 1 ? clamp(scroll / travel) : 0;
      const catalogProgress = Math.min(clamp(window.scrollY / 150),
        clamp((viewport - listTop + 28) / Math.min(310, viewport * .36)));
      const coverOffset = `${headerBottom}px`;
      if (home.style.getPropertyValue("--cover-offset") !== coverOffset) home.style.setProperty("--cover-offset", coverOffset);
      const position = coverProgress.toFixed(3);
      if (home.style.getPropertyValue("--cover-progress") !== position) {
        home.style.setProperty("--cover-progress", position);
        StudyArt.paintCover(coverProgress);
      }
      home.style.setProperty("--catalog-progress", catalogProgress.toFixed(3));
    }

    function queue() {
      if (!frame) frame = requestAnimationFrame(paint);
    }

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    window.addEventListener("hashchange", queue);
    document.addEventListener("study-preferences", queue);
    reduced.addEventListener("change", queue);
    hero.addEventListener("focusin", event => {
      const target = event.target;
      if (target.matches(":focus-visible") && target.getBoundingClientRect().bottom > content.getBoundingClientRect().top) {
        window.scrollTo(0, 0);
      }
    });
    if ("ResizeObserver" in window) new ResizeObserver(queue).observe(home);
    queue();
  }

  function start() {
    const outsideDialog = event => {
      if (!(event.target instanceof HTMLDialogElement) || !event.target.open) return false;
      const area = event.target.getBoundingClientRect();
      return event.clientX < area.left || event.clientX > area.right || event.clientY < area.top || event.clientY > area.bottom;
    };
    let pressedBackdrop;
    document.addEventListener("pointerdown", event => { pressedBackdrop = outsideDialog(event) ? event.target : null; });
    document.addEventListener("pointercancel", () => { pressedBackdrop = null; });
    document.addEventListener("click", event => {
      if (pressedBackdrop === event.target && outsideDialog(event)) {
        if (event.target.dispatchEvent(new Event("cancel", { cancelable: true }))) event.target.close();
      }
      pressedBackdrop = null;
    });
    setupMobileHeader();
    bindCatalogMode();
    bindHomeDemo();
    StudyCommunity.start({
      courses: publishedCourses, escape, courseLink, useAccount, applySyncedCourse,
      getCourses: () => saved, getGuestCourses: () => readProgress()
    });
    window.addEventListener("hashchange", () => navigate());
    const firstPage = navigate(Boolean(location.hash));
    document.addEventListener("DOMContentLoaded", () => firstPage.then(() => {
      const tool = new URLSearchParams(location.search).get("open");
      const controls = {
        search: "#open-search",
        records: "#study-records",
        settings: ".settings-trigger",
        pages: matchMedia("(max-width: 790px)").matches ? ".reader-footer-jump" : ".reader-desktop-jump",
        slide: ".original-figure [data-open-slide]",
        translation: "[data-translate-slide]",
        ai: "[data-page-study='ask']"
      };
      if (Object.hasOwn(controls, tool)) document.querySelector(controls[tool])?.click();
    }), { once: true });
    setupHomeScroll();
  }

  return {
    start, escape, formatTechnical, courseLink, loadCourseContent, loadExamSources, getProgress, persist, soundEnabled, setSound, findReview, updateReview, saveNote,
    async loadCourseQuestions(entry) {
      if (!dataset.has(entry.id)) await loadCourseData(entry);
      return dataset.get(entry.id)?.practice ?? [];
    },
    writingRatings: Object.freeze(writingRatings), rememberLessonExam,
    registerCourse: data => dataset.set(data.id, data),
    registerCourseStudy: (id, data) => courseStudies.set(id, data),
    registerCourseLessons: (id, data) => courseLessons.set(id, data),
    registerCourseTranslations: (id, data) => courseTranslations.set(id, Object.fromEntries(
      Object.entries(data).map(([page, content]) => [page, { ...content, page: Number(page) }])
    )),
    registerLectureView: view => { lectureView = view; }
  };
})();

StudySite.start();
