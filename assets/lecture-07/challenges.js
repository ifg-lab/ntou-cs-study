"use strict";

const Chapter6Challenges = (() => {
  const {escape:esc} = StudySite;
  const phases = [[1,"詞彙分析"],[2,"語法分析"],[3,"語意分析"],[7,"執行期"]];
  const phaseName = id => phases.find(([stage])=>stage===id)?.[1];
  const scenarios = [
    {id:"lexer", source:"x = y @ 3;", fix:"x = y * 3;",
      task:"把 y 乘以 3，將結果存進 x。",
      diagnosis:"仔細看兩個值之間的符號。教學語言認得四則運算。",
      repair:"以乘號 * 表示乘法。兩組測試都會換掉 y 的值。",
      checks:[{y:4,d:1,expected:12},{y:8,d:1,expected:24}]},
    {id:"parser", source:"x = (y + 2 * 3;", fix:"x = (y + 2) * 3;",
      task:"先把 y 加上 2，再把整個結果乘以 3，存進 x。",
      diagnosis:"每個符號看起來都認得。從左括號開始找，想想它在哪裡結束。",
      repair:"右括號要讓 y + 2 成為同一組。這組的結果才交給乘法。",
      checks:[{y:4,d:1,expected:18},{y:7,d:1,expected:27}]},
    {id:"symbols", source:"x = count + 5;", fix:"x = y + 5;",
      task:"把 y 加上 5，將結果存進 x。",
      diagnosis:"名稱本身拼得像一個識別字。核對目前宣告的名稱 x、y 和 d。",
      repair:"輸入存放在 y。將右式讀取的名稱對回這個輸入欄位。",
      checks:[{y:4,d:1,expected:9},{y:-2,d:1,expected:3}]},
    {id:"runtime", source:"x = y / d;", fix:"x = y / (d + 1);",
      task:"把 y 除以 d 加 1 的結果，取整數商後存進 x。d 的測試值皆大於或等於 0。",
      diagnosis:"所有名稱都已宣告。試著把第一組測試中的 d 代進右式。",
      repair:"每組測試的分母要用 d + 1。用括號讓加法先完成。",
      checks:[{y:8,d:0,expected:8},{y:15,d:4,expected:3}]}
  ];

  const grammar = {
    Expression:[["Term"],["Term","OP1","Expression"]],
    Term:[["Factor"],["Factor","OP2","Term"]],
    Factor:[["x"],["y"],["z"]],
    OP1:[["+"],["-"]],
    OP2:[["*"],["/"]]
  };
  const expressions = [
    ["exam","2025 第三次小考 · 第 9 題","x * y + x * z"],
    ["slide","講義 p.64 · 混合優先順序","x + y * z"],
    ["recursive","延伸題 · 同級運算與遞迴","x - y - z"]
  ];
  const ruleText = (symbol,rule) => symbol+" → "+rule.join(" ");

  function parseDerivation(tokens, start = "Expression") {
    const results = new Map();
    function find(symbol,start,end) {
      const key = symbol+"/"+start+"/"+end;
      if (results.has(key)) return results.get(key);
      const match = children => ({value:symbol,start,end,children});
      const rules = grammar[symbol];
      let found;
      if (!rules) {
        if (end===start+1 && tokens[start]===symbol) found = match([]);
      } else {
        for (const rule of rules) {
          if (rule.length===1) {
            const child = find(rule[0],start,end);
            if (child) { found = match([child]); break; }
          } else {
            for (let op=start+1; op<end-1; op++) {
              const separator = find(rule[1],op,op+1);
              if (!separator) continue;
              const left = find(rule[0],start,op);
              const right = find(rule[2],op+1,end);
              if (left && right) { found = match([left,separator,right]); break; }
            }
            if (found) break;
          }
        }
      }
      results.set(key,found);
      return found;
    }
    return find(start,0,tokens.length);
  }

  function startTree(plan) {
    return {value:plan.value,plan,pending:plan.children.length>0};
  }

  function findPending(node) {
    if (node.pending) return node;
    for (const child of node.children ?? []) {
      const next = findPending(child);
      if (next) return next;
    }
    return null;
  }

  function countRules(node) {
    return node.children.length ? 1+node.children.reduce((sum,child)=>sum+countRules(child),0) : 0;
  }

  function leafValues(node) {
    return node.children?.length ? node.children.flatMap(leafValues) : [node.value];
  }

  function group(node,outer = true) {
    if (node.children.length===3) {
      const expression = node.children.map(child=>group(child,false)).join(" ");
      return outer ? expression : "("+expression+")";
    }
    return node.children.length ? group(node.children[0],outer) : node.value;
  }

  const transferExamples = {
    1:["x = y # 2;",51,"掃描器無法把 # 辨認成教學語言中的符號。"],
    2:["x = y * (2 + );",57,"每個符號都有 token，但 + 右邊還少了一個運算元。"],
    3:["x = missing * 2;",72,"名稱符合識別字規則，符號表卻沒有 missing 的宣告。"],
    7:["x = 6 / (d - d);",77,"d 已宣告，直到執行除法才遇到分母為 0。"]
  };

  function compilerRecovery(stage,detail) {
    const [source,page,explanation] = transferExamples[stage];
    const units = {51:"tokens",57:"grammar",72:"codegen",77:"codegen"};
    return {
      title:"回顧"+phaseName(stage), detail,
      page,unit:units[page], prompt:"這段新程式最早在哪個階段出錯？", source,
      choices:phases.map(([,label])=>label),correct:phases.findIndex(([index])=>index===stage),
      explanation
    };
  }

  function repairRecovery(scenario,stage,failed,index) {
    const {page,unit} = compilerRecovery(stage,"");
    const inputs = {y:scenario.checks[0].y+2,d:scenario.checks[1].d+1};
    const output = Chapter6Compiler.compile(scenario.fix,inputs).trace.at(-1).memory.x;
    return {
      title:"回顧第 "+(index+1)+" 組測試",
      detail:scenario.repair+" 這組預期 x = "+scenario.checks[index].expected+"。"+failed.message,
      page,unit,source:"y = "+inputs.y+" · d = "+inputs.d,
      prompt:"換成這組輸入，照原關卡的目標，x 應該是多少？",
      choices:[output+2,output,output-1].map(String),correct:1,
      explanation:"照關卡目標代入這組輸入，結果應寫入 x = "+output+"。"
    };
  }

  function treeRecovery(current,tokens,choice) {
    const {value,plan} = current;
    const span = tokens.slice(plan.start,plan.end).join(" ");
    const expected = plan.children.map(child=>child.value);
    const examples = {Expression:["y * z","z - x * y"],Term:["z","y / x"],Factor:["z","y","x"],OP1:["-","+"],OP2:["/","*"]};
    const example = examples[value].find(text=>text!==span);
    const target = parseDerivation(example.split(" "),value);
    const correct = grammar[value].findIndex(rule=>rule.join(" ")===target.children.map(child=>child.value).join(" "));
    return {
      title:"回顧 "+value+" 的這一次展開",
      detail:"剛才選了 "+ruleText(value,choice)+"。這個節點要把「"+span+"」全部讀完，符合的規則是 "+ruleText(value,expected)+"。",
      page:62,unit:"grammar",source:example,
      prompt:"同一個 "+value+" 節點改讀這段新字串，要用哪條規則？",
      choices:grammar[value].map(rule=>ruleText(value,rule)),correct,
      explanation:"這一段可用 "+ruleText(value,grammar[value][correct])+" 完整推出。"
    };
  }

  function enableRecovery(lab,code) {
    const dialog = document.createElement("dialog");
    dialog.className = "c6-recovery-dialog";
    dialog.setAttribute("aria-label","這一步的解說與同觀念練習");
    lab.append(dialog);
    let trigger, selectedReview;
    dialog.addEventListener("close",()=>trigger?.isConnected && trigger.focus({preventScroll:true}));
    dialog.addEventListener("click",event=>{
      const choice = event.target.closest("[data-c6-review-choice]");
      if (!choice) return;
      const {correct,explanation} = selectedReview;
      const passed = Number(choice.dataset.c6ReviewChoice)===correct;
      dialog.querySelectorAll("[data-c6-review-choice]").forEach(control=>control.setAttribute("aria-pressed",String(control===choice)));
      const report = dialog.querySelector("[data-c6-recovery-feedback]");
      report.dataset.feedback = passed ? "pass" : "retry";
      report.textContent = passed ? "答對了。"+explanation : "再試一次。把上方說明用在這段新的例子。";
    });
    return (scope,review) => {
      const open = document.createElement("button");
      open.type = "button";
      open.className = "c6-control";
      open.textContent = "看這一步詳解";
      open.addEventListener("click",()=>{
        trigger = open;
        selectedReview = review;
        const link = StudySite.courseLink("lecture-07","learn",review.unit,review.page);
        dialog.innerHTML = `<div class="c6-recovery-top">
          <div><h4>${esc(review.title)}</h4><a href="${link}" target="_blank" rel="noopener" aria-label="另開講義 p.${review.page}">講義 p.${review.page} ↗</a></div>
          <form method="dialog"><button class="c6-control" autofocus>回原本這一步</button></form>
        </div>
        <p class="c6-explanation">${esc(review.detail)}</p>
        <section class="c6-challenge-block"><h4>換一題確認</h4>${code(review.source)}
          <fieldset class="c6-rule-select"><legend>${esc(review.prompt)}</legend>
            <div class="c6-choice-list">${review.choices.map((choice,index)=>
              `<button type="button" data-c6-review-choice="${index}" aria-pressed="false">${esc(choice)}</button>`).join("")}</div>
          </fieldset><p data-c6-recovery-feedback role="status"></p>
        </section>`;
        dialog.showModal();
      });
      const actions = document.createElement("div");
      actions.className = "c6-challenge-actions";
      actions.append(open);
      scope.append(actions);
    };
  }

  function create({button,code,treeMarkup,useCases}) {
    const choose = (label,name,index,selected=false) =>
      `<button type="button" class="c6-control c6-selection" data-${name}="${index}" aria-pressed="${selected}">${esc(label)}</button>`;
    const heading = (activity, picker, options) =>
      `<div class="c6-top"><div><span class="c6-eyebrow">${esc(activity.category)}</span><h3>${esc(activity.title)}</h3></div>
        <label class="c6-select">練習情境<select data-c6-challenge-case="${picker}">${useCases(options)}</select></label></div>`;
    const feedback = (kind,message) => `<p class="c6-challenge-feedback" data-feedback="${kind}">${esc(message)}</p>`;
    const focus = node => node?.focus({preventScroll:true});

    const diagnose = {
      render(activity) {
        // Leave the stage names out of the picker so students can diagnose first.
        const names = ["判讀 1 · 算出三倍","判讀 2 · 先加再乘","判讀 3 · 使用輸入值","判讀 4 · 算出整數商"];
        return `<div class="c6-lab c6-challenge" data-c6-diagnose>
          ${heading(activity,"diagnose",scenarios.map(({id},index)=>[id,names[index]]))}
          <div class="c6-challenge-body">
            <ol class="c6-challenge-progress" aria-label="挑戰步驟">
              <li>判斷階段</li><li>修改程式</li><li>驗證結果</li></ol>
            <div class="c6-challenge-brief" data-c6-brief></div>
            <form data-c6-diagnose-form>
              <fieldset class="c6-challenge-block" data-c6-predict><legend>最早在哪個階段出錯？</legend>
                <div class="c6-stage-choices">${phases.map(([id,name])=>choose(name,"c6-guess",id)).join("")}</div>
                <div class="c6-challenge-actions">${button("看提示","diagnosis-hint")}</div>
              </fieldset>
              <section class="c6-challenge-block" data-c6-repair hidden>
                <label for="c6-repair-source">修改原始碼</label>
                <input class="c6-repair-input" id="c6-repair-source" name="source" type="text" maxlength="84"
                  autocomplete="off" spellcheck="false" autocapitalize="off" dir="ltr" aria-describedby="c6-repair-help" disabled>
                <p id="c6-repair-help">使用 x、y、d、整數、四則運算和括號，最後加分號。整數除法向 0 取整。</p>
                <div class="c6-challenge-actions"><button type="submit" class="c6-control c6-primary">跑兩組測試</button>
                  ${button("修正提示","repair-hint")}${button("還原原始碼","restore")}</div>
              </section>
            </form>
            <div data-c6-diagnose-feedback role="status"></div>
            <div data-c6-tests></div>
            <details class="c6-grammar-reference" data-c6-fix-example hidden>
              <summary>查看一種修法</summary><div data-c6-fix-code></div>
            </details>
            <div data-c6-debug-followup class="c6-challenge-actions" hidden>
              ${button("下一關 →","next-case","c6-primary")}
            </div>
          </div></div>`;
      },
      bind(element) {
        const lab = element.querySelector("[data-c6-diagnose]");
        const select = lab.querySelector("select");
        const form = lab.querySelector("form");
        const input = form.elements.source;
        const repair = lab.querySelector("[data-c6-repair]");
        const prediction = lab.querySelector("[data-c6-predict]");
        const brief = lab.querySelector("[data-c6-brief]");
        const recover = enableRecovery(lab,code);
        const report = lab.querySelector("[data-c6-diagnose-feedback]");
        const tests = lab.querySelector("[data-c6-tests]");
        const followup = lab.querySelector("[data-c6-debug-followup]");
        const example = lab.querySelector("[data-c6-fix-example]");
        const steps = [...lab.querySelectorAll(".c6-challenge-progress li")];
        const guesses = [...lab.querySelectorAll("[data-c6-guess]")];
        let scenario, original, diagnosed, completed;
        const test = ({y,d}) => ({y,d});
        const describe = error => phaseName(error.stage)+" · 第 "+(error.position+1)+" 個字元，"+error.message;
        const markStep = current => steps.forEach((step,index)=>{
          step.setAttribute("aria-current",index===current ? "step" : "false");
          step.classList.toggle("c6-complete",index<current);
        });
        function show(kind,message) { report.innerHTML = feedback(kind,message); }
        function clearTests() {
          tests.querySelectorAll("[data-c6-test-result]").forEach(cell=>{
            cell.textContent = "待驗證";
            delete cell.dataset.result;
          });
          completed = false;
          followup.hidden = true;
          markStep(diagnosed ? 1 : 0);
        }

        function reset() {
          scenario = scenarios.find(({id})=>id===select.value);
          original = Chapter6Compiler.compile(scenario.source,test(scenario.checks[0]));
          diagnosed = completed = false;
          brief.innerHTML = `<p><strong>修正目標</strong> ${esc(scenario.task)}</p>${code(scenario.source)}`;
          input.value = scenario.source;
          input.disabled = true;
          repair.hidden = true;
          prediction.hidden = false;
          guesses.forEach(choice=>choice.setAttribute("aria-pressed","false"));
          report.replaceChildren();
          example.hidden = true;
          example.open = false;
          example.querySelector("[data-c6-fix-code]").innerHTML = code(scenario.fix);
          tests.innerHTML = `<h4>測試資料</h4><ul class="c6-test-list">${scenario.checks.map(({y,d,expected},index)=>
            `<li><strong>測試 ${index+1}</strong><code>y = ${y} · d = ${d}</code>
              <span>預期 <code>x = ${expected}</code></span><span data-c6-test-result>待驗證</span></li>`).join("")}</ul>`;
          clearTests();
        }

        form.addEventListener("submit",event=>{
          event.preventDefault();
          if (!diagnosed) return;
          const source = input.value.trim();
          const run = scenario.checks.map(check=>{
            const result = Chapter6Compiler.compile(source,test(check));
            if (result.error) return {pass:false,message:describe(result.error),stage:result.error.stage};
            if (result.tree.left.value!=="x") return {pass:false,message:"請把計算結果存進 x。"};
            const actual = result.trace.at(-1).memory.x;
            return {pass:actual===check.expected,message:"實得 x = "+actual};
          });
          const passed = run.filter(({pass})=>pass).length;
          completed = passed===run.length;
          tests.querySelectorAll("[data-c6-test-result]").forEach((cell,index)=>{
            const {pass,message} = run[index];
            cell.dataset.result = pass ? "pass" : "retry";
            cell.textContent = (pass ? "通過 · " : "未通過 · ")+message;
          });
          show(completed ? "pass" : "retry",completed ? "兩組測試都通過，可以試下一關。" :
            passed+" / "+run.length+" 組通過。對照預期與實得，再試一次。");
          if (!completed) {
            const failed = run.find(item=>!item.pass);
            recover(report,failed.stage ? compilerRecovery(failed.stage,failed.message)
              : repairRecovery(scenario,original.error.stage,failed,run.indexOf(failed)));
          }
          markStep(2);
          followup.hidden = !completed;
          example.hidden = completed;
        });
        input.addEventListener("input",()=>{
          clearTests();
          report.replaceChildren();
        });
        select.addEventListener("change",reset);
        lab.addEventListener("click",event=>{
          const control = event.target.closest("button");
          if (!control || !lab.contains(control)) return;
          const {c6Guess,c6Action} = control.dataset;
          if (c6Guess!==undefined && !diagnosed) {
            const correct = Number(c6Guess)===original.error.stage;
            guesses.forEach(choice=>choice.setAttribute("aria-pressed",String(choice===control)));
            if (!correct) {
              show("retry","再試一次。"+scenario.diagnosis);
              recover(report,compilerRecovery(original.error.stage,describe(original.error)+" "+scenario.diagnosis));
              return;
            }
            diagnosed = true;
            prediction.hidden = true;
            const {position} = original.error;
            const {source} = scenario;
            brief.querySelector("pre code").innerHTML = esc(source.slice(0,position))+
              "<mark>"+esc(source[position] ?? "⟵")+"</mark>"+esc(source.slice(position+1));
            brief.insertAdjacentHTML("beforeend",feedback("pass","階段判斷正確。"+describe(original.error)));
            input.disabled = false;
            repair.hidden = false;
            markStep(1);
            report.replaceChildren();
            focus(input);
          } else if (c6Action==="diagnosis-hint") {
            show("hint",scenario.diagnosis);
          } else if (c6Action==="repair-hint") {
            show("hint",scenario.repair);
          } else if (c6Action==="restore") {
            input.value = scenario.source;
            clearTests();
            show("hint","已還原這一關的原始碼。");
            focus(input);
          } else if (c6Action==="next-case" && completed) {
            select.selectedIndex = (select.selectedIndex+1)%scenarios.length;
            reset();
            focus(select);
          }
        });
        reset();
      }
    };

    const derive = {
      render(activity) {
        return `<div class="c6-lab c6-challenge" data-c6-derive>
          ${heading(activity,"derive",expressions)}
          <div class="c6-challenge-body">
            <div class="c6-challenge-brief">
              <div class="c6-challenge-actions"><a class="c6-control c6-practice-link" href="#chapter-06/learn/grammar/64/cfg-exam">原題作答模式 →</a></div>
              <p><strong>目標字串</strong></p>
              <div class="c6-target-tokens" data-c6-target aria-label="目標字串"></div>
              <p>底線和框線標出目前節點要處理的範圍。每次從最左邊尚未展開的節點繼續。</p>
            </div>
            <details class="c6-grammar-reference"><summary>查看原題文法</summary>
              ${code(Object.entries(grammar).map(([symbol,rules])=>symbol+" → "+rules.map(rule=>rule.join(" ")).join(" | ")).join("\n"))}
              <a href="#chapter-06/past-exams/2025-quiz3/9">2025 年第三次小考第 9 題 ↗</a>
            </details>
            <div class="c6-derive-layout">
              <section class="c6-challenge-block c6-derive-controls">
                <div data-c6-rule-controls></div>
                <div class="c6-challenge-actions">${button("上一步","undo-rule")}${button("重新開始","restart-rules")}</div>
                <div data-c6-derive-feedback role="status"></div>
              </section>
              <div class="c6-derive-visual">
                <div class="c6-derive-heading"><h4>剖析樹</h4><span data-c6-derive-progress aria-live="polite"></span></div>
                <div class="c6-tree-toolbar" role="group" aria-label="剖析樹檢視">
                  ${choose("樹狀圖","c6-tree-mode","graph",true)}${choose("縮排檢視","c6-tree-mode","outline")}
                </div>
                <div data-c6-derive-tree></div>
              </div>
            </div>
          </div></div>`;
      },
      bind(element) {
        const lab = element.querySelector("[data-c6-derive]");
        const select = lab.querySelector("select");
        const target = lab.querySelector("[data-c6-target]");
        const controls = lab.querySelector("[data-c6-rule-controls]");
        const view = lab.querySelector("[data-c6-derive-tree]");
        const report = lab.querySelector("[data-c6-derive-feedback]");
        const recover = enableRecovery(lab,code);
        const progress = lab.querySelector("[data-c6-derive-progress]");
        const undo = lab.querySelector('[data-c6-action="undo-rule"]');
        const history = [];
        const viewModes = [...lab.querySelectorAll("[data-c6-tree-mode]")];
        let tokens, root, current, total, mode = "graph";
        function show(kind,message) { report.innerHTML = feedback(kind,message); }

        function paint() {
          current = findPending(root);
          const {start=-1,end=-1} = current?.plan ?? {};
          target.innerHTML = tokens.map((token,index)=>
            `<code${index>=start && index<end ? ' data-current aria-label="'+esc(token+"，目前範圍")+'"' : ""}>${esc(token)}</code>`).join("");
          paintTree();
          undo.disabled = history.length===0;
          progress.textContent = history.length+" / "+total+" 次展開";
          paintRules(start,end);
        }

        function paintTree() {
          viewModes.forEach(control=>control.setAttribute("aria-pressed",String(control.dataset.c6TreeMode===mode)));
          if (mode==="outline") {
            const branch = node=>`<li><code${node===current ? ' data-c6-active' : ""}>${esc(node.value)}</code>${node===current ? " · 目前節點" : node.pending ? " · 待展開" : ""}${node.children?.length ? `<ul>${node.children.map(branch).join("")}</ul>` : ""}</li>`;
            view.innerHTML = `<ul class="c6-tree-outline" tabindex="0" aria-label="剖析樹縮排檢視">${branch(root)}</ul>`;
            return;
          }
          view.innerHTML = treeMarkup(root,current);
          const active = view.querySelector("[data-c6-active]");
          const scroll = view.querySelector(".c6-tree-wrap");
          if (active) {
            const mark = active.getBoundingClientRect();
            const box = scroll.getBoundingClientRect();
            if (mark.left<box.left || mark.right>box.right) scroll.scrollLeft += mark.left+mark.width/2-box.left-box.width/2;
            if (mark.top<box.top || mark.bottom>box.bottom) scroll.scrollTop += mark.top+mark.height/2-box.top-box.height/2;
          }
        }

        function paintRules(start,end) {
          if (current) {
            const span = tokens.slice(start,end).join(" ");
            controls.innerHTML = `<fieldset class="c6-rule-select"><legend>展開 <code>${esc(current.value)}</code></legend>
              <p>這個節點要讀出 <code>${esc(span)}</code></p>
              <div class="c6-rule-options">${grammar[current.value].map((rule,index)=>
                choose(ruleText(current.value,rule),"c6-rule",index)).join("")}</div></fieldset>
              <div class="c6-challenge-actions">${button("給我提示","rule-hint")}</div>`;
          } else {
            controls.innerHTML = `<h4 tabindex="-1">所有節點已展開</h4>
              <p>從左到右讀每個葉節點，確認順序後交卷。</p>
              ${button("交卷並檢查樹葉","submit-tree","c6-primary")}`;
          }
        }

        function reset() {
          tokens = expressions.find(([id])=>id===select.value)[2].split(" ");
          const plan = parseDerivation(tokens);
          root = startTree(plan);
          total = countRules(plan);
          history.length = 0;
          report.replaceChildren();
          paint();
        }

        function hint() {
          const {value,plan} = current;
          if (value==="Expression") return "先找這一段有沒有 + 或 -。這兩種符號才能由 OP1 產生。";
          if (value==="Term") return "看看這一項包含一個字母，還是包含能由 OP2 產生的 * 或 /。";
          return "把這個節點覆蓋的「"+tokens[plan.start]+"」當成一片葉子，選能產生它的規則。";
        }

        select.addEventListener("change",reset);
        lab.addEventListener("click",event=>{
          const control = event.target.closest("button");
          if (!control || !lab.contains(control)) return;
          const {c6Rule,c6Action,c6TreeMode} = control.dataset;
          if (c6TreeMode) {
            mode = c6TreeMode;
            paintTree();
          } else if (c6Rule!==undefined && current) {
            const rule = grammar[current.value][Number(c6Rule)];
            const children = current.plan.children;
            if (children.map(child=>child.value).join(" ")!==rule.join(" ")) {
              controls.querySelectorAll("[data-c6-rule]").forEach(choice=>choice.setAttribute("aria-pressed",String(choice===control)));
              show("retry","請再看 "+current.value+" 的「"+tokens.slice(current.plan.start,current.plan.end).join(" ")+"」。"+hint());
              recover(report,treeRecovery(current,tokens,rule));
              return;
            }
            history.push(current);
            current.children = children.map(startTree);
            current.pending = false;
            show("pass",ruleText(current.value,rule)+" 已套用。");
            paint();
            focus(controls.querySelector("[data-c6-rule], [data-c6-action='submit-tree']"));
          } else if (c6Action==="submit-tree" && !current) {
            const leaves = leafValues(root).join(" ");
            if (leaves!==tokens.join(" ")) { show("retry","葉節點和目標字串不同。請回到上一步檢查。"); return; }
            show("pass","檢查通過。葉節點是 "+leaves+"。依此文法分組為 "+group(root.plan)+"。");
          } else if (c6Action==="rule-hint" && current) {
            show("hint",hint());
          } else if (c6Action==="undo-rule" && history.length) {
            const previous = history.pop();
            previous.pending = true;
            delete previous.children;
            show("hint","已回到 "+previous.value+"。可重新選擇規則。");
            paint();
            focus(controls.querySelector("[data-c6-rule]"));
          } else if (c6Action==="restart-rules") {
            reset();
            focus(controls.querySelector("[data-c6-rule]"));
          }
        });
        reset();
      }
    };

    return {diagnose,derive};
  }

  return {create,grammar,expressions,parseDerivation};
})();
