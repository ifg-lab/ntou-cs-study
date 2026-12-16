"use strict";

// One set of transport controls. Each model describes what is true at a step,
// so scrubbing backwards never replays mutations on top of the last result.
const StudyChapterLab = (() => {
  const labs = [
    ["電腦的演進", "換一個工作，要改哪裡？", [34,41,52,74,81,85,87,88], ["時間軸"]],
    ["一個位元組的三種讀法", "把 A 改成 C，只要動哪一格？", [44,45,58], ["字元","數值","顏色"]],
    ["走進 CPU", "取出 156C 後，哪個值會進入 R5？", [27,28], ["M[6C] = 2A","M[6C] = 07"]],
    ["程序切換", "下一個程序會從哪裡繼續？", [23,38], ["A → B","B → A"]],
    ["拆開一個封包", "哪一層先讀到目的埠？", [98,100,101], ["接收端","傳送端"]],
    ["演算法時間軸", "拖曳時間軸，倒回關鍵的那一步。", [37,31,42], ["二元搜尋","插入排序","BFS 生成樹"]],
    ["從原始碼到機器碼", "一個加號怎麼變成指令？", [50,51,56], ["x = y + 3;","x = y + 5;"]],
    ["沿著指標走", "記憶體位址不連續，怎麼找到下一個節點？", [25,23,24], ["插入節點","走訪串列","刪除節點"]],
    ["兩張表怎麼 JOIN？", "三位同學，結果一定只有三列嗎？", [31,35], ["INNER JOIN","LEFT JOIN"]]
  ];
  const chapter = id => Number(id.slice(-2)) - 1;
  const slug = n => "#chapter-" + String(n).padStart(2,"0");
  function entry(id, page) {
    const n = chapter(id), lab = labs[n];
    if (!lab || (page && !lab[2].includes(page))) return "";
    const mode = [5,7].includes(n) ? Math.max(0, lab[2].indexOf(page)) : 0;
    return `<button type="button" class="cl-entry" data-lab-open="${n}" data-lab-mode="${mode}" data-lab-page="${page||0}" aria-haspopup="dialog">
      <span class="cl-play" aria-hidden="true"></span><span><strong>${lab[0]}</strong><small>${lab[1]}</small></span>
      <span class="cl-launch">互動演示 <i aria-hidden="true">↗</i></span></button>`;
  }
  const join = rows => rows.join("");
  const tile = (name, value, active = false, key = "") =>
    `<span class="cl-tile${active ? " lit" : ""}" ${key ? `data-object="${key}"` : ""}><small>${name}</small><b>${value}</b></span>`;
  const belt = (...items) => `<div class="cl-belt">${join(items)}</div>`;
  const tag = text => `<div class="cl-tag">${text}</div>`;
  const group = (head, body) => `<div class="cl-group">${tag(head)}${body}</div>`;
  const moment = (title, text, art, page) => ({title, text, art, page});
  const historySteps = [
    ["手動","算盤","撥動算珠，把 9 加 1。個位歸零、十位加一，進位規則掌握在操作者手中。","人決定步驟","算珠記錄數值",34],
    ["17 世紀","帕斯卡加法機","轉動個位齒輪越過 9，就會連動十位齒輪。原本要人記住的進位，交給機械完成。","轉動齒輪","機械自動進位",41],
    ["19 世紀","分析機的構想","將運算和儲存分開。巴貝奇設想用打孔卡指定操作，換一組卡片就能安排不同步驟。","卡片指定步驟","運算器讀取資料",52],
    ["1940 年代","早期的 ENIAC","真空管讓運算速度大幅提升。早期要更換程式仍常需調整開關與接線。","設定接線","電子運算",74],
    ["1940 年代","儲存程式","把指令也放入記憶體。電腦取出指令執行，換工作可以改載另一段程式。","記憶體存指令","處理器依序取出",81],
    ["1940 年代末","電晶體","換個角度看硬體。電晶體可作為電子開關，後來逐漸取代體積較大、耗電較多的真空管。","控制電流","開或關",85],
    ["1950 年代末","積體電路","在同一塊半導體材料上製作許多元件與連線，電路不再需要逐一接起分離元件。","多個元件","整合到晶片",87],
    ["1970 年代","微處理器","把 CPU 的主要功能整合在晶片上。回想第一站，現在連決定下一步的控制單元也能放進晶片裡。","控制與運算","單晶片 CPU",88]
  ];
  const historyModel = () => historySteps.map(([when,title,text,a,b,page]) => moment(title,text,
    tag(when) + belt(tile("起點",a), "↓",tile("變化",b,true)), page));

  const byteSteps = [65,67,97,255,0];
  function bits(mode, byte) {
    const digits = byte.toString(2).padStart(8,"0");
    const ascii = byte < 32 ? "控制碼" : byte === 32 ? "空白" : byte === 127 ? "DEL" : byte < 127 ?
      String.fromCharCode(byte).replace("&","&amp;").replace("<","&lt;").replace(">","&gt;") : "超出 ASCII";
    const adds = [...digits].flatMap((bit,i) => bit === "1" ? [2 ** (7-i)] : []);
    const sample = `<span class="cl-swatch" style="--channel:${byte}" aria-hidden="true"></span>${byte}`;
    const art = tag("點一格切換位元，或按住左右拖曳") + `<div class="cl-byte">${join([...digits].map((bit,i)=>
      `<button type="button" data-digit="${i}" aria-pressed="${bit==="1"}" aria-label="位權 ${2**(7-i)}，目前是 ${bit}"><small>${2**(7-i)}</small><b>${bit}</b></button>`))}</div>` +
      belt(tile("ASCII",ascii,mode===0),tile("無號整數",byte,mode===1),tile("紅色 R",sample,mode===2)) +
      tag(mode === 2 ? `RGB(${byte}, 0, 0)` : (adds.join(" + ") || "0") + " = " + byte);
    const character = byte === 65 ? "試著把 65 變成 67。從右邊數第二格的位權是 2，點一下，看看字元會變成什麼。"
      : byte === 67 ? "成功！65 加 2 得到 67，字元變成 C。再關掉位權 2，就會回到 A。"
      : byte === 97 ? "小寫 a 是 97，大寫 A 是 65。兩者只差位權 32 這一格。關掉它試試看。"
      : byte > 127 ? "ASCII 只定義 0 到 127。最高位一打開，數值就超過 127。關掉最左邊一格，再觀察字元。"
      : byte === 0 ? "全為 0 是控制碼 NUL。要顯示字元「0」，要打開位權 32 和 16，組成 48。"
      : byte < 32 || byte === 127 ? "這個值代表控制碼，沒有對應的可見字形。試試只開位權 64 和 1，組成大寫 A。"
      : byte === 32 ? "空白也是字元，ASCII 值為 32。試著多開最右邊一格，看看 33 是什麼符號。"
      : `這組位元代表十進位的 ${byte}，對應上方的 ASCII 字元。切換最右格，觀察前後相鄰的字元。`;
    const number = byte === 255 ? "八格全開，總和是 255。加上全為 0 的情況，一個位元組共有 256 種組合。"
      : byte === 0 ? "八格全關，總和是 0。只開最左邊一格會變成 128，接著再開最右格會變成多少？"
      : `把亮起的 ${adds.length} 格加起來就是 ${byte}。位權從右邊的 1 開始，每往左一格就加倍。`;
    const color = byte === 255 ? "紅色通道已經最亮。綠色、藍色仍為 0，所以這是純紅色。"
      : byte === 0 ? "三個通道都是 0，色塊變成黑色。試著打開最左格，一次增加 128。"
      : `紅色通道現在是 ${byte}，綠色和藍色固定為 0。分別切換最左格和最右格，哪一邊對亮度的影響較大？`;
    const titles=["從 A 開始","打開位權 2","比較大小寫","全部設為 1","全部歸零"];
    return byteSteps.map((v,i)=>moment(v===byte ? titles[i] : byte===67 ? "成功組出 C" : "自訂位元組",
      [character,number,color][mode],art,mode===1?58:45));
  }
  function cpu(mode) {
    const value = mode ? "07" : "2A";
    const data = [
      ["起點 · PC 指向 A0","PC 是下一條指令的位址。這台教學機器的記憶體每格放一個位元組，畫面中的數值與位址都用十六進位。"],
      ["取指 Fetch","從 A0 和 A1 取出 15、6C，按順序合成 156C 放進指令暫存器 IR。這條指令長兩個位元組，PC 前進到 A2。"],
      ["解碼 Decode","把 156C 拆成 1｜5｜6C。操作碼 1 表示從記憶體載入，5 指定目的暫存器，6C 指出要讀哪個位址。"],
      ["執行 Execute",`讀出 M[6C] 的內容 ${value}，寫入 R5。換上方的記憶體值再跑一次，看看為什麼指令相同，讀到的結果卻不同。`],
      ["準備下一輪",`PC = A2，IR 仍為 156C，R5 = ${value}。等下次取指時，IR 才會被下一條指令覆寫。`]
    ];
    return data.map(([title,text],i)=>moment(title,text,
      `<div class="cl-cpu" data-camera="${i}">`+
        group("主記憶體",belt(tile("A0","15",i===1,"hi"),tile("A1","6C",i===1,"lo"),tile("6C",value,i===3,"value")))+
        tag(["↓  依 PC 定位","↓  讀取兩個位元組","1 = LOAD　｜　5 = R5　｜　6C = 位址","↓  M[6C] → R5","PC → A2"][i])+
        group("CPU",belt(tile("PC",i?"A2":"A0",!i||i===4),tile("IR",i?"156C":"—",i===1||i===2,"ir"),tile("R5",i>=3?value:"—",i>=3,"r5")))+"</div>",i<2?27:28));
  }
  function scheduler(mode) {
    const a = mode?"B":"A", b = mode?"A":"B";
    const state = id => id === "A" ? "PC 12 · R1 7" : "PC 40 · R1 3";
    const render = (id,where,on) => tile(where,id ? `${id}　${state(id)}` : "—",on,id);
    return [
      [`程序 ${a} 執行中`,`PC 指向下一條指令。現在時間片到期，系統需要先保留 ${a} 的暫存器內容，才能把 CPU 交出去。`],
      [`保存 ${a} 的狀態`,`中斷使控制權交給作業系統。把 ${a} 的 PC 和 R1 存進它的程序控制區塊（PCB），下次才接得上。`],
      [`排程器選出 ${b}`,`兩個程序的狀態都已保存。現在由核心執行切換工作，畫面只列使用者程序的暫存器。`],
      [`載入 ${b} 的狀態`,`用 PCB ${b} 中的值恢復 CPU。留意 PC 和 R1 一起換了，${a} 的資料還在自己的 PCB。`],
      [`從 ${b==="A"?12:40} 繼續`,`${b} 從先前停下的位置繼續，並沒有從程式開頭重跑。用上方的反方向試試把 ${a} 換回來。`]
    ].map(([title,text],i)=>moment(title,text,
      `<div class="cl-os">${render(!i?a:i>=3?b:null,"CPU  ·  目前使用的狀態",true)}
      ${tag(["↓ 時間片到期","↓ Save","排程中　→　選擇 "+b,"↑ Restore","執行中"][i])}
      <div>${[a,b].map(id=>render((id===a?i>0:i<3)?id:null,"PCB "+id,i===1?id===a:i===2&&id===b)).join("")}</div></div>`,i<2?23:38));
  }
  function packet(mode) {
    const layers = ["應用資料","TCP  ·  埠 443","IP  ·  目的位址","乙太網路  ·  MAC"];
    const unwrap = [
      ["訊框抵達","接收端從最外層開始。網路介面檢查目的 MAC 與訊框檢查碼，再把裡面的 IP 封包往上交。"],
      ["網路層讀取 IP","乙太網路的標頭與尾端檢查碼已移除。目的 IP 對應這台主機，協定欄位指向 TCP。"],
      ["傳輸層讀取埠號","TCP 依連線的兩端位址與埠號識別連線，處理排序和重組，再把連續的位元組交給應用程式。"],
      ["應用程式收到資料","這裡只畫出一段資料，省略加密等細節。試著切到傳送端，從內往外重建同一個訊框。"]
    ];
    const wrap = [
      ["準備應用資料","用戶端準備送出一段應用資料。為方便觀察，這裡省略加密與分段等細節。"],
      ["加上 TCP 標頭","TCP 加入來源埠、目的埠和序號等資訊。這個例子的目的埠是 443。"],
      ["加上 IP 標頭","IP 封包有來源與目的 IP 位址，路由器利用目的位址決定下一跳。"],
      ["封成乙太網路訊框","加上本段鏈路使用的 MAC 位址等欄位和尾端的檢查碼。經過路由器時，下一段鏈路會重新封裝。"]
    ];
    return (mode?wrap:unwrap).map(([title,text],i)=>{
      const last = mode?i:3-i;
      let content="";
      for(let j=0;j<=last;j++) content=`<div data-object="layer${j}" class="cl-layer${last===j?" lit":""}"><b>${layers[j]}</b>${content}${j===3?"<small>FCS</small>":""}</div>`;
      return moment(title,text,`<div class="cl-packet">${content}</div>`,100);
    });
  }

  function diagram(points, edges, labels, lit, activeEdges = edges.length) {
    const lines = edges.map(([a,b],i)=>`<line x1="${points[a][0]}" y1="${points[a][1]}" x2="${points[b][0]}" y2="${points[b][1]}" class="${i<activeEdges?"on":""}"/>`);
    return `<div class="cl-graph"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${join(lines)}</svg>${join(points.map(([x,y],i)=>
      `<b data-object="node-${i}" class="${lit.includes(i)?"lit":""}" style="left:${x}%;top:${y}%">${labels[i]}</b>`))}</div>`;
  }
  function algorithm(mode) {
    const steps = [];
    if (mode === 0) {
      const nums = [2,4,7,9,12,16,21], goal = 12;
      let lo=0, hi=nums.length-1;
      const frame = (mid,title,text) => steps.push(moment(title,text,
        tag(`找 ${goal}  ·  左界 ${lo}   /   右界 ${hi}`) +
        `<div class="cl-search">${join(nums.map((n,j)=>`<div class="${j<lo||j>hi?"out":""}">${tile("["+j+"]",n,j===mid,"n"+n)}
        <small>${j<lo?"太小":j>hi?"太大":j===mid?n===goal?"找到":"中點":"　"}</small></div>`))}</div>`,37));
      frame(-1,"在已排序的陣列中找 12","上排是索引，從 0 開始。比較中間的數字後，只保留還有機會找到 12 的一側。");
      while(lo<=hi) {
        const mid = Math.floor((lo+hi)/2), n=nums[mid];
        if(n===goal) {
          frame(mid,"找到 12",`第 ${mid+1} 個元素的索引是 ${mid}。拖回前一步，看哪些數字已經被排除。`);
          break;
        }
        frame(mid,`中點 ${n} ${n<goal?"小於":"大於"} 12`,n<goal ? "陣列已由小到大排列，中點和左邊的數都太小，左界移到中點右邊一格。" : "中點和右邊的數都太大，右界移到中點左邊一格。");
        if(n<goal) lo=mid+1; else hi=mid-1;
        frame(-1,`還有 ${hi-lo+1} 個候選值`,lo===hi ? `索引 ${lo} 是最後一個候選值。左右界相等時，還要檢查這一格。` : `現在只看索引 ${lo} 到 ${hi}。把兩個索引相加再除以二，小數捨去，下一個中點是多少？`);
      }
    } else if(mode === 1) {
      const a=[7,2,9,4,5];
      const frame=(k,from,to,title,text)=>steps.push(moment(title,text,
        tag(k?`本輪取出 ${k}  ·  插入索引 ${to}`:"已排序部分從左邊開始")+
        `<div class="cl-bars">${join(a.map((n,j)=>`<b data-object="bar${n}" style="height:${38+n*12}px" class="${n===k?"lit":j<=from?"sorted":""}">${n}</b>`))}</div>`+
        tag("已排好　"+a.slice(0,from+1).join("　")),31));
      frame(null,0,0,"第一格自己就已排序","把右邊尚未處理的數，一個一個插入左邊已經排好的部分。");
      for(let j=1;j<a.length;j++) {
        const key=a[j];
        let at=j;
        while(at>0&&a[at-1]>key) at--;
        const shift=a.slice(at,j);
        a.splice(j,1);a.splice(at,0,key);
        frame(key,j,at,`把 ${key} 放在第 ${at+1} 格`,shift.length?`比 ${key} 大的 ${shift.join("、")} 各往右移一格，空出位置放 ${key}。其餘元素的相對順序不變。`:`左邊沒有比 ${key} 大的值，直接保留在原位。`);
      }
    } else {
      const pts=[[50,13],[25,50],[75,50],[10,87],[40,87],[60,87],[90,87]];
      const edges=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6],[1,2],[4,5]];
      const queue=[0], seen=new Set(queue), tree=[];
      const add=(title,text)=>steps.push(moment(title,text,diagram(pts,edges,"ABCDEFG",[...seen],tree.length)+
        tag("佇列（先進先出）　"+(queue.map(i=>"ABCDEFG"[i]).join(" → ")||"空")),42));
      add("從 A 開始走訪","虛線是原圖的邊。每次沿著一條邊首次找到新頂點，就把它加入佇列，並將這條邊畫成實線。");
      while(queue.length) {
        const v=queue.shift();
        const found=[];
        for (const edge of edges) {
          if(!edge.includes(v)) continue;
          const w=edge[0]===v?edge[1]:edge[0];
          if(seen.has(w)) continue;
          seen.add(w); queue.push(w); tree.push(edge);found.push("ABCDEFG"[w]);
        }
        add("取出 "+"ABCDEFG"[v],found.length ? `新發現 ${found.join("、")}。已經見過的頂點不重複加入，避免走出環。` :
          queue.length?"相鄰頂點都已發現，沒有新邊。繼續取出佇列最前面的頂點。":"佇列已空。7 個頂點由 6 條實線連通且沒有環，得到一棵生成樹。");
      }
    }
    return steps;
  }
  function compiler(mode) {
    const k = mode ? 5 : 3;
    const names=["x","=","y","+",k,";"];
    const groups=["識別字","指派","識別字","加號","整數","分號"];
    const code = names.join(" ").replace(" ;",";");
    const listing=[["116C","R1 ← M[6C]"],["220"+k,"R2 ← 0"+k],["5312","R3 ← R1 + R2"],["337A","M[7A] ← R3"]];
    return [
      moment("原始碼","假設 x 和 y 都是已宣告的整數，y 的值是 4。先找出這行程式裡的名稱、運算子與常數。",
        tag("原始碼  ·  y = 4")+`<div class="cl-source">${join(names.map((s,i)=>`<span data-object="token${i}">${s}</span>`))}</div>`,50),
      moment("詞彙分析 · Token","掃描器把字元分成六個詞彙單位。x 和 y 都是識別字，等號表示指派，加號是運算子。分號也是一個單位。",
        tag(code)+`<div class="cl-tokens">${join(names.map((s,i)=>tile(groups[i],s,i===4,"token"+i)))}</div>`,51),
      moment("語法分析 · AST","根節點是指派，左邊是要寫入的 x，右邊是加法。抽象語法樹省略了只用來標示結尾的分號。",
        diagram([[50,14],[26,50],[74,50],[58,86],[90,86]],[[0,1],[0,2],[2,3],[2,4]],["=","x","+","y",k],[2,3,4]),56),
      moment("語意檢查與中間表示",`確認名稱已宣告、型別可運算，再把右側的結果暫存在 t。這個例子中，t 的值是 ${4+k}。`,
        tag("中間表示")+belt(tile("先計算","t ← y + "+k,true), "→",tile("再指派","x ← t")),50),
      moment("產生機器碼",`用 Chapter 2 的教學機器示範，假設 y 放在 6C，x 放在 7A。先載入兩個數、相加，再把 ${4+k} 寫回。切換常數看看第二條指令。`,
        tag("十六進位  ·  教學機器指令片段")+`<div class="cl-machine">${join(listing.map(([hex,op],j)=>`<div><b class="${j===1?"lit":""}">${hex}</b><span>${op}</span></div>`))}</div>`,50)
    ];
  }
  function memory(mode) {
    const walking=mode===1, deleting=mode===2;
    const tour=deleting ? [
      ["刪掉中間的 B","沿著 head 找到 A。畫面中的三個節點都是用 new 建立的，移除 B 時要同時保留串列和待釋放的位址。"],
      ["先保存 B 的位址","讓 q = A->next，記住 B 位在 0x80。在改寫 A 的 next 之前，先把它原本指向的節點留下來。"],
      ["讓 A 跳過 B","執行 A->next = q->next。此時 A 已指向 C，B 仍在記憶體裡，但從 head 出發已經走不到它。"],
      ["釋放 B","執行 delete q 後，將 q 設為 nullptr，避免再透過 q 存取已釋放的節點。沿 head 走一遍，現在只剩下 A 和 C。"]
    ] : walking ? [
      ["從 head 取得起點","區域變數 p 存著 0x20，指向第一個節點。堆疊區存的是位址，節點本身配置在堆積區。"],
      ["沿 next 前進","把第一個節點的 next，也就是 0x80，指定給 p。節點在記憶體中不必相鄰。"],
      ["走到最後一個節點","再做一次 p = p->next，這次讀到 0x50。走訪順序取決於連結，和位址大小無關。"],
      ["遇到空指標","尾端的 next 為空，現在 p 為空，迴圈應停止。不能繼續透過空指標讀取資料。"]
    ] : [
      ["先看原本的兩個節點","head 指向 0x20 的 A，A 的 next 指向 0x50 的 C。要在 A 與 C 中間插入 B，先保留通往 C 的路。"],
      ["配置 B","假設配置到的位址為 0x80，用區域變數 q 暫時指著 B。從 head 出發仍然只看得到 A、C。"],
      ["先接 B → C","把 A 原先的 next 複製給 B 的 next。此時 A 和 B 都指向 C，還沒改動原串列。"],
      ["再接 A → B","把 A 的 next 改成 q。現在從 head 沿著 next 會讀到 A、B、C。若先覆蓋 A 的 next，可能遺失 C 的位址。"]
    ];
    return tour.map(([title,text],j)=>{
      const added = walking || (deleting ? j<3 : j>0);
      const linked = walking || (deleting ? j<2 : j===3);
      const tail = walking || (deleting ? added : j>=2);
      const holding = deleting ? j===1||j===2 : added;
      const keys=["0x20","0x80","0x50","空"];
      const node=(i,name,next) => `<div class="cl-cell${(walking?j===i:i===1)?" lit":""}" data-object="mem${i}"><small>${keys[i]}</small><b>${name}</b><small>next</small><b>${next}</b></div>`;
      const stack = tile("head","0x20") + (walking ? tile("p",keys[j],true,"ptr") : tile("q",holding?"0x80":"空",holding,"ptr"));
      return moment(title,text,`<div class="cl-memory">${group("堆疊區 · Stack",belt(stack))}
        <div class="cl-heap">${tag("堆積區 · Heap")}
        <div>${node(0,"A",linked?"0x80":"0x50")}<i data-object="fromA">${linked?"→":""}</i>${added?node(1,"B",tail?"0x50":"空"):""}<i data-object="fromB">${tail?"→":""}</i>${node(2,"C","空")}</div>
        ${linked?"":'<span class="cl-arc">A → C</span>'}</div></div>`,labs[7][2][mode]);
    });
  }
  function database(mode) {
    const students=[[1,"小安"],[2,"小雨"],[3,"小海"]];
    const classes=[[1,"網路"],[1,"演算法"],[3,"資料庫"]];
    const states=[[-1,-1,[],"先找相同的 id","左表是學生，右表是選課紀錄。試著只看 id 欄，猜猜小安會出現在結果幾次。"]];
    const output=[];
    for(const [id,name] of students) {
      const pairs=classes.filter(([key])=>key===id);
      if(!pairs.length) {
        if(mode) output.push([name,"NULL",id-1,-1]);
        states.push([id-1,-1,[...output],name+" 沒有選課",mode ?
          "LEFT JOIN 會保留左表未配對的列，右側課程欄填入 NULL。":"INNER JOIN 只留下符合條件的配對，所以這次沒有新增結果列。換成 LEFT JOIN，看看右側的空缺會填什麼。"]);
      }
      for(const pair of pairs) {
        output.push([name,pair[1],id-1,classes.indexOf(pair)]);
        states.push([id-1,classes.indexOf(pair),[...output],name+" × "+pair[1],pairs.length>1?
          `id = ${id} 有兩筆選課紀錄。每配對成功一次就產生一列，同一位同學可以重複出現在結果中。`:
          `id = ${id} 只有一筆相符的選課。最後共有 ${output.length} 列，切換 JOIN 方式比較小雨的去留。`]);
      }
    }
    return states.map(([a,b,rows,title,text])=>{
      const table=(label,values,index,k)=>`<div class="cl-table">${tag(label)}${join(values.map(([id,name],i)=>
        `<div data-object="${k+i}" class="${index===i?"lit":""}" aria-current="${index===i}"><span>${id}</span><b>${name}</b></div>`))}</div>`;
      const result=`<div class="cl-table cl-output">${tag("結果 · "+rows.length+" 列")}${join(rows.map(([l,r,si,ei],i)=>
        `<div class="${i===rows.length-1 && (b>=0||mode)?"lit":""}"><b data-object="left-${si}-${ei}" data-from-row="s${si}">${l}</b><b data-object="right-${si}-${ei}" data-from-row="e${ei}">${r}</b></div>`))}</div>`;
      return moment(title,text,tag(`${mode?"LEFT":"INNER"} JOIN　ON S.id = E.id`)+`<div class="cl-join">${table("學生 S",students,a,"s")}${table("選課 E",classes,b,"e")}${result}</div>`,31);
    });
  }

  const models = [historyModel,bits,cpu,scheduler,packet,algorithm,compiler,memory,database];
  let active;
  function open(n, initial=0, trigger) {
    active?.close();
    const [name,,,modes]=labs[n];
    let cursor=0,mode=initial,byte=65,timer,historyFrame;
    const source=Number(trigger?.dataset.labPage);
    if(n===0 && source)cursor=Math.max(0,historySteps.findIndex(step=>step[5]===source));
    if(n===1 && source===58)mode=1;
    if(n===2 && source===28)cursor=2;
    if(n===3 && source===38)cursor=2;
    if(n===6 && source)cursor=Math.max(0,labs[n][2].indexOf(source));
    const modal=document.createElement("dialog");
    active=modal;
    modal.className="cl-modal";
    modal.dataset.studyChapter="lecture-0"+(n+1);
    modal.dataset.lab=n;
    modal.setAttribute("aria-labelledby","cl-heading");
    modal.innerHTML=`<header><div><small>Chapter ${n}　/　互動演示</small><h2 id="cl-heading">${name}</h2></div>
      <button type="button" class="utility" data-close autofocus>關閉</button></header>
      <div class="cl-body">
        <div class="cl-mode" role="group" aria-label="演示條件">${modes.length===1?
          "<b>捲動或選取一站，觀察電腦的演進</b>":join(modes.map((m,i)=>`<button type="button" data-mode-no="${i}">${m}</button>`))}</div>
        <div class="cl-scene">
          ${n===0?`<div class="cl-history" tabindex="0" aria-label="電腦發展時間軸">${join(historySteps.map(([when,t],i)=>
            `<button type="button" data-station="${i}"><small>${when}</small>${t}</button>`))}</div>`:""}
          <div class="cl-art"></div>
        </div>
        <section class="cl-caption" aria-live="polite" aria-atomic="true"><h3></h3><p></p></section>
      </div>
      <footer>
        <div class="cl-scrub"><output></output><input type="range" aria-label="演示步驟" min="1" step="1"><a data-lesson>回教材</a></div>
        <div class="cl-transport"><button class="utility" data-prev type="button">← 上一步</button>
          <button class="utility" data-play type="button">播放</button>
          <button class="btn" data-next type="button">下一步 →</button></div>
      </footer>`;
    const find=selector=>modal.querySelector(selector);
    const art=find(".cl-art"),rail=find(".cl-history"),range=find("input");
    const play=find("[data-play]"),next=find("[data-next]");
    const stop=()=>{clearInterval(timer);timer=undefined;play.textContent="播放";};
    let frames=models[n](mode,byte);
    function paint(animate=true,fromScroll=false) {
      const {title,text,art:body,page}=frames[cursor];
      const oldCamera=art.querySelector(".cl-cpu")?.dataset.camera;
      const old=new Map([...art.querySelectorAll("[data-object]")].map(el=>[el.dataset.object,el.getBoundingClientRect()]));
      art.innerHTML=body;
      if(animate && !StudyInterface.reduced()) {
        const move=(target,source)=>{
          const rect=target.getBoundingClientRect();
          const x=source.x+source.width/2-rect.x-rect.width/2, y=source.y+source.height/2-rect.y-rect.height/2;
          if(Math.abs(x)+Math.abs(y)>2) StudyCourseMotion.play(target,[{transform:`translate(${x}px,${y}px) scale(.93)`,opacity:.45},{transform:"none",opacity:1}],490);
        };
        const objects=art.querySelectorAll("[data-object]");
        for(const el of objects) {
          const key=el.dataset.object;
          let source=old.get(key);
          if(!source && el.dataset.fromRow) {
            // Stable student/enrolment pairs let a later match slide down when a NULL row appears.
            source=art.querySelector(`[data-object="${el.dataset.fromRow}"]`)?.getBoundingClientRect();
          }
          if(source) move(el,source);
          else StudyCourseMotion.play(el,[{transform:"translateY(-13px) scale(.9)",opacity:0},{transform:"none",opacity:1}],340);
        }
        if(n===2) {
          const target=cursor===1?"ir":cursor===3?"r5":null;
          if(target && old.size) move(find(`[data-object="${target}"]`),old.get(cursor===1?"hi":"value"));
          const focus=cursor===1?"top":cursor===2||cursor===3?"bottom":"center";
          const rig=find(".cl-cpu");
          rig.style.transformOrigin="center "+focus;
          if(oldCamera!==String(cursor)) StudyCourseMotion.play(rig,[
            {transform:"perspective(840px) rotateX("+(cursor===1?-9:9)+"deg) scale(.97)"},
            {transform:"perspective(840px) rotateX(0deg) scale(1.07)",offset:.58},
            {transform:"none"}],660);
        }
        if(n===7) {
          const here=art.querySelector(".cl-cell.lit");
          if(here) StudyCourseMotion.play(here,[{transform:"translateY(5px) rotateX(12deg)"},{transform:"translateY(-7px)"},{transform:"none"}],410);
          for(const arrow of art.querySelectorAll(".cl-heap i,.cl-arc")) {
            StudyCourseMotion.play(arrow,[{transform:"scaleX(.2)",opacity:0},{transform:"none",opacity:1}],365);
          }
          StudyCourseMotion.play(art.querySelector('[data-object="ptr"]'),[{transform:"translateY(7px)",opacity:.45},{transform:"none",opacity:1}],325);
        }
        if(n===4) for(const [key,rect] of old) {
          if(art.querySelector(`[data-object="${key}"]`))continue;
          const shell=document.createElement("div");
          shell.className="cl-peel";
          shell.textContent=["","TCP","IP","MAC"][Number(key.at(-1))];
          shell.setAttribute("aria-hidden","true");art.append(shell);
          StudyCourseMotion.play(shell,[{opacity:1},{opacity:0,transform:"translateY(-50px) rotate(-6deg) scale(1.09)"}],395,0,()=>shell.remove());
        }
        if(!objects.length) StudyCourseMotion.play(art,[{opacity:.4,transform:"translateY(6px)"},{opacity:1,transform:"none"}],270);
      }
      find("h3").textContent=title;
      find(".cl-caption p").textContent=text;
      find("output").textContent=(cursor+1)+" / "+frames.length;
      find("[data-prev]").disabled=!cursor;
      next.textContent=cursor===frames.length-1?"從頭再看":"下一步 →";
      range.max=frames.length;range.value=cursor+1;
      range.setAttribute("aria-valuetext",`第 ${cursor+1} 步，${title}`);
      StudyInterface.stepBar(range,frames.length,cursor);
      const lesson=find("[data-lesson]");
      const targetPage=source && (n===4 || n===8 || (n===1 && source===44 && mode===0)) ? source : page;
      lesson.href=slug(n)+"/learn//"+targetPage;lesson.textContent="教材 p."+targetPage+" ↗";
      modal.querySelectorAll("[data-mode-no]").forEach((el,i)=>el.setAttribute("aria-pressed",i===mode));
      if(rail) {
        [...rail.children].forEach((el,i)=>el.setAttribute("aria-current",i===cursor?"step":"false"));
        if(!fromScroll) rail.scrollTop=cursor*rail.children[0].offsetHeight;
      }
    }
    function seek(i,animate=true,fromScroll=false) {
      cursor=Math.max(0,Math.min(i,frames.length-1));
      if(n===1) {
        byte=byteSteps[cursor];
        frames=bits(mode,byte);
      }
      paint(animate,fromScroll);
      if(cursor===frames.length-1)stop();
    }
    function advance(d) {stop();seek(cursor+d>=frames.length?0:cursor+d);}
    modal.addEventListener("click",e=>{
      const b=e.target.closest("button,a");
      if(!b) return;
      if(b.matches("[data-close],[data-lesson]")) modal.close();
      if(b.matches("[data-next]")) advance(1);
      if(b.matches("[data-prev]")) advance(-1);
      if(b.matches("[data-play]")) {
        if(timer) stop();
        else {
          if(cursor===frames.length-1)seek(0);
          play.textContent="暫停";
          timer=setInterval(()=>seek(cursor+1),3500);
        }
      }
      if(b.hasAttribute("data-mode-no")) {
        stop();mode=Number(b.dataset.modeNo);
        frames=models[n](mode,byte);
        // Keep the same student in view when comparing INNER and LEFT JOIN.
        if([3,4,5,7].includes(n))cursor=0;
        paint();
      }
      if(b.hasAttribute("data-station")){stop();seek(Number(b.dataset.station));}
    });
    range.addEventListener("input",()=>{stop();seek(Number(range.value)-1,false);});
    modal.addEventListener("keydown",e=>{
      if(e.target===range || e.ctrlKey || e.altKey || e.metaKey) return;
      if(["ArrowLeft","ArrowRight"].includes(e.key)) {
        e.preventDefault();e.stopPropagation();advance(e.key==="ArrowLeft"?-1:1);
      }
    });
    if(rail) rail.addEventListener("scroll",()=>{
      cancelAnimationFrame(historyFrame);
      historyFrame=requestAnimationFrame(()=>{
        if(!modal.open)return;
        const i=Math.round(rail.scrollTop/rail.children[0].offsetHeight);
        if(i!==cursor){stop();seek(i,true,true);}
      });
    });
    if(n===1) {
      let drag;
      const apply=(key,bit,keyboard=false)=>{
        stop();
        const mask=128>>key;
        byte=bit?byte|mask:byte&~mask;
        frames=bits(mode,byte);
        // Keep pointer capture on the stable parent while digit nodes change.
        paint(false);
        const button=find(`[data-digit="${key}"]`);
        if(keyboard) button.focus({preventScroll:true});
        StudyCourseMotion.play(button,[{transform:"scale(.85)"},{transform:"scale(1.06)"},{transform:"none"}],220);
      };
      art.addEventListener("pointerdown",e=>{
        const digit=e.target.closest("[data-digit]");
        if(!digit||e.button!==0||!e.isPrimary)return;
        e.preventDefault();
        art.setPointerCapture(e.pointerId);
        drag={key:+digit.dataset.digit,value:digit.getAttribute("aria-pressed")==="false"};
        apply(drag.key,drag.value);
      });
      art.addEventListener("pointermove",e=>{
        if(!drag||!art.hasPointerCapture(e.pointerId))return;
        const digit=document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-digit]");
        if(!digit||drag.key===+digit.dataset.digit)return;
        const target=+digit.dataset.digit;
        while(drag.key!==target) {drag.key+=Math.sign(target-drag.key);apply(drag.key,drag.value);}
      });
      art.addEventListener("lostpointercapture",()=>{drag=null;});
      art.addEventListener("click",e=>{
        const digit=e.target.closest("[data-digit]");
        if(e.detail===0&&digit)apply(+digit.dataset.digit,digit.getAttribute("aria-pressed")==="false",true);
      });
    }
    function leave(){modal.close();}
    function stopWhenReduced(){if(StudyInterface.reduced())stop();}
    document.addEventListener("study-preferences",stopWhenReduced);
    modal.addEventListener("close",()=>{
      stop();cancelAnimationFrame(historyFrame);
      document.removeEventListener("visibilitychange",stop);
      document.removeEventListener("study-preferences",stopWhenReduced);
      window.removeEventListener("hashchange",leave);
      if(active===modal)active=null;
      modal.remove();
      const deep=slug(n)+"/overview/scene";
      if(location.hash===deep)history.replaceState(history.state,"",slug(n)+"/overview");
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
    },{once:true});
    document.addEventListener("visibilitychange",stop);
    window.addEventListener("hashchange",leave);
    document.body.append(modal);
    modal.showModal();
    paint(false);
  }
  document.addEventListener("click",event=>{
    const button=event.target.closest("[data-lab-open]");
    if(button)open(+button.dataset.labOpen,+button.dataset.labMode,button);
  });
  function ready(id) {
    const n=chapter(id);
    if(location.hash===slug(n)+"/overview/scene"&&!active) {
      queueMicrotask(()=>open(n,0,document.querySelector("[data-lab-open]")));
    }
  }
  return {entry,ready};
})();
