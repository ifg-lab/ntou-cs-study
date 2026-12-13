
"use strict";

const StudyTrace = (() => {
  const entries = {
    binary:{name:"二元搜尋",chapter:"Chapter 5",lesson:"#chapter-05/learn/recursion/37/binary-search",page:37},
    heap:{name:"最小堆積",chapter:"Chapter 7",lesson:"#chapter-07/learn/search-heap/46/heap-lab",page:46},
    linked:{name:"單向鏈結串列",chapter:"Chapter 7",lesson:"#chapter-07/learn/lists/24/linked-edit",page:24}
  };
  const addresses={C:"0x120",A:"0x280",F:"0x310",B:"0x400"};
  const positions=[[50,18],[25,50],[75,50],[12.5,82],[37.5,82],[62.5,82],[87.5,82]];
  const linkedPositions={C:15,A:38,F:62,B:85};
  const source = {
    binary:{ file:"lecture-06/code/binary-search.cpp",ranges:[[6,15]] },
    heap:{ file:"lecture-08/code/min-heap.cpp",ranges:[[6,15],[17,31]] },
    linked:{ file:"lecture-08/code/singly-linked-list.cpp",ranges:[[11,16],[18,23]] }
  };
  const scenarios={
    binary:[["入門 · 找 9",[2,4,7,9],9],["重複值 · 找第一個 7",[2,4,7,7,7,13,18,24,31],7],["找不到 · 找 10",[2,4,7,9],10]],
    heap:[["插入 2"],["取出最小值"]],
    linked:[["插入 B"],["刪除 B"]]
  };

  function searchScene(frame) {
    const { values,x,l,r,mid,ruled,rule,result }=frame;
    const held=r<values.length && values[r]===x;
    const slots=values.map((value,i)=>{
      const excluded=(i<l || i>=r) && !(held && i===r);
      const ruledNow=ruled && i>=ruled[0] && i<ruled[1];
      const status=result===i?"答案":ruledNow?"排除":mid===i && i>=l && i<r?"中點":held && i===r?"可能答案":excluded?"已排除":"候選";
      return '<div class="trace-slot'+(excluded?" is-out":"")+(ruledNow?" is-rule":"")+(status==="中點"?" is-focus":"")+(status==="答案"||status==="可能答案"?" is-result":"")+'">'+
        '<span class="trace-index">'+i+'</span><b>'+value+'</b><span class="trace-slot-caption">'+status+'</span></div>';
    });
    slots.push('<div class="trace-slot trace-sentinel" aria-label="索引 '+values.length+'，陣列之外"><span class="trace-index">'+values.length+'</span><b>∅</b><span class="trace-slot-caption">陣列外</span></div>');
    return '<p class="trace-scene-label"><span>已排序陣列</span><b>目標 '+x+'</b></p><div class="trace-slot-scroll" tabindex="0" aria-label="陣列，格子上方是從零起算的索引"><div class="trace-slots">'+slots.join("")+'</div></div>'+
      '<p class="trace-boundaries"><span><code>l = '+l+'</code> 左界</span><span><code>mid = '+(mid??"—")+'</code> 中間索引</span><span><code>r = '+r+'</code> 右界（不含）</span><span>已比較 '+frame.comparisons+' 次中點</span></p>'+
      (rule?'<p class="trace-rule">'+rule+'</p>':"");
  }

  function heapScene({ values,active=[] }) {
    const edges=values.slice(1).map((_,j)=>{
      const index=j+1, [x,y]=positions[index], p=Math.floor((index-1)/2), [px,py]=positions[p];
      return '<line x1="'+px+'" y1="'+py+'" x2="'+x+'" y2="'+y+'"'+(active.includes(index)&&active.includes(p)?' class="is-focus"':"")+'/>';
    }).join("");
    const nodes=values.map((value,i)=>{
      const [x,y]=positions[i];
      return '<div class="trace-tree-slot'+(active.includes(i)?" is-focus":"")+'" style="--place-x:'+x+'%;--place-y:'+y+'%">'+
        '<strong data-trace-value="tree-'+value+'">'+value+'</strong><small>'+i+'</small></div>';
    }).join("");
    return '<p class="trace-scene-label"><span>完全二元樹</span><b>根 '+values[0]+'</b></p><div class="trace-tree">'+
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+edges+'</svg>'+nodes+'</div>'+
      '<p class="trace-scene-label"><span>同一份陣列</span><b>從上到下，每層從左到右</b></p>'+
      '<div class="trace-slots trace-heap-array">'+values.map((value,i)=>'<div class="trace-slot'+(active.includes(i)?" is-focus":"")+'"><span class="trace-index">'+i+'</span><b data-trace-value="array-'+value+'">'+value+'</b></div>').join("")+'</div>';
  }

  function linkedScene({ next,reachable,focus,released }) {
    const paths=Object.entries(next).map(([from,to])=>{
      if(!to)return "";
      const start=linkedPositions[from], end=linkedPositions[to];
      // Route pointers in separate lanes. The arrowheads terminate above the target node.
      const lane=from==="A"?25:from==="C"?13:2;
      const edge=from===focus?"is-focus":reachable.includes(from)?"is-live":"is-detached";
      const tip=end>start?end-2:end+2;
      return '<path class="'+edge+'" d="M'+start+' 35 V'+lane+' H'+tip+' V34"/><path class="'+edge+'" d="m'+(tip-1.4)+' 30 1.4 4 1.4 -4"/>';
    }).join("");
    return '<p class="trace-scene-label"><span>記憶體位址圖</span><b>格子依位址排，箭頭表示 next</b></p><div class="trace-memory">'+
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+paths+'</svg>'+
      Object.entries(addresses).map(([node,addr])=>{
        const exists=Object.hasOwn(next,node), live=reachable.includes(node);
        return '<div class="trace-memory-node'+(focus===node?" is-focus":"")+(live?" is-live":"")+(exists?"":" is-empty")+'">'+
          '<small>'+addr+'</small><strong>'+(exists?node:"—")+'</strong><span>'+(exists?(node==="A"?"head · ":"")+(next[node]?"→ "+next[node]:"nullptr"):(released?"已釋放":"未配置"))+'</span></div>';
      }).join("")+'</div><p class="trace-traversal"><b>從 head 走訪</b><span>'+reachable.join(" → ")+' → nullptr</span></p>';
  }

  function render(root,mode,escape) {
    const id=Object.hasOwn(entries,mode)?mode:"binary";
    const entry=entries[id];
    const reduced=()=>document.documentElement.dataset.reduceMotion==="true"||matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene={binary:searchScene,heap:heapScene,linked:linkedScene}[id];
    const nav=Object.entries(entries).map(([name, item])=>'<a class="utility" href="#studio/trace/'+name+'"'+(name===id?' aria-current="page"':'')+'>'+item.name+'</a>').join("");
    let frames=[],program=[],cursor=0,hint=0,codeUnavailable=false,codeRange=source[id].ranges[0];
    root.innerHTML='<nav class="studio-choices" aria-label="同步圖解">'+nav+'</nav>'+
      '<section class="trace-intro"><div><p class="studio-kicker">'+entry.chapter+' · p.'+entry.page+'</p><h2>'+entry.name+'</h2></div>'+
      '<a class="utility" href="'+entry.lesson+'">↗ 原投影片與實驗</a></section>'+
      '<section class="trace-toolbar" aria-label="選擇範例"><div class="studio-actions">'+scenarios[id].map(([label],i)=>
        '<button type="button" class="utility" data-trace-example="'+i+'" aria-pressed="false">'+label+'</button>').join("")+'</div>'+
      (id==="binary"?'<details class="trace-input"><summary>用自己的數字</summary><form class="studio-form">'+
        '<label>由小到大排列的整數<input class="field" name="list" maxlength="80" autocomplete="off"></label>'+
        '<label>目標<input class="field" name="target" inputmode="text" maxlength="7" autocomplete="off"></label>'+
        '<button class="btn" type="submit">套用</button><p data-trace-error role="status"></p></form></details>':"")+'</section>'+
      '<div class="studio-cpp-layout trace-layout"><section class="trace-stage" aria-label="步驟圖解">'+
        '<div class="trace-visual" data-trace-visual></div>'+
        '<div class="study-step-deck"><div class="trace-controls"><button type="button" class="utility" data-trace-step="-1">← 上一步</button>'+
        '<span class="trace-counter" data-trace-count></span><button type="button" class="btn" data-trace-step="1">下一步 →</button></div>'+
        '<label class="studio-range"><span class="visually-hidden">跳到某一步</span><input name="trace-frame" type="range" min="1" aria-label="步驟"></label></div>'+
        '<div class="trace-explain" aria-live="polite"><h3 data-trace-title></h3><p data-trace-explain></p></div>'+
        '<div class="trace-question" data-trace-question hidden></div>'+
      '</section><section class="studio-code trace-code"><header><h2>C++ ／ '+(id==="binary"?"核心函式":"重點程式")+'</h2>'+
        '<a class="utility" download href="assets/'+source[id].file+'">下載 .cpp</a>'+
        '</header><div class="studio-code-scroll" tabindex="0" aria-label="高亮處是這一步的程式碼"><ol data-trace-code></ol></div>'+
        '<details class="trace-code-notes"><summary>程式怎麼讀</summary><ul>'+({
          binary:["第 7–11 行把比較範圍設為 [l, r)，每次只比較縮小後的範圍。","第 13–14 行先確認 l 在陣列內，再檢查結果是否真的等於目標。","這個函式找第一筆相等的資料。投影片的 Search 偽碼找到任一筆相等的資料時即可結束。"],
          heap:["a[i] 是樹中那個位置的值。父索引 (i−1)/2，左右孩子索引 2i+1、2i+2。","push 往根調整，pop 往葉子調整。每次交換會同時反映在樹和陣列。"],
          linked:["Node 包含一個字元和一個 next 指標。after 是要動手接線的前一個節點。","-> 用來讀寫指標所指節點的欄位。新增時先接好後方，刪除時先改接再 delete。"]
        }[id].map(note=>'<li>'+escape(note)+'</li>').join(""))+'</ul></details></section></div>'+
      '<div class="trace-navigation"><button class="utility" type="button" data-trace-reset>↺ 重頭操作</button>'+
      (id==="binary"?'<a class="utility" href="#past-exams/2025-quiz3/2">練習 2025 第三次小考第 2 題 ↗</a>':"")+'</div>';
    const find=selector=>root.querySelector(selector);
    const visual=find("[data-trace-visual]");
    const question=find("[data-trace-question]");
    const code=find("[data-trace-code]");
    const input=find("form");
    const lineHtml=line=>{
      const pattern=/(\/\/.*$)|('[^']*')|(#\s*\w+)|(\b(?:int|char|void|const|auto|return|if|else|break|while|delete|new|nullptr)\b)|(\b\d+\b)/g;
      let start=0,html="";
      for(const match of line.matchAll(pattern)){
        html+=escape(line.slice(start,match.index));
        html+='<span class="studio-token-'+match.findIndex((value,index)=>index>0&&value!==undefined)+'">'+escape(match[0])+'</span>';
        start=match.index+match[0].length;
      }
      return html+escape(line.slice(start));
    };

    function moveScene(frame,animate) {
      const prior=new Map();
      if(animate && !reduced()){
        for(const element of visual.querySelectorAll("[data-trace-value]"))
          prior.set(element.dataset.traceValue,element.getBoundingClientRect());
      }
      visual.innerHTML=scene(frame);
      if(!animate || reduced()) return;
      if(id==="heap"){
        for(const element of visual.querySelectorAll("[data-trace-value]")){
          const before=prior.get(element.dataset.traceValue), after=element.getBoundingClientRect();
          const x=before?before.left-after.left:0, y=before?before.top-after.top:10;
          if(x||y) element.animate([{transform:"translate("+x+"px,"+y+"px)",opacity:before?1:.45},{transform:"translate(0,0)",opacity:1}],
            {duration:365,easing:"cubic-bezier(.22,.72,.24,1)"});
        }
      }else{
        for(const element of visual.querySelectorAll(id==="binary"?".trace-rule, .is-rule, .is-result":".trace-memory-node.is-focus, .trace-memory path.is-focus")) {
          element.animate([{opacity:.5},{opacity:1}],{duration:230});
          if (element.localName === "path" && !element.classList.contains("is-detached")) StudyInterface.drawPath(element);
        }
      }
    }

    function paint(animate=false) {
      const frame=frames[cursor], last=cursor===frames.length-1;
      moveScene(frame,animate);
      find("[data-trace-title]").textContent=frame.title;
      find("[data-trace-explain]").textContent=frame.explain;
      find("[data-trace-count]").textContent=(cursor+1)+" / "+frames.length;
      find('[data-trace-step="-1"]').disabled=cursor===0;
      const forward=find('[data-trace-step="1"]');
      forward.textContent=last?"重播 ↻":"下一步 →";
      const range=find("[name=trace-frame]");
      range.max=frames.length;range.value=cursor+1;
      range.setAttribute("aria-valuetext", "第 "+(cursor+1)+" 步 · "+frame.title);
      StudyInterface.stepBar(range, frames.length, cursor);
      const active=code.querySelector('[data-line="'+frame.line+'"]');
      code.querySelector("[aria-current]")?.removeAttribute("aria-current");
      active?.setAttribute("aria-current","step");
      if(active){
        const scroll=code.parentElement;
        const offset=active.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
        if(offset<0 || offset+active.offsetHeight>scroll.clientHeight)scroll.scrollTop+=offset-30;
      }
      const q=frame.question;
      question.hidden=!q;hint=0;
      question.innerHTML=q?'<p><b>'+escape(q.text)+'</b></p><div class="studio-actions">'+q.options.map((op,i)=>
        '<button class="utility" type="button" data-trace-answer="'+i+'">'+escape(op)+'</button>').join("")+
        '<button class="utility" type="button" data-trace-hint>提示</button></div><p data-trace-feedback role="status"></p>':"";
    }

    function showCode() {
      const [first,last]=codeRange;
      code.start=first;
      code.innerHTML=program.length?program.slice(first-1,last).map((line,i)=>
        '<li data-line="'+(first+i)+'"><code>'+lineHtml(line)+'</code></li>').join(""):
        (codeUnavailable?"<li>程式碼載入失敗，可重新載入或開啟下載連結。</li>":"<li>載入中…</li>");
      code.parentElement.scrollTop=0;
    }

    function start(index,custom) {
      const variant=Boolean(index);
      codeRange=source[id].ranges[id==="binary"?0:Number(variant)];
      showCode();
      if(id==="binary"){
        const [,preset,target]=scenarios.binary[index]??[];
        const [values,x]=custom??[preset,target];
        input.elements.list.value=values.join(", ");
        input.elements.target.value=x;
        find("[data-trace-error]").textContent="";
        frames=StudyTraceModels.binary(values,x);
      }else frames=StudyTraceModels[id](variant);
      cursor=0;
      root.querySelectorAll("[data-trace-example]").forEach(button=>button.setAttribute("aria-pressed",Number(button.dataset.traceExample)===index));
      paint();
    }

    root.addEventListener("click",event=>{
      const button=event.target.closest("button");
      if(!button)return;
      const data=button.dataset;
      if(data.traceExample!==undefined)start(Number(data.traceExample));
      if(data.traceStep!==undefined){
        cursor=data.traceStep==="1" && cursor===frames.length-1?0:cursor+Number(data.traceStep);
        paint(true);
        if(button.disabled)find('[data-trace-step="1"]').focus({preventScroll:true});
      }
      if(button.hasAttribute("data-trace-reset")){
        cursor=0;paint();
        find('[data-trace-step="1"]').focus();
      }
      const q=frames[cursor].question;
      if(!q)return;
      if(data.traceAnswer!==undefined || button.hasAttribute("data-trace-hint")){
        const feedback=find("[data-trace-feedback]");
        const right=Number(data.traceAnswer)===q.answer;
        if(right){
          feedback.textContent="答對了。按下一步看結果。";
        }else{
          const prefix=data.traceAnswer===undefined?"":"再試一次。";
          feedback.textContent=prefix+q.hints[Math.min(hint++,1)];
        }
      }
    });
    find("[name=trace-frame]").addEventListener("input",event=>{cursor=Number(event.target.value)-1;paint();});
    input?.addEventListener("submit",event=>{
      event.preventDefault();
      try{
        start(-1,StudyTraceModels.parseSearch(input.elements.list.value,input.elements.target.value));
        find("[data-trace-error]").textContent="測資已套用。";
      }catch(error){find("[data-trace-error]").textContent=error.message;}
    });
    start(0);
    fetch("assets/"+source[id].file).then(response=>{
      if(!response.ok)throw Error("無法讀取 C++");
      return response.text();
    }).then(text=>{
      if(!root.isConnected)return;
      program=text.split(/\r?\n/);
      showCode();
      code.querySelector('[data-line="'+frames[cursor].line+'"]')?.setAttribute("aria-current","step");
    }).catch(()=>{
      if(!root.isConnected)return;
      codeUnavailable=true;
      showCode();
    });
  }
  return { render };
})();
