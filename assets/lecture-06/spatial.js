"use strict";

(() => {
  const { register, step, select, box, label, line, board, send } = StudySpatialScenes;
  const width = 7, height = 5, length = width * height;
  const cellName = index => String.fromCharCode(65+Math.floor(index/width))+(index%width+1);
  const nameList = group => group.map(cellName).join(" → ") || "空";
  const graphPosition = (center,index,y) => [center + (index%width-3)*.91,y,(Math.floor(index/width)-2)*1.13];
  const algorithms = ["BFS","DFS"];

  register("maze-dual","lecture-06",42,"grid-traversal","從立體迷宮比較 BFS 和 DFS","BFS／DFS",
    "同時推進兩種走訪。看格子從佇列或堆疊移到地圖，再跳到第一次取出不同格子的那一步。", ({ maze }) => {
      const { defaultMap, gridWalk } = Lecture06Templates;
      const initial = defaultMap();
      const wall = Array.from({length:height},(_,i)=>i*width+3);
      const map = maze === "blocked" ? { ...initial, walls:wall } : maze === "same" ? { ...initial, target:initial.start } : initial;
      const traces = ["bfs","dfs"].map(mode => gridWalk(map,mode).steps);
      const divergent = traces[0].findIndex((item,i) => item.taken !== undefined && traces[1][i]?.taken !== undefined && item.taken !== traces[1][i].taken);
      const largest = Math.max(...traces.map(trace => trace.length));

      function showGrid(v,snapshot,side,t,focus) {
        const center = side ? 4.12 : -4.12;
        const hue = side ? "violet" : "mint";
        const ordered = side ? [...snapshot.work].reverse() : snapshot.work;
        const detail = snapshot.done ? (snapshot.path.length ? snapshot.path.length-1+" 步" : "無路徑") : snapshot.active >= 0 ? cellName(snapshot.active) : "起點";
        const active = snapshot.active, pathway = new Set(snapshot.path), queued = new Set(snapshot.work);
        const visited = new Set(snapshot.visited), walls = new Set(map.walls);
        v.boxes.push(box([center,-.99,0],[7.05,.42,5.75],"dim",{base:true}));
        v.labels.push(label([center,.02,-3.13],algorithms[side]+" · "+detail,hue,{badge:true,primary:focus}));
        for(let cell = 0; cell < length; cell++) {
          const wall = walls.has(cell), here = cell === active;
          const color = wall ? "neutral" : here ? "gold" : pathway.has(cell) ? hue : queued.has(cell) ? "blue" : visited.has(cell) ? "neutral" : "dim";
          const y = wall ? -.43 : here ? -.62 + Math.sin(Math.PI*t)*.19 : -.76;
          const at = graphPosition(center,cell,y);
          v.boxes.push(box(at,[.80,wall ? .82 : here ? .31 : .16,1.0],color,{active:here || pathway.has(cell)}));
          const tile = map.start === cell && map.target === cell ? "起終" : map.start === cell ? "起" : map.target === cell ? "終" :
            wall ? "" : pathway.has(cell) ? "✓" : queued.has(cell) ? "·" : "";
          if (tile) v.labels.push(label(graphPosition(center,cell,y+.23),tile,"text",{small:true}));
        }
        if (snapshot.path.length > 1) v.lines.push(line(snapshot.path.map(cell => graphPosition(center,cell,-.66)),hue,{glow:true}));
        v.boxes.push(box([center,-.98,4.10],[6.73,.21,.84],"dim",{base:true}));
        v.labels.push(label([center,-.02,4.88],side ? "堆疊頂端 ←" : "佇列隊首 ←",hue,{small:true,badge:true}));
        ordered.slice(0,6).forEach((cell,i) => {
          const at = [center-2.56+i*1.02,-.63,4.12];
          v.boxes.push(box(at,[.91,.39,.68],hue,{active:i === 0}));
          v.labels.push(label([at[0],-.20,at[2]],cellName(cell),"text",{small:true}));
        });
        if (ordered.length > 6) v.labels.push(label([center+3.02,-.34,4.15],"+"+(ordered.length-6),"text",{small:true}));
        if (snapshot.taken !== undefined) send(v,[[center-2.56,.02,4.12],graphPosition(center,snapshot.taken,.49)],
          cellName(snapshot.taken),hue,t);
      }

      const steps = Array.from({length:largest},(_,index) => {
        const [first,second] = traces.map(trace => trace[Math.min(index,trace.length-1)]);
        const final = index === largest-1;
        const title = final ? "比對最後走出的路線" : index === divergent ? "第一次取出不同的格子" : "看兩邊的待處理順序";
        const note = final ? "沿父節點回推出路線。無權網格中 BFS 保證最短路，DFS 找到的路線取決於走訪順序。" :
          index === divergent ? "兩邊加入格子的順序相同，但 BFS 拿最早加入的，DFS 拿最近加入的。比較兩邊移上地圖的是哪個格子。" :
          !index ? "兩邊從同一格出發。上方是地圖，下方放待處理的格子，兩個容器都把下一張要取的卡放在最左邊。" :
            "每次取一張卡並檢查鄰格，已發現的格子無須重複加入。";
        const inspect = [first,second].map((snapshot,side) => {
          const ordered = side ? [...snapshot.work].reverse() : snapshot.work;
          return { id:algorithms[side], label:algorithms[side], facts:[
            ["待處理（下一格在最左）",nameList(ordered)],["依序取出",nameList(snapshot.visited)],
            ["找到的路線",snapshot.path.length ? nameList(snapshot.path) : snapshot.done ? "終點無法抵達" : "仍在尋找"]
          ] };
        });
        return step(final ? "結果" : index === divergent ? "第一次分歧" : "走訪 "+(index+1),title,note,
          [first,second].map((snapshot,side) => [algorithms[side],snapshot.done ?
            snapshot.path.length ? "找到路線 · "+(snapshot.path.length-1)+" 步" : "終點無法抵達" : snapshot.title]),(t,selected) => {
            const v = board();
            showGrid(v,first,0,t,selected === "BFS");
            showGrid(v,second,1,t,selected === "DFS");
            return v;
          },inspect,"查看完整的容器與路線");
      });
      if (divergent >= 0) steps.shortcut = { index:divergent, label:"第一次分歧" };
      return steps;
    },{ fields:[select("maze","地圖情境",[["normal","原始地圖"],["blocked","中間被牆隔開"],["same","起點即終點"]])],
      yaw:-.03,pitch:.84,mobileYaw:0,mobilePitch:1.07 });
})();
