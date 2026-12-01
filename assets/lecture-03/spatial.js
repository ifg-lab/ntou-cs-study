"use strict";

(() => {
  const { register, step, select, box, label, line, activityFor, raise, board, send } = StudySpatialScenes;
  register("cpu-fetch","lecture-03",27,"machine-cycle","拆開 CPU 的取指、解碼與執行","CPU 指令週期",
    "從 PC＝A0 開始，沿匯流排追指令與資料，看看 PC、IR 和 R5 在哪一步改變。", () => {
      const model = activityFor("lecture-03","machine-cycle");
      const stages = [
        ["準備","PC 指向 A0",model.goal,"A0","—","—",[],"","gold"],
        ["取指 1／2","PC 送出位址 A0","控制單元依 PC 的內容，向主記憶體要求從 A0 開始讀兩個位元組。","A0","—","—",["pc","ram"],"A0 · 位址","gold"],
        ["取指 2／2","IR 收到 156C，PC 前進到 A2",model.steps[0].detail,"A2","156C","—",["ram","ir"],"15 · 6C","mint"],
        ["解碼","把 156C 拆成 1、5、6C",model.steps[1].detail,"A2","156C","—",["ir","decode"],"1 · 5 · 6C","blue"],
        ["執行","把 M[6C] 的 2A 載入 R5",model.steps[2].detail,"A2","156C","2A",["ram","r5"],"2A · 資料","violet"]
      ];
      const positions = { pc:[-6.2,.10,-.41], ir:[-3.1,.10,-.41], decode:[-4.7,.20,-2.74], r5:[-4.7,.15,2.43], ram:[5.48,.25,.13] };
      return stages.map(([phase,title,note,pc,ir,r5,path,data,color],index) => step(phase,title,note,
        [["PC",pc],["IR",ir],["R5",r5],["M[A0] · M[A1]","15 · 6C"],["M[6C]","2A"]], t => {
          const v = board([box([-4.6,-1,.2],[7.45,.38,7.3],"dim",{base:true}),box([5.55,-1,.2],[4.6,.42,7.3],"dim",{base:true})],
            [label([-4.6,-.48,3.9],"CPU","blue",{badge:true}),label([5.55,-.45,3.9],"主記憶體","mint",{badge:true})]);
          for (const [name,hue,value] of [["pc","gold",pc],["ir","mint",ir],["decode","blue",index >= 3 ? "LOAD R5" : "控制單元"],["r5","violet",r5]]) {
            const at = positions[name];
            v.boxes.push(box(at,[name === "decode" ? 3.4 : 2.3,1.2,1.49],hue,{active:path.includes(name) || !index && name === "pc"}));
            v.labels.push(label(raise(at,.75),name === "decode" ? value : name.toUpperCase()+" · "+value,"text",{badge:true}));
          }
          for (const [value,z,active] of [["A0 · 15",-1.9,index === 1 || index === 2],["A1 · 6C",.15,index === 1 || index === 2],["6C · 2A",2.2,index === 4]]) {
            v.boxes.push(box([5.55,.05,z],[3.4,1.05,1.4],"mint",{active}));
            v.labels.push(label([5.55,.69,z],value,"text",{badge:true}));
          }
          for (const z of [-2.6,-.85,.85,2.6]) {
            v.lines.push(line([[-6.8,-.77,z],[-1.64,-.77,z],[-.83,-.77,z+.32],[3.34,-.77,z+.32]],"blue",{quiet:true}));
            v.boxes.push(box([-8.09,-.77,z],[.15,.09,.53],"gold"),box([7.74,-.72,z],[.21,.13,.62],"gold"));
          }
          for (const x of [-7.2,-6.5,-5.8,-5.1,-4.4,-3.7,-3,-2.3]) {
            v.boxes.push(box([x,-.78,-3.25],[.24,.08,.35],"neutral"));
          }
          if (path.length) {
            const from = positions[path[0]], to = positions[path[1]];
            const route = [raise(from,1),[(from[0]+to[0])/2,1.85,(from[2]+to[2])/2],raise(to,1)];
            send(v,route,data,color,t);
          }
          return v;
        }));
    },{ mobilePitch:.82 });

  register("pipeline-3d","lecture-03",59,"pipeline","讓多條指令一起走過管線","指令管線",
    "每按一次前進一拍。切換資料相依情境，觀察第二條指令為什麼停住。", ({ count,hazard }) => {
      const model = activityFor("lecture-03","pipeline").run({ count,hazard });
      const { columns,rows } = model.timeline;
      const hues = { 取:"mint",解:"blue",執:"violet",存:"gold",回:"mint",停:"rose" };
      const names = { 取:"取指",解:"解碼",執:"執行",存:"訪存",回:"回寫",停:"等待資料" };
      const x = col => (col - (columns.length-1)/2) * (13.4/Math.max(8,columns.length-1));
      const z = row => (row - (rows.length-1)/2) * 1.49;
      return columns.map((clock,col) => {
        const waiting = rows.some(([,cells]) => cells[col] === "停");
        const released = col > 0 && rows.some(([,cells]) => cells[col] === "執" && cells[col-1] === "停");
        const note = waiting ? "第 2 條需要第 1 條的結果，停在解碼之後。粉紅格表示等待的拍數，後續指令也延後進管線。" :
          released ? "資料已可取得，第 2 條進入執行。看後面的指令從哪一拍接著進入。" :
          col === columns.length-1 ? model.explanation : "每橫列是一條指令，每欄是一拍。沿亮起的欄看有幾條指令正在不同階段。";
        const rowsNow = rows.map(([name,cells]) => [name,names[cells[col]] ?? (cells.slice(0,col).some(Boolean) ? "已完成" : "未進入")]);
        const title = waiting ? "資料相依造成停頓" : released ? "相依解除，第二條繼續執行" :
          col === columns.length-1 ? "這一組指令已回寫完畢" : "查看這一拍的各條指令";
        return step("第 "+clock+" 拍",title,note,[...rowsNow,["整組總拍數",columns.length+" 拍"]],t => {
          const v = board();
          const scanZ = (rows.length-1)*.745;
          v.boxes.push(box([x(col),-1.10,0],[1.2,.16,scanZ*2+2],waiting ? "rose" : "mint",{active:true,base:true}));
          for (const [row,[,cells]] of rows.entries()) {
            const depth = z(row);
            v.labels.push(label([x(0)-1.10,-.1,depth],"I"+(row+1),"text",{badge:true,small:true}));
            v.lines.push(line([[x(0)-.62,-.96,depth],[x(columns.length-1)+.65,-.96,depth]],"neutral",{quiet:true}));
            cells.forEach((item,i) => {
              if (!item || i > col) return;
              const current = i === col;
              const px = current && cells[col-1] ? x(col)-(x(col)-x(col-1))*(1-t)*.70 : x(i);
              const lift = current ? -.27 + Math.sin(Math.PI*t)*.51 : -.82;
              v.boxes.push(box([px,lift,depth],[1.01,current ? .62 : .28,1.04],hues[item],{active:current,alpha:current ? 1 : .56}));
              v.labels.push(label([px,lift+.47,depth],item,current ? "text" : hues[item],{small:true,primary:current}));
            });
          }
          columns.forEach((n,i) => v.labels.push(label([x(i),.06,-scanZ-1.79],n,i === col ? "mint" : "text",{small:true,badge:i === col})));
          return v;
        });
      });
    },{ fields:[select("count","指令條數",[[2,"2 條"],[3,"3 條"],[4,"4 條"],[5,"5 條"]],4),
      select("hazard","第 2 條指令",[[0,"沒有資料相依"],[2,"解碼後等 2 拍"]])],yaw:-.10,mobileYaw:0,mobilePitch:.93 });
})();
