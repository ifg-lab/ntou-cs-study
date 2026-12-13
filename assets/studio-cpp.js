"use strict";

const StudyCppStudio = (() => {
  const examples = {
    paths: ["S.....",".####.","......",".#####",".....T"],
    unreachable: ["S....",".####","##.##","#####","....T"],
    short: ["S..",".#.","..T"]
  };
  const direction = [[0,1],[0,-1],[1,0],[-1,0]];
  const display = value => value ? "(" + value.join(", ") + ")" : "—";
  const codeFile = mode => "assets/lecture-06/code/grid-"+mode+".cpp";
  const asInput = rows => rows.length+" "+rows[0].length+"\n"+rows.join("\n");
  let validatedRows=examples.paths;

  function parse(input) {
    const [header,...rows]=input.trim().split(/\r?\n/).map(row=>row.trim());
    if (!/^\d{1,2}\s+\d{1,2}$/.test(header)) throw Error("第一行請填列數和欄數，例如 5 6。");
    const [n,m]=header.split(/\s+/).map(Number);
    if (n<1||m<1||n>10||m>10||rows.length!==n||rows.some(row=>row.length!==m))
      throw Error("迷宮最多 10 × 10，每列都要有相同的欄數，並符合第一行指定的尺寸。");
    const joined=rows.join("");
    if (!/^[.#ST]+$/.test(joined)||joined.split("S").length!==2||joined.split("T").length!==2)
      throw Error("只能用 .、#、S 和 T。起點 S 和終點 T 各放一個。");
    return rows;
  }

  function trace(rows, mode) {
    const bfs=mode==="bfs", box=bfs?"q":"st", dist=rows.map(row=>Array(row.length).fill(-1)), frontier=[];
    const frames=[], visit=[], processed=[], parent=new Map();
    let current=null,candidate=null,i=null,output=null,path=[];
    const frame=(line,title,description)=>frames.push({line,title,description,
      frontier:frontier.slice(),dist:dist.map(row=>row.slice()),current,candidate,i,output,path,visit:visit.slice(),processed:processed.slice()});
    const startRow=rows.findIndex(row=>row.includes("S")), start=[startRow,rows[startRow].indexOf("S")];
    const valid=([x,y])=>x>=0 && x<rows.length && y>=0 && y<rows[0].length;
    frame("cin>>n>>m;","讀入迷宮尺寸","n 是列數，m 是欄數。程式使用從 0 起算的座標 (列, 欄)。");
    frame("if (grid[i][j]=='S') sx=i,sy=j;","記下起點 "+display(start),"掃描輸入後得到起點的列 sx、欄 sy。");
    frame("vector<vector<int>>dist","準備 dist","先把每格設為 −1，表示還沒有被發現。");
    frontier.push(start);
    frame(box+".push({sx,sy})","放入起點 "+display(start),bfs?"q 是先進先出的佇列。":"st 是後進先出的堆疊。");
    dist[start[0]][start[1]]=0;
    frame("dist[sx][sy]=0","起點距離是 0","一共走了 0 步。先記錄距離可避免同一格被加入多次。");
    while (frontier.length) {
      candidate=null;
      i=null;
      frame("while (!","容器中還有格子","選下一個要處理的格子。");
      current=bfs?frontier[0]:frontier.at(-1);
      frame(box+(bfs?".front()":".top()"),"看到下一格 "+display(current),"先讀出座標 (x, y)，這行只查看容器。");
      if (bfs) frontier.shift(); else frontier.pop();
      visit.push(current);
      frame(box+".pop()","取出 "+display(current),bfs?"佇列從前端取出最早加入的格子。":"堆疊從頂端取出最近加入的格子。");
      const [x,y]=current;
      if (rows[x][y]==="T") {
        let at=current;
        const route=[];
        while(at) { route.push(at);at=parent.get(at.join(",")); }
        path=route.reverse();
        output=dist[x][y];
        frame("if (grid[x][y]=='T')","找到終點",bfs?"佇列按距離由小到大處理格子，因此這是最短步數。":"這是堆疊走訪先找到的路徑。其他路可能更短。");
        break;
      }
      for(const index of bfs?[0,1,2,3]:[3,2,1,0]) {
        i=index;
        const [dx,dy]=direction[i], nx=x+dx,ny=y+dy;
        candidate=[nx,ny];
        frame("int nx=x+dx[i]","檢查鄰格 "+display(candidate),"dx["+i+"] = "+dx+"，dy["+i+"] = "+dy+"。將位移加到目前座標。");
        if (!valid(candidate)) {
          frame("if (nx<0","超出迷宮邊界","continue 結束這次迴圈，直接檢查下一個方向。");
          continue;
        }
        if(rows[nx][ny]==="#"||dist[nx][ny]!==-1){
          frame("if (grid[nx][ny]=='#'",rows[nx][ny]==="#"?"遇到牆壁":"已經發現過 "+display(candidate),
            rows[nx][ny]==="#"?"牆壁無法通過，容器保持原樣。":"dist 已有數字，這格不必重複加入。");
          continue;
        }
        dist[nx][ny]=dist[x][y]+1;
        parent.set(candidate.join(","),current);
        frame("dist[nx][ny]=dist[x][y]+1","記下距離 "+dist[nx][ny],"從目前格子再走一步。");
        frontier.push(candidate);
        frame(box+".push({nx,ny})","加入 "+display(candidate),bfs?"新格子排在佇列尾端。":"新格子放在堆疊頂端。");
      }
      processed.push(current);
      current=null;candidate=null;i=null;
      frame("while (!","鄰格全部檢查完畢","這格已處理。接著回到 while，查看容器是否還有格子。");
    }
    candidate=null; i=null;
    if (output===null) {
      output=-1;
      frame("return -1;","容器已空，找不到終點","所有能到達的格子都已處理，函式回傳 −1。");
    }
    frame("cout<<","輸出結果 "+output,output===-1?"這份迷宮從 S 無法到達 T。":"這份輸入得到 "+output+" 步，可換一份迷宮再試。");
    return frames;
  }

  function render(root, mode, escape) {
    let algorithm=mode==="dfs"?"dfs":"bfs";
    let rows=validatedRows, frames=trace(rows,algorithm), current=0, speed=null, lines=[];
    let taskAnswered=false, previousFrontier=[];
    let revision=0;
    function stop(){clearInterval(speed);speed=null;}
    root.innerHTML='<nav class="studio-choices" aria-label="走訪演算法"><a class="utility" '+(algorithm==="bfs"?'aria-current="page" ':'')+'href="#studio/cpp/bfs">BFS · 佇列</a><a class="utility" '+(algorithm==="dfs"?'aria-current="page" ':'')+'href="#studio/cpp/dfs">DFS · 堆疊</a><a class="utility" href="#chapter-05/templates">Chapter 5 競程模板</a><a class="utility" href="#studio/trace/binary">二元搜尋同步圖解 ↗</a></nav>'+
      '<p class="studio-task"><strong>任務</strong> 用同一份迷宮比較 BFS 和 DFS。這裡可改測資、逐步追蹤內建的 C++ 範例。</p>'+
      '<div class="studio-cpp-layout"><section class="studio-card studio-cpp-scene"><h2>迷宮與容器</h2>'+
      '<div class="studio-actions studio-cpp-buttons"><button data-cpp-step="-1" class="utility">上一步</button><button data-cpp-step="1" class="btn">下一步</button><button data-cpp-play class="utility">播放</button><button data-cpp-end class="utility">看輸出</button><button data-cpp-reset class="utility">回到第一步</button></div>'+
      '<div class="studio-maze" data-cpp-grid aria-label="迷宮狀態"></div><p class="studio-legend">S 起點 · T 終點 · ■ 牆壁 · ○ 已記距離 · ▣ 容器內 · ◆ 正在處理 · ✓ 已檢查鄰格 · ★ 回傳路徑</p><div data-cpp-container class="studio-frontier"></div><p class="studio-departure" data-cpp-departure hidden></p><p class="studio-visited" data-cpp-visited></p>'+
      '<label class="studio-range"><span data-cpp-count></span><input name="frame" type="range" min="0" aria-label="執行步數"></label><div data-cpp-explain class="studio-current" aria-live="polite"></div></section>'+
      '<section class="studio-code"><header><h2>C++ 程式</h2><a class="utility" download href="'+codeFile(algorithm)+'">下載 .cpp</a></header><div class="studio-code-scroll" tabindex="0" aria-label="C++ 原始碼"><ol data-cpp-code><li>載入中…</li></ol></div></section></div>'+
      '<div class="studio-trace-layout"><section class="studio-card"><h2>測資</h2><div class="studio-actions">'+Object.entries({paths:"有岔路",unreachable:"無法到達",short:"短迷宮"}).map(([id,name])=>'<button class="utility" data-cpp-example="'+id+'">'+name+'</button>').join("")+
      '</div><form class="studio-form"><label>迷宮輸入<textarea name="maze" class="field studio-mono" rows="7" maxlength="180" spellcheck="false">'+asInput(rows)+'</textarea></label><button class="btn" type="submit">執行這份輸入</button><p data-cpp-input-message role="status"></p></form><details data-cpp-compare><summary>並排比較這份測資的結果</summary><p data-cpp-compare-result></p></details></section>'+
      '<section class="studio-card"><h2>先猜下一格</h2><p>當容器裡有兩格以上時，猜程式會先拿出哪一格。</p><div class="studio-actions" data-cpp-predict></div><p data-cpp-answer role="status"></p><details><summary>看提示</summary><p>'+(algorithm==="bfs"?"看佇列的前端。最早加入的格子會先離開。":"看堆疊的頂端。最後加入的格子會先離開。")+'</p></details></section></div>';
    const reduced=()=>document.documentElement.dataset.reduceMotion==="true"||matchMedia("(prefers-reduced-motion: reduce)").matches;
    const button=key=>root.querySelector('[data-cpp-step="'+key+'"]');
    const lineHtml=line=>{
      const pattern=/(\/\/.*$)|('[^']*')|(#\s*\w+)|(\b(?:int|long|signed|char|void|return|if|for|while|continue|using|namespace|const|auto)\b)|(\b\d+\b)/g;
      let left=0,html="";
      for(const match of line.matchAll(pattern)){
        html+=escape(line.slice(left,match.index));
        html+='<span class="studio-token-'+match.findIndex((value,index)=>index>0&&value!==undefined)+'">'+escape(match[0])+'</span>';
        left=match.index+match[0].length;
      }
      return html+escape(line.slice(left));
    };
    function loadCode(){
      const ticket=++revision;
      fetch(codeFile(algorithm)).then(response=>{if(!response.ok)throw Error();return response.text();}).then(source=>{
        if(ticket!==revision||!root.isConnected)return;
        lines=source.trimEnd().split(/\r?\n/);
        root.querySelector("[data-cpp-code]").innerHTML=lines.map((line,index)=>'<li data-code-line="'+index+'"><code>'+lineHtml(line)+'</code></li>').join("");
        paint();
      }).catch(()=>{if(ticket===revision&&root.isConnected)root.querySelector("[data-cpp-code]").innerHTML="<li>原始碼載入失敗，可以從上方連結開啟。</li>";});
    }
    function summarize(){
      const bfs=trace(rows,"bfs").at(-1).output,dfs=trace(rows,"dfs").at(-1).output;
      root.querySelector("[data-cpp-compare-result]").textContent=bfs<0?"BFS 和 DFS 都找不到終點，輸出 −1。":
        "BFS 最短路徑 "+bfs+" 步 · DFS 先找到的路徑 "+dfs+" 步";
    }
    function paint(){
      const f=frames[current];
      const grid=root.querySelector("[data-cpp-grid]");
      grid.style.setProperty("--studio-columns",rows[0].length);
      grid.innerHTML=rows.flatMap((row,x)=>[...row].map((cell,y)=>{
        const is=point=>point?.[0]===x&&point?.[1]===y;
        const active=is(f.current),neighbor=is(f.candidate),finished=f.path.some(is),value=f.dist[x][y];
        const waiting=f.frontier.some(is),processed=f.processed.some(is);
        const status=finished?"回傳路徑":waiting?"容器內":processed?"已檢查鄰格":active?"正在查看":"";
        const text=cell==="#"?"■":cell!=="."?cell:finished?"★":waiting?"▣":processed?"✓":active?"◆":value>=0?"○":"·";
        const label=display([x,y])+(status?" · "+status:"")+(value>=0?" · dist = "+value:"");
        return '<span class="studio-cell'+(active?" is-current":"")+(neighbor?" is-neighbor":"")+(waiting?" is-waiting":"")+(processed?" is-processed":"")+(finished?" is-route":"")+'" title="'+label+'">'+text+'</span>';
      })).join("");
      const isBfs=algorithm==="bfs";
      const front=f.frontier.length?(isBfs?f.frontier[0]:f.frontier.at(-1)):null;
      const container = root.querySelector("[data-cpp-container]");
      const keyFor = element => element.dataset.boxPoint;
      const existing = StudyInterface.positions(container, "[data-box-point]", keyFor);
      container.innerHTML='<strong>'+(isBfs?"queue · 前端 → 尾端":"stack · 底部 → 頂端")+'</strong><div class="studio-boxes">'+
        (f.frontier.map(point=>'<span data-box-point="'+point.join(",")+'" '+(point===front?'class="is-next"':'')+'>'+display(point)+(point===front?' <small>下一個</small>':'')+'</span>').join("")||"<em>容器已空</em>")+'</div>';
      StudyInterface.moveRows(container, existing, "[data-box-point]", keyFor);
      if(!reduced() && f.frontier.length===previousFrontier.length+1){
        const newPoint=f.frontier.at(-1).join(",");
        if(!previousFrontier.includes(newPoint))root.querySelector('[data-box-point="'+newPoint+'"]')?.animate(
          [{ transform:"translateY(-8px)", opacity:.35 },{ transform:"translateY(0)", opacity:1 }],{ duration:180 });
      }
      const depart=root.querySelector("[data-cpp-departure]");
      const popped=f.line.endsWith(".pop()");
      depart.hidden=!popped;
      if(popped){
        depart.textContent="剛取出 "+display(f.current);
        if(!reduced() && previousFrontier.length===f.frontier.length+1) depart.animate(
          [{ transform:"translateX(-8px)", opacity:.35 },{ transform:"translateX(0)", opacity:1 }],{ duration:180 });
      }
      previousFrontier=f.frontier.map(point=>point.join(","));
      root.querySelector("[data-cpp-visited]").textContent="已取出 "+(f.visit.map(display).join(" → ")||"尚無")+" · 已檢查鄰格 "+f.processed.length+" 格";
      root.querySelector("[data-cpp-explain]").innerHTML='<strong>'+escape(f.title)+'</strong><p>'+escape(f.description)+'</p><dl class="studio-inline-stats"><div><dt>(x, y)</dt><dd>'+display(f.current)+'</dd></div><div><dt>(nx, ny)</dt><dd>'+display(f.candidate)+'</dd></div><div><dt>方向 i</dt><dd>'+(f.i??"—")+'</dd></div><div><dt>輸出</dt><dd>'+(f.output??"—")+'</dd></div></dl>';
      const slider=root.querySelector('[name="frame"]'); slider.max=frames.length-1;slider.value=current;
      root.querySelector("[data-cpp-count]").textContent=(current+1)+"／"+frames.length+" 步";
      button(-1).disabled=current===0;button(1).disabled=current===frames.length-1;
      const play=root.querySelector("[data-cpp-play]");play.textContent=speed?"暫停":"播放";play.disabled=reduced();
      const code=root.querySelector("[data-cpp-code]");
      code.querySelector("[aria-current]")?.removeAttribute("aria-current");
      const line=f.line==="return -1;"?lines.findIndex(value=>value.trim()===f.line):lines.findIndex(value=>value.includes(f.line));
      const active=code.querySelector('[data-code-line="'+line+'"]');
      if(active){
        active.setAttribute("aria-current","step");
        const scroll=code.parentElement;
        scroll.scrollTop+=active.getBoundingClientRect().top-scroll.getBoundingClientRect().top-scroll.clientHeight*.38;
      }
      root.querySelector("[data-cpp-predict]").innerHTML=f.frontier.length<2?"<span>再繼續幾步，看容器如何改變。</span>":
        [f.frontier[0],f.frontier.at(-1)].map((point,j)=>'<button class="utility" data-predict="'+j+'">'+display(point)+'</button>').join("");
      if(!taskAnswered)root.querySelector("[data-cpp-answer]").textContent="";
    }
    const set=value=>{current=Math.max(0,Math.min(frames.length-1,value));taskAnswered=false;paint();};
    const run=()=> {
      const status=root.querySelector("[data-cpp-input-message]");
      try{
        const input=root.querySelector("[name=maze]");
        rows=parse(input.value);validatedRows=rows;frames=trace(rows,algorithm);stop();set(0);summarize();
        status.textContent="測資已載入。從第一行開始。";
      }catch(error){status.textContent=error.message;}
    };
    root.querySelector("form").addEventListener("submit",event=>{event.preventDefault();run();});
    root.querySelector('[name="frame"]').addEventListener("input",event=>{stop();set(Number(event.target.value));});
    root.addEventListener("click",event=>{
      const target=event.target.closest("button");if(!target)return;
      if(target.dataset.predict!==undefined){
        taskAnswered=true;
        root.querySelector("[data-cpp-answer]").textContent=Number(target.dataset.predict)===(algorithm==="bfs"?0:1)?"答對了。下一次 pop 會取出這一格。":"再試一次。看看這個容器從哪一端取出資料。";
      }else if(target.hasAttribute("data-cpp-play")){
        if(speed){stop();paint();return;}
        if(current===frames.length-1)set(0);
        speed=setInterval(()=>{if(!root.isConnected||reduced()){stop();paint();return;}if(current+1>=frames.length-1)stop();set(current+1);},550);paint();
      }else if(target.dataset.cppExample){root.querySelector("[name=maze]").value=asInput(examples[target.dataset.cppExample]);run();}
      else if(target.dataset.cppStep){stop();set(current+Number(target.dataset.cppStep));}
      else if(target.hasAttribute("data-cpp-end")){stop();set(frames.length-1);}
      else if(target.hasAttribute("data-cpp-reset")){stop();set(0);}
    });
    paint();summarize();loadCode();
    return ()=>{stop();revision++;};
  }
  return { parse, trace, render };
})();
