"use strict";

const StudyPastExams = (() => {
  const { escape, courseLink, getProgress, findReview, updateReview } = StudySite;
  const papers = [studyMidterm2026, ...studyPastExams].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.month ?? 0) - (a.month ?? 0));
  const questions = examCatalogEntries(papers).map(item => {
    if (!item.paper.items) prepareTranscript(item);
    return { ...item, ...studyExamCompanion(item.paper.id, item.number, item) };
  });
  const referenceFor = question => `${question.paper.id}/${question.number}`;
  const byReference = new Map(questions.map(question => [referenceFor(question), question]));
  const mockQuestionsFor = paper => questions.filter(item => item.paper === paper && !item.bonus);
  const comparisonForQuestion = new Map(Object.entries(examAnswerComparisons).flatMap(([slug, comparison]) =>
    comparison.rows.flatMap(({ refs }) => refs.map(ref => [ref.split("/").slice(0, 2).join("/"), slug]))));
  const idFor = ({ paper, number }) => `past-${paper.id}-${number}`;
  const sourceLabel = examSourceLabel;
  const paperYear = paper => String(paper.year ?? "undated");
  const normalize = text => text.normalize("NFKC").toLowerCase().trim();
  const archivePath = (scope, ...segments) => scope
    ? courseLink(scope.id, "past-exams", ...segments) : courseLink("past-exams", ...segments);

  const questionTypes = {
    define: "名詞／原理解釋", compare: "比較題", calculate: "計算題", draw: "畫圖／設計題",
    output: "程式輸出／追蹤", list: "列舉題", example: "舉例題", other: "其他問答"
  };
  function typesFor(question) {
    const prompt = [question.prompt, question.continuation, ...(question.parts ?? []).map(part => part[2])].join(" ");
    const tags = [];
    if (/\b(?:define|describe|explain|how does|how do|what (?:is|are|does|do)|refer to|why)\b/i.test(prompt)) tags.push("define");
    if (/\b(?:compare|differences?|distinguish|interchangeably|versus|advantages and disadvantages)\b/i.test(prompt)) tags.push("compare");
    if (/\b(?:calculat\w*|comput(?:e|ing) the|percent\w*|how many|how much|total (?:length|size|time|capacity)|what (?:is|are) the (?:length|capacity|time|resulting|value|minimum|maximum)|convert)\b/i.test(prompt)) tags.push("calculate");
    if (/\b(?:draw|sketch|devise|design|plot|construct|create the .*tree|build .*tree|fill in .*table)\b/i.test(prompt)) tags.push("draw");
    if (question.code && /\b(?:output|print(?:ed)?|execut(?:e|ion)|trac\w*)\b/i.test(prompt) || /\b(?:program.s output|trace the (?:execution|program)|what .* output)\b/i.test(prompt)) tags.push("output");
    if (/\b(?:list|name|enumerate)\b/i.test(prompt)) tags.push("list");
    if (/\b(?:give|provide|write|include|show) (?:\w+ ){0,4}examples?\b/i.test(prompt)) tags.push("example");
    return tags.length ? tags : ["other"];
  }
  function typeBadges(question) {
    return '<div class="workspace-badges" aria-label="題型">' + typesFor(question).map(tag => '<span>' + questionTypes[tag] + '</span>').join("") + '</div>';
  }

  function prepareTranscript(item) {
    const { paper, number } = item;
    Object.assign(item, detailedExamSolutions[paper.id][number], detailedExamWork[paper.id]?.[number]);
    const tools = {
      "2018-quiz2": { 3: "pipeline" }, "2022-quiz1": { 1: "kmap" },
      "2025-midterm": { 4: "huffman" }, "2025-quiz3": { 3: "josephus", 4: "mst" }, "2025-final": { 10: "mst" },
      "2026-quiz1": { 2: "kmap", 6: "huffman", 10: "raid" }, "2026-quiz2": { 1: "machineTrace", 2: "pipeline", 8: "timeline" }
    }[paper.id] ?? {};
    item.interactive = tools[item.number];
    item.reference = paper.id;
    if (item.interactive === "kmap") item.variables = paper.year === 2022 ? 3 : 4;
    if (item.interactive === "huffman" && paper.year === 2026) item.note = studyMidterm2026.items[1].note;
    if (item.interactive === "mst") {
      item.note = paper.id === "2025-quiz3"
        ? "圖依考卷照片重繪。照片上的手寫線條蓋住部分小字，1–2 的權重按可辨讀的標記採 7。"
        : "圖依考卷照片重繪。";
    }
    if (paper.id === "2026-quiz1" && item.number === 2) item.note = "原題文字列 A、B、C，公式另含 D，依公式列真值表。";
    if (paper.id === "2025-midterm" && item.number === 9) item.note = "卷面命令列和記憶體表在 121E／121C 有差異，詳解從 PC 指到的記憶體內容執行。";
  }

  function forLecture(question, lecture) {
    return forPages(question, lecture, () => true);
  }

  function narrowQuestion(question, parts) {
    if (!parts.length) return null;
    if (parts.length === question.parts.length) return question;
    const ref = referenceFor(question);
    const subset = (rows, mapping) => {
      const indices = new Set(parts.flatMap(([label]) => mapping[ref]?.[label] ?? []));
      return [...indices].map(index => rows[index]);
    };
    const steps = subset(question.steps, examPartSteps);
    const tables = subset(question.tables, examPartTables);
    const points = parts.reduce((total, [, value]) => total + value, 0);
    return { ...question, parts, steps, points, partial: true, interactive: undefined, exam: undefined,
      examEnglish: undefined, rubric: undefined, tables: tables.length ? tables : undefined, drawing: undefined };
  }

  function reviewLocation(question, part) {
    const reference = referenceFor(question);
    const id = part ? `${reference}/${part}` : reference;
    const home = examReviewHome(id);
    const course = studyCatalog.find(entry => Number(entry.number) === home?.lecture);
    return { course, id };
  }

  function reviewButtons(question, showParts = false) {
    const controls = showParts || question.partial ? question.parts?.map(([part]) => part) ?? [] : [];
    if (!question.partial) controls.unshift("");
    if (!controls.length) return "";
    return `<div class="exam-save-actions" aria-label="考古題重做清單">${controls.map(part => {
      const { course, id } = reviewLocation(question, part);
      if (!course) return "";
      const saved = findReview(course.id, "exam", id);
      const active = saved && !saved.mastered;
      return `<button type="button" class="utility exam-save" data-exam-save="${id}" aria-pressed="${Boolean(active)}">${saveLabel(part, active)}</button>`;
    }).join("")}</div>`;
  }

  function saveLabel(part, active) {
    return `${active ? "已加入重做" : "加入重做"}${part ? ` (${part})` : ""}`;
  }

  function bindReview(root) {
    for (const button of root.querySelectorAll("[data-exam-save]")) {
      button.addEventListener("click", () => {
        const [paper, number, part] = button.dataset.examSave.split("/");
        const question = byReference.get(`${paper}/${number}`);
        const { course, id } = reviewLocation(question, part);
        const saved = findReview(course.id, "exam", id);
        const title = `${sourceLabel(question.paper)} · 第 ${number} 題${part ? ` (${part})` : ""} · ${question.title}`;
        const lecture = Number(course.number);
        const fallback = question.topics.find(([number]) => number === lecture)?.[1];
        const [page] = examReviewPages(id, lecture, fallback);
        updateReview(course.id, { type: "exam", id, title, page: page ?? null },
          saved ? saved.mastered ? "status" : "remove" : "add");
        const updated = findReview(course.id, "exam", id);
        const active = Boolean(updated && !updated.mastered);
        for (const toggle of root.querySelectorAll(`[data-exam-save="${id}"]`)) {
          toggle.textContent = saveLabel(part, active);
          toggle.setAttribute("aria-pressed", String(active));
        }
      });
    }
  }

  const algorithmLabs = {
    "2025-quiz3/2": ["recursion",37,"binary-search","用原題姓名跑二元搜尋"],
    "2025-quiz3/4": ["graphs",45,"mst","用原題圖形跑最小生成樹"],
    "2025-final/10": ["graphs",45,"mst","用原題圖形跑最小生成樹"]
  };

  function originalSheetLinks(paper, question) {
    if (paper.id === "networks-homework") {
      return '<a href="assets/exam-sources/networks-homework-2015.png" target="_blank" rel="noopener">看原卷題面 ↗</a>';
    }
    if (paper.id !== "2022-quiz1") return "";
    const pages = question === 7 ? [1, 2] : [question < 7 ? 1 : 2];
    return pages.map(page => `<a href="assets/exam-sources/quiz1-2022.pdf#page=${page}" target="_blank" rel="noopener">原卷第 ${page} 頁 ↗</a>`).join("");
  }

  function answerComparison(slug, scope, current) {
    const comparison = examAnswerComparisons[slug];
    if (!comparison) return "";
    return `<div class="exam-answer-compare">
      <p>${escape(comparison.takeaway)}</p>
      <ul>${comparison.rows.map(({ refs, task, deliver }) => `<li${refs.some(ref =>
        ref === current || ref.startsWith(`${current}/`)) ? ' class="is-current"' : ""}>
        <strong>${escape(task)}</strong>
        <p>${escape(deliver)}</p>
        <div class="exam-compare-sources">${refs.map(ref => {
          const [paperId, number, part] = ref.split("/");
          const item = byReference.get(`${paperId}/${number}`);
          const label = `第 ${number}${part ? `(${part})` : ""} 題`;
          return `<a href="${archivePath(scope, paperId, number, ...(part ? [part] : []))}">
            <span>${escape(sourceLabel(item.paper))} · <span class="exam-compare-question">${label}</span></span>
            <span aria-hidden="true">↗</span></a>`;
        }).join("")}</div>
      </li>`).join("")}</ul>
    </div>`;
  }

  function card(question, scoped, showIndex, byLesson = false) {
    const { paper, number, title, note, topics } = question;
    const chapters = topics.flatMap(([number,page]) => {
      const entry = studyCatalog.find(chapter => Number(chapter.number) === number);
      return entry ? [[entry,page]] : [];
    });
    const links = chapters.filter(([,page]) => page).map(([entry,page]) =>
      `<a href="${courseLink(entry.id, "learn", "", page)}">回 ${escape(entry.label)} · p.${page}</a>`);
    const topicLabels = chapters.map(([entry]) => entry.label);
    const activity = algorithmLabs[referenceFor(question)];
    if (activity) {
      const [unit,page,concept,label] = activity;
      links.push(`<a href="${courseLink("lecture-06","learn",unit,page,concept)}">${label} ↗</a>`);
    }
    const reference = referenceFor(question);
    const comparison = comparisonForQuestion.get(reference);
    const sourceLinks = originalSheetLinks(paper, number);
    const { extension } = question.locations.find(item => item.lecture === topics[0][0]);
    const source = byLesson
      ? `<a class="past-origin" href="${archivePath(scoped, paper.id, number)}">${escape(sourceLabel(paper))} · <span>第 ${number} 題 ↗</span></a>`
      : `<p class="past-source" title="${escape(sourceLabel(paper))}">第 ${number} 題</p>`;
    return `<article class="past-question" id="${idFor(question)}">
      <header class="past-question-heading">
        ${source}
        <h3 lang="en">${escape(title)}</h3>
        ${question.points ? `<span class="exam-points" lang="en">${question.points} points${question.bonus ? " · bonus" : ""}</span>` : ""}
      </header>
      ${question.partial ? `<p class="past-note">以下只列出和 ${escape(scoped.label)} 有關的小題與配分。</p>` : ""}
      ${!byLesson && extension ? extensionNote(extension) : ""}
      ${typeBadges(question)}
      ${StudyMidterm.prompt(question)}
      ${sourceLinks ? `<div class="exam-original-links">${sourceLinks}</div>` : ""}
      ${note ? `<p class="past-note">${escape(note)}</p>` : ""}
      ${question.steps.length ? `<details class="archive-solution"><summary><span>參考答案與解題步驟</span></summary>${StudyMidterm.solution(question, { answerFirst: true })}</details>` : ""}
      ${comparison ? `<details class="exam-answer-compare-disclosure"><summary>這題要交什麼 <span>跨年份比較</span></summary>
        ${answerComparison(comparison, scoped, reference)}</details>` : ""}
      ${question.bonus ? "" : reviewButtons(question)}
      ${question.bonus ? "" : `<a class="utility" href="#studio/booklet/add-x:${paper.id}:${number}">加入分享題本</a>`}
      ${question.bonus ? "" : `<div class="workspace-actions">${(question.partial ? question.parts.map(([part]) => part) : [""])
        .map(part => `<a class="utility" href="${courseLink("past-exams", "retry", paper.id, number, ...(part ? [part] : []))}">
          ${part && question.parts.length > 1 ? "(" + part + ") " : ""}試寫並逐點自評 →</a>`).join("")}</div>`}
      ${topicLabels.length || showIndex ? `<footer class="past-question-footer">${topicLabels.length ? `<span>${topicLabels.join("、")}</span>` : ""}${links.join("")}
        ${scoped && (question.partial || topics.length > 1) ? `<a href="${courseLink("past-exams", paper.id, number)}">查看完整原題</a>` : ""}
        ${showIndex ? `<button type="button" class="text-button" data-archive-back="${number}">回題號索引</button>` : ""}</footer>` : ""}
    </article>`;
  }

  function extensionNote(note) {
    return `<p class="past-note exam-extension"><strong>延伸題</strong> ${escape(note)}</p>`;
  }

  function lessonGroups(matching) {
    const groups = new Map();
    for (const item of matching) {
      if (!groups.has(item.subject)) groups.set(item.subject, []);
      groups.get(item.subject).push(item);
    }
    return [...groups].map(([subject, items]) => {
      const [[lecture, page]] = items[0].topics;
      const { extension } = items[0].locations.find(location => location.lecture === lecture);
      return { subject, items, page, extension };
    }).sort((a, b) => a.page - b.page);
  }

  function lessonSection({ subject, page, items, extension }, scope, index) {
    return `<section class="past-paper exam-lesson" id="archive-lesson-${index}">
      <header><div><h2 tabindex="-1">${escape(subject)}</h2>
        ${items.length > 1 ? `<span>${items.length} 題 · ${new Set(items.map(item => item.paper)).size} 份考卷</span>` : ""}</div>
        <a class="btn secondary" href="${courseLink(scope.id, "learn", "", page)}">教材 p.${page} ↗</a></header>
      ${extension ? extensionNote(extension) : ""}
      <div class="past-paper-questions">${items.map(item => card(item, scope, false, true)).join("")}</div>
    </section>`;
  }

  function show(container, segments, scope, origin) {
    const [paperId, ordinal, part] = segments;
    if (paperId === "topics") { showConcepts(container, scope, ordinal); return; }
    if (paperId === "cross-year") { crossYear(container, scope, ordinal); return; }
    if (paperId === "range") { rangeSetup(container, scope, segments.slice(1)); return; }
    if (paperId === "plan") { rangeSetup(container, scope, segments.slice(1), true); return; }
    if (paperId === "retry") { retry(container, ...segments.slice(1)); return; }
    const directPaper = papers.find(item => item.id === paperId);
    if (ordinal === "mock") {
      const collection = directPaper ? mockQuestionsFor(directPaper) : [];
      if (collection.length) StudyMidterm.mock(container, directPaper, collection);
      else mockCatalog(container, paperId === "notes-review");
      return;
    }
    if (paperId === "mock") { mockCatalog(container); return; }
    const page = paperId === "page" && scope && /^\d+$/.test(ordinal) ? Number(ordinal) : null;
    const scopedPath = page ? archivePath(scope, "page", page) : archivePath(scope);
    const available = scope ? questions.map(item => page
      ? forPages(item, Number(scope.number), (start, end) => start <= page && page <= end, true)
      : forLecture(item, Number(scope.number))).filter(Boolean) : questions;
    const directQuestion = directPaper && available.find(item => item.paper === directPaper && item.number === Number(ordinal));
    if (directPaper && scope && ordinal && !directQuestion) {
      // Keep saved links from the old chapter numbering useful.
      const home = examReviewHome(`${paperId}/${ordinal}`);
      const destination = studyCatalog.find(entry => Number(entry.number) === home?.lecture);
      if (destination && destination.id !== scope.id) {
        location.replace(archivePath(destination, paperId, ordinal, ...(part ? [part] : [])));
        return;
      }
    }
    if (!available.length) {
      container.innerHTML = page
        ? `<p class="site-message">目前沒有考古題對照到 p.${page}。</p>
          <div class="past-tools"><a class="btn secondary" href="${courseLink(scope.id, "learn", "", page)}">回 p.${page} 教材</a>
          <a class="btn secondary" href="${archivePath(scope)}">查看 ${escape(scope.label)} 考古題</a></div>`
        : `<p class="site-message">目前${scope ? `沒有收錄 ${escape(scope.label)} 的` : "沒有收錄任何"}考古題。</p>`;
      return;
    }
    const availablePapers = papers.filter(paper => available.some(item => item.paper === paper));
    const years = [...new Set(availablePapers.map(paperYear))];
    const chapter = scope && !scope.pending && !page;
    const fullPaperLink = '<a class="btn secondary" href="#studio/exam">整卷作答</a>';
    let order = chapter && !directPaper ? "lesson" : "paper";
    const active = { year: directPaper ? paperYear(directPaper) : "all", paper: directPaper?.id ?? "all",
      lecture: "all", query: "", type: "all" };
    container.innerHTML = `${page ? `<a class="exam-back" href="${courseLink(scope.id, "learn", "", page)}">← 回 p.${page} 教材</a>` : ""}
    <div class="past-tools">
      ${chapter ? `<a class="btn" href="${archivePath(scope, "range", scope.firstPage ?? 1, scope.lastPage ?? scope.pages)}">練本章原題 →</a>` : ""}
      ${scope?.pending ? "" : `<a class="btn secondary" href="${archivePath(scope, "range")}">依頁碼練原題</a>`}
      ${chapter ? "" : fullPaperLink}
      <details class="study-disclosure"><summary>${chapter ? "更多工具" : "更多考古題工具"}</summary><div class="study-disclosure-links">
        ${chapter ? fullPaperLink : ""}
        ${scope?.pending ? "" : `<a class="btn secondary" href="${archivePath(scope, "plan")}">考前練習</a>`}
        <a class="btn secondary" href="${archivePath(scope, "topics")}">考點索引</a>
        <a class="btn secondary" href="${archivePath(scope, "cross-year")}">跨年份題本</a>
        <a class="btn secondary" href="#review/exam">考古題重做清單</a>
        <a class="btn secondary" href="#studio/booklet">整理與分享題本</a>
      </div></details>
    </div><div class="exam-archive">
    <aside class="archive-index" aria-label="考古題篩選">
      <div class="archive-index-heading">
        <h2>${scope ? "篩選題目" : "選擇考卷"}</h2>
        <button type="button" class="archive-filter-toggle" aria-expanded="false" aria-controls="exam-filters">篩選與搜尋</button>
        <button class="utility" type="button" data-clear-past>清除篩選</button>
      </div>
      <div id="exam-filters" class="past-filters${scope ? " is-scoped" : ""}">
      <label>年份<span class="exam-select"><select class="field" name="year"><option value="all">全部年份</option>${years.map(year =>
        `<option value="${year}">${year === "undated" ? "年份未標示" : year}</option>`).join("")}</select></span></label>
      <label>場次<span class="exam-select"><select class="field" name="paper"></select></span></label>
      ${scope ? "" : `<label>章次<span class="exam-select"><select class="field" name="lecture"><option value="all">全部章次</option>${studyCatalog.map(lecture =>
        `<option value="${Number(lecture.number)}">${escape(lecture.label)} · ${escape(lecture.title)}（${examCountForChapter(Number(lecture.number))} 題）</option>`).join("")}</select></span></label>`}
      <label>題型<span class="exam-select"><select class="field" name="type"><option value="all">全部題型</option>
        ${Object.entries(questionTypes).map(([id, label]) => `<option value="${id}">${label}</option>`).join("")}</select></span></label>
      <label class="past-query">搜尋考點<span class="exam-search-field"><span class="search-icon" aria-hidden="true"></span><input class="field" name="query" type="search" placeholder="${scope ? "輸入關鍵字" : "例如：死結、DMA"}" maxlength="100"></span></label>
    </div>
    <details class="archive-question-nav" hidden>
      <summary><span>題號索引</span><span class="archive-index-count"></span></summary><nav aria-label="考卷題號"></nav>
    </details>
    <details class="archive-paper-nav" hidden>
      <summary><span>考卷目錄</span><span class="archive-index-count"></span></summary><nav aria-label="考卷目錄"></nav>
    </details></aside>
    <div class="archive-reading">
      <div class="past-count"><p role="status"></p>
        ${scope ? "" : '<a class="archive-chapter-link" hidden></a>'}
        ${chapter ? `<div class="exam-order" role="group" aria-label="題目排序">
          <button type="button" data-exam-order="lesson">按教材</button>
          <button type="button" data-exam-order="paper">按考卷</button>
        </div>` : ""}
      </div>
      <div class="past-exam-list"></div>
    </div></div>
    ${origin && directQuestion ? `<div class="exam-lesson-return">
      <a class="btn secondary" href="${escape(origin.source)}" data-exam-lesson-back>← 回 p.${origin.page} 教材</a>
    </div>` : ""}`;
    const controls = container.querySelector(".past-filters");
    const select = name => controls.querySelector(`[name="${name}"]`);
    const list = container.querySelector(".past-exam-list");
    const status = container.querySelector("[role=status]");
    const chapterLink = container.querySelector(".archive-chapter-link");
    const clear = container.querySelector("[data-clear-past]");
    const questionIndex = container.querySelector(".archive-question-nav");
    const indexLinks = questionIndex.querySelector("nav");
    const paperIndex = container.querySelector(".archive-paper-nav");
    const paperLinks = paperIndex.querySelector("nav");
    const wide = matchMedia("(min-width: 801px)");
    const filterToggle = container.querySelector(".archive-filter-toggle");
    filterToggle.addEventListener("click", () => {
      filterToggle.setAttribute("aria-expanded", String(filterToggle.getAttribute("aria-expanded") !== "true"));
    });
    const orderButtons = container.querySelectorAll("[data-exam-order]");
    for (const button of orderButtons) button.addEventListener("click", () => {
      if (button.dataset.examOrder === order) return;
      order = button.dataset.examOrder;
      render();
    });
    paperLinks.addEventListener("click", event => {
      const button = event.target.closest("[data-lesson-target]");
      if (!button) return;
      const section = document.getElementById(button.dataset.lessonTarget);
      if (!wide.matches) paperIndex.open = false;
      for (const link of paperLinks.querySelectorAll("[aria-current]")) link.removeAttribute("aria-current");
      button.setAttribute("aria-current", "location");
      section.querySelector("h2").focus({ preventScroll: true });
      section.scrollIntoView({ block: "start" });
    });
    questionIndex.open = wide.matches;
    paperIndex.open = wide.matches && !directPaper;
    let selectedQuestion = directQuestion?.number;
    container.querySelector("[data-exam-lesson-back]")?.addEventListener("click", event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      history.back();
    });

    function selectQuestion(id) {
      selectedQuestion = id;
      list.querySelector("[data-archive-current]")?.removeAttribute("data-archive-current");
      for (const link of indexLinks.querySelectorAll("a")) {
        if (Number(link.dataset.archiveQuestion) === id) {
          link.setAttribute("aria-current", "location");
          document.getElementById(link.dataset.questionId)?.setAttribute("data-archive-current", "");
        }
        else link.removeAttribute("aria-current");
      }
    }

    function jumpToQuestion(id, number, part) {
      const card = document.getElementById(id);
      if (!card) return;
      list.querySelector("[data-linked-exam-part]")?.removeAttribute("data-linked-exam-part");
      const subpart = /^[a-z]$/.test(part) && card.querySelector(`[data-exam-subpart="${part}"]`);
      if (subpart) subpart.setAttribute("data-linked-exam-part", "");
      const target = subpart || card.querySelector("h3");
      selectQuestion(number);
      const item = available.find(question => idFor(question) === id);
      if (item && !item.bonus) StudyWorkspace.remember(archivePath(scope, item.paper.id, number, ...(part ? [part] : [])),
        `${sourceLabel(item.paper)} · 第 ${number} 題`);
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
    }

    function render() {
      const visiblePapers = availablePapers.filter(paper => active.year === "all" || paperYear(paper) === active.year);
      if (!visiblePapers.some(paper => paper.id === active.paper)) active.paper = "all";
      select("paper").innerHTML = `<option value="all">全部場次</option>${visiblePapers.map(paper =>
        `<option value="${paper.id}">${escape(sourceLabel(paper))}</option>`).join("")}`;
      select("paper").value = active.paper;
      const words = normalize(active.query).split(/\s+/).filter(Boolean);
      const matching = available.filter(question => {
        const { paper, topics, title, prompt, exam, examEnglish, steps, parts } = question;
        return visiblePapers.includes(paper) && (active.paper === "all" || active.paper === paper.id) &&
          (active.lecture === "all" || topics.some(([lecture]) => String(lecture) === active.lecture)) &&
          (active.type === "all" || typesFor(question).includes(active.type)) &&
          words.every(word => normalize([title, question.subject, question.keywords, prompt, question.continuation, exam, examEnglish, ...steps, ...(parts ?? []).map(part => part[2])].join(" ")).includes(word));
      });
      const grouped = visiblePapers.map(paper => [paper, matching.filter(item => item.paper === paper)]).filter(([, items]) => items.length);
      const byLesson = order === "lesson";
      const lessons = byLesson ? lessonGroups(matching) : [];
      for (const button of orderButtons) button.setAttribute("aria-pressed", String(button.dataset.examOrder === order));
      const showIndex = !byLesson && active.paper !== "all" && matching.length > 0;
      questionIndex.hidden = !showIndex;
      questionIndex.querySelector(".archive-index-count").textContent = showIndex ? matching.length + " 題" : "";
      indexLinks.innerHTML = showIndex ? matching.map(item => `<a href="${archivePath(scope, item.paper.id, item.number)}"
        data-archive-question="${item.number}" data-question-id="${idFor(item)}" aria-label="第 ${item.number} 題">${item.number}</a>`).join("") : "";
      paperIndex.hidden = showIndex || !grouped.length;
      const navLabel = byLesson ? "考點目錄" : "考卷目錄";
      paperIndex.querySelector("summary span").textContent = navLabel;
      paperLinks.setAttribute("aria-label", navLabel);
      paperIndex.querySelector(".archive-index-count").textContent = byLesson ? lessons.length + " 個" : grouped.length + " 份";
      paperLinks.innerHTML = byLesson ? lessons.map(({ subject, page }, index) =>
        `<button type="button" data-lesson-target="archive-lesson-${index}"><small>p.${page}</small>${escape(subject)}</button>`).join("")
        : grouped.map(([paper, items]) => `<a href="${archivePath(scope, paper.id)}">
          <span>${escape(sourceLabel(paper))}</span><small>${items.length} 題</small></a>`).join("");
      status.textContent = (byLesson ? `${lessons.length} 個考點 · ` : "") + `${grouped.length} 份考卷 · ${matching.length} 題`;
      if (chapterLink) {
        const chapter = studyCatalog.find(entry => Number(entry.number) === Number(active.lecture));
        chapterLink.hidden = !chapter;
        if (chapter) {
          chapterLink.href = archivePath(chapter);
          chapterLink.textContent = `查看 ${chapter.label} 全部考點 →`;
        }
      }
      list.innerHTML = (byLesson ? lessons.map((lesson, index) => lessonSection(lesson, scope, index))
        : grouped.map(([paper, items]) => `<section class="past-paper">
        <header><div><h2>${scope ? escape(sourceLabel(paper)) : `<a href="${courseLink("past-exams", paper.id)}">${escape(sourceLabel(paper))}</a>`}</h2>
        <span>${items.length} 題 · 原題與詳解</span></div>
        ${scope ? `<a class="btn secondary" href="${courseLink("past-exams", paper.id)}">查看整份考卷</a>`
          : `<a class="btn secondary" href="${courseLink("past-exams", paper.id, "mock")}">模擬這份考卷</a>`}</header>
        ${paper.note ? `<p class="past-note">${escape(paper.note)}</p>` : ""}
        <div class="past-paper-questions">${items.map(item => card(item, scope, showIndex)).join("")}</div></section>`)).join("") || '<p class="site-message">沒有符合的題目，請更換關鍵字或篩選。</p>';
      selectQuestion(selectedQuestion);
      StudyMidterm.bind(list);
      bindReview(list);
    }

    for (const field of controls.querySelectorAll("select, input")) field.value = active[field.name];
    function update(event) {
      if (event.target.name === "paper" || event.target.name === "year") selectedQuestion = undefined;
      active[event.target.name] = event.target.value;
      if (event.target.name === "paper" && active.paper !== "all") {
        order = "paper";
        questionIndex.open = wide.matches;
      }
      if (location.hash !== scopedPath) history.replaceState(history.state, "", scopedPath);
      render();
    }
    for (const field of controls.querySelectorAll("select")) field.addEventListener("change", update);
    select("query").addEventListener("input", update);
    clear.addEventListener("click", () => {
      history.replaceState(history.state, "", scopedPath);
      show(container, page ? ["page", String(page)] : [], scope);
      container.querySelector(wide.matches ? "select" : ".archive-filter-toggle").focus();
    });
    if (directQuestion && !directQuestion.bonus) {
      StudyWorkspace.remember(archivePath(scope, directQuestion.paper.id, directQuestion.number, ...(part ? [part] : [])),
        `${sourceLabel(directQuestion.paper)} · 第 ${directQuestion.number} 題`);
    }
    indexLinks.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (!wide.matches) questionIndex.open = false;
      jumpToQuestion(link.dataset.questionId, Number(link.dataset.archiveQuestion));
    });
    list.addEventListener("click", event => {
      const back = event.target.closest("[data-archive-back]");
      if (!back) return;
      const link = indexLinks.querySelector(`[data-archive-question="${back.dataset.archiveBack}"]`);
      if (!link) return;
      questionIndex.open = true;
      selectQuestion(Number(back.dataset.archiveBack));
      link.focus({ preventScroll: true });
      (wide.matches ? link : questionIndex).scrollIntoView({ block: wide.matches ? "nearest" : "start" });
    });
    render();
    if (directQuestion) jumpToQuestion(idFor(directQuestion), directQuestion.number, part);
  }

  function crossYear(container, scope, selected) {
    const groups = examConcepts.map(([slug, title, refs]) => {
      const items = refs.map(ref => byReference.get(ref)).filter(item => item && !item.bonus)
        .map(item => scope ? forLecture(item, Number(scope.number)) : item).filter(Boolean);
      return { slug, title, items: items.sort((a, b) => (b.paper.year ?? 0) - (a.paper.year ?? 0)) };
    }).filter(({ items }) => items.length).sort((a, b) => yearCount(b.items) - yearCount(a.items));
    function yearCount(items) { return new Set(items.map(item => item.paper.year).filter(Boolean)).size; }
    const group = groups.find(group => group.slug === selected) ?? groups[0];
    container.innerHTML = `<a class="exam-back" href="${archivePath(scope)}">← 回考古題</a>
      <section class="workspace-panel"><h2>跨年份題本</h2>
      ${group ? `<label>選擇考點 <select class="field" name="cross-year-topic">
        ${groups.map(item => `<option value="${item.slug}"${group === item ? " selected" : ""}>${escape(item.title)} · ${item.items.length} 題</option>`).join("")}
      </select></label><p>已收錄 ${yearCount(group.items)} 個有標註年份的年度 · ${group.items.length} 題原題</p>` : "<p>這個範圍尚未收錄考點題本。</p>"}</section>
      ${group ? `<section class="past-paper"><header><h2>${escape(group.title)}</h2></header>
        <div class="past-paper-questions">${group.items.map(item => `<section class="workspace-panel">
          <a class="past-source" href="${archivePath(scope, item.paper.id, item.number)}">${escape(sourceLabel(item.paper))} · 原卷第 ${item.number} 題</a>
          ${card(item, scope, false)}</section>`).join("")}</div></section>` : ""}`;
    container.querySelector("[name=cross-year-topic]")?.addEventListener("change", event => {
      location.hash = archivePath(scope, "cross-year", event.target.value);
    });
    StudyMidterm.bind(container);
    bindReview(container);
  }

  function showConcepts(container, scope, selected) {
    const lookup = reference => {
      const item = byReference.get(reference);
      return scope && item ? forLecture(item, Number(scope.number)) : item;
    };
    const groups = examConcepts.map(([slug, title, refs]) => ({ slug, title, items: refs.map(lookup).filter(Boolean) }))
      .filter(group => group.items.length)
      .sort((a, b) => new Set(b.items.map(item => item.paper)).size - new Set(a.items.map(item => item.paper)).size);
    container.innerHTML = `<a class="exam-back" href="${archivePath(scope)}">← 回考古題</a>
      <p class="past-note">每個考點列出題目與出處。場次按考卷計，同一份卷只計一次。</p>
      <label class="concept-search">搜尋考點<span class="exam-search-field"><span class="search-icon" aria-hidden="true"></span><input name="concept-query" class="field" type="search" placeholder="例如：Context Switching、霍夫曼"></span></label>
      <div class="exam-concept-list"></div>`;
    const search = container.querySelector("input");
    const list = container.querySelector(".exam-concept-list");
    function render() {
      const words = normalize(search.value).split(/\s+/).filter(Boolean);
      list.innerHTML = groups.filter(({ title }) => words.every(word => normalize(title).includes(word)))
        .map(({ slug, title, items }) => {
          const refs = items.map(referenceFor);
          const [name, english] = title.split(" · ");
          const comparison = answerComparison(slug, scope);
          return `<details class="exam-concept"${slug === selected || words.length ? " open" : ""}>
            <summary><span class="concept-title"><strong>${escape(name)}</strong><span lang="en">${escape(english)}</span></span>
              <span class="concept-count">${new Set(items.map(item => item.paper)).size} 場 · ${items.length} 題</span></summary>
            ${comparison ? `<div class="exam-concept-comparison"><h3>這題要交什麼</h3>${comparison}</div>` : ""}
            <ul>${items.map(item => {
              const reference = referenceFor(item);
              const repeat = examRepetitions.some(group => group.includes(reference) && group.filter(ref => refs.includes(ref)).length > 1);
              const label = repeat ? "有近似題" : items.length > 1 ? "同考點題" : "";
              return `<li><div><a href="${archivePath(scope, item.paper.id, item.number)}">${escape(sourceLabel(item.paper))} · 第 ${item.number} 題</a>
                <span lang="en">${escape(item.title)}</span></div>${label ? `<small${repeat ? ' class="is-repeat"' : ""}>${label}</small>` : ""}</li>`;
            }).join("")}</ul>
          </details>`;
        }).join("") || '<p class="site-message">沒有符合的考點。</p>';
    }
    search.addEventListener("input", render);
    render();
  }

  function forPages(question, lecture, inRange, reading = false) {
    const location = question.locations.find(item => item.lecture === lecture);
    if (!location) return null;
    const matched = (reading ? location.reading : location.ranges).filter(([a, b]) => inRange(a, b));
    if (!matched.length) return null;
    const selected = matched.some(([, , part]) => !part) ? question :
      narrowQuestion(question, question.parts.filter(([label]) => matched.some(row => row[2] === label)));
    if (!selected) return null;
    const wholeScope = !reading && matched.length === location.ranges.length;
    const page = wholeScope || matched.some(([a, b]) => a <= location.page && location.page <= b)
      ? location.page : matched[0][0];
    return { ...selected, topics: [[lecture, page], ...question.topics.filter(([number]) => number !== lecture)] };
  }

  function rangeSetup(container, scope, [start, end, option, duration, chosen], plan = false) {
    const availableCourses = studyCatalog.filter(entry => !entry.pending);
    const entry = scope ?? [...availableCourses].sort((a, b) =>
      (getProgress(b.id).lastReadAt ?? 0) - (getProgress(a.id).lastReadAt ?? 0))[0];
    if (entry.pending) {
      container.innerHTML = `<p class="site-message">${escape(entry.label)} 的講義還沒上架。</p><a href="${archivePath(entry)}">回 ${escape(entry.label)} 考古題</a>`;
      return;
    }
    const low = entry.firstPage ?? 1;
    const high = entry.lastPage ?? low + entry.pages - 1;
    const progress = getProgress(entry.id);
    const from = Number(start ?? low);
    const to = Number(end ?? progress.lastPage ?? low);
    const read = option === "read";
    const budget = [15, 30, 60].includes(Number(duration)) ? Number(duration) : 30;
    const route = plan ? "plan" : "range";
    container.innerHTML = `<a class="exam-back" href="${archivePath(scope)}">← 回考古題</a>
      <form class="exam-range-form" aria-labelledby="exam-range-title">
        <header class="range-intro">
          <h2 id="exam-range-title">${plan ? "用多少時間複習？" : "練習範圍"}</h2>
          <p>可用頁碼 p.${low}–${high} · 結束頁預設為最近開過的頁面</p>
        </header>
        <div class="exam-range-fields">
          <label class="range-course">章次<span class="exam-select"><select name="course" class="field">${availableCourses.map(course => `<option value="${course.id}"${course === entry ? " selected" : ""}>${escape(course.label)} · ${escape(course.title)}</option>`).join("")}</select></span></label>
          <div class="range-page-pair">
            <label>起始頁<span class="exam-page-field"><span aria-hidden="true">p.</span><input name="from" class="field" type="number" min="${low}" max="${high}" value="${from}" inputmode="numeric" required></span></label>
            <span class="range-divider" aria-hidden="true">–</span>
            <label>結束頁<span class="exam-page-field"><span aria-hidden="true">p.</span><input name="to" class="field" type="number" min="${low}" max="${high}" value="${to}" inputmode="numeric" required></span></label>
          </div>
        </div>
        <div class="range-options">
          ${plan ? `<fieldset class="exam-plan-times"><legend>作答時間</legend>${[15, 30, 60].map(minutes =>
            `<label><input type="radio" name="duration" value="${minutes}"${minutes === budget ? " checked" : ""}> <span>${minutes} 分鐘</span></label>`).join("")}</fieldset>
            <p class="past-note">優先選你標記待複習的原題與講義頁，避免跨出指定範圍。時間為作答估計。</p>` : ""}
          <label class="range-read"><input type="checkbox" name="read" aria-labelledby="range-read-label" aria-describedby="range-read-help"${read ? " checked" : ""}>
            <span><strong id="range-read-label">只用已讀頁</strong><small id="range-read-help">只選你在講義標記為已讀的頁面。</small></span>
          </label>
          <p class="past-note">跨頁題需涵蓋完整範圍。小題可依頁碼分開練習，原卷加分題只供查閱。</p>
        </div>
        <footer class="range-actions"><p class="range-feedback" role="status"></p><button class="btn" type="submit">${plan ? "排一輪原題" : "開始原題練習"} <span aria-hidden="true">→</span></button></footer>
      </form><div class="exam-range-result"></div>`;
    const form = container.querySelector("form");
    const { course, from: min, to: max, read: readOnly } = form.elements;
    const minutes = () => Number(form.elements.duration?.value ?? budget);
    const signatureFor = item => referenceFor(item) + (item.partial ? item.parts.map(([part]) => part).join("") : "");
    const estimate = item => 2 + Math.ceil(item.points / 5) + Number(Boolean(item.figure || item.code));
    function fitPlan(candidates, remaining) {
      const writing = getProgress(entry.id).review.filter(item => item.type === "writing" && !item.mastered);
      const pending = (question, part) => {
        const { course, id } = reviewLocation(question, part);
        const saved = course && findReview(course.id, "exam", id);
        return saved && !saved.mastered;
      };
      const priority = question => {
        const location = question.locations.find(item => item.lecture === Number(entry.number));
        const reviews = writing.filter(item => location.ranges.some(([a, b, part]) => item.page >= a && item.page <= b &&
          (!part || question.parts.some(([label]) => label === part))));
        const redo = pending(question) || question.parts?.some(([part]) => pending(question, part));
        return (redo ? 8 : 0) + 3 * reviews.length;
      };
      const ranked = candidates.map(item => ({ item, priority:priority(item) }))
        .sort((a, b) => b.priority - a.priority);
      const selected = [];
      for (const { item } of ranked) {
        const equivalent = examRepetitions.find(group => group.includes(referenceFor(item)));
        if (estimate(item) > remaining || equivalent?.some(ref => selected.some(chosen => referenceFor(chosen) === ref))) continue;
        selected.push(item);
        remaining -= estimate(item);
      }
      return selected;
    }
    const result = container.querySelector(".exam-range-result");
    function selection() {
      const begin = min.valueAsNumber, finish = max.valueAsNumber;
      const done = new Set(getProgress(entry.id).done);
      const valid = form.checkValidity() && begin <= finish;
      const inRange = (first, last) => first >= begin && last <= finish &&
        (!readOnly.checked || Array.from({ length: last - first + 1 }, (_, i) => first + i).every(page => done.has(page)));
      const candidates = valid ? questions.flatMap(item => {
        const selected = !item.bonus && forPages(item, Number(entry.number), inRange);
        return selected ? [selected] : [];
      }) : [];
      const unchanged = begin === from && finish === to && readOnly.checked === read && minutes() === budget;
      const selections = plan && chosen && unchanged ? chosen.split(",").map(key => candidates.find(item => signatureFor(item) === key)) : [];
      const storedPlan = selections.length && selections.every(Boolean) && new Set(selections).size === selections.length &&
        selections.reduce((sum, item) => sum + estimate(item), 0) <= minutes();
      const items = plan ? storedPlan ? selections : fitPlan(candidates, minutes()) : candidates;
      const feedback = form.querySelector("[role=status]");
      feedback.textContent = !valid ? "請輸入有效頁碼，起始頁須小於或等於結束頁。"
        : items.length ? plan ? `選出 ${items.length} 題 · 預估 ${items.reduce((sum, item) => sum + estimate(item), 0)} 分鐘` : `符合範圍 ${items.length} 題`
          : "這個範圍沒有符合條件的原題。";
      feedback.dataset.state = !valid ? "invalid" : items.length ? "ready" : "empty";
      form.querySelector('button[type="submit"]').disabled = !items.length;
      result.hidden = !unchanged;
      return items;
    }
    course.addEventListener("change", () => { location.hash = courseLink(course.value, "past-exams", route); });
    form.addEventListener("input", selection);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const items = selection();
      if (!items.length) return;
      const options = plan ? [readOnly.checked ? "read" : "all", minutes(), items.map(signatureFor).join(",")] : readOnly.checked ? ["read"] : [];
      const target = archivePath(entry, route, min.valueAsNumber, max.valueAsNumber, ...options);
      if (location.hash === target) result.querySelector("h2")?.focus();
      else location.hash = target;
    });
    const items = selection();
    if (start !== undefined && end !== undefined && items.length) {
      const signature = items.map(signatureFor).join(",");
      StudyMidterm.mock(result, {
        id: `range:${entry.id}:${signature}`, name: `${entry.label} · p.${from}–${to} ${plan ? `${budget} 分鐘考前練習` : "原題練習"}`,
        back: plan ? archivePath(entry, "plan") : archivePath(entry), sourceBeforeSubmit: true
      }, items);
    }
  }

  function retry(container, paper, number, part) {
    const question = byReference.get(`${paper}/${number}`);
    const chosen = part && question?.parts?.find(([label]) => part === label);
    if (!question || (part && !chosen)) {
      container.innerHTML = '<p class="site-message">找不到這道原題。</p><a href="#review">回複習清單</a>';
      return;
    }
    const item = chosen ? narrowQuestion(question, [chosen]) : question;
    StudyMidterm.mock(container, {
      id: "retry", name: `${sourceLabel(question.paper)} · 第 ${question.number} 題${part ? ` (${part})` : ""}`,
      back: courseLink("past-exams", question.paper.id, question.number, ...(part ? [part] : [])),
      backLabel: "回原題", sourceBeforeSubmit: true,
      draftId: `retry:${paper}/${number}${part ?? ""}`
    }, [item]);
  }

  function mockCatalog(container, startMixed = false) {
    const featured = ["2026-quiz4", "2026-quiz3", "2026-midterm", "2026-quiz1", "2026-quiz2", "2025-quiz2", "2025-midterm"];
    const list = [...papers].sort((a, b) => Number(!featured.includes(a.id)) - Number(!featured.includes(b.id)));
    const selection = [
      ["2026-quiz1", 1], ["2026-midterm", 1], ["2026-midterm", 2], ["2026-midterm", 3], ["2026-quiz2", 2],
      ["2026-midterm", 6], ["2026-midterm", 7], ["2026-midterm", 8], ["2025-quiz2", 8], ["2025-quiz2", 12]
    ].map(([id, number]) => questions.find(item => item.paper.id === id && item.number === number));
    if (startMixed) {
      StudyMidterm.mock(container, { id: "notes-review", name: "筆記重點混合卷" }, selection);
      return;
    }
    container.innerHTML = `<div class="past-tools"><a class="btn secondary" href="#past-exams/range">依頁碼練原題</a><a class="btn secondary" href="#review/exam">考古題重做清單</a></div>
      <section class="mock-feature"><div><h2>筆記重點混合卷</h2>
      <p>依 Chapter 0～4 筆記選題，包含儲存程式、二補數、Huffman、指令管線、排程、死結及網路。</p></div>
      <a class="btn" href="${courseLink("past-exams", "notes-review", "mock")}">開始原題混合卷 <span aria-hidden="true">→</span></a></section>
      <h2 class="mock-catalog-title">按年份與場次練整卷</h2><ul class="mock-paper-list">${list.map(paper => {
        const items = mockQuestionsFor(paper);
        return `<li><a href="${courseLink("past-exams", paper.id, "mock")}">${escape(sourceLabel(paper))}</a>
          <span>${items.length} 大題 · ${items.reduce((sum, item) => sum + item.points, 0)} 分</span></li>`;
      }).join("")}</ul>`;
  }

  function papersForPractice() {
    return papers.map(paper => {
      const items = mockQuestionsFor(paper);
      const lectures = new Set(items.flatMap(item => item.topics.map(([number]) => number)));
      return { id: paper.id, label: sourceLabel(paper), questions: items.length,
        points: items.reduce((sum, item) => sum + item.points, 0),
        chapterNames: studyCatalog.filter(entry => lectures.has(Number(entry.number))).map(entry => entry.label) };
    }).filter(paper => paper.questions);
  }
  const bookletIndex = () => questions.filter(item => !item.bonus).map(item => ({
    title: item.title, number: item.number, points: item.points, label: sourceLabel(item.paper) + " · 第 " + item.number + " 題",
    chapters: item.topics.map(([n]) => "lecture-" + String(n).padStart(2, "0")), paper: item.paper.id
  }));
  return { show, reviewButtons, bindReview, papersForPractice, originalSheetLinks, bookletIndex };
})();
