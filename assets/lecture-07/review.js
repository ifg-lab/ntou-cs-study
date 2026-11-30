"use strict";

const StudyQuickReview = (() => {
  const {escape:esc} = StudySite;
  const algorithmTopics = [
    {title:"二元搜尋",minutes:4,ids:[20,22],skills:["判斷搜尋條件","追蹤中點比較"],activity:"binary-counterexample",action:"回二元搜尋反例",
      task:"先確認排序條件，再依題目指定的中點取法，逐輪列出新的候選範圍。"},
    {title:"排序與複雜度",minutes:4,ids:[17,41],skills:["追蹤元素右移","判斷最壞情況"],activity:"insertion-sort",action:"回插入排序實驗",
      task:"追蹤 key 插入之前有哪些項目右移。再判斷哪種輸入移動最多。"},
    {title:"BFS／DFS",minutes:3,ids:[47,48],skills:["追蹤 BFS 分層","追蹤 DFS 分支"],activity:"grid-traversal",action:"回 BFS／DFS 實驗",
      task:"每題都從 A 開始。注意加入下一層的時機，以及 DFS 先沿一個分支走到底的順序。"},
    {title:"最小生成樹",minutes:4,ids:[27,28],skills:["計算最小總權重","判斷哪條邊會成環"],activity:"mst",action:"回最小生成樹實驗",
      task:"依權重考慮每條邊，遇到會形成環的邊就跳過。"}
  ];
  const languageTopics = [
    {title:"編譯除錯",minutes:4,ids:[24,31],activity:"debug-challenge",action:"回編譯除錯挑戰",
      task:"先判斷 token 有沒有組成合法的式子，再查名稱是否有宣告。"},
    {title:"語法樹",minutes:4,ids:[27,25],activity:"tree-compare",action:"回剖析樹與 AST 對照",
      task:"先找最外層運算，再區分哪一棵樹要保留語法細節。"},
    {title:"陣列位移",minutes:3,ids:[4,5],activity:"array-layout",action:"回陣列位移實驗",
      task:"用欄數算每一列的長度。試著把二維索引與線性位移往返換算。"},
    {title:"參數傳遞",minutes:4,ids:[11,12],activity:"call-stack",action:"回函式呼叫堆疊",
      task:"想一想形參改值後，呼叫端會看到什麼。"}
  ];
  const render = course => `<section class="c6-lab c6-sprint" aria-labelledby="c6-sprint-title">
    <div class="c6-top"><div><span class="c6-eyebrow">${esc(course.label)}</span><h1 id="c6-sprint-title">考前 15 分鐘</h1></div>
      <a class="c6-control c6-review-back" href="${StudySite.courseLink(course.id,"overview")}">回課程總覽</a></div>
    <div class="c6-challenge-body">
      <p class="c6-sprint-intro">四站共八題。按建議時間練習，最後按觀念回練。已核對的答案會存到這台裝置。</p>
      <nav aria-label="複習站點" class="c6-sprint-tabs"></nav>
      <div data-c6-sprint-view></div>
    </div></section>`;
  function bind(container,course,activityUrl) {
    const algorithm = course.id==="lecture-06";
    const topics = algorithm ? algorithmTopics : languageTopics;
    const resultIndex = topics.length;
    const storageKey = algorithm ? "ntou-c5-quick-review-v1" : "ntou-c6-quick-review-v1";
    const lab = container.querySelector(".c6-sprint");
    const tabs = lab.querySelector(".c6-sprint-tabs");
    const view = lab.querySelector("[data-c6-sprint-view]");
    const questions = new Map(course.practice.map(item=>[item.id,item]));
    const stations = topics.map(topic=>({...topic,items:topic.ids.map(id=>questions.get("practice-"+id))}));
    const fresh = () => ({active:0,answers:{}});
    let round = fresh();
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (Number.isInteger(saved?.active) && saved.active>=0 && saved.active<=resultIndex) round.active = saved.active;
      for (const {items} of stations) for (const item of items) {
        const answer = saved?.answers?.[item.id];
        if (Number.isInteger(answer) && item.options[answer]) round.answers[item.id] = answer;
      }
    } catch {}
    function save() {
      try {localStorage.setItem(storageKey,JSON.stringify(round));} catch {}
    }
    const status = station => {
      const answered = station.items.filter(item=>Object.hasOwn(round.answers,item.id));
      const total = station.items.length;
      const correct = answered.filter(item=>item.options[round.answers[item.id]].correct).length;
      return {answered:answered.length,correct,total};
    };
    const link = station => `<a class="c6-control c6-practice-link" href="${activityUrl(station.activity)}">${esc(station.action)} →</a>`;
    function stationMarkup(station) {
      const state = status(station);
      const allAnswered = state.answered===state.total;
      return `<section class="c6-sprint-station" aria-labelledby="c6-station-heading">
        <h2 id="c6-station-heading" tabindex="-1">${esc(station.title)}</h2>
        <p>${esc(station.task)}</p>
        <form data-c6-sprint-form>${station.items.map((item,index)=>{
          const chosen = round.answers[item.id];
          const answer = item.options[chosen];
          const correct = item.options.find(option=>option.correct);
          return `<fieldset class="c6-challenge-block">
            <legend lang="en">${index+1}. ${esc(item.prompt)}</legend>
            <div class="c6-sprint-options">${item.options.map((option,choice)=>
              `<label><input type="radio" name="${item.id}" value="${choice}"${choice===chosen ? " checked" : ""} required>
              <span lang="en">${esc(option.label)}</span></label>`).join("")}</div>
            ${answer ? `<p class="c6-challenge-feedback" data-feedback="${answer.correct ? "pass" : "retry"}">${answer.correct
              ? "答對了。"+esc(answer.explanation) : "正解是 "+esc(correct.label)+"。"+esc(correct.explanation)}</p>` : ""}
          </fieldset>`;
        }).join("")}
        <div class="c6-challenge-actions">
          <button type="submit" class="c6-control c6-primary">核對本關</button>
          ${allAnswered ? `<button type="button" class="c6-control" data-c6-station="${round.active+1}">${round.active===resultIndex-1 ? "看回練結果" : "下一站 →"}</button>` : ""}
          ${link(station)}
        </div>
        <p data-c6-sprint-edit role="status"></p>
      </form></section>`;
    }
    function summary() {
      const mastered = stations.filter(station=>{
        const state = status(station);
        return state.correct===state.total;
      }).length;
      return `<section class="c6-sprint-station" aria-labelledby="c6-station-heading">
        <h2 id="c6-station-heading" tabindex="-1">這一輪的回練結果</h2>
        <p>已掌握 ${mastered} / ${stations.length} 站。每一站兩題都答對才列為已掌握。</p>
        <div class="c6-sprint-results">${stations.map((station,index)=>{
          const {answered,correct,total} = status(station);
          const passed = correct===total;
          const focus = station.skills?.filter((_,q)=>!station.items[q].options[round.answers[station.items[q].id]]?.correct);
          return `<article class="c6-challenge-block" data-sprint-result="${passed ? "mastered" : "review"}">
            <h3>${esc(station.title)}</h3><p><strong>${passed ? "已掌握" : "需要重練"}</strong> · ${correct} / ${total} 題答對${answered<total ? " · "+(total-answered)+" 題未答" : ""}</p>
            ${focus?.length ? `<p>回練重點 · ${esc(focus.join("、"))}</p>` : ""}
            <div class="c6-challenge-actions">${link(station)}<button type="button" class="c6-control" data-c6-station="${index}">回這一站</button></div>
          </article>`;
        }).join("")}</div>
        <details class="c6-grammar-reference"><summary>再做一輪</summary>
          <p>重新開始會清除這一輪的答案。</p><button type="button" data-c6-sprint-reset class="c6-control">清除本輪並重新開始</button>
        </details></section>`;
    }
    function paint(announce = false) {
      tabs.innerHTML = [...stations.map((station,index)=>{
        const {answered,total} = status(station);
        return `<button type="button" class="c6-control" data-c6-station="${index}" aria-current="${round.active===index ? "step" : "false"}">
          <strong>${index+1}. ${esc(station.title)}</strong><small>${station.minutes} 分鐘 · ${answered}/${total} 題</small></button>`;
      }),`<button type="button" class="c6-control" data-c6-station="${resultIndex}" aria-current="${round.active===resultIndex ? "step" : "false"}"><strong>回練結果</strong></button>`].join("");
      view.innerHTML = round.active===resultIndex ? summary() : stationMarkup(stations[round.active]);
      if (announce) view.querySelector("h2")?.focus({preventScroll:true});
    }
    lab.addEventListener("change",event=>{
      if (event.target.matches('[data-c6-sprint-form] input[type="radio"]')) {
        const fieldset = event.target.closest("fieldset");
        fieldset.querySelector(".c6-challenge-feedback")?.remove();
        const next = view.querySelector("[data-c6-sprint-form] [data-c6-station]");
        if (next) {
          next.disabled = true;
          view.querySelector("[data-c6-sprint-edit]").textContent = "答案已修改，請再核對一次。";
        }
      }
    });
    lab.addEventListener("submit",event=>{
      if (!event.target.matches("[data-c6-sprint-form]")) return;
      event.preventDefault();
      const answers = new FormData(event.target);
      for (const item of stations[round.active].items) {
        const raw = answers.get(item.id);
        if (raw!==null && item.options[Number(raw)]) round.answers[item.id] = Number(raw);
      }
      save();
      paint();
      view.querySelector("[data-feedback]")?.setAttribute("tabindex","-1");
      view.querySelector("[data-feedback]")?.focus({preventScroll:true});
    });
    lab.addEventListener("click",event=>{
      const control = event.target.closest("button");
      if (!control) return;
      if (control.hasAttribute("data-c6-sprint-reset")) round = fresh();
      else if (control.hasAttribute("data-c6-station")) round.active = Number(control.dataset.c6Station);
      else return;
      save();
      paint(true);
    });
    paint();
  }
  return {render,bind};
})();
