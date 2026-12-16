"use strict";

const StudyReading = (() => {
  const examples = {
    CIDR: "200.23.16.0/23 的前 23 個位元是網路前綴。",
    BFS: "找迷宮最少要走幾步時，先看一格就到的地方，再看兩格就到的地方。",
    DFS: "在迷宮先沿一條路繼續走，遇到死路再回到上一個岔口。",
    scope: "在函式中宣告的區域變數，對其他函式不可見。",
    "作用域": "在函式中宣告的區域變數，對其他函式不可見。",
    "前驅": "如果路線是 A → B → C，B 是 C 的前驅。"
  };
  const esc = value => StudySite.escape(value);
  const element = (tag, className) => Object.assign(document.createElement(tag), { className });
  function dialog(title, contents) {
    const modal = element("dialog", "records-dialog study-workspace-dialog");
    modal.setAttribute("aria-label", title);
    modal.innerHTML = `<header class="workspace-heading"><h2>${esc(title)}</h2><form method="dialog"><button class="utility">關閉</button></form></header>${contents}`;
    modal.addEventListener("close", () => modal.remove(), { once: true });
    document.body.append(modal);
    modal.showModal();
    return modal;
  }

  function linkTerms(notes, terms, search, rich) {
    const byWord = new Map();
    for (const [key, item] of terms) {
      for (const word of [item.english, item.chinese]) {
        if (word?.length > 1 && !byWord.has(word.toLowerCase())) byWord.set(word.toLowerCase(), { ...item, key });
      }
    }
    for (const [word, explanation] of [["作用域", "名稱在程式中可以被辨認與使用的範圍。"], ["前驅", "路徑上走到目前節點前所在的上一個節點。"]]) {
      if (!byWord.has(word)) byWord.set(word, { chinese: word, explanation });
    }
    const escaped = [...byWord.keys()].sort((a, b) => b.length - a.length).map(word =>
      word.replace(/[^\p{L}\p{N}_ ]/gu, char => "\\" + char));
    // Only decorate the first occurrence of each concept. Leave code and existing links intact.
    const matcher = new RegExp(escaped.join("|"), "gi");
    const seen = new Set();
    const walker = document.createTreeWalker(notes, NodeFilter.SHOW_TEXT, {
      acceptNode: node => node.parentElement.closest("p, li, td") &&
        !node.parentElement.closest("a, button, code, pre, [data-exam-answer]") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const value = node.textContent;
      const fragment = document.createDocumentFragment();
      let offset = 0;
      for (const match of value.matchAll(matcher)) {
        const word = match[0], item = byWord.get(word.toLowerCase()), index = match.index;
        if (!item || seen.has(item.key ?? word) ||
            (/^[a-z0-9]/i.test(word) && /[a-z0-9_]/i.test(value[index - 1] ?? "")) ||
            (/[a-z0-9]$/i.test(word) && /[a-z0-9_]/i.test(value[index + word.length] ?? ""))) continue;
        seen.add(item.key ?? word);
        fragment.append(value.slice(offset, index));
        const button = element("button", "workspace-term");
        button.type = "button";
        button.textContent = word;
        button.setAttribute("aria-label", "解釋 " + word);
        button.addEventListener("click", () => {
          const tip = rich?.[item.key]?.example ?? examples[item.english] ?? examples[item.chinese] ?? "";
          const href = item.key ? search(item.key) : "";
          dialog(item.chinese || word, `<p class="workspace-kicker">${esc(item.english ?? "")}</p>
            <p>${esc(rich?.[item.key]?.explanation ?? item.explanation)}</p>${typeof tip === "string" && tip ? `<p class="workspace-inset"><strong>例子</strong><br>${esc(tip)}</p>` : ""}
            ${href ? `<a class="btn secondary" href="${href}">開啟完整術語 →</a>` : ""}`).addEventListener("click", event => {
            if (event.target.closest("a")) event.currentTarget.close();
          });
        });
        fragment.append(button);
        offset = index + word.length;
      }
      if (offset) { fragment.append(value.slice(offset)); node.replaceWith(fragment); }
    }
  }

  function compare(course, current, lessonHref, summaries) {
    const available = course.slides.filter(slide => slide.page !== current.page);
    const suggested = course.id === "lecture-05" && current.page >= 65 && current.page <= 68 ? (current.page === 68 ? 65 : 68) :
      (available.find(slide => slide.page > current.page) ?? available.at(-1))?.page;
    if (!suggested) return;
    const modal = dialog("兩頁教材對照", `<div class="workspace-compare-controls"><label>對照頁面
      <select class="field">${available.map(slide => `<option value="${slide.page}">p.${slide.page} · ${esc(slide.title)}</option>`).join("")}</select></label>
      <div class="workspace-compare-tabs" role="group" aria-label="顯示哪一頁">
        <button type="button" class="utility" aria-pressed="true" data-compare-side="a">目前這頁</button>
        <button type="button" class="utility" aria-pressed="false" data-compare-side="b">對照頁</button>
      </div></div>
      <div class="workspace-comparison" data-side="a"><section></section><section></section></div>`);
    modal.classList.add("workspace-compare-dialog");
    const select = modal.querySelector("select");
    const pair = modal.querySelector(".workspace-comparison");
    const [left, right] = pair.children;
    function paint(section, slide) {
      const scan = course.figurePages?.has(slide.page);
      section.innerHTML = `<h3><span>p.${slide.page}</span> ${esc(slide.title)}</h3>
        ${scan ? `<img alt="原投影片第 ${slide.page} 頁" src="assets/${course.id}/slides/slide-${slide.page}.jpg">` : ""}
        ${summaries?.[slide.page]?.summary ? `<p class="workspace-compare-summary">${esc(summaries[slide.page].summary)}</p>` : ""}
        <a href="${lessonHref(slide.page)}">閱讀這一頁 →</a></section>`;
    }
    select.value = suggested;
    paint(left, current);
    const updateRight = () => paint(right, available.find(slide => slide.page === Number(select.value)));
    select.addEventListener("change", updateRight);
    updateRight();
    modal.addEventListener("click", event => {
      const side = event.target.closest("[data-compare-side]");
      if (side) {
        pair.dataset.side = side.dataset.compareSide;
        for (const button of modal.querySelectorAll("[data-compare-side]")) button.setAttribute("aria-pressed", String(button === side));
      }
      if (event.target.closest("a")) modal.close();
    });
  }

  function bind(lesson, course, slide, lessonHref, termHref, study) {
    if (!slide) return;
    const notes = lesson.querySelector(".lesson-notes");
    if (!notes) return;
    const nav = element("nav", "workspace-reader");
    nav.setAttribute("aria-label", "教材工具");
    nav.innerHTML = `<details class="study-disclosure workspace-reading-tools"><summary>閱讀工具</summary>
      <div class="study-disclosure-links"><button type="button" class="utility" data-work-compare>兩頁對照</button>
      <button type="button" class="utility" data-work-copy disabled>複製選取文字</button>
      <button type="button" class="utility" data-work-clip disabled>選字存便條</button></div></details>
      <span class="workspace-clip-status" role="status"></span>`;
    lesson.querySelector(".lesson-reading").before(nav);
    const sections = [...notes.querySelectorAll(".lesson-explanation > h3, .lesson-reading-check > h3, .lesson-exam-writing h3")];
    if (sections.length >= 2) {
      const contents = element("details", "workspace-toc");
      contents.innerHTML = `<summary>本頁目錄 <span>${sections.length} 段</span></summary><ol>${sections.map((heading, index) =>
        `<li><button type="button" class="text-button" data-work-jump="${index}">${esc(heading.textContent)}</button></li>`).join("")}</ol>`;
      nav.prepend(contents);
      const shortcuts = element("div", "workspace-shortcuts");
      shortcuts.innerHTML = sections.slice(0, 2).map((heading, index) =>
        `<button type="button" class="utility" data-work-quick-jump="${index}">${esc(heading.textContent)} <span aria-hidden="true">↓</span></button>`).join("");
      nav.append(shortcuts);
      const jumpButtons = [...nav.querySelectorAll("[data-work-jump], [data-work-quick-jump]")];
      const paintReadingPosition = () => {
        if (!notes.getClientRects().length) return;
        const marker = document.querySelector(".site-header").getBoundingClientRect().bottom + 80;
        let current = -1;
        for (const [index, heading] of sections.entries()) {
          if (heading.getBoundingClientRect().top <= marker) current = index;
        }
        jumpButtons.forEach(button => {
          if (Number(button.dataset.workJump ?? button.dataset.workQuickJump) === current) button.setAttribute("aria-current", "location");
          else button.removeAttribute("aria-current");
        });
        contents.style.setProperty("--toc-position", String((current + 1) / sections.length));
      };
      const observer = new IntersectionObserver(paintReadingPosition, {
        rootMargin: "-16% 0px -70% 0px"
      });
      // Observe the sections so long paragraphs also update the active interval.
      for (const heading of sections) observer.observe(heading.parentElement);
      contents.addEventListener("toggle", paintReadingPosition);
      const scrollPosition = () => {
        if (!lesson.isConnected) {
          stopTracking();
        } else paintReadingPosition();
      };
      const stopTracking = () => {
        observer.disconnect();
        window.removeEventListener("scroll", scrollPosition);
        window.removeEventListener("hashchange", stopTracking);
      };
      window.addEventListener("scroll", scrollPosition, { passive: true });
      window.addEventListener("hashchange", stopTracking, { once: true });
      const back = element("button", "utility workspace-toc-return");
      back.type = "button";
      back.textContent = "↑ 回到跳轉前";
      back.hidden = true;
      nav.append(back);
      let previous;
      nav.addEventListener("click", event => {
        const item = event.target.closest("[data-work-jump], [data-work-quick-jump]");
        if (!item) return;
        previous = { top: window.scrollY, control: item };
        back.hidden = false;
        const heading = sections[Number(item.dataset.workJump ?? item.dataset.workQuickJump)];
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        if (!notes.getClientRects().length) lesson.querySelector('[data-lesson-pane="notes"]')?.click();
        heading.scrollIntoView({ block: "start" });
      });
      back.addEventListener("click", () => {
        if (!previous) return;
        previous.control.focus({ preventScroll: true });
        window.scrollTo({ top: previous.top, behavior: "instant" });
        back.hidden = true;
      });
    }
    StudyNotebook.bind(lesson, course, slide, lessonHref);
    linkTerms(notes, slide.terms.map(key => [key, course.terms.get(key)]).filter(([, entry]) => entry), termHref, study?.terms);
    const booklet = element("a", "utility");
    booklet.href = "#studio/booklet/add-p:" + course.id + ":" + slide.page;
    booklet.textContent = "加入分享題本";
    nav.querySelector(".study-disclosure-links").append(booklet);
    const button = nav.querySelector("[data-work-clip]");
    const copy = nav.querySelector("[data-work-copy]");
    const floating = element("div", "workspace-floating-clip");
    const saveClip = element("button","btn");
    saveClip.type = "button";
    saveClip.textContent = "＋ 存成便條";
    floating.append(saveClip);
    floating.hidden = true;
    nav.append(floating);
    let staleSelection;
    floating.addEventListener("pointerdown", event => { if (event.pointerType === "mouse") event.preventDefault(); });
    saveClip.addEventListener("click", () => button.click());
    let selected, clipboardText;
    StudyCourseMotion.selection(floating,lesson,()=>selected?.quote);
    const selection = () => {
      if (!lesson.isConnected) { document.removeEventListener("selectionchange", selection); return; }
      const range = window.getSelection();
      const parent = node => (node?.nodeType === Node.TEXT_NODE ? node.parentElement : node)?.closest?.(".lesson-notes, .slide-text-layer");
      const surface = parent(range?.anchorNode);
      if (surface && surface === parent(range.focusNode) && lesson.contains(surface)) {
        clipboardText = range.toString().trim();
        const quote = clipboardText.slice(0, 1600);
        if (quote) {
          selected = { quote, source: `${course.label} · p.${slide.page} · ${surface === notes ? "逐頁詳解" : "原投影片"}`, href: lessonHref(slide.page),
            ...(surface === notes ? {} : StudyNotebook.captureRange(range, surface, course.id + "/" + slide.page)) };
          button.disabled = false;
          copy.disabled = false;
          floating.hidden = false;
          clearTimeout(staleSelection);
          return;
        }
      }
      if (!floating.hidden) {
        clearTimeout(staleSelection);
        staleSelection = setTimeout(() => {
          if (!floating.contains(document.activeElement)) floating.hidden = true;
        }, 800);
      }
    };
    document.addEventListener("selectionchange", selection);
    copy.addEventListener("click", async () => {
      const status = nav.querySelector(".workspace-clip-status");
      try {
        await navigator.clipboard.writeText(clipboardText);
        StudyInterface.copyConfirmed(copy);
        status.textContent = "已複製選取文字。";
      } catch {
        status.textContent = "可以使用瀏覽器的複製功能。";
      }
    });
    nav.querySelector("[data-work-compare]").addEventListener("click", () => compare(course, slide, lessonHref, study?.lessons));
    button.addEventListener("click", () => {
      if (!selected) return;
      const draft = selected;
      const modal = dialog("儲存小便條", `<p class="workspace-kicker">${esc(draft.source)}</p>
        <blockquote class="workspace-inset">${esc(draft.quote)}</blockquote>
        <form data-work-clip-form><label>我的想法（選填）<textarea class="field" maxlength="800" rows="4"></textarea></label>
        <div class="actions"><button class="btn" type="submit">儲存便條</button><a href="#studio/notes">查看我的筆記</a></div>
        <p role="status"></p></form>`);
      modal.addEventListener("click", event => { if (event.target.closest("a")) modal.close(); });
      modal.querySelector("[data-work-clip-form]").addEventListener("submit", event => {
        event.preventDefault();
        const id = StudyWorkspace.saveClip({ ...draft, note: modal.querySelector("textarea").value });
        if (!id) { modal.querySelector("[role=status]").textContent = "無法儲存，請檢查瀏覽器儲存空間。"; return; }
        selected = undefined;
        floating.hidden = true;
        window.getSelection()?.removeAllRanges();
        button.disabled = true;
        copy.disabled = true;
        nav.querySelector("[role=status]").textContent = "已存到我的筆記和複習清單。";
        modal.close();
      });
    });
  }

  return { bind };
})();
