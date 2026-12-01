"use strict";

const Chapter6TraceLabs = (() => {
  const {escape:esc} = StudySite;
  function compareParameters(root, initial) {
    const panel = document.createElement("details");
    panel.className = "workspace-panel workspace-grid";
    panel.innerHTML = '<summary>同一個 x 並排看傳值與傳參考</summary><div class="workspace-grid-case">' +
      ['傳值 · int x', '傳參考 · int& x'].map(label => '<section class="workspace-grid-card"><h4>' + label +
        '</h4><p data-parameter-value></p><p data-parameter-detail></p></section>').join("") +
      '</div><div class="workspace-actions"><button class="utility" data-parameter-step="-1" type="button">← 上一步</button>' +
      '<span role="status"></span><button class="btn secondary" data-parameter-step="1" type="button">下一步 →</button></div>';
    root.append(panel);
    const states = ["value", "reference"].map(kind => traceCalls(kind, initial));
    const lines = [9, 10, 12, 17];
    const snapshots = states.map(trace => lines.map(line => trace.find(step => step.line === line)));
    const cards = [...panel.querySelectorAll(".workspace-grid-card")];
    let index = 0;
    function paint(animate) {
      cards.forEach((card, side) => {
        const step = snapshots[side][index];
        const x = step.frames.find(frame => frame.name === "main").variables.find(variable => variable[0] === "x")[1];
        const f = step.frames.find(frame => frame.name === "f")?.variables.find(variable => variable[0] === "x");
        card.querySelector("[data-parameter-value]").textContent = "main.x = " + x + (f ? " · f.x = " + f[1] : "");
        card.querySelector("[data-parameter-detail]").textContent = step.detail;
        if (animate) StudyMotion.enter(card.querySelector("[data-parameter-value]"), 0);
      });
      panel.querySelector("[role=status]").textContent = (index + 1) + " / " + lines.length + " · " + snapshots[0][index].title;
      panel.querySelector('[data-parameter-step="-1"]').disabled = index === 0;
      panel.querySelector('[data-parameter-step="1"]').disabled = index === lines.length - 1;
    }
    panel.addEventListener("click", event => {
      const button = event.target.closest("[data-parameter-step]");
      if (!button) return;
      index += Number(button.dataset.parameterStep);
      paint(true);
    });
    paint(false);
  }

  const stackCases = [["value","f 使用 int x · 傳值"],["reference","f 使用 int& x · 傳參考"]];
  const sourceLines = (kind,initial=4) => [
    "#include <iostream>",
    "int g(int x) {",
    "    {",
    "        int x = 9;",
    "        ++x;",
    "    }",
    "    return x * 2;",
    "}",
    "int f(int"+(kind==="reference" ? "&" : "")+" x) {",
    "    ++x;",
    "    int value = g(x);",
    "    return value + x;",
    "}",
    "int main() {",
    "    int x = "+initial+";",
    "    int answer = f(x);",
    "    std::cout << x << ' ' << answer;",
    "}"
  ];

  const listingMarkup=(source,style)=>source.map((line,index)=>
    `<div class="c6-stack-line"><span aria-hidden="true">${index+1}</span><code>${style(line)}</code></div>`).join("");

  function traceCalls(kind,initial=4) {
    const frames = [];
    const states = [];
    const reference = kind==="reference";
    function step(line,title,detail,{handoff,quiz}={}) {
      states.push({line,title,detail,handoff,quiz,frames:frames.map(frame=>({
        ...frame,variables:frame.variables.map(variable=>[...variable])
      }))});
    }
    const main = {name:"main",returnLine:0,variables:[]};
    frames.push(main);
    step(14,"進入 main","main 的框架先進入堆疊。暫時還沒有區域變數。");
    let mainX = initial;
    main.variables.push(["x",mainX,"區域變數"]);
    step(15,"建立 main 的 x","main 的 x 初始值是 "+initial+"。");
    step(16,"準備呼叫 f","先讀 main 的 x，呼叫式會等待 f 的回傳值。");
    let fValue = mainX;
    const param = () => ["x",reference ? mainX : fValue,reference ? "main.x 的別名" : "參數副本"];
    const f = {name:"f",returnLine:16,variables:[param()]};
    frames.push(f);
    step(9,"推入 f 的框架",reference ? "f 的 x 是 main.x 的別名。這兩個名稱指向同一份資料。" :
      "f 的 x 複製了 main.x 的值。兩個框架各有自己的 x。",{quiz:[
      "下一行 ++x 執行後，main.x 會是多少？",[String(initial),String(initial+1)],Number(reference),
      reference ? "f 經由別名寫到 main.x。" : "f 的 x 是副本，main.x 維持 "+initial+"。"
    ]});
    if (reference) main.variables[0][1] = ++mainX;
    else fValue++;
    f.variables = [param()];
    step(10,"執行 f 裡的 ++x",reference ? "f.x 和 main.x 都顯示 "+mainX+"，代表同一份資料。":"f.x 變成 "+fValue+"。main.x 留在 "+mainX+"。");
    step(11,"準備呼叫 g","f 的第 11 行等著接 g 的答案。");
    const g = {name:"g",returnLine:11,variables:[["x",param()[1],"參數副本"]]};
    frames.push(g);
    step(2,"推入 g 的框架","g 接收一個整數副本。此刻 g 位於堆疊頂端。");
    let inner = 9;
    g.variables.push(["x",inner,"內層區塊","active"]);
    step(4,"內層 x 遮蔽參數","第 4 行建立新的 x。留在同一區塊的 ++x 會先找到這份變數。",{quiz:[
      "下一行 ++x 會改到哪個 x？",["g 的參數 x","g 內層區塊的 x","f 的參數 x"],1,
      "目前位置在內層區塊。這個 x 最靠近使用它的地方。"
    ]});
    g.variables[1][1] = ++inner;
    step(5,"只修改內層 x","內層 x 變成 "+inner+"。g 的參數 x 仍是 "+g.variables[0][1]+"。");
    g.variables.pop();
    step(6,"離開內層區塊","區塊的 x 離開作用域。後續的 x 會解析成 g 的參數。");
    const gResult = g.variables[0][1] * 2;
    step(7,"計算 g 的回傳值","g 的第 7 行讀到參數 x = "+g.variables[0][1]+"，算出 "+gResult+"。",{quiz:[
      "g 回傳後，哪一行接到這個值？",["g 的第 6 行","f 的第 11 行","main 的第 17 行"],1,
      "目前等待 g 的是 f 的第 11 行。main 還在等 f。"
    ]});
    frames.pop();
    f.variables.push(["value",gResult,"g 的回傳值"]);
    step(11,"回到 f 的呼叫處","g 的框架已退出。f 的第 11 行收到 "+gResult+"，完成 value 的初始化。",{handoff:["g","f",gResult,11]});
    const fResult = gResult+param()[1];
    step(12,"計算 f 的回傳值","f 的 value 加自己的 x，得到 "+fResult+"。");
    frames.pop();
    main.variables.push(["answer",fResult,"f 的回傳值"]);
    step(16,"回到 main 的呼叫處","f 的框架已退出。main 在第 16 行把回傳值存進 answer。",{handoff:["f","main",fResult,16]});
    step(17,"輸出結果","輸出 "+mainX+" "+fResult+"。兩個情境的 answer 相同，main.x 取決於 f 的參數寫法。");
    frames.pop();
    step(18,"main 結束","所有框架都已退出。本次輸出為 "+mainX+" "+fResult+"。");
    return states;
  }

  function astFromCst(node) {
    const {children,start,end,value} = node;
    if (!children.length) return {value,start,end,children:[]};
    if (children.length===1) return astFromCst(children[0]);
    const operator = astFromCst(children[1]);
    return {value:operator.value,start,end,operator:operator.start,children:[astFromCst(children[0]),astFromCst(children[2])]};
  }

  function indexNodes(root) {
    const nodes = [];
    function visit(node) {
      nodes.push(node);
      node.children.forEach(visit);
    }
    visit(root);
    return nodes;
  }

  function create({button,useCases,styledCode,treeMarkup}) {
    const heading = (activity,label,options) => `<div class="c6-top">
      <div><span class="c6-eyebrow">${esc(activity.category)}</span><h3>${esc(activity.title)}</h3></div>
      <label class="c6-select">${label}<select>${useCases(options)}</select></label></div>`;
    const callStack = {
      render(activity,{fixed}={}) {
        return `<div class="c6-lab c6-trace-lab" data-c6-stack>
          ${fixed ? `<div class="c6-top"><div><h3>${esc(activity.title)}</h3><p class="c6-fixed-stack-kind">${esc(stackCases.find(([id])=>id===fixed)[1])}</p></div></div>` : heading(activity,"參數寫法",stackCases)}
          <div class="c6-challenge-body">
            <div class="c6-stack-meta"><div class="c6-stack-event" data-c6-stack-event></div>${button("重跑","stack-reset")}</div>
            <div class="c6-stack-layout">
              <div><h4>程式碼</h4><div class="c6-stack-listing" data-c6-stack-code tabindex="0" aria-label="含行號的 C++ 程式碼"></div></div>
              <div><h4>呼叫堆疊</h4><div data-c6-stack-frames></div></div>
            </div>
            <nav class="c6-stack-controls study-stepper" aria-label="實驗步驟">${button("← 上一步","stack-back")}
              <span data-c6-stack-position role="status"></span>${button("下一步 →","stack-next","c6-primary")}</nav>
            <div data-c6-stack-quiz></div>
          </div></div>`;
      },
      bind(element,{initial=4,opening=0,fixed}={}) {
        const lab = element.querySelector("[data-c6-stack]");
        const select = lab.querySelector("select");
        const position = lab.querySelector("[data-c6-stack-position]");
        const eventView = lab.querySelector("[data-c6-stack-event]");
        const frameView = lab.querySelector("[data-c6-stack-frames]");
        const listing = lab.querySelector("[data-c6-stack-code]");
        const prediction = lab.querySelector("[data-c6-stack-quiz]");
        const back = lab.querySelector('[data-c6-action="stack-back"]');
        const next = lab.querySelector('[data-c6-action="stack-next"]');
        const selections = new Map();
        let states, index, replayFrame;
        const source = element.studyStep;
        const updateStep = source && !fixed && StudyWorkspace.stepTools(lab, source, () => {
          if (!index) return;
          const current = index;
          cancelAnimationFrame(replayFrame);
          index = current - 1;
          paint();
          index = current;
          replayFrame = requestAnimationFrame(() => { if (index === current) paint(current - 1); });
        });
        function paint(previous) {
          const state = states[index];
          StudyMotion.clearTransfers(lab);
          const motion=previous!==undefined && !StudyPreferences.motionReduced();
          const backward=previous>index;
          const from=motion ? states[previous] : undefined;
          const earlierLine=from && listing.children[from.line-1].getBoundingClientRect();
          const snapshot=new Map();
          lab.querySelectorAll("[data-stack-ghost]").forEach(ghost=>{StudyMotion.cancel(ghost);ghost.remove();});
          if (motion) for (const frame of frameView.querySelectorAll("[data-stack-frame]")) {
            StudyMotion.cancel(frame);
            snapshot.set(frame.dataset.stackFrame,{frame,rect:frame.getBoundingClientRect()});
          }
          position.textContent = (index+1)+" / "+states.length+" · 第 "+state.line+" 行";
          eventView.innerHTML = `<h4>${esc(state.title)}</h4><p>${esc(state.detail)}</p>
            ${state.handoff ? `<p class="c6-stack-return" data-c6-return><code>${state.handoff[0]}</code><span>→ 回傳 ${state.handoff[2]} →</span><code>${state.handoff[1]} · 第 ${state.handoff[3]} 行</code></p>` : ""}`;
          const frames = [...state.frames].reverse();
          frameView.innerHTML = frames.length ? `<ol class="c6-stack-frames">${frames.map((frame,position)=>
            `<li class="c6-stack-frame" data-stack-frame="${frame.name}">
              <div><strong><code>${frame.name}</code></strong><span>${position===0 ? "執行中 · 堆疊頂端" : "等待回傳"}</span></div>
              ${frame.returnLine ? `<p>回到第 ${frame.returnLine} 行</p>` : ""}
              <dl>${frame.variables.map(([name,value,note,active])=>
                `<div${active ? ' data-shadow' : ""}><dt><code>${name}</code> · ${note}</dt><dd><code>${value}</code></dd></div>`).join("")}</dl>
            </li>`).join("")}</ol>` : '<p class="c6-explanation">呼叫堆疊已清空。</p>';
          listing.querySelector('[aria-current="step"]')?.removeAttribute("aria-current");
          const line = listing.children[state.line-1];
          line.setAttribute("aria-current","step");
          listing.scrollTop = line.offsetTop - listing.clientHeight/2 + line.offsetHeight/2;
          if (motion) {
            const rows=[...frameView.querySelectorAll("[data-stack-frame]")];
            for (const frame of rows) {
              const old=snapshot.get(frame.dataset.stackFrame);
              if (old) {
                const offset=old.rect.top-frame.getBoundingClientRect().top;
                if (Math.abs(offset)>1) StudyMotion.run(frame,[{transform:"translateY("+offset+"px)"},{transform:"none"}]);
              } else {
                frame.dataset.stackEntering="";
                StudyMotion.enter(frame,-13);
              }
            }
            const departing=[...snapshot].find(([name])=>!state.frames.some(frame=>frame.name===name));
            if (departing && typeof lab.animate==="function") {
              const [name,{frame,rect}]=departing;
              const area=lab.getBoundingClientRect();
              const ghost=frame.cloneNode(true);
              ghost.removeAttribute("data-stack-frame");
              ghost.dataset.stackGhost=name;
              ghost.setAttribute("aria-hidden","true");
              Object.assign(ghost.style,{
                left:(rect.left-area.left)+"px",top:(rect.top-area.top)+"px",width:rect.width+"px"
              });
              lab.append(ghost);
              const slide=StudyMotion.run(ghost,[{opacity:.75,transform:"none"},{opacity:0,transform:"translateY(-21px) scale(.97)"}],240);
              if (slide) slide.finished.then(()=>ghost.remove(),()=>ghost.remove());
              else ghost.remove();
            }
            const handoff=backward ? from.handoff : state.handoff;
            if (handoff) {
              const [sender,,value]=handoff;
              const source=backward ? earlierLine : snapshot.get(sender)?.rect;
              const target=backward ? rows.find(row=>row.dataset.stackFrame===sender)?.getBoundingClientRect() : line.getBoundingClientRect();
              StudyMotion.transfer(lab,String(value),source,target,{reverse:backward,trace:true});
            }
          }
          if (state.quiz) {
            const [question,choices,correct,reason] = state.quiz;
            const chosen = selections.get(index);
            prediction.innerHTML = `<fieldset class="c6-challenge-block"><legend>${esc(question)}</legend>
              <div class="c6-choice-list">${choices.map((choice,i)=>`<button type="button" data-c6-stack-choice="${i}" aria-pressed="${i===chosen}">${esc(choice)}</button>`).join("")}</div>
              <p class="c6-stack-guess-result" role="status">${chosen===undefined ? "" :
                esc(chosen===correct ? "答對了。"+reason : "再試一次。看看框架的參數或回傳位置。")}</p></fieldset>`;
          } else prediction.replaceChildren();
          back.disabled = index===0;
          next.disabled = index===states.length-1;
          updateStep?.(index, [select.selectedIndex], previous !== undefined);
        }
        function reset(start=0) {
          cancelAnimationFrame(replayFrame);
          selections.clear();
          const kind=fixed ?? select.value;
          states = traceCalls(kind,initial);
          index = Math.max(0, Math.min(start, states.length - 1));
          listing.innerHTML = listingMarkup(sourceLines(kind,initial),styledCode);
          paint();
        }
        select?.addEventListener("change",()=>reset());
        lab.addEventListener("click",event=>{
          const control = event.target.closest("button");
          if (!control || !lab.contains(control)) return;
          const {c6Action,c6StackChoice} = control.dataset;
          if (c6StackChoice!==undefined) {
            selections.set(index,Number(c6StackChoice));
            paint();
            prediction.querySelector(`[data-c6-stack-choice="${c6StackChoice}"]`).focus({preventScroll:true});
          } else if (c6Action==="stack-reset") reset();
          else if (c6Action==="stack-back" || c6Action==="stack-next") {
            cancelAnimationFrame(replayFrame);
            const previous=index;
            index += c6Action==="stack-back" ? -1 : 1;
            paint(previous);
            if (control.disabled) (c6Action==="stack-back" ? next : back).focus({preventScroll:true});
          }
        });
        if (source && !fixed) compareParameters(lab, initial);
        const profile = source?.profiles?.[0];
        if (select && Number.isInteger(profile) && profile >= 0 && profile < select.options.length) select.selectedIndex = profile;
        reset(source?.index ?? opening);
      }
    };

    const outputCases = [
      ["value","傳值 · 初值 6",6,"value"],
      ["reference","傳參考 · 初值 2",2,"reference"],
      ["negative","帶負數的傳參考", -4,"reference"]
    ];
    const handOutput = {
      render(activity) {
        return `<div class="c6-lab c6-hand" data-c6-hand>
          ${heading(activity,"題目",outputCases)}
          <div class="c6-challenge-body">
            <p class="ce-task">先手算程式輸出和兩個中途的值。交卷後可以從第一個錯誤回去核對堆疊。</p>
            <div class="c6-stack-listing" data-c6-hand-code tabindex="0" aria-label="含行號的題目程式碼"></div>
            <form data-c6-hand-form class="c6-challenge-block">
              <div class="c6-hand-inputs">
                <label>第 6 行結束後，g 的參數 x<input name="g" class="c6-repair-input" required maxlength="14"></label>
                <label>第 11 行完成後，f 的 value<input name="value" class="c6-repair-input" required maxlength="14"></label>
                <label>第 17 行的完整輸出<input name="output" class="c6-repair-input" required maxlength="30" placeholder="兩個整數，用空格隔開"></label>
              </div>
              <div class="c6-challenge-actions"><button type="submit" class="c6-control c6-primary">核對我的作答</button></div>
            </form>
            <div data-c6-hand-report role="status"></div>
            <div data-c6-hand-trace hidden></div>
          </div></div>`;
      },
      bind(element) {
        const lab=element.querySelector("[data-c6-hand]");
        const form=lab.querySelector("form");
        const select=lab.querySelector("select");
        const report=lab.querySelector("[data-c6-hand-report]");
        const trace=lab.querySelector("[data-c6-hand-trace]");
        let opening;
        const getCase=()=>outputCases.find(([id])=>id===select.value);
        function clearReview() {
          opening=undefined;
          report.replaceChildren();
          trace.hidden=true;
          trace.replaceChildren();
        }
        function reset() {
          const [,,initial,kind]=getCase();
          form.reset();
          clearReview();
          lab.querySelector("[data-c6-hand-code]").innerHTML = listingMarkup(sourceLines(kind,initial),styledCode);
        }
        select.addEventListener("change",reset);
        form.addEventListener("input",clearReview);
        form.addEventListener("submit",event=>{
          event.preventDefault();
          const [,,initial,kind]=getCase();
          const states=traceCalls(kind,initial);
          const rowAt=line=>states.findIndex(state=>state.line===line &&
            (line!==11 || state.handoff));
          const end=states.at(-2).frames[0].variables;
          const sections=[
            ["g",rowAt(6),states[rowAt(6)].frames.at(-1).variables[0][1],"g 的參數 x"],
            ["value",rowAt(11),states[rowAt(11)].handoff[2],"f 的 value"],
            ["output",rowAt(17),end.map(([,value])=>value).join(" "),"完整輸出"]
          ];
          const answerPattern=/^[+-]?\d+$/;
          const responses=sections.map(([field])=>form.elements[field].value.trim().split(/\s+/));
          if (responses.some((parts,index)=>parts.length!==(index===2 ? 2 : 1) ||
            parts.some(part=>!answerPattern.test(part) || !Number.isSafeInteger(Number(part))))) {
            report.innerHTML='<p class="c6-challenge-feedback" data-feedback="retry">請填整數。最後一格要填兩個以空格分開的整數。</p>';
            return;
          }
          const first=sections.findIndex((row,i)=>responses[i].map(Number).join(" ")!==String(row[2]));
          opening=first<0 ? 0 : sections[first][1];
          const detail=first<0 ? "三處都答對了。第 17 行會輸出 "+sections[2][2]+"。" :
            "先重看第 "+states[opening].line+" 行。"+sections[first][3]+"應為 "+sections[first][2]+"。"+states[opening].detail;
          trace.hidden=true;
          trace.replaceChildren();
          report.innerHTML=`<p class="c6-challenge-feedback" data-feedback="${first<0 ? "pass" : "retry"}">${esc(detail)}</p>
            <div class="c6-challenge-actions">${button(first<0 ? "看完整堆疊" : "從這一步看堆疊","hand-trace",true)}</div>`;
        });
        report.addEventListener("click",event=>{
          if (!event.target.closest('[data-c6-action="hand-trace"]') || opening===undefined) return;
          const [,,initial,kind]=getCase();
          trace.innerHTML=callStack.render({title:"呼叫堆疊核對",category:"CALL STACK"},{fixed:kind});
          trace.hidden=false;
          callStack.bind(trace,{initial,opening,fixed:kind});
          const title=trace.querySelector("h3");
          title.tabIndex=-1;
          title.focus({preventScroll:true});
          trace.scrollIntoView({block:"center"});
        });
        reset();
      }
    };

    const compare = {
      render(activity) {
        return `<div class="c6-lab c6-trace-lab" data-c6-tree-compare>
          ${heading(activity,"運算式",Chapter6Challenges.expressions)}
          <div class="c6-challenge-body">
            <div class="c6-target-tokens" data-c6-comparison-tokens aria-label="原始算式"></div>
            <p class="c6-explanation" data-c6-comparison-status aria-live="polite"></p>
            <div class="c6-comparison-layout">
              <section><h4>剖析樹 <span>CST</span></h4><p>顯示每條文法規則如何展開。</p><div data-c6-tree-side="cst"></div></section>
              <section><h4>抽象語法樹 <span>AST</span></h4><p>保留運算和運算元的層級。</p><div data-c6-tree-side="ast"></div></section>
            </div>
            <p class="c6-explanation">2025 年原題要求畫剖析樹。交卷時把 Expression、Term、Factor、OP1 和 OP2 都寫出來。</p>
          </div></div>`;
      },
      bind(element) {
        const lab = element.querySelector("[data-c6-tree-compare]");
        const select = lab.querySelector("select");
        const report = lab.querySelector("[data-c6-comparison-status]");
        const tokenView = lab.querySelector("[data-c6-comparison-tokens]");
        const sides = Object.fromEntries([...lab.querySelectorAll("[data-c6-tree-side]")].map(side=>[side.dataset.c6TreeSide,side]));
        let tokens, nodes, pairs;
        function paint(side,index) {
          const selected = nodes[side][index];
          const target = side==="ast" ? selected : pairs[index];
          for (const [key,view] of Object.entries(sides)) {
            let first;
            view.querySelectorAll("[data-c6-compare-node]").forEach((button,position)=>{
              const active = key===side && position===index;
              const related = key==="ast" ? nodes.ast[position]===target : pairs[position]===target;
              button.setAttribute("aria-pressed",String(active));
              button.toggleAttribute("data-related",related && !active);
              if (related) first ??= button;
            });
            const scroll = view.querySelector(".c6-tree-wrap");
            if (first && key!==side) {
              const bounds = first.getBoundingClientRect(), frame = scroll.getBoundingClientRect();
              if (bounds.left<frame.left || bounds.right>frame.right) scroll.scrollLeft += bounds.left+bounds.width/2-frame.left-frame.width/2;
              if (bounds.top<frame.top || bounds.bottom>frame.bottom) scroll.scrollTop += bounds.top+bounds.height/2-frame.top-frame.height/2;
            }
          }
          tokenView.querySelectorAll("code").forEach((token,index)=>token.toggleAttribute("data-current",index>=selected.start && index<selected.end));
          const span = tokens.slice(selected.start,selected.end).join(" ");
          const wrapper = side==="cst" && /^[A-Z]/.test(selected.value);
          if (wrapper) {
            report.textContent = selected.value+" 涵蓋「"+span+"」。AST 省去這個文法層，保留對應的 "+target.value+" 節點。";
          } else if (side==="ast" && target.children.length) {
            report.textContent = "AST 的 "+target.value+" 節點代表「"+span+"」，運算子和左右子樹的順序都保留下來。";
          } else {
            report.textContent = "所選符號是「"+span+"」。兩棵樹都能定位到它，剖析樹額外保留展開用的文法層。";
          }
        }
        function reset() {
          tokens = Chapter6Challenges.expressions.find(([id])=>id===select.value)[2].split(" ");
          const cst = Chapter6Challenges.parseDerivation(tokens);
          const ast = astFromCst(cst);
          nodes = {cst:indexNodes(cst),ast:indexNodes(ast)};
          pairs = nodes.cst.map(node=>nodes.ast.find(candidate=>candidate.start===node.start && candidate.end===node.end ||
            node.end===node.start+1 && candidate.operator===node.start));
          tokenView.innerHTML = tokens.map(token=>`<code>${esc(token)}</code>`).join("");
          for (const [key,view] of Object.entries(sides)) {
            const identity = new Map(nodes[key].map((node,index)=>[node,index]));
            view.innerHTML = treeMarkup(nodes[key][0],null,node=>
              `<button type="button" data-c6-compare-node="${identity.get(node)}" class="c6-node ${node.children.length ? "c6-branch" : ""}" aria-label="${esc(node.value+"，"+tokens.slice(node.start,node.end).join(" "))}" aria-pressed="false">${esc(node.value)}</button>`);
          }
          paint("cst",0);
        }
        select.addEventListener("change",reset);
        lab.addEventListener("click",event=>{
          const control = event.target.closest("[data-c6-compare-node]");
          if (!control || !lab.contains(control)) return;
          const side = control.closest("[data-c6-tree-side]").dataset.c6TreeSide;
          paint(side,Number(control.dataset.c6CompareNode));
        });
        reset();
      }
    };
    return {callStack,compare,handOutput};
  }
  return {create,traceCalls};
})();
