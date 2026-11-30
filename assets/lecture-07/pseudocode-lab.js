"use strict";

const Chapter6PseudocodeLab = (() => {
  const {escape:esc} = StudySite;
  const tasks = [
    {
      id:"find-first",title:"循序搜尋 · 找第一個",initial:0,reverse:false,
      pseudocode:["從索引 0 開始。","索引還在範圍內時，比對該項與 target。","相等就回傳索引，否則往下一項。","走完都找不到時回傳 −1。"],
      body:["        if (a[i] == target) return i;"],fallback:-1,
      cases:[["空陣列",[],7],["唯一項命中",[7],7],["只有一項但找不到",[4],7],["有重複值",[2,7,7,9],7],["最後一項命中",[3,5,9],9],["多項皆不符",[2,4,6,8],5]],
      expected:(values,target)=>values.indexOf(target)
    },
    {
      id:"sum",title:"累計加總 · 每項一次",initial:0,reverse:false,
      pseudocode:["先把 total 設成 0。","從索引 0 起依序走訪每一項。","每次把當前值加進 total。","最後回傳 total。"],
      body:["        total += a[i];"],fallback:0,
      cases:[["空陣列",[]],["單個負數",[-8]],["正負混合",[5,-2,4]],["中間有 0",[-3,0,4,8]],["全部為負",[-2,-4,-7]]],
      expected:values=>values.reduce((sum,n)=>sum+n,0)
    },
    {
      id:"find-last",title:"反向搜尋 · 找最後一個",initial:"n - 1",reverse:true,
      pseudocode:["從最後一個索引開始。","索引還在範圍內時，比對該項與 target。","相等就回傳索引，否則往前一項。","走完都找不到時回傳 −1。"],
      body:["        if (a[i] == target) return i;"],fallback:-1,
      cases:[["空陣列",[],2],["單元素",[2],2],["第 0 項命中",[2,6,9],2],["重複值",[2,7,7,9],7],["找不到目標",[1,4,7],5]],
      expected:(values,target)=>values.lastIndexOf(target)
    }
  ];
  const ops = {"<":(x,y)=>x<y,"<=":(x,y)=>x<=y,">":(x,y)=>x>y,">=":(x,y)=>x>=y,"==":(x,y)=>x===y,"!=":(x,y)=>x!==y};
  const atomPattern = /^(?:i|n|0|[1-9]\d{0,5})$/;
  const digits = /^(?:0|[1-9]\d{0,5})$/;
  const tokenize = source=>source.match(/\+\+|--|\+=|-=|<=|>=|==|!=|\d+|\S/g) ?? [];
  const read = (token,i,n)=>token==="i" ? i : token==="n" ? n : Number(token);
  function unwrap(tokens) {
    let current=tokens;
    while (current[0]==="(" && current.at(-1)===")") {
      let depth=0;
      const closing=current.findIndex(char=>{
        depth+=char==="(" ? 1 : char===")" ? -1 : 0;
        return depth===0;
      });
      if (closing!==current.length-1) break;
      current=current.slice(1,-1);
    }
    return current;
  }
  function atom(tokens) {
    const [first,second]=tokens;
    if (tokens.length===1 && atomPattern.test(first)) return (i,n)=>read(first,i,n);
    if (tokens.length===2 && first==="-" && digits.test(second)) return ()=>-Number(second);
    return null;
  }
  function operand(tokens) {
    const expression=unwrap(tokens);
    const constant=atom(expression);
    if (constant) return constant;
    const index=expression[0]==="-" ? 2 : 1;
    const op=expression[index];
    if (op!=="+" && op!=="-") return null;
    const left=atom(expression.slice(0,index)),right=atom(expression.slice(index+1));
    return left && right ? (i,n)=>left(i,n)+(op==="+" ? 1 : -1)*right(i,n) : null;
  }
  function compileCondition(raw) {
    const tokens=unwrap(tokenize(raw));
    const points=tokens.flatMap((token,index)=>Object.hasOwn(ops,token) ? [index] : []);
    if (points.length!==1) return null;
    const [index]=points;
    const left=operand(tokens.slice(0,index)),right=operand(tokens.slice(index+1));
    return left && right ? (i,n)=>ops[tokens[index]](left(i,n),right(i,n)) : null;
  }
  function compileUpdate(raw) {
    const tokens=tokenize(raw);
    if (tokens.length===2) {
      const shape=tokens.join(" ");
      if (shape==="++ i" || shape==="i ++") return i=>i+1;
      if (shape==="-- i" || shape==="i --") return i=>i-1;
    }
    const [name,op,...value]=tokens;
    if (name!=="i" || !["+=","-=","="].includes(op)) return null;
    const right=operand(value);
    if (!right) return null;
    return op==="=" ? right : (i,n)=>i+(op==="+=" ? 1 : -1)*right(i,n);
  }

  function simulate(task,values,target,condition,update) {
    const frames=[];
    const seen=new Set();
    const n=values.length;
    let i=task.reverse ? n-1 : task.initial, total=0;
    while (condition(i,n)) {
      if (i<0 || i>=n) {
        frames.push({i,text:"條件仍為真，但 a["+i+"] 超出陣列範圍。"});
        return {error:"索引越界",frames};
      }
      if (seen.has(i)) {
        frames.push({i,text:"又回到索引 "+i+"，條件仍為真。請檢查更新式。"});
        return {error:"迴圈無法結束",frames};
      }
      seen.add(i);
      if (task.id==="sum") {
        total+=values[i];
        frames.push({i,text:"讀取 a["+i+"] = "+values[i]+"，total 變成 "+total+"。"});
      } else {
        const found=values[i]===target;
        frames.push({i,text:"比較 a["+i+"] = "+values[i]+" 和 "+target+"。"+(found ? " 相符，回傳 "+i+"。" : " 不相符，繼續。")});
        if (found) return {value:i,frames};
      }
      i=update(i,n);
    }
    const value=task.id==="sum" ? total : task.fallback;
    frames.push({i,text:"這次判斷為假，跳出迴圈並回傳 "+value+"。"});
    return {value,frames};
  }

  function scaffold(task,condition,update) {
    const name=task.id==="sum" ? "long long sum(const std::vector<int>& a)" : "int find(const std::vector<int>& a, int target)";
    return [name+" {","    int n = static_cast<int>(a.size());",...(task.id==="sum" ? ["    long long total = 0;"] : []),
      "    for (int i = "+task.initial+"; "+condition+"; "+update+") {",
      ...task.body,"    }",task.id==="sum" ? "    return total;" : "    return -1;","}"].join("\n");
  }

  function create({code,button,useCases}) {
    const render = () => `<div class="c6-lab" data-loop-practice>
      <div class="c6-top"><div><h3>從虛擬碼寫成 C++</h3></div>
      <label class="c6-select">題目<select data-loop-task>${useCases(tasks.map(task=>[task.id,task.title]))}</select></label></div>
      <div class="c6-challenge-body">
        <div class="ce-grid"><section class="c6-challenge-block"><h4>虛擬碼</h4><ol data-loop-pseudocode></ol></section>
          <section class="c6-challenge-block"><h4>C++ 題目</h4><div data-loop-code></div></section></div>
        <form class="c6-challenge-block" data-loop-form><div class="ce-grid">
          <label>繼續迴圈的條件<input class="c6-repair-input" name="condition" maxlength="32" autocomplete="off" spellcheck="false" required aria-describedby="loop-subset"></label>
          <label>每輪的更新式<input class="c6-repair-input" name="update" maxlength="32" autocomplete="off" spellcheck="false" required aria-describedby="loop-subset"></label>
        </div>
        <p id="loop-subset"><code>i</code> 是目前的索引，<code>n</code> 是元素個數。這裡模擬兩格的 C++ 寫法，支援整數比較，以及 <code>++</code>、<code>--</code>、<code>+=</code>、<code>-=</code> 和指派。</p>
        <div class="c6-challenge-actions"><button class="c6-control c6-primary" type="submit">跑邊界測資</button>${button("給我提示","loop-hint")}</div>
        </form>
        <div data-loop-feedback role="status"></div>
        <div data-loop-cases></div>
        <div data-loop-trace></div>
      </div></div>`;

    function bind(element) {
      const lab=element.querySelector("[data-loop-practice]");
      const taskSelect=lab.querySelector("[data-loop-task]");
      const form=lab.querySelector("form");
      const feedback=lab.querySelector("[data-loop-feedback]");
      const results=lab.querySelector("[data-loop-cases]");
      const trace=lab.querySelector("[data-loop-trace]");
      let task, graded, active, index;

      function paintCode() {
        lab.querySelector("[data-loop-code]").innerHTML=code(scaffold(task,
          form.elements.condition.value.trim() || "/* 條件 */",form.elements.update.value.trim() || "/* 更新 */"));
      }
      function clearResults() {
        results.replaceChildren();
        trace.replaceChildren();
        feedback.replaceChildren();
        graded=[];
      }
      function reset() {
        task=tasks.find(item=>item.id===taskSelect.value);
        form.reset();
        clearResults();
        lab.querySelector("[data-loop-pseudocode]").innerHTML=task.pseudocode.map(line=>`<li>${esc(line)}</li>`).join("");
        paintCode();
      }
      function inspect() {
        const row=graded[active];
        const frame=row.run.frames[index];
        results.querySelectorAll("[data-loop-case]").forEach((control,i)=>control.setAttribute("aria-pressed",String(i===active)));
        const values=row.values;
        trace.innerHTML=`<section class="c6-challenge-block" aria-label="追蹤測資">
          <h4>${esc(row.label)}的步驟</h4>
          <p data-loop-empty hidden>這組是空陣列。</p><div class="ce-board">${values.map((value,i)=>`<div${i===frame.i ? ' data-state="compare"' : ""}><small>索引 ${i}</small><strong>${value}</strong></div>`).join("")}</div>
          <p><strong>i = ${frame.i} · n = ${values.length}</strong></p><p>${esc(frame.text)}</p>
          <nav class="c6-challenge-actions study-stepper" aria-label="測資步驟">${button("← 上一步","loop-back")}
          <span class="tool-status">${index+1} / ${row.run.frames.length}</span>${button("下一步 →","loop-next","c6-primary")}</nav></section>`;
        trace.querySelector("[data-loop-empty]").hidden=values.length>0;
        trace.querySelector('[data-c6-action="loop-back"]').disabled=index===0;
        trace.querySelector('[data-c6-action="loop-next"]').disabled=index===row.run.frames.length-1;
      }
      function show(kind,text) {
        feedback.innerHTML=`<p class="c6-challenge-feedback" data-feedback="${kind}">${esc(text)}</p>`;
      }

      form.addEventListener("submit",event=>{
        event.preventDefault();
        clearResults();
        const condition=compileCondition(form.elements.condition.value);
        const update=compileUpdate(form.elements.update.value);
        if (!condition || !update) {
          show("retry",!condition ? "條件需要一個比較式。請檢查 <、<=、>= 等比較符號和兩側的寫法。" :
            "更新式需要修改 i。請檢查 ++、--、+=、-= 或指定給 i 的寫法。");
          (condition ? form.elements.update : form.elements.condition).focus();
          return;
        }
        graded=task.cases.map(([label,values,target])=>{
          const expected=task.expected(values,target);
          const run=simulate(task,values,target,condition,update);
          return {label,values,target,expected,run,passed:run.value===expected};
        });
        const failed=graded.findIndex(row=>!row.passed);
        const passed=graded.filter(row=>row.passed).length;
        show(failed===-1 ? "pass" : "retry",passed+" / "+graded.length+" 組測資通過。"+
          (failed===-1 ? "你可以選一組核對執行過程。" : "先看第一組沒過的測資，再改條件或更新式。"));
        results.innerHTML=`<div class="loop-result-grid">${graded.map(({label,values,target,expected,run,passed},i)=>
          `<button type="button" class="c6-control" data-loop-case="${i}" data-result="${passed ? "pass" : "retry"}">
          <strong>${passed ? "通過" : "重試"} · ${esc(label)}</strong>
          <code>[${values.join(", ")}]${target===undefined ? "" : " · target = "+target}</code>
          <span>預期 ${expected} · ${run.error ? esc(run.error) : "實得 "+run.value}</span></button>`).join("")}</div>`;
        active=failed===-1 ? 0 : failed;
        index=failed===-1 ? 0 : graded[active].run.frames.length-1;
        inspect();
      });
      taskSelect.addEventListener("change",reset);
      form.addEventListener("input",()=>{clearResults();paintCode();});
      lab.addEventListener("click",event=>{
        const control=event.target.closest("button");
        if (!control || !lab.contains(control) || control.disabled) return;
        const {loopCase,c6Action}=control.dataset;
        if (loopCase!==undefined) {
          active=Number(loopCase);
          index=0;
          inspect();
        } else if (c6Action==="loop-hint") {
          show("hint",task.reverse ? "n 個元素的最後一格是 n−1。檢查第 0 格還要不要進入迴圈，以及每輪 i 往哪個方向移動。" :
            "n 個元素的最後一格是 n−1。想想 i 等於 n 時應該停止，還是可以再讀 a[i]。");
        } else if (c6Action==="loop-back" || c6Action==="loop-next") {
          index+=c6Action==="loop-next" ? 1 : -1;
          inspect();
          const keep=trace.querySelector(`[data-c6-action="${c6Action}"]`);
          const fallback=trace.querySelector("button:not(:disabled)");
          (keep.disabled ? fallback : keep)?.focus({preventScroll:true});
        }
      });
      reset();
    }

    return {render,bind};
  }
  return {create};
})();
