"use strict";

const StudyBfsPractice = (() => {
  const {escape:esc} = StudySite;
  const maps = [
    {id:"diamond",label:"兩條最短路",start:"A",end:"F",nodes:{A:[10,50], B:[32,23],C:[32,77],D:[56,23],E:[56,77],F:[82,50],G:[91,77]},
      edges:[["A","B"],["A","C"],["B","D"],["C","E"],["D","F"],["E","F"],["F","G"]]},
    {id:"cycle",label:"有環的圖",start:"C",end:"F",nodes:{A:[10,30], B:[30,30],C:[10,72],D:[55,50],E:[76,24],F:[91,72]},
      edges:[["A","B"],["A","C"],["B","D"],["C","D"],["D","E"],["E","F"],["D","F"]]},
    {id:"disconnected",label:"終點不可達",start:"A",end:"F",nodes:{A:[11,50], B:[31,20],C:[31,76],D:[51,50],E:[76,24],F:[91,69]},
      edges:[["A","B"],["A","C"],["B","D"],["C","D"],["E","F"]]}
  ];

  function solve(map) {
    const nodes=Object.keys(map.nodes);
    const adj=Object.fromEntries(nodes.map(id=>[id,[]]));
    map.edges.forEach(([a,b])=>{adj[a].push(b);adj[b].push(a);});
    const distance=Object.fromEntries(nodes.map(id=>[id,Infinity]));
    distance[map.start]=0;
    const queue=[map.start];
    for(let next=0; next<queue.length; next++){
      const id=queue[next];
      for(const neighbor of adj[id]){
        if (distance[neighbor]!==Infinity) continue;
        distance[neighbor]=distance[id]+1;
        queue.push(neighbor);
      }
    }
    return {nodes,adj,distance};
  }

  const button=(label,action,primary=false)=>`<button type="button" class="c6-control${primary ? " c6-primary" : ""}" data-bfs-action="${action}">${label}</button>`;
  const showDistance=value=>value===Infinity ? "∞" : value;

  function graphDrawing(map, path, { tracing=false, queue=[], current, distances={} }={}) {
    const traversed=new Set(path);
    return map.edges.map(([a,b])=>{
      const position=path.findIndex((id,i)=>i>0 && (id===a && path[i-1]===b || id===b && path[i-1]===a));
      const isNew=tracing && position>0 && position===path.length-1;
      const from=isNew ? path[position-1] : a;
      const to=from===a ? b : a;
      const [x,y]=map.nodes[from], [endX,endY]=map.nodes[to];
      const dx=endX-x,dy=endY-y;
      return `<span class="bfs-graph-edge" style="--x:${x}%;--y:${y}%;--length:${Math.hypot(dx,dy)}%;--angle:${Math.atan2(dy,dx)}rad"${position>0 ? " data-path-edge" : ""}${isNew ? " data-trace-edge" : ""} aria-hidden="true"></span>`;
    }).join("")+Object.keys(map.nodes).map(id=>{
      const [x,y]=map.nodes[id];
      const kind=distances[id]!==undefined ? "距離 "+distances[id] : id===map.start ? "起點" : id===map.end ? "終點" : "";
      const state=id===current ? ' data-story-node="current"' : queue.includes(id) ? ' data-story-node="queued"' : "";
      return `<div class="bfs-graph-node" style="--x:${x}%;--y:${y}%"${traversed.has(id) ? " data-path-node" : ""}${state}>
        <strong>${id}</strong>${kind ? `<small>${kind}</small>` : ""}</div>`;
    }).join("");
  }

  const story = [
    {title:"從 A 開始",text:"先將 A 放進 queue（佇列），把起點距離記成 0。", queue:["A"], distances:{A:0}},
    {title:"取出 A，發現 B 和 C",text:"檢查 A 的鄰點。B、C 都離 A 一條邊，所以距離記成 1，前驅都記成 A。", queue:["B","C"], current:"A", distances:{A:0,B:1,C:1}},
    {title:"先取 B，再輪到 C",text:"取出 B 時發現 D，將 D 排到隊尾。C 比 D 先進入佇列，所以仍然先處理 C。", queue:["C","D"], current:"B", distances:{A:0,B:1,C:1,D:2}},
    {title:"處理 C，接著處理 D",text:"C 找到距離 2 的 E。接著輪到 D，D 第一次發現 F，把 F 的距離記成 3。", queue:["E","F"], current:"D", distances:{A:0,B:1,C:1,D:2,E:2,F:3}},
    {title:"從 F 沿前驅倒推",text:"這次 F 是從 D 發現的。由 F 回到 D、B、A，反向讀就是 A → B → D → F，共 3 步。", queue:[],path:["F","D","B","A"],distances:{A:0,B:1,C:1,D:2,E:2,F:3}}
  ];

  function renderStory() {
    return `<section class="c6-lab bfs-story" aria-labelledby="bfs-story-heading" data-bfs-story>
      <div class="c6-top"><h3 id="bfs-story-heading">看懂 BFS 怎麼一層一層走</h3></div>
      <div class="bfs-story-layout">
        <div class="bfs-story-visual">
          <div class="bfs-graph" data-story-graph aria-hidden="true"></div>
          <div class="bfs-story-queue" aria-label="佇列"><strong>佇列</strong><div data-story-queue></div></div>
          <nav class="bfs-story-controls study-stepper" aria-label="BFS 圖解步驟">
            <button type="button" class="c6-control" data-story-move="-1">← 上一步</button>
            <span data-story-position></span>
            <button type="button" class="c6-control c6-primary" data-story-move="1">下一步 →</button>
          </nav>
        </div>
        <ol class="bfs-story-steps">${story.map(({title,text},i)=>`<li data-story-step="${i}" data-story-number="${i+1}">
          <h4>${title}</h4><p>${text}</p>
        </li>`).join("")}</ol>
      </div>
    </section>`;
  }

  function bindStory(root) {
    const graph=root.querySelector("[data-story-graph]");
    const queue=root.querySelector("[data-story-queue]");
    const steps=[...root.querySelectorAll("[data-story-step]")];
    const position=root.querySelector("[data-story-position]");
    const controls=[...root.querySelectorAll("[data-story-move]")];
    const layout=window.matchMedia("(min-width: 1100px) and (min-height: 700px)");
    const abort=new AbortController();
    let active=-1,frame=0;

    function choose(index,animate) {
      if (index<0 || index>=story.length || index===active) return;
      const oldCards=[...queue.querySelectorAll("[data-story-card]")];
      const previous=animate ? new Map(oldCards.map(card=>[card.textContent,card.getBoundingClientRect()])) : null;
      const before=active;
      active=index;
      const step=story[index];
      graph.innerHTML=graphDrawing(maps[0],step.path ?? [],step);
      queue.innerHTML=step.queue.length ? step.queue.map(id=>`<span data-story-card>${id}</span>`).join("") : "<small>倒推已完成</small>";
      position.textContent=(index+1)+" / "+story.length;
      steps.forEach((row,i)=>{
        if (i===index) row.setAttribute("aria-current","step");
        else row.removeAttribute("aria-current");
      });
      controls[0].disabled=index===0;
      controls[1].disabled=index===story.length-1;
      if (!animate || StudyPreferences.motionReduced()) return;
      for (const card of queue.querySelectorAll("[data-story-card]")) {
        const old=previous.get(card.textContent);
        const target=card.getBoundingClientRect();
        const distance=old ? old.left-target.left : index>before ? 15 : -15;
        StudyMotion.run(card,[{transform:"translateX("+distance+"px)",opacity:old ? 1 : .35},{transform:"none",opacity:1}]);
      }
      StudyMotion.enter(graph.querySelector('[data-story-node="current"] strong'),5);
    }

    function track() {
      frame=0;
      if (!layout.matches || !root.getClientRects().length) return;
      const host=root.getBoundingClientRect();
      if (host.top>innerHeight || host.bottom<0) return;
      const line=innerHeight*.54;
      const latest=steps.findLastIndex(row=>row.getBoundingClientRect().top<=line);
      choose(Math.max(0,latest),true);
    }
    function schedule() { if (!frame && layout.matches) frame=requestAnimationFrame(track); }
    for (const control of controls) control.addEventListener("click",()=>{
      choose(active+Number(control.dataset.storyMove),true);
      if (layout.matches) {
        const line=innerHeight*.54;
        window.scrollTo({top:scrollY+steps[active].getBoundingClientRect().top-line+12,behavior:"instant"});
      }
      if (control.disabled) controls.find(button=>!button.disabled)?.focus({preventScroll:true});
    });
    window.addEventListener("scroll",schedule,{passive:true,signal:abort.signal});
    window.addEventListener("resize",schedule,{signal:abort.signal});
    choose(0,false);
    schedule();
    return ()=>{abort.abort();cancelAnimationFrame(frame);};
  }

  function render() {
    return `<div class="c6-lab bfs-practice" data-bfs-practice>
      <div class="c6-top"><div><h3>BFS 最短路徑挑戰</h3></div>
      <label class="c6-select">題圖<select data-bfs-map>${maps.map(map=>`<option value="${map.id}">${map.label}</option>`).join("")}</select></label></div>
      <div class="c6-challenge-body">
        <p class="ce-task" data-bfs-task></p>
        <div class="bfs-workspace">
          <section aria-label="題圖"><div class="bfs-graph" data-bfs-graph></div>
            <details class="c6-grammar-reference"><summary>文字版連線</summary><p data-bfs-edges></p></details>
          </section>
          <form class="c6-challenge-block" data-bfs-form>
            <p>距離填邊數，起點填 0。不可達可填「∞」或 inf。前驅是路上緊鄰的上一個點，起點和不可達點選「無」。</p>
            <div data-bfs-rows></div>
            <div class="c6-challenge-actions"><button class="c6-control c6-primary" type="submit">批改距離與前驅</button>${button("給我提示","hint")}${button("清空","reset")}</div>
          </form>
        </div>
        <div data-bfs-feedback role="status"></div>
        <section class="c6-challenge-block" data-bfs-path hidden>
          <h4>從終點倒推</h4>
          <div class="bfs-graph" data-bfs-graph-repeat aria-hidden="true" hidden></div>
          <div data-bfs-path-content></div>
        </section>
      </div></div>`;
  }

  function bind(element) {
    const lab=element.querySelector("[data-bfs-practice]");
    const form=lab.querySelector("form");
    const selector=lab.querySelector("[data-bfs-map]");
    const graph=lab.querySelector("[data-bfs-graph]");
    const graphRepeat=lab.querySelector("[data-bfs-graph-repeat]");
    const rows=lab.querySelector("[data-bfs-rows]");
    const status=lab.querySelector("[data-bfs-feedback]");
    const pathBox=lab.querySelector("[data-bfs-path]");
    const pathContent=lab.querySelector("[data-bfs-path-content]");
    let map, model, path, parentChoice;

    function paintGraph(tracing=false) {
      graph.innerHTML=graphDrawing(map,path,{tracing});
      graphRepeat.hidden=path.length===0;
      if (path.length) graphRepeat.innerHTML=graph.innerHTML;
    }

    function resetGrade() {
      parentChoice=null;
      pathBox.hidden = true;
      path = [];
      status.replaceChildren();
      for (const row of rows.querySelectorAll("[data-bfs-result]")) {
        delete row.dataset.bfsGrade;
        row.replaceChildren();
      }
      paintGraph();
    }

    function reset() {
      map=maps.find(item=>item.id===selector.value);
      model=solve(map);
      lab.querySelector("[data-bfs-task]").textContent="每條邊長度都是 1，可雙向走。從 "+map.start+" 開始，求到各點的最短距離，再找出通往 "+map.end+" 的最短路。";
      lab.querySelector("[data-bfs-edges]").textContent=map.edges.map(edge=>edge.join("–")).join("、");
      rows.innerHTML=model.nodes.map(id=>`<fieldset class="bfs-node-row" data-bfs-row="${id}">
        <legend>點 ${id}</legend>
        <label>距離 <input class="ce-select" name="distance-${id}" maxlength="5" placeholder="0 或 ∞" required></label>
        <label>前驅 <select class="ce-select" name="parent-${id}" required><option value="">選擇</option><option value="-">無</option>
          ${model.adj[id].map(neighbor=>`<option>${neighbor}</option>`).join("")}</select></label>
        <p data-bfs-result></p>
      </fieldset>`).join("");
      resetGrade();
    }

    function paintPath() {
      const endDistance=model.distance[map.end];
      if (endDistance===Infinity) {
        pathContent.innerHTML=`<p class="c6-challenge-feedback" data-feedback="pass">${map.end} 不可達。BFS 批改時已確認，從 ${map.start} 出發沒有路能到它。</p>`;
        return;
      }
      const current=path.at(-1);
      const done=current===map.start;
      const route=done ? [...path].reverse() : path;
      const options=done ? [] : model.adj[current];
      pathContent.innerHTML=`<p><strong>${done ? "最短路徑" : "倒推進度"}</strong> <code>${route.join(" → ")}</code></p>
        ${done ? `<p class="c6-challenge-feedback" data-feedback="pass">用掉 ${route.length-1} 條邊，長度等於終點的最短距離 ${endDistance}。</p>` :
          `<p>照你填的表格，點選 ${current} 的前驅。</p>
            <div class="c6-choice-list">${options.map(id=>`<button type="button" data-bfs-prev="${id}">${id}</button>`).join("")}</div>
            <p data-bfs-path-status role="status"></p>`}`;
    }

    form.addEventListener("submit",event=>{
      event.preventDefault();
      resetGrade();
      const selected={};
      let bad=0;
      for (const id of model.nodes) {
        const expected=model.distance[id];
        const proposed=form.elements["distance-"+id].value.trim();
        const distance=/^(∞|inf|不可達)$/i.test(proposed) ? Infinity : /^\d+$/.test(proposed) ? Number(proposed) : NaN;
        const predecessor=form.elements["parent-"+id].value;
        const noPredecessor=id===map.start || expected===Infinity;
        const validParent=noPredecessor ? predecessor==="-" : model.adj[id].includes(predecessor) && model.distance[predecessor]===expected-1;
        const info=rows.querySelector(`[data-bfs-row="${id}"] [data-bfs-result]`);
        const distanceCorrect=distance===expected;
        if (distanceCorrect && validParent) {
          selected[id]=predecessor;
          info.dataset.bfsGrade="pass";
          info.textContent="通過。";
        } else {
          bad++;
          info.dataset.bfsGrade="retry";
          info.textContent=(distanceCorrect ? "" : "距離應為 "+showDistance(expected)+"。")+
            (validParent ? "" : noPredecessor ? "前驅應選「無」。" : "前驅要與 "+id+" 相鄰，且它的距離要是 "+(expected-1)+"。");
        }
      }
      if (bad) {
        status.innerHTML=`<p class="c6-challenge-feedback" data-feedback="retry">有 ${bad} 個點需要修改。逐列看距離或前驅哪一項有差異。</p>`;
        return;
      }
      parentChoice=selected;
      const reachable=model.distance[map.end]!==Infinity;
      const next=reachable ? "現在可以從終點倒推。" : "終點不可達，這一題沒有最短路。";
      status.innerHTML='<p class="c6-challenge-feedback" data-feedback="pass">距離和前驅全部正確。' + next + "</p>";
      path = reachable ? [map.end] : [];
      pathBox.hidden=false;
      paintGraph();
      paintPath();
    });

    form.addEventListener("input",()=>{if (parentChoice || status.childElementCount) resetGrade();});
    selector.addEventListener("change",reset);
    lab.addEventListener("click",event=>{
      const control=event.target.closest("[data-bfs-action], [data-bfs-prev]");
      if (!control || !lab.contains(control)) return;
      const {bfsAction,bfsPrev}=control.dataset;
      if (bfsAction==="reset") reset();
      else if (bfsAction==="hint") status.innerHTML='<p class="c6-challenge-feedback">離起點一條邊的點先填 1，再用它們找到距離為 2 的點。</p>';
      else if (bfsPrev && parentChoice) {
        const current=path.at(-1);
        if (parentChoice[current]!==bfsPrev) {
          pathContent.querySelector("[data-bfs-path-status]").textContent="先看 "+current+" 那一列。下一步要沿你選的前驅往回走。";
          return;
        }
        path.push(bfsPrev);
        paintGraph(true);
        paintPath();
        const focus=pathContent.querySelector("button") ?? pathBox.querySelector("h4");
        focus.tabIndex=focus.matches("button") ? 0 : -1;
        focus.focus({preventScroll:true});
      }
    });
    reset();
  }

  return {
    page:42,concept:"bfs-shortest-path",title:"BFS 最短路徑挑戰",
    intro:"在等長邊的無向圖上，用距離與前驅表還原一條最短路。",
    starter:["先從起點填 0。依序找一步、兩步、三步能到達的新點。","前驅必須相鄰，且距離剛好少一。如果有兩個都符合，可以任選。","用前驅從終點一路往回走，反過來就是一條最短路。"],
    renderStory,bindStory,scene:{render,bind}
  };
})();
