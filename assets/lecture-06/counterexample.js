"use strict";

const StudyBinaryCounterexample = (() => {
  const {escape:esc} = StudySite;
  const bugs = {
    left:{label:"左界多跳一格",hint:"找一個剛好在第一次比較的中點右邊一格的目標。",example:[[2,4,7,9],7]},
    right:{label:"右界多退一格",hint:"找一個剛好在第一次比較的中點左邊一格的目標。",example:[[2,4,7,9,13],4]},
    stop:{label:"只剩一格就停止",hint:"把陣列縮到只有一項，看看它有沒有被比較。",example:[[5],5]}
  };
  const control = (id,label,primary=false) =>
    `<button type="button" class="c6-control${primary ? " c6-primary" : ""}" data-ce="${id}">${label}</button>`;
  const integer = /^-?\d+$/;
  function readValues(array,target) {
    const tokens = array.trim().split(/[\s,]+/);
    if (tokens.length>16 || tokens.some(value=>!integer.test(value) || !Number.isSafeInteger(Number(value)))) {
      return {error:"請輸入 1 到 16 個整數，用空格或逗號隔開。"};
    }
    const values = tokens.map(Number);
    if (values.some((value,index)=>index>0 && value<values[index-1])) return {error:"請先把陣列按照由小到大排列。"};
    if (!integer.test(target) || !Number.isSafeInteger(Number(target))) return {error:"目標請填整數。"};
    return {values,target:Number(target)};
  }

  function trace(values,target,bug) {
    let left=0, right=values.length-1, comparisons=0, answer=-1;
    const frames = [];
    const save = (title,detail,{mid=-1,lost=[],line=0,done=false,miss=false}={}) =>
      frames.push({left,right,mid,lost,line,title,detail,done,miss,comparisons});
    const matches = (low,high)=>values.flatMap((value,index)=>index>=low && index<=high && value===target ? [index] : []);
    save("選定完整的候選區間","閉區間 [L, R] 的兩端都算候選。");
    while (bug==="stop" ? left<right : left<=right) {
      const mid=left+Math.floor((right-left)/2);
      const value=values[mid];
      comparisons++;
      save("比較 a["+mid+"] 和 "+target,"a["+mid+"] = "+value+"。",{mid,line:2});
      if (value===target) {
        answer=mid;
        save("找到目標","回傳索引 "+mid+"。",{mid,line:3,done:true});
        break;
      }
      const remaining=matches(left,right);
      const goesRight=value<target;
      const expected=goesRight ? mid+1 : mid-1;
      if (goesRight) left=mid+(bug==="left" ? 2 : 1);
      else right=mid-(bug==="right" ? 2 : 1);
      const lost=remaining.filter(index=>index<left || index>right);
      const direction=goesRight ? "L" : "R";
      const update=goesRight ? left : right;
      const eliminated=lost.length>0 && matches(left,right).length===0;
      save(eliminated ? "最後一個匹配被排除" : "更新 "+direction+" 到 "+update,
        value+(goesRight ? " < " : " > ")+target+"。這一輪應將 "+direction+" 更新為 "+expected+"，實際寫入 "+update+"。"+
        (eliminated ? " 索引 "+lost.join("、")+" 的值等於目標，但後面已不會比較到它。" :
          lost.length ? " 有匹配被排除，區間裡還有另一個相同值。" : ""),
        {lost,line:goesRight ? 4 : 5,miss:eliminated});
    }
    if (answer===-1) {
      const lost=left===right && values[left]===target ? [left] : [];
      save(lost.length ? "最後一格還沒比較" : "搜尋結束","迴圈停止並回傳 −1。"+
        (lost.length ? " L = R = "+left+"，這格依然在閉區間內，而且值等於目標。" : ""),
        {line:lost.length ? 1 : 6,lost,done:true,miss:lost.length>0});
    }
    return {frames,answer,comparisons};
  }

  function render() {
    return `<div class="c6-lab ce-lab" data-counterexample>
      <div class="c6-top"><div><span class="c6-eyebrow">BINARY SEARCH</span><h3>找出二元搜尋的反例</h3></div>
      <label class="c6-select">程式版本<select name="bug">${Object.entries(bugs).map(([id,bug])=>`<option value="${id}">${bug.label}</option>`).join("")}</select></label></div>
      <div class="c6-challenge-body">
        <p class="ce-task">想一組陣列中有目標、程式卻找不到的測資。先從左界更新的情境試一次。</p>
        <form class="c6-challenge-block ce-form">
          <label>已排序的陣列<input class="c6-repair-input" name="array" value="2, 4, 7, 9, 13" maxlength="288" spellcheck="false"></label>
          <label>目標值<input class="c6-repair-input" name="target" value="7" maxlength="17" spellcheck="false"></label>
          <div class="c6-challenge-actions"><button type="submit" class="c6-control c6-primary">用這組測資試跑</button>
            ${control("hint","提示")}${control("sample","帶入反例")}</div>
        </form>
        <p data-ce-message role="status"></p>
        <div class="ce-grid">
          <div><h4>待檢查的程式</h4><ol class="ce-code" data-ce-code></ol></div>
          <div><h4>候選區間與索引</h4><div class="ce-board" data-ce-board></div></div>
        </div>
        <section class="c6-challenge-block"><h4 data-ce-title></h4><p data-ce-detail></p>
          <div class="c6-challenge-actions">
            ${control("back","← 上一步")}${control("next","下一步 →",true)}<span data-ce-position></span></div>
        </section>
        <div data-ce-score aria-live="polite"></div>
      </div></div>`;
  }
  function bind(element) {
    const lab=element.querySelector("[data-counterexample]");
    const form=lab.querySelector("form");
    const select=lab.querySelector("select");
    const message=lab.querySelector("[data-ce-message]");
    const score=lab.querySelector("[data-ce-score]");
    const code=lab.querySelector("[data-ce-code]");
    const back=lab.querySelector('[data-ce="back"]');
    const next=lab.querySelector('[data-ce="next"]');
    let values,target,broken,correct,runBug,lossIndex,index=0;
    function paint() {
      const frame=broken.frames[index];
      const rule=runBug;
      const lines=["L = 0; R = n - 1;",`while (L ${rule==="stop" ? "<" : "<="} R) {`,
        "  mid = L + (R - L) / 2;","  if (a[mid] == target) return mid;",
        `  if (a[mid] < target) L = mid + ${rule==="left" ? 2 : 1};`,
        `  else R = mid - ${rule==="right" ? 2 : 1};`,"} return -1;"];
      code.innerHTML=lines.map((line,n)=>`<li${n===frame.line ? ' aria-current="step"' : ""}><code>${esc(line)}</code></li>`).join("");
      lab.querySelector("[data-ce-board]").innerHTML=values.map((value,i)=>{
        const state=frame.lost.includes(i) ? "lost" : i===frame.mid ? (frame.done ? "answer" : "compare") : i>=frame.left && i<=frame.right ? "candidate" : "outside";
        const label={lost:"漏掉",compare:"mid",answer:"找到",candidate:"候選",outside:"已排除"}[state];
        return `<div data-state="${state}"><small>索引 ${i}</small><strong>${value}</strong><small>${label}</small></div>`;
      }).join("");
      lab.querySelector("[data-ce-title]").textContent=frame.title;
      lab.querySelector("[data-ce-detail]").textContent=frame.detail;
      lab.querySelector("[data-ce-position]").textContent=(index+1)+" / "+broken.frames.length+" · ["+frame.left+", "+frame.right+"]";
      back.disabled=index===0;
      next.disabled=frame.done;
      const failed=correct.answer!==-1 && broken.answer===-1;
      score.innerHTML=frame.done ? `<section class="c6-challenge-block" data-ce-result="${failed ? "counterexample" : "same"}">
        <h4>${failed ? "找到反例" : "這次兩種寫法的查找結論相同"}</h4>
        <p>錯誤版回傳 ${broken.answer}（比較 ${broken.comparisons} 次）。正確版回傳 ${correct.answer}（比較 ${correct.comparisons} 次）。</p>
        ${failed ? `<p>第 ${lossIndex+1} 步漏掉目標。</p>${control("loss","回到漏掉答案的那一步")}` : ""}</section>` : "";
    }
    function run() {
      const input=readValues(form.elements.array.value,form.elements.target.value.trim());
      if (input.error) { message.textContent=input.error; return; }
      ({values,target}=input);
      runBug=select.value;
      broken=trace(values,target,runBug);
      lossIndex=broken.frames.findIndex(row=>row.miss);
      correct=trace(values,target);
      index=0;
      message.textContent="這輪目標是 "+target+"。按「下一步」追蹤區間。";
      paint();
    }
    form.addEventListener("submit",event=>{event.preventDefault();run();});
    form.addEventListener("input",()=>{message.textContent="測資已修改。按「用這組測資試跑」更新下方步驟。";});
    select.addEventListener("change",run);
    lab.addEventListener("click",event=>{
      const action=event.target.closest("[data-ce]")?.dataset.ce;
      if (action==="hint") message.textContent=bugs[select.value].hint;
      else if (action==="sample") {
        const [values,target]=bugs[select.value].example;
        form.elements.array.value=values.join(", ");
        form.elements.target.value=target;
        run();
      } else if (action==="back" || action==="next") {
        index+=action==="next" ? 1 : -1;
        paint();
      } else if (action==="loss") {
        index=lossIndex;
        paint();
        (next.disabled ? back : next).focus({preventScroll:true});
      }
    });
    run();
  }
  return {
    page:39,concept:"binary-counterexample",title:"找出二元搜尋的反例",
    intro:"在有序陣列裡找目標，找出哪一種邊界寫法會漏掉候選項目。",
    starter:["自己換陣列和目標，讓程式回傳 −1，但目標確實存在。","從第一次更新 L 或 R 開始，找哪一格還應該留在候選區間。","閉區間納入左右端。往右走時 L = mid + 1，往左走時 R = mid − 1，L = R 時仍要比較。"],
    scene:{render,bind}
  };
})();
