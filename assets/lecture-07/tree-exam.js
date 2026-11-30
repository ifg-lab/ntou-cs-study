"use strict";

const Chapter6TreeExam = (() => {
  const {escape:esc,courseLink} = StudySite;
  const maxExpansions = 28;
  const {grammar,expressions,parseDerivation} = Chapter6Challenges;
  const target = expressions.find(([id])=>id==="exam")[2];
  const makeNode = value => ({value,pending:Object.hasOwn(grammar,value)});
  function pending(node) {
    if (node.pending) return node;
    for (const child of node.children ?? []) {
      const next = pending(child);
      if (next) return next;
    }
    return null;
  }
  function firstDifference(actual,expected) {
    const children = actual.children ?? [];
    if (children.map(node=>node.value).join(" ")!==expected.children.map(node=>node.value).join(" ")) return {actual,expected};
    for (const [index,child] of children.entries()) {
      const difference=firstDifference(child,expected.children[index]);
      if (difference) return difference;
    }
    return null;
  }
  function leaves(node) {
    return node.children ? node.children.flatMap(leaves) : [node.value];
  }
  const production = (symbol,childNames)=>symbol+" → "+childNames.join(" ");
  const describe = node => production(node.value,(node.children ?? []).map(child=>child.value));

  function create({button,code,treeMarkup}) {
    function render() {
      const rules=Object.entries(grammar).map(([symbol,rules])=>symbol+" → "+rules.map(rule=>rule.join(" ")).join(" | ")).join("\n");
      return `<div class="c6-lab c6-exam-tree" data-c6-tree-exam>
        <div class="c6-top"><div><span class="c6-eyebrow">2025 第三次小考 · 第 9 題</span><h3>語法樹原題作答</h3></div>
          <a class="c6-control c6-review-back" href="${courseLink("lecture-07","learn","grammar",64,"cfg-challenge")}">逐步練習</a></div>
        <div class="c6-challenge-body">
          <p class="ce-task">依題目文法畫出 <code>${target}</code> 的完整剖析樹。每個分支都展開成終結符之後，再交卷核對。</p>
          <details class="c6-grammar-reference" open><summary>題目文法</summary>${code(rules)}</details>
          <div class="c6-derive-layout">
            <section class="c6-challenge-block c6-derive-controls">
              <label>起始節點<select class="ce-select" data-tree-exam-root>
                <option>Expression</option><option>Term</option><option>Factor</option>
              </select></label>
              <div class="c6-challenge-actions">${button("撤回一步","exam-undo")}${button("重畫","exam-reset")}</div>
              <div data-tree-exam-choices></div>
              <p data-tree-exam-progress role="status"></p>
            </section>
            <div class="c6-derive-visual"><div class="c6-derive-heading"><h4>我的剖析樹</h4>
              ${button("縮排檢視","exam-layout")}</div><div data-tree-exam-visual></div></div>
          </div>
          <div data-tree-exam-report role="status"></div>
        </div></div>`;
    }

    function bind(element) {
      const lab=element.querySelector("[data-c6-tree-exam]");
      const rootSelect=lab.querySelector("[data-tree-exam-root]");
      const choices=lab.querySelector("[data-tree-exam-choices]");
      const view=lab.querySelector("[data-tree-exam-visual]");
      const report=lab.querySelector("[data-tree-exam-report]");
      const undo=lab.querySelector('[data-c6-action="exam-undo"]');
      const layout=lab.querySelector('[data-c6-action="exam-layout"]');
      const expected=parseDerivation(target.split(" "));
      let root,current,mismatch,history,outline=false;
      function paintTree() {
        layout.textContent=outline ? "樹狀圖" : "縮排檢視";
        if (outline) {
          const indent=node=>`<li><code${node===current ? " data-c6-active" : ""}>${esc(node.value)}</code>${node.pending ? " · 待展開" : ""}
            ${node.children ? `<ul>${node.children.map(indent).join("")}</ul>` : ""}</li>`;
          view.innerHTML=`<ul class="c6-tree-outline" tabindex="0" aria-label="我的樹縮排檢視">${indent(root)}</ul>`;
        } else {
          view.innerHTML=treeMarkup(root,current);
          const node=view.querySelector("[data-c6-active]");
          const frame=view.querySelector(".c6-tree-wrap");
          if (node) {
            const pin=node.getBoundingClientRect(), region=frame.getBoundingClientRect();
            if (pin.left<region.left || pin.right>region.right) frame.scrollLeft+=pin.left+pin.width/2-region.left-region.width/2;
            if (pin.top<region.top || pin.bottom>region.bottom) frame.scrollTop+=pin.top+pin.height/2-region.top-region.height/2;
          }
        }
      }
      function paint() {
        current=pending(root);
        rootSelect.disabled=history.length>0;
        undo.disabled=history.length===0;
        lab.querySelector("[data-tree-exam-progress]").textContent=current ? "已展開 "+history.length+" 次，自左至右繼續。" : "所有分支已展開，可以交卷。";
        paintTree();
        choices.innerHTML=current ? `<fieldset class="c6-rule-select"><legend>展開 ${esc(current.value)}</legend>
          <div class="c6-rule-options">${grammar[current.value].map((rule,index)=>
          `<button type="button" class="c6-control" data-tree-exam-choice="${index}" ${history.length>=maxExpansions ? "disabled" : ""}>${esc(production(current.value,rule))}</button>`).join("")}</div></fieldset>`
          : `<div class="c6-challenge-actions">${button("交卷並逐項批改","exam-submit",true)}</div>`;
        if (current && history.length>=maxExpansions) choices.insertAdjacentHTML("beforeend",
          '<p class="c6-diagnostic">目前的樹太深。請撤回幾步，讓分支走到終結符。</p>');
      }
      function clearGrade() {
        mismatch=undefined;
        report.replaceChildren();
      }
      function reset() {
        root=makeNode(rootSelect.value);
        history=[];
        clearGrade();
        paint();
      }
      function grade() {
        const correctRoot=root.value===expected.value;
        mismatch=correctRoot ? firstDifference(root,expected) : undefined;
        const actual=leaves(root).join(" ");
        const checks=[
          ["根節點",correctRoot ? "pass" : "retry",correctRoot ? "以 Expression 開始。" : "你用了 "+root.value+"，題目指定 Expression。"],
          ["產生式",!correctRoot ? "waiting" : mismatch ? "retry" : "pass",!correctRoot ? "先修正根節點，再核對每一層。" :
            mismatch ? "最早分歧在 "+mismatch.actual.value+"。你用了 "+describe(mismatch.actual)+"，這題應用 "+describe(mismatch.expected)+"。" : "所有產生式都和這個字串的推導一致。"],
          ["葉節點順序",actual===target ? "pass" : "retry",actual===target ? "從左到右正好讀回 "+target+"。" : "你的樹讀出 "+actual+"，題目要的是 "+target+"。"]
        ];
        report.innerHTML=`<h4 tabindex="-1">${checks.every(([,status])=>status==="pass") ? "整棵樹都正確" : "依序檢查這三項"}</h4>
          <ol class="c6-exam-checks">${checks.map(([label,status,detail])=>
          `<li class="c6-challenge-feedback" data-feedback="${status}"><strong>${status==="pass" ? "通過" : status==="waiting" ? "待檢查" : "需要修改"} · ${label}</strong><p>${esc(detail)}</p></li>`).join("")}</ol>
          ${mismatch ? button("回到最早分歧的節點","exam-repair",true) : !correctRoot ? button("重選根節點","exam-reset") : ""}`;
        const heading=report.querySelector("h4");
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:"nearest"});
      }
      rootSelect.addEventListener("change",reset);
      lab.addEventListener("click",event=>{
        const control=event.target.closest("button");
        if (!control || !lab.contains(control) || control.disabled) return;
        const {c6Action,treeExamChoice}=control.dataset;
        if (treeExamChoice!==undefined && current) {
          current.children=grammar[current.value][Number(treeExamChoice)].map(makeNode);
          current.pending=false;
          history.push(current);
          clearGrade();
          paint();
        } else if (c6Action==="exam-layout") {
          outline=!outline;
          paintTree();
          return;
        } else if (c6Action==="exam-undo" && history.length) {
          const last=history.pop();
          last.pending=true;
          delete last.children;
          clearGrade();
          paint();
        } else if (c6Action==="exam-reset") {
          rootSelect.value="Expression";
          reset();
          rootSelect.focus({preventScroll:true});
          return;
        } else if (c6Action==="exam-submit" && !current) {
          grade();
          return;
        } else if (c6Action==="exam-repair" && mismatch) {
          const node=mismatch.actual;
          const discard=new Set();
          function collect(branch) {
            discard.add(branch);
            branch.children?.forEach(collect);
          }
          collect(node);
          history=history.filter(branch=>!discard.has(branch));
          node.pending=true;
          delete node.children;
          clearGrade();
          paint();
        } else return;
        choices.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
      });
      reset();
    }
    return {render,bind};
  }
  return {create};
})();
