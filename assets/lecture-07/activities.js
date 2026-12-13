"use strict";

(() => {
const {escape:esc} = StudySite;
const button = (label, action, extra = "") => `<button type="button" class="c6-control ${extra}" data-c6-action="${action}">${label}</button>`;
const labels = ["原始碼","詞彙","語法樹","語意","中介碼","最佳化","目標碼","執行"];
const presets = [
  ["precedence","先乘後加","x = 2 + 3 * 4;"],
  ["grouped","括號優先","x = (2 + 3) * 4;"],
  ["read","讀取變數","x = y + 2 * 3;"],
  ["lex","不認得的符號","x = 2 @ 3;"],
  ["parse","少了一個值","x = 2 + ;"],
  ["semantic","名稱未宣告","x = missing + 3;"],
  ["runtime","執行時除以零","x = 8 / d;"]
];
const useCases = cases => cases.map(([id,label]) => `<option value="${esc(id)}">${esc(label)}</option>`).join("");
const chip = (label, value, kind = "") => `<span class="c6-chip ${kind}"><small>${esc(label)}</small><strong>${esc(value)}</strong></span>`;
const codePattern = /\b(?:int|void|for|while|do|if|else|class|public|private|return|const|bool|explicit)\b|\b\d+\b|#[A-Za-z_]+|[-+*/=<>{}()&;]+/g;
function styledCode(source) {
  let end = 0, html = "";
  for (const match of source.matchAll(codePattern)) {
    const word = match[0];
    const kind = /^\d/.test(word) ? "num" : /^[A-Za-z#]/.test(word) ? "keyword" : "operator";
    html += esc(source.slice(end,match.index))+'<span class="c6-syntax-'+kind+'">'+esc(word)+"</span>";
    end = match.index+word.length;
  }
  return html+esc(source.slice(end));
}
const code = source => `<pre class="c6-code" tabindex="0"><code>${styledCode(source)}</code></pre>`;
const trace = (...children) => `<div class="c6-trace">${children.join("")}</div>`;
const stack = values => trace(...values.map((value,index) => chip(index === values.length-1 ? "頂端" : "堆疊 "+(index+1),value,index === values.length-1 ? "c6-live" : "")));
const empty = text => `<p class="c6-empty">${esc(text)}</p>`;
const panel = (title, body) => `<section class="c6-panel"><h4>${esc(title)}</h4>${body}</section>`;
const pair = (first,second) => `<div class="c6-panels">${first}${second}</div>`;
const status = message => `<p class="c6-explanation">${esc(message)}</p>`;
const table = (headings,rows) => `<div class="c6-table-wrap" tabindex="0"><table class="c6-table"><thead><tr>${headings.map(heading=>`<th scope="col">${esc(heading)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const stage = (title, body, explanation) => ({title,body,explanation});
const cases = (...items) => items;

function treeMarkup(root,active = null,renderNode) {
  function branch(node) {
    const marker = node===active ? ' data-c6-active aria-label="'+esc(node.value+"，目前節點")+'"' : node.pending ? ' data-c6-pending' : "";
    const label = renderNode ? renderNode(node) : `<span class="c6-node ${node.children?.length ? "c6-branch" : ""}"${marker}>${esc(node.value)}</span>`;
    return `<li>${label}${node.children?.length ? `<ul>${node.children.map(branch).join("")}</ul>` : ""}</li>`;
  }
  return `<div class="c6-tree-wrap" role="region" aria-label="語法樹，可橫向捲動" tabindex="0"><ul class="c6-tree">${branch(root)}</ul></div>`;
}

function astMarkup(root) {
  const convert = node => ({value:node.value,children:node.left ? [convert(node.left),convert(node.right)] : []});
  return treeMarkup(convert(root));
}

function quizMarkup(quiz) {
  if (!quiz) return "";
  const [question,choices] = quiz;
  return `<fieldset class="c6-prediction"><legend>${esc(question)}</legend>
    <div class="c6-choice-list">${choices.map((choice,index)=>`<button type="button" data-c6-choice="${index}" aria-pressed="false">${esc(choice)}</button>`).join("")}</div>
    <div class="c6-hints">${button("提示 1","hint-one")}${button("提示 2","hint-two")}</div>
    <p data-c6-feedback aria-live="polite"></p></fieldset>`;
}

function answer(panel, quiz, index) {
  const [, , correct, hints, reason] = quiz;
  const feedback = panel.querySelector("[data-c6-feedback]");
  panel.querySelectorAll("[data-c6-choice]").forEach(choice => {
    choice.setAttribute("aria-pressed",String(Number(choice.dataset.c6Choice)===index));
  });
  const right = index===correct;
  feedback.dataset.result = right ? "correct" : "retry";
  feedback.textContent = right ? "答對了。"+reason : "再試一次。"+hints[0];
}

function hint(panel, quiz, index) {
  const feedback = panel.querySelector("[data-c6-feedback]");
  delete feedback.dataset.result;
  feedback.textContent = "提示 "+(index+1)+" · "+quiz[3][index];
}

function compilerRender() {
  return `<div class="c6-lab" data-c6-compiler>
    <div class="c6-top"><div><span class="c6-eyebrow">SOURCE → EXECUTION</span><h3>編譯器工作台</h3></div>
      <label class="c6-select">選一個範例<select data-c6-preset>${useCases(presets)}</select></label></div>
    <form class="c6-source-form">
      <label for="c6-source">教學用原始碼</label><div><input id="c6-source" name="source" type="text" maxlength="84" spellcheck="false" autocapitalize="off" autocomplete="off" dir="ltr" value="${esc(presets[0][2])}" aria-describedby="c6-source-help">
      <button type="submit" class="c6-control c6-primary">重新分析</button></div>
      <p data-c6-edit-status aria-live="polite"></p>
      <p id="c6-source-help">可改變數或數字。支援 x、y、d、十進位整數、四則與括號，末尾加分號。整數除法向 0 取整。</p>
    </form>
    <div class="c6-step-track" role="group" aria-label="編譯階段">${labels.map((name,index)=>
      `<button type="button" data-c6-stage="${index}"><small>${index+1}</small>${name}</button>`).join("")}</div>
    <div class="c6-workspace" data-c6-view></div>
    <nav class="c6-actions study-stepper" aria-label="實驗步驟">${button("← 上一步","back")}<span data-c6-progress aria-live="polite"></span>${button("下一步 →","next","c6-primary")}</nav>
  </div>`;
}

function bindCompiler(element) {
  const lab = element.querySelector("[data-c6-compiler]");
  const form = lab.querySelector("form");
  const preset = lab.querySelector("[data-c6-preset]");
  const view = lab.querySelector("[data-c6-view]");
  const sourceInput = form.elements.source;
  const stageButtons = [...lab.querySelectorAll("[data-c6-stage]")];
  const back = lab.querySelector('[data-c6-action="back"]');
  const next = lab.querySelector('[data-c6-action="next"]');
  let stage = 0, tick = 0, source = sourceInput.value;
  let result = Chapter6Compiler.compile(source);
  const initialMemory = Chapter6Compiler.symbols;
  const fields = (memory,active) => trace(...Object.entries(memory).map(([key,value])=>chip(key,value,key===active ? "c6-live" : "")));

  function save(value) {
    source = value;
    preset.value = presets.find(([, , snippet])=>snippet===source)?.[0] ?? "";
    lab.querySelector("[data-c6-edit-status]").textContent = "";
    result = Chapter6Compiler.compile(source);
    stage = tick = 0;
    paint();
  }
  function sourceMarkup(selected) {
    const start = selected?.position ?? -1;
    if (start < 0) return code(source || "（空白輸入）");
    const length = selected?.value?.length ?? 1;
    return `<pre class="c6-code" tabindex="0"><code>${esc(source.slice(0,start))}<mark>${esc(source.slice(start,start+length) || "⟵")}</mark>${esc(source.slice(start+length))}</code></pre>`;
  }
  const quizzes = {
    0:["x = 2 + 3 * 4 的結果是多少？",["20","14","24"],1,["先找乘號。","3×4 得到 12，再加左側的 2。"],"乘法先成為一個子運算，所以 x 得到 14。"],
    1:["識別字 x3 會被切成幾個 token？",["兩個","一個"],1,["先看名稱的規則。","名稱可用字母開頭，後面接數字，x3 可當成一個名稱。"],"掃描器把整段 x3 當成一個識別字。"],
    2:["減法 10 − 3 − 2 要先組哪一對？",["10 與 3","3 與 2"],0,["兩個減號同級。","此教學語言採左結合，先把前兩項組起來。"],"得到 (10−3)−2 = 5。"],
    3:["名稱通過語法檢查，代表一定找得到宣告嗎？",["一定找得到","還要查符號表"],1,["Parser 主要查排列。","missing 可以出現在識別字的位置，但沒有符號表項目。"],"語意分析才檢查名稱是否存在。"],
    5:["x = y + 2 * 3; 可先折疊哪一段？",["y + 2","2 * 3","整個右式"],1,["找只包含常數的子樹。","y 的值可能在執行前未知，2 和 3 則已知。"],"先把 2×3 算成 6。"]
  };
  function paint() {
    const errorStage = result.error?.stage;
    const limit = errorStage ?? labels.length-1;
    stageButtons.forEach((control,index) => {
      control.setAttribute("aria-current",index===stage ? "step" : "false");
      control.disabled = index>limit;
      control.classList.toggle("c6-done",index<stage);
    });
    lab.querySelector("[data-c6-progress]").textContent = stage+1+" / "+labels.length+(stage===errorStage ? " · 有錯誤" : "");
    back.disabled = stage===0;
    next.disabled = stage===limit;
    const error = stage===errorStage ?
      `<div class="c6-diagnostic" role="status"><strong>${esc(labels[stage])}停在第 ${result.error.position+1} 個字元</strong><p>${esc(result.error.message)}</p>${sourceMarkup(result.error)}</div>` : "";
    let body, explanation;
    if (stage===0) {
      body = pair(panel("字元序列",sourceMarkup()),panel("執行前的變數",fields(initialMemory)));
      explanation = "先圈出等號右側，猜它的分組和結果。按下一步檢查系統如何辨認。";
    } else if (stage===1) {
      body = result.tokens.length ? trace(...result.tokens.map((token,index)=>
        `<button type="button" class="c6-chip c6-token" data-c6-token="${index}" aria-pressed="${index===tick}"><small>${esc(token.kind)}</small><strong>${esc(token.value)}</strong></button>`)) + sourceMarkup(result.tokens[tick]) : empty("目前沒有找到可用的 token。");
      explanation = "Token 是掃描器一次認得的一個單位。點選方塊，可回到原始碼看它的字元範圍。";
    } else if (stage===2) {
      body = result.tree ? astMarkup(result.tree) : empty("這串 token 無法建出完整的指派樹。");
      explanation = "抽象語法樹保留操作及其輸入。先看指派右側的根，再沿連線看哪些運算被包在子樹裡。";
    } else if (stage===3) {
      body = table(["名稱","型別","執行前的值","這次有用到？"],Object.entries(initialMemory).map(([name,value])=>
        [name,"int",String(value),result.identifiers.some(node=>node.value===name) ? "有" : "無"]));
      explanation = "符號表保存名稱與型別等資料。這個教學語言事先宣告了 x、y、d 三個整數。";
    } else if (stage===4) {
      body = code(result.ir.join("\n"));
      explanation = "IR 是方便下一階段處理的中介表示。每個暫存結果先算好，再交給使用它的運算。";
    } else if (stage===5) {
      body = pair(panel("改寫前",code(result.ir.join("\n"))),panel("常數折疊後",code(result.folded.join("\n"))));
      explanation = result.ir.join()===result.folded.join() ? "目前找不到可安全折疊的常數子式。" : "只折疊已知且可安全求值的常數子樹。含變數的運算仍留到執行時。";
    } else if (stage===6) {
      body = table(["指令","會做什麼"],result.instructions.map(({name,value})=>[name+(value ? " "+value : ""),
        {LOAD:"讀取變數並推進堆疊",PUSH:"把整數推進堆疊",STORE:"取出頂端值並寫入變數"}[name] ?? "取出兩個運算元，放回運算結果"]));
      explanation = "這台教學機以堆疊保存運算元。後推入的值在頂端，先被取出。遇到減法與除法時，第二個取出的值是左運算元。";
    } else {
      const state = result.trace[tick-1];
      const nextInstruction = result.instructions[tick];
      const description = nextInstruction ? nextInstruction.name + (nextInstruction.value ? " "+nextInstruction.value : "") : "執行完畢";
      body = pair(panel("資料堆疊",state?.stack.length ? stack(state.stack) : empty("堆疊目前是空的。")),
        panel("變數記憶體",fields(state?.memory ?? initialMemory,state?.instruction.name==="STORE" ? state.instruction.value : "")));
      body += `<div class="c6-instruction"><code>${esc(description)}</code>${button("執行一條","instruction","c6-primary")}</div>`;
      explanation = state ?
        "已完成 " + state.instruction.name + (state.instruction.value ? " "+state.instruction.value : "") + "。觀察堆疊與變數各自的變化。" :
        "按「執行一條」逐步跑目標碼。最後的 STORE 會把頂端的值寫入左側。";
    }
    const quiz = !error && source===presets[0][2] ? quizzes[stage] : null;
    view.innerHTML = `<section class="c6-frame"><h4>${esc(labels[stage])}</h4>${body}${status(explanation)}${error}${quizMarkup(quiz)}</section>`;
    if (stage===7) {
      const advance = view.querySelector('[data-c6-action="instruction"]');
      advance.disabled = tick>=result.trace.length+(errorStage===7 ? 1 : 0);
      if (errorStage===7 && tick<=result.trace.length) view.querySelector(".c6-diagnostic").hidden = true;
      if (errorStage===7 && tick>result.trace.length) {
        view.querySelector(".c6-instruction code").textContent = "執行中止";
      }
    }
    view.dataset.stage = String(stage);
  }

  form.addEventListener("submit",event=>{event.preventDefault(); save(sourceInput.value);});
  sourceInput.addEventListener("input",()=>{
    lab.querySelector("[data-c6-edit-status]").textContent = sourceInput.value===source ? "" : "原始碼已修改。按「重新分析」更新各步驟。";
  });
  preset.addEventListener("change",()=> {
    sourceInput.value = presets.find(([id])=>id===preset.value)[2];
    save(sourceInput.value);
  });
  lab.addEventListener("click",event=>{
    const control = event.target.closest("button");
    if (!control || !lab.contains(control) || control.disabled) return;
    const {c6Stage,c6Token,c6Action,c6Choice} = control.dataset;
    const quiz = quizzes[stage];
    if (c6Choice!==undefined) { answer(view,quiz,Number(c6Choice)); return; }
    if (c6Action?.startsWith("hint-")) { hint(view,quiz,Number(c6Action==="hint-two")); return; }
    if (c6Stage!==undefined) { stage = Number(c6Stage); tick = 0; }
    else if (c6Action==="back" || c6Action==="next") { stage += c6Action==="next" ? 1 : -1; tick = 0; }
    else if (c6Action==="instruction") tick++;
    else if (c6Token!==undefined) tick = Number(c6Token);
    else return;
    paint();
    if (c6Stage !== undefined || ["back", "next", "instruction"].includes(c6Action)) {
      StudyInterface.entrance([...view.querySelector(".c6-frame").children].slice(0, 4));
    }
    if (c6Token!==undefined) view.querySelector(`[data-c6-token="${c6Token}"]`)?.focus({preventScroll:true});
    if (c6Action==="instruction") {
      const advance = view.querySelector('[data-c6-action="instruction"]');
      (advance.disabled ? back : advance).focus({preventScroll:true});
    } else if (control.disabled) stageButtons[stage].focus({preventScroll:true});
  });
  paint();
}

function walkthrough(options, simulate, prediction) {
  function render(activity) {
    return `<div class="c6-lab" data-c6-walkthrough>
      <div class="c6-top"><div><span class="c6-eyebrow">${esc(activity.category)}</span><h3>${esc(activity.title)}</h3></div>
        <label class="c6-select">操作情境<select data-c6-case>${useCases(options)}</select></label></div>
      <div class="c6-step-track" data-c6-trail aria-label="實驗進度"></div>
      <div class="c6-workspace" data-c6-view></div>
      <nav class="c6-actions study-stepper" aria-label="實驗步驟">${button("← 上一步","back")}<span data-c6-progress aria-live="polite"></span>${button("下一步 →","next","c6-primary")}</nav>
    </div>`;
  }
  function bind(element) {
    const lab = element.querySelector("[data-c6-walkthrough]");
    const select = lab.querySelector("[data-c6-case]");
    const trail = lab.querySelector("[data-c6-trail]");
    const view = lab.querySelector("[data-c6-view]");
    const back = lab.querySelector('[data-c6-action="back"]');
    const next = lab.querySelector('[data-c6-action="next"]');
    let index = 0, steps = simulate(select.value), quiz = prediction?.(select.value);
    function paint() {
      const step = steps[index];
      const last = index===steps.length-1;
      trail.innerHTML = steps.map((entry,position)=>`<span class="${position<index ? "c6-done" : ""}" aria-current="${position===index ? "step" : "false"}"><small>${position+1}</small>${esc(entry.title)}</span>`).join("");
      view.innerHTML = `<section class="c6-frame"><h4>${esc(step.title)}</h4>${step.body}${status(step.explanation)}${index===0 ? quizMarkup(quiz) : ""}</section>`;
      const grid = view.querySelector(".c6-array");
      const chosen = grid?.querySelector(".c6-live") ?? grid?.querySelector(".c6-row-on");
      if (chosen) {
        grid.scrollTop = chosen.offsetTop - grid.offsetTop - grid.clientHeight/2;
        grid.scrollLeft = chosen.offsetLeft - grid.offsetLeft - grid.clientWidth/2;
      }
      const active = trail.children[index];
      trail.scrollLeft = active.offsetLeft - trail.offsetLeft - (trail.clientWidth - active.offsetWidth)/2;
      back.disabled = index===0;
      next.textContent = last ? "↻ 重來" : "下一步 →";
      lab.querySelector("[data-c6-progress]").textContent = (index+1)+" / "+steps.length+" · "+step.title;
    }
    select.addEventListener("change",()=>{steps = simulate(select.value); quiz = prediction?.(select.value); index = 0; paint();});
    lab.addEventListener("click",event=>{
      const control = event.target.closest("button");
      if (!control || !lab.contains(control) || control.disabled) return;
      const {c6Action,c6Choice} = control.dataset;
      if (c6Choice!==undefined) answer(view,quiz,Number(c6Choice));
      else if (c6Action?.startsWith("hint-")) hint(view,quiz,Number(c6Action==="hint-two"));
      else if (c6Action==="back" || c6Action==="next") {
        index = c6Action==="back" ? index-1 : (index+1)%steps.length;
        paint();
        if (control.disabled) next.focus({preventScroll:true});
      }
    });
    paint();
  }
  return {render,bind};
}

const arrayLayout = walkthrough(cases(["87","2025 第三次小考 · 位移 87"],["50","2025 期末考 · 位移 50"],["19","列尾 · 位移 19"],["20","下一列開頭 · 位移 20"]),value=>{
  const offset = Number(value), columns = 20, row = Math.floor(offset/columns), column = offset%columns;
  const grid = (mode) => `<div class="c6-array" tabindex="0" role="region" aria-label="二維陣列，可橫向捲動">${Array.from({length:10},(_,r)=>
    `<div class="c6-array-row"><strong>列 ${r}</strong>${Array.from({length:columns},(_,c)=>{
      const selected = r===row && c===column;
      return `<span class="${mode && r===row ? "c6-row-on" : ""} ${mode===2 && selected ? "c6-live" : ""}" ${mode===2 && selected ? 'aria-label="目標位移 '+offset+'"' : ""}>${r*columns+c}</span>`;
    }).join("")}</div>`).join("")}</div>`;
  return [
    stage("定位線性位移",trace(chip("位移 k",offset),chip("每列元素","20"))+grid(0),"格子寫的是零起算位移。向右看一整列，再換到下一列。"),
    stage("整除找到列",trace(chip("列索引",row,"c6-live"),chip("已跨過的元素",row*columns))+grid(1),"每跨過 20 格就是一列。用整數除法捨去餘數，得到列索引 "+row+"。"),
    stage("用餘數找到欄",trace(chip("欄索引",column,"c6-live"),chip("二維座標","data["+row+"]["+column+"]"))+grid(2),"從該列的第一格再走 "+column+" 步。可在圖上左右滑動查看該列。"),
    stage("讀出原題結果",trace(chip("位移",offset),chip("該格的值",offset*2,"c6-live")),"原題用線性索引的兩倍初始化。位置是 "+offset+"，內容是 "+(offset*2)+"，兩個數字各有不同用途。")
  ];
},value=>{
  const row = Math.floor(Number(value)/20);
  return ["應該落在哪一列？",[row,row+1,Math.floor(Number(value)/10)+1].map(number=>"索引 "+number),0,
    ["先回想一整列有幾格。","使用 20 當除數，取整數商。"],"每跳過 20 格進入下一列。"];
});

const loopControl = walkthrough(cases(["for","for · 累加 1 到 3"],["while","while · 條件一開始為假"],["do","do–while · 條件一開始為假"]),kind=>{
  let count = kind==="for" ? 1 : 4, sum = 0, checks = 0, runs = 0;
  const working = [];
  const snippet = {
    for:"for (int Count=1; Count<4; ++Count)\n    sum += Count;",
    while:"int Count=4;\nwhile (Count<4) {\n    sum += Count;\n    ++Count;\n}",
    do:"int Count=4;\ndo {\n    sum += Count;\n    ++Count;\n} while (Count<4);"
  }[kind];
  const state = (title, explanation) => working.push(stage(title,code(snippet)+trace(
    chip("Count",count),chip("sum",sum,"c6-live"),chip("本體次數",runs),chip("條件檢查",checks)),explanation));
  state("初始化","先設定初值，再看此迴圈的判斷位置。");
  function body() {
    runs++;
    sum += count;
    state("執行本體","把目前的 Count 加進 sum。");
    count++;
    state("更新計數","更新 Count，下一次條件會讀到新值。");
  }
  if (kind==="do") body();
  for (;;) {
    checks++;
    const pass = count<4;
    state("檢查條件",count+" < 4 為"+(pass ? "真，將進入本體。" : "假，離開迴圈。"));
    if (!pass) break;
    body();
  }
  return working;
},kind=>{
  const answer = kind==="for" ? 2 : kind==="while" ? 0 : 1;
  return ["本體會跑幾次？",["0 次","1 次","3 次"],answer,
    ["先找判斷位於本體的前方還是後方。",kind==="do" ? "do 會先執行本體，再測 5 < 4。" : "每次進入本體前先測 Count < 4。"],
    kind==="for" ? "Count 為 1、2、3 時各執行一次。" : kind==="while" ? "第一次條件已經為假。" : "do–while 先執行一次，才檢查條件。"];
});

const parameters = walkthrough(cases(["value","傳值 · int x"],["reference","傳參考 · int& x"]),kind=>{
  const reference = kind==="reference";
  const snapshot = (caller,callee,same) => pair(panel("呼叫端 main",trace(chip("變數 n",caller,same ? "c6-live" : ""))),
    panel("函式 bump",callee===null ? empty("目前沒有形參。") : trace(chip(reference ? "x · n 的別名" : "x · 獨立副本",callee,"c6-live"))));
  return [
    stage("準備呼叫",code("void bump(int"+(reference ? "&" : "")+" x) { ++x; }\nint n = 5;\nbump(n);")+snapshot(5,null,false),"bump(n) 把資料交給形參 x，先找參數列是否寫有 &。"),
    stage("進入函式",snapshot(5,5,reference),reference ? "x 是 n 的另一個名稱，兩格顯示同一個物件。" : "以 n 的值初始化 x。兩個 int 各自有獨立儲存。"),
    stage("執行 ++x",snapshot(reference ? 6 : 5,6,reference),reference ? "經 x 寫到 n，因此兩邊讀到 6。" : "只更新 x 的副本，n 仍是 5。"),
    stage("返回呼叫端",snapshot(reference ? 6 : 5,null,false),"函式的區域形參已離開。呼叫端現在輸出 n = "+(reference ? 6 : 5)+"。")
  ];
},kind=>["呼叫結束後 n 是多少？",["5","6"],Number(kind==="reference"),
  ["找 x 和 n 是兩格還是同一格。","C++ 的 int& 形參是呼叫端物件的別名。"],kind==="reference" ? "++x 更新了 n 所在的同一個物件。" : "本體只改形參的副本。"]);

const linking = walkthrough(cases(["native","本機建置 · 靜態連結"],["cross","交叉編譯 · 靜態連結"],["shared","交叉編譯 · 動態連結"],["missing","共享庫缺少 · 載入失敗"]),kind=>{
  const host="x86-64 Linux", target=kind==="native" ? host : "ARM Linux";
  const shared=kind==="shared" || kind==="missing";
  const overview = trace(chip("Host · 執行工具",host),chip("Target · 執行產物",target,"c6-live"));
  return [
    stage("選擇目標",overview,"先分清楚編譯器運作的平台與執行產物的平台。"),
    stage("展開來源",code("#define N 99\nprint_number(N);\n\n展開後\nprint_number(99);"),"前處理會先展開巨集，接著的編譯看到的是 99。"),
    stage("翻譯與組譯",overview+trace(chip("編譯器","main.s"),chip("組譯器","main.o")), "目的檔的指令是給 "+target+" 用的；print_number 仍待連結。"),
    stage(shared ? "保留共享庫依賴" : "納入靜態目的碼",trace(chip("主程式","main.o"),chip(shared ? "共享依賴" : "靜態函式庫",shared ? "libnumber.so" : "libnumber.a","c6-live")),
      shared ? "輸出可執行檔，記錄執行時需要相容的共享庫。" : "連結器合入提供 print_number 的目的碼並產生執行檔。"),
    stage(kind==="missing" ? "載入中止" : "執行產物",overview+trace(chip(kind==="missing" ? "載入器" : "標準輸出",kind==="missing" ? "找不到 libnumber.so" : "99","c6-live")),
      kind==="missing" ? "建置端有相容連結資訊，目標環境卻缺少共享函式庫，程式無法啟動。" : "在相容目標上執行。這個函式庫的實作"+(shared ? "由目標環境提供。" : "已合入執行檔。"))
  ];
},kind=>["哪個平台應該能執行產物？",["x86-64 Linux","ARM Linux"],kind==="native" ? 0 : 1,
  ["看 Target 欄位。","Cross compiler 會為 target 產碼，執行要配合該平台和依賴。"],"建置工具在哪裡運作和產物在哪裡執行可分開描述。"]);

const virtualMachine = walkthrough(cases(["cold","冷路徑 · 只執行兩次"],["hot","熱路徑 · 執行五次"]),kind=>{
  const limit = kind==="hot" ? 5 : 2;
  const states = [stage("翻譯成位元組碼",code("twice(n)  →  LOAD n / PUSH 2 / MUL / RETURN"),"位元組碼是虛擬機認識的指令，可以分發給相容平台。")];
  for (let run=1; run<=limit; run++) {
    if (run===4) states.push(stage("JIT 接手熱點",trace(chip("執行計數",3),chip("新產物","本機指令","c6-live")),"實驗把門檻固定為三次。實際虛擬機會依執行資訊決定何時編譯。"));
    states.push(stage("第 "+run+" 次呼叫",trace(chip("處理方式",run<4 ? "直譯位元組碼" : "執行 JIT 本機碼","c6-live"),
      chip("輸入 n",run),chip("輸出",2*run)),run<4 ? "直譯器逐條依位元組碼的規則做運算。" : "改由宿主執行先前準備的本機指令，結果仍遵守原始程式。"));
  }
  return states;
},kind=>["這個情境中會觸發教學用的 JIT 門檻嗎？",["會","不會"],kind==="hot" ? 0 : 1,
  ["先確認預定呼叫幾次。","此教學模型先直譯三次，第 4 次前才編成本機碼。"],"這是用執行次數示範熱點選擇。"]);

const node = (value,...children) => ({value,children});
const cfg = walkthrough(cases(["slide","講義 · x + y * z"],["exam","2025 原題 · x * y + x * z"]),kind=>{
  const exam = kind==="exam";
  const factor = value => node("Factor",node(value));
  const term = (left,right) => node("Term",factor(left),...(right ? [node("OP2",node("*")),node("Term",factor(right))] : []));
  const syntax = node("Expression",term("x",exam ? "y" : null),node("OP1",node("+")),node("Expression",term(exam ? "x" : "y","z")));
  const program = exam ? "x * y + x * z" : "x + y * z";
  return [
    stage("讀入字串",code(program),"使用同一個文法的圖示版。每個形式名稱往下都應對到一條產生式。"),
    stage("從 Expression 展開",treeMarkup(node("Expression",node("Term"),node("OP1",node("+")),node("Expression"))),
      "加號由 Expression 的規則解釋，左右兩段分開往下推導。"),
    stage("展開乘法 Terms",treeMarkup(syntax),"每段乘法展為 Factor、OP2、Term。葉節點 x、y、z 由 Factor 的規則產生。"),
    stage("從左到右讀樹葉",trace(...program.split(" ").map(value=>chip("終結符",value)))+
      code(exam ? "(x * y) + (x * z)" : "x + (y * z)"),"讀回來應與題目字串完全一致。交考卷時保留非終結符，如 Expression、Term、Factor 和 OP。")
  ];
},()=>["這個式子最外層的運算子是？",["+","*"],0,
  ["找可以切開最外層 Expression 的詞。","乘法的文法規則位於 Term 內部，頂層把兩側加起來。"],"+ 在 Expression 層，* 留在 Term 層。"]);

const dangling = walkthrough(cases(["inner-false","else 配內層 · B1 假"],["outer-false","else 配外層 · B1 假"],["inner-true","else 配內層 · B1 真 B2 假"],["outer-true","else 配外層 · B1 真 B2 假"]),kind=>{
  const inner = kind.startsWith("inner"), first = kind.endsWith("true");
  const codeText = inner ? "if (B1) {\n    if (B2) S1();\n    else S2();\n}" : "if (B1) {\n    if (B2) S1();\n} else {\n    S2();\n}";
  const output = inner===first;
  return [
    stage("讀原始敘述",code("if B1 then if B2 then S1 else S2")+trace(chip("B1",first ? "真" : "假"),chip("B2","假")),"尚未加上區塊時，先思考 else 可能屬於哪個 if。"),
    stage("標出 else 歸屬",code(codeText),"用大括號把此情境的歸屬標出來，else 屬於"+(inner ? "內層 B2。" : "外層 B1。")),
    stage("判斷 B1",trace(chip("外層 B1",first ? "真" : "假","c6-live")),first ? "進入外層本體，接著看 B2。" : "外層本體整段跳過，B2 不被判斷。"),
    stage(first ? "判斷 B2" : "離開外層",trace(chip("這組敘述的結果",output ? "執行 S2" : "S1、S2 均未執行","c6-live")),
      output ? "當前為假的條件剛好有 else，所以執行 S2。" : "當前為假的條件沒有自己的 else，直接離開。")
  ];
},kind=>["只依目前情境，S2 會不會執行？",["會","不會"],Number(kind.startsWith("inner")!==kind.endsWith("true")),
  ["先判斷 B1，再決定是否會看到 B2。","只有歸屬的那個條件被判斷且為假，才執行 S2。"],"大括號可讓歸屬和哪一條路會執行都更明確。"]);

const objects = walkthrough(cases(["A","呼叫 A.increment()"],["B","呼叫 B.increment()"],["private","直接改 A.count（private）"]),target=>{
  const display = (a,b,active="")=>pair(panel("Counter A",trace(chip("count",a,active==="A" ? "c6-live" : ""))),
    panel("Counter B",trace(chip("count",b,active==="B" ? "c6-live" : ""))));
  const authorized = target!=="private";
  const call = authorized ? target+".increment();" : "A.count = -1;";
  return [
    stage("建立兩個物件",code("Counter A(0);\nCounter B(10);")+display(0,10),"同一個類別建立兩個實例，各保存自己的 count。"),
    stage("辨認接收者",code(call)+display(0,10,authorized ? target : "A"),
      authorized ? "呼叫的接收者是 "+target+"。它的方法更新自己的狀態。" : "外部直接存取 private 欄位，語意檢查應擋下這行。"),
    stage(authorized ? "更新物件狀態" : "禁止直接寫入",display(Number(target==="A"),10+Number(target==="B"),target),
      authorized ? "只有接收者的 count 增加 1。" : "這份含非法存取的程式不能建置。圖中保留比較情境的原始狀態。")
  ];
},target=>["這行程式能直接改變哪一個物件的欄位？",["A","B","都沒有"],target==="A" ? 0 : target==="B" ? 1 : 2,
  ["找呼叫點前方的物件名稱。","public 方法可以依類別規則修改，外部不能直接寫 private 欄位。"],"公開操作只會套用至指定的接收者。"]);


const scheduleScene = {
  render() {
    return `<div class="c6-lab" data-c6-scheduler>
      <div class="c6-top"><div><span class="c6-eyebrow">THREADS · SHARED MEMORY</span><h3>交錯執行與互斥</h3></div>
      <label class="c6-select">同步方式<select data-c6-lock><option value="none">自由交錯</option><option value="mutex">用同一把鎖</option></select></label></div>
      <div class="c6-schedule-actions">${button("讓 A 走一步","thread-a","c6-primary")}${button("讓 B 走一步","thread-b","c6-primary")}${button("↻ 重來","reset")}</div>
      <div class="c6-workspace" data-c6-view aria-live="polite"></div>
      ${quizMarkup(["哪一種安排可能讓兩次加一只得到 1？",["A 完全做完，B 才開始","A、B 先各自讀到同一舊值"],1,["先看讀取發生在什麼時候。","如果兩個工作都讀到 0，都會算出並寫回 1。"],"兩次寫回都使用舊快照，留下同一個 1。"])}
    </div>`;
  },
  bind(element) {
    const lab = element.querySelector("[data-c6-scheduler]");
    const lock = lab.querySelector("[data-c6-lock]");
    const view = lab.querySelector("[data-c6-view]");
    const quiz = ["",[],1,["先看讀取發生在什麼時候。","如果兩個工作都讀到 0，都會算出並寫回 1。"],"兩次寫回都使用舊快照，留下同一個 1。"];
    const actions = lab.querySelector(".c6-schedule-actions");
    const controls = [...actions.querySelectorAll("button")];
    const threads = ["A","B"].map(id=>({id,next:0,value:null}));
    const history = [];
    let shared = 0, owner = null;
    function paint(message) {
      const done = threads.every(thread=>thread.next===3);
      const threadPanel = thread=>panel("執行緒 "+thread.id,trace(chip("下一步",["讀取","加一","寫回","已完成"][thread.next]),
        chip("區域快照",thread.value ?? "—",thread.value===null ? "" : "c6-live")));
      view.innerHTML = `<section class="c6-frame"><h4>共享記憶體</h4>${trace(chip("count",shared,"c6-live"),
          chip("鎖持有者",lock.value==="none" ? "未使用" : owner ?? "目前無人持有"))}${pair(...threads.map(threadPanel))}
        ${status(done ? "兩個工作都完成。期望 count = 2，實際 count = "+shared+(shared===1 ? "，遺失一次更新。" : "。") : message)}
        ${history.length ? `<ol class="c6-event-list">${history.map(entry=>`<li>${esc(entry)}</li>`).join("")}</ol>` : ""}</section>`;
      controls.slice(0,2).forEach((control,index)=>{control.disabled = threads[index].next===3;});
    }
    function reset() {
      shared=0;
      owner=null;
      threads.forEach(thread=>{thread.next=0; thread.value=null;});
      history.length=0;
      paint("先讓 A 讀取，再讓 B 嘗試讀取。開啟鎖之後可以重做同一操作。");
    }
    function advance(thread) {
      const {id} = thread;
      const protectedSection = lock.value==="mutex";
      if (protectedSection && owner && owner!==id) {
        paint(id+" 等待。"+owner+" 持有鎖，請先繼續讓 "+owner+" 完成。");
        return;
      }
      if (thread.next===0) {
        if (protectedSection) owner = id;
        thread.value = shared;
        history.push(id+" 讀取 count = "+thread.value);
      } else if (thread.next===1) {
        thread.value++;
        history.push(id+" 將自己的快照加到 "+thread.value);
      } else {
        shared = thread.value;
        owner = null;
        history.push(id+" 寫回 count = "+shared+(protectedSection ? "，釋放鎖" : ""));
      }
      thread.next++;
      paint(history.at(-1));
    }
    lock.addEventListener("change",reset);
    lab.addEventListener("click",event=>{
      const control = event.target.closest("button");
      if (!control || !lab.contains(control) || control.disabled) return;
      const {c6Choice,c6Action} = control.dataset;
      if (c6Choice!==undefined) answer(lab,quiz,Number(c6Choice));
      else if (c6Action?.startsWith("hint-")) hint(lab,quiz,Number(c6Action==="hint-two"));
      else if (c6Action==="reset") reset();
      else if (c6Action==="thread-a" || c6Action==="thread-b") {
        const index = Number(c6Action==="thread-b");
        advance(threads[index]);
        if (control.disabled) (controls[1-index].disabled ? controls[2] : controls[1-index]).focus({preventScroll:true});
      }
    });
    reset();
  }
};

const resolution = walkthrough(cases(["first","合併兩個子句"],["refute","繼續推到空子句"]),kind=>{
  const expressions = [["P","Q"],["R","¬Q"],["¬R"],["¬P"]];
  const asText = literals=>literals.join(" ∨ ") || "□ 空子句";
  const resolve = (first,second,literal)=>{
    const opposite = literal.startsWith("¬") ? literal.slice(1) : "¬"+literal;
    return [...new Set([...first.filter(value=>value!==literal),...second.filter(value=>value!==opposite)])];
  };
  const merge=(title,left,right,literal,explanation)=>{
    const output = resolve(left,right,literal);
    return [stage(title,trace(chip("輸入一",asText(left)),chip("輸入二",asText(right)),chip("解析後",asText(output),"c6-live")),explanation),output];
  };
  const [first,pr] = merge("消去 Q 與 ¬Q",expressions[0],expressions[1],"Q","P 與 R 都留下，所以兩者至少有一個成立。");
  const [second,p] = merge("消去 R 與 ¬R",pr,expressions[2],"R","¬R 是單一文字，消去之後只留下 P。");
  const [third] = merge("消去 P 與 ¬P",p,expressions[3],"P","子句已無任何可為真的文字。得到空子句，說明這組前提不可同時成立。");
  return [
    stage("讀出前提",trace(...expressions.slice(0,kind==="first" ? 2 : 4).map((values,index)=>chip("子句 "+(index+1),asText(values)))),
      "子句裡的 ∨ 表示「或」。找兩個不同子句中的互補文字。"),
    first,...(kind==="refute" ? [second,third] : [])
  ];
},()=>["第一次可以消去什麼？",["P 與 R","Q 與 ¬Q","P 與 Q"],1,
  ["找一樣的字母。","同一個字母要一邊肯定、另一邊否定。"],"Q 與 ¬Q 是互補文字。"]);

const family = [["ana","bo"],["ana","di"],["bo","cy"],["di","eli"],["eli","fei"]];
const prolog = walkthrough(cases(["ana","grandparent(ana, Who)"],["di","grandparent(di, Who)"],["cy","grandparent(cy, Who)"]),name=>{
  const state = [stage("讀入查詢",code(family.map(([first,second])=>"parent("+first+", "+second+").").join("\n")+
    "\n\ngrandparent(X, Z) :- parent(X, Y), parent(Y, Z).\n?- grandparent("+name+", Who)."),"規則中的逗號表示兩個子目標都需要為真。查詢送進 X 的值，並保留 Who 等待繫結。")];
  const results = [];
  for (const [,middle] of family.filter(([first])=>first===name)) {
    state.push(stage("比對第一個子目標",trace(chip("已知 X",name),chip("繫結 Y",middle,"c6-live")),"找到 parent("+name+", "+middle+") 這個事實。接著去找 "+middle+" 的子女。"));
    const next = family.filter(([first])=>first===middle);
    for (const [,child] of next) {
      results.push(child);
      state.push(stage("比對第二個子目標",trace(chip("目前的 Y",middle),chip("回傳 Who",child,"c6-live")),"找到 parent("+middle+", "+child+")。兩個子目標已成立，再回頭找其餘可能的 Y 或 Who。"));
    }
  }
  state.push(stage("回傳符合的解",results.length ? trace(...results.map((value,index)=>chip("解 "+(index+1),value,"c6-live"))) : empty("找不到符合的事實。"),
    results.length ? "回溯能嘗試其他的事實配對。回傳 Who，規則內部的 Y 只用來找解。" : "第一個 parent 子目標就找不到匹配，因此沒有 Who 的解。"));
  return state;
},name=>["這個查詢會找到幾個 Who？",["0 個","1 個","2 個"],{cy:0,di:1,ana:2}[name],
  ["先在事實裡找 X 的直接子女。","每個符合的直接子女都可當 Y，再查有沒有符合 Y 的子女。"],"把兩段符合的 parent 關係串起來，就是祖孫關係。"]);

const challenges = Chapter6Challenges.create({button,code,treeMarkup,useCases});

const traceLabs = Chapter6TraceLabs.create({button,styledCode,treeMarkup,useCases});

const treeExam = Chapter6TreeExam.create({button,code,treeMarkup});
const pseudocodeLab = Chapter6PseudocodeLab.create({button,code,useCases});

const activities = [
  ["array-layout",12,"列優先陣列定位","ARRAY · MEMORY","用 2025 原題的位移 87，猜它在哪一列，再用圖找欄。","方格裡是元素位置。最後才代入題目指定的值公式。","C 陣列資料依列優先排列，每列 20 格。可切換另一道原題或換列邊界。","87 位於 data[4][7]，原題讀出的值是 174。",arrayLayout],
  ["loop-control",19,"迴圈走到哪一步","CONTROL FLOW","先猜本體會跑幾次，再按下一步。","Count、sum 和判斷次數會各自更新。","for 依圖使用 Count 從 1 到 3。while 和 do–while 都比較初始條件為假的情況。","for 本體執行三次，判斷四次。初始條件為假時，while 零次，do–while 一次。",loopControl],
  ["pseudocode-cpp",19,"從虛擬碼寫成 C++","PSEUDOCODE · C++","先讀循序搜尋的虛擬碼，再補上 for 的條件與更新式。","用空陣列和最後一項命中的情況，找出哪一步多做或少做一次。","完成循序搜尋、陣列加總與反向搜尋的 C++ 迴圈，然後逐步追蹤測資。","每組都會比對預期輸出與實際結果。失敗時會顯示錯在哪一組，以及對應的步驟。",pseudocodeLab],
  ["call-stack",23,"函式呼叫堆疊","CALL STACK · SCOPE","逐行追蹤 main、f 和 g，猜 ++x 修改誰的值。","注意堆疊頂端的函式，以及回傳值的目的行。切換 f 的參數寫法比較輸出。","用同一個 C++ 程式比較傳值與傳參考。g 的內層區塊還有一個同名變數。","g 先回到 f 的第 11 行，f 再回到 main 的第 16 行。兩種寫法輸出 4 15 和 5 15。",traceLabs.callStack],
  ["hand-output",23,"手算程式輸出","TRACE · WRITE THE OUTPUT","先填兩個中途的值和完整輸出，再核對作答。","看 f 的 x 是副本或別名，再追 g 在第 6 行退出內層區塊後讀到哪個 x。","三題共用同一個 C++ 程式結構，可切換初值與參數寫法。","第一個有差異的答案會對到實際行號。打開堆疊即可逐行核對。",traceLabs.handOutput],
  ["parameter-passing",25,"追蹤傳值與傳參考","CALLER · CALLEE","從 n = 5 開始，分別試 int x 和 int& x。","兩邊數字相同時，仍要看欄位代表兩份資料或同一份資料。","C++ 呼叫相同的 bump(n)，函式本體只做 ++x。","傳值結束後 n 是 5，傳參考結束後 n 是 6。",parameters],
  ["compiler-pipeline",28,"編譯器工作台","SOURCE · EXECUTION","先算預設程式，從詞彙走到執行。再試一個會出錯的範例。","同一行程式一路換表示。找第一次停住的階段，並查看原始碼標記。","在瀏覽器執行有限的教學指令集。可改一個整數指派的文字，並逐步看分析或堆疊的結果。","預設式子把 14 寫進 x。@、缺運算元、名稱未宣告以及除零，分別在詞彙、語法、語意、執行時停下。",{render:compilerRender,bind:bindCompiler}],
  ["debug-challenge",28,"編譯除錯挑戰","DIAGNOSE · REPAIR","先找最早出錯的階段，再修改程式，跑兩組測試。","光看最初的錯誤位置還不夠。也要對照不同輸入的預期與實得。","使用編譯器工作台的教學語言。每一關的目標與測試輸入都先給你。","依序練習詞彙、語法、語意和執行期錯誤。兩組測試皆達到預期才通關。",challenges.diagnose],
  ["build-linking",43,"在哪裡建置，在哪裡執行","HOST · TARGET","切換交叉編譯和共享庫缺少兩個情境，追到載入器。","觀察 host、target 和函式庫的角色各在哪一步派上用場。","教學程式呼叫外部函式 print_number，第三方函式庫可靜態合入或動態提供。","交叉編譯產物要在相容 target 執行。動態連結保留環境需要滿足的函式庫依賴。",linking],
  ["virtual-machine",47,"從直譯走到 JIT","BYTECODE · NATIVE CODE","切換呼叫兩次與五次，找出何時生成本機碼。","執行方式變了，twice(n) 的結果仍為 2n。","用固定次數示範熱路徑。這是教學模型，實際 JVM 的經驗法則因實作而異。","五次情境從第 4 次開始用本機碼。位元組碼仍是共用的輸入。",virtualMachine],
  ["cfg-tree",64,"沿文法展開一棵樹","GRAMMAR · PARSE TREE","先用 x + y * z 找根，接著換 2025 原題重畫。","依箭頭辨認 Expression、Term 和 Factor。最後由左至右讀葉節點。","採用圖示規則與原題規則的同一分組結構，保留考題要求的非終結符。","兩種情境最外層都是加法。葉節點須和給定式子的 token 順序一致。",cfg],
  ["cfg-challenge",64,"自己畫語法樹","GRAMMAR · BUILD A TREE","從 2025 年原題開始，逐一為每個節點選產生式。","看目前節點涵蓋哪些字元。交卷時比對葉節點的順序。","保留原題的 Expression、Term、Factor、OP1、OP2 規則。另有講義式和右遞迴延伸題。","原題根節點是 Expression。它以 OP1 產生加號，左右各有一個乘法項。",challenges.derive],
  ["cfg-exam",64,"語法樹原題作答","PAST EXAM · PARSE TREE","照 2025 年原題的文法展開整棵樹，再按交卷。","核對根節點、產生式與從左至右讀出的葉節點。","從同一題的 Expression、Term、Factor、OP1、OP2 文法選規則。","完成後可按批改結果回到最早分歧的節點，重畫那個分支。",treeExam],
  ["tree-compare",64,"剖析樹與 AST 對照","PARSE TREE · AST","點 2025 年原題的加號與 OP1，觀察另一棵樹如何標出對應位置。","文法層和算式結構各有用途。看原式中的幾個 token 被選中。","兩棵樹從同一組產生式推導。可切換原題、講義題和右遞迴題。","AST 保留加號與兩個乘法子樹。原題要求的剖析樹還要保留 Expression、Term、Factor 與 OP。",traceLabs.compare],
  ["dangling-else",66,"把 else 配回正確的 if","GRAMMAR · BRANCH", "用 B1 為假比較兩種 else 歸屬，猜 S2 會不會執行。","B1 為假時內層不會被判斷，先找出把 S2 放到哪一層。","用明確的大括號強制表示投影片的兩種樹。","B1 為假時，只有配給外層的 else 會執行 S2。",dangling],
  ["object-state",84,"兩個物件各自有狀態","CLASSES · INSTANCES","先呼叫 A.increment()，再改用 B。最後試直接碰 private 欄位。","同一個方法由不同實例接收時，會更新不同欄位。","建構 A(0) 和 B(10)。這兩個實例的計數欄位都受到類別介面保護。","對 A 加一時，B 仍為 10。直接從外部改 private 欄位會被拒絕。",objects],
  ["thread-lock",93,"重現遺失更新","THREADS · LOCKS","先讓 A 與 B 都讀到舊值，再各自做完。重做時加上鎖。","誰讀到了哪個值？誰真正把值寫回共享 count？","可任意選擇下一步由 A 或 B 執行。用讀、改、寫的教學模型示範交錯。","先各讀到 0 可讓最後只留下 1。用同一把鎖保護整段，會留下 2。",scheduleScene],
  ["resolution-proof",96,"一步一步推出矛盾","CLAUSES · RESOLUTION","找可以成對消去的文字。切到完整情境，試著推出空子句。","每步消去一對，留在結果裡的文字繼續用 ∨ 連接。","從 p.95 的一對子句開始，再加入 p.96 的兩個單一文字子句。","依序消去 Q、R、P 可得到空子句，這組前提不可滿足。",resolution],
  ["prolog-query",97,"讓 Prolog 規則找出多組解","FACTS · QUERIES","查詢 ana 的孫輩。找完第一組後繼續，觀察回溯如何找下一組。","每次先繫結中間變數 Y，再回傳真正的查詢變數 Who。","五個 parent 事實和一條 grandparent 規則。可切換會回傳兩解、一解或零解的查詢。","ana 有 cy 和 eli 兩個解。di 有 fei 一解，cy 沒有解。",prolog]
].map(([concept,page,title,category,task,observation,intro,check,scene]) => ({
  concept,page,title,category,intro,starter:[task,observation,check],scene
}));
StudyActivities.register("lecture-07",activities);
})();
