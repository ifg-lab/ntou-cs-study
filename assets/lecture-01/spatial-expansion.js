"use strict";

(() => {
  const {register,step,select,box,label,line,choice,board,drawFlow,send,strip,platform} = StudySpatialScenes;
  const add = (id,page,activity,title,lane,task,build,fields=[],extra={}) =>
    register(id,"lecture-01",page,activity,title,lane,task,build,{fields,...extra});

  const font = {
    A:["01110","10001","10001","11111","10001","10001","10001"],
    B:["11110","10001","10001","11110","10001","10001","11110"],
    a:["00000","00000","01110","00001","01111","10001","01111"]
  };
  add("keyboard-display",15,null,"從按下一個鍵到畫面出現字","輸入與輸出",
    "換一個按鍵或按住 Shift，再一步步區分鍵盤事件、字元和字形。",({key})=>{
      const physical = "Key"+key.toUpperCase(), code = key.codePointAt(0).toString(16).toUpperCase().padStart(4,"0");
      const stations = [["keys",-6.3,1.75,"鍵盤","gold"],["os",-2.1,-1.5,"作業系統","mint"],
        ["editor",2.2,-1.5,"文字程式","violet"],["screen",6.15,1.55,"螢幕","blue"]];
      const edges = [["keys","os"],["os","editor"],["editor","screen"]];
      const stages = [
        ["輸入","按下 "+(key==="A" ? "Shift + A" : key==="B" ? "Shift + B" : "A 鍵"),"選的是實體按鍵。按鍵本身的位置和最後出現的字元可以分開追蹤。"],
        ["鍵盤事件","系統收到 "+physical,"裝置送出按鍵狀態。實際送出的格式依裝置而異，這裡以系統可辨認的按鍵名稱示意。",["keys","os",physical]],
        ["字元","文字程式收到「"+key+"」","系統依鍵盤配置和 Shift 狀態產生文字輸入。這個字元的 Unicode 碼位是 U+"+code+"。",["os","editor",key]],
        ["字形","畫出字元的像素","字型提供字形。畫面上的亮暗來自繪製字形的結果。換另一個字型也可以呈現同一字元。",["editor","screen",key]]
      ];
      return stages.map(([phase,title,note,moving],index)=>step(phase,title,note,[["按鍵",physical],["Shift",key===key.toUpperCase() ? "按住" : "放開"],
        ["文字",index>=2 ? key+" · U+"+code : "—"]],t=>{
        const v=drawFlow(stations,edges,moving,t);
        for(let r=0;r<3;r++)for(let c=0;c<6;c++)v.boxes.push(box([-7.32+c*.4,-.03,1.15+r*.30],[.34,.16,.25],c===2 && r===1 ? "gold" : "dim",{active:index===0&&c===2&&r===1}));
        v.boxes.push(box([6.15,1.45,1.40],[2.72,2.4,.25],"dim"));
        if(index===3)font[key].forEach((row,r)=>[...row].forEach((bit,c)=>{
          if(bit==="1")v.boxes.push(box([5.40+c*.37,2.35-r*.27,1.57],[.30,.22,.12],"mint",{alpha:.35+.65*t}));
        }));
        return v;
      }));
    },[select("key","輸入字元",[["a","A 鍵 → a"],["A","Shift + A → A"],["B","Shift + B → B"]])]);

  const machines = [["ssd",-5.6,2.55,"SSD","mint"],["ram",-2.3,-2.05,"RAM","blue"],["cpu",2.2,-2.05,"CPU","gold"],
    ["gpu",5.2,2.35,"顯示輸出","violet"],["nic",.02,3.08,"網路卡","neutral"]];
  const roles = [["SSD","長期儲存檔案"],["RAM","提供執行時暫存"],["CPU","執行指令並解讀資料"],["顯示輸出","把圖形資料送到顯示器"],["網路卡","讓電腦收送網路訊息"]];
  add("computer-cutaway",89,null,"掀開主機看檔案怎麼打開","個人電腦",
    "打開機殼，點選裡面的零件，再追一次從本機開啟圖片。",()=>{
      const choices=machines.map(([id],i)=>choice(id,roles[i][0],[["主要工作",roles[i][1]],["本例",i===4 ? "圖片存於本機，無須收送網路資料" : "參與開啟圖片"]]));
      return [
        ["機殼","看整台電腦","先辨認機殼和內部的功能部件。接下來掀蓋，從 SSD 找到存好的圖片。"],
        ["打開機殼","點選內部零件","各零件分工。示意圖以常見桌機為例，實際設備可能整合多項功能到同一顆晶片。"],
        ["讀取","把檔案內容從 SSD 送到 RAM","檔案的位元資料從持久儲存裝置讀入工作記憶體。",["ssd","ram","圖片檔"]],
        ["處理","程式解讀圖片格式","CPU 執行應用程式的指令，讀取記憶體中的資料，並安排轉成可顯示的內容。",["ram","cpu","讀取資料"]],
        ["顯示","把畫面送往顯示器","處理後的畫面由顯示系統輸出。此處以本機檔案示範。",["cpu","gpu","畫面資料"]]
      ].map(([phase,title,note,moving],i)=>step(phase,title,note,[["工作","開啟本機圖片"],["路徑",moving ? moving.slice(0,2).map(id=>machines.find(m=>m[0]===id)[3]).join(" → ") : "尚未讀檔"]],
        (t,selected)=>{
          const v=drawFlow(i===0 ? [] : machines,i===0 ? [] : [["ssd","ram"],["ram","cpu"],["cpu","gpu"]],moving,t,selected);
          v.boxes.unshift(box([0,-1.07,0],[15.6,.38,9.4],"dim",{base:true}));
          if(i){
            v.boxes.push(box([-.5,-.76,-.36],[12.9,.18,7.1],"#275362",{base:true}));
            for(let row=0;row<4;row++){
              const z=-3.45+row*.56;
              v.lines.push(line([[-6.42,-.64,z],[-3.85,-.64,z],[.07,-.64,z+1.25],[3.88,-.64,z+1.25]],"mint",{quiet:true}));
              v.boxes.push(box([4.13,-.66,z+1.25],[.36,.10,.22],"gold"));
            }
            for (const [x,z] of [[-6.6,-3.55],[5.6,-3.55],[-6.6,3.0],[5.6,3.0]])
              v.boxes.push(box([x,-.62,z],[.33,.13,.33],"neutral"));
            for(let pin=0;pin<8;pin++){
              v.boxes.push(box([-3.53+pin*.35,-.23,-1.04],[.18,.12,.21],"gold"));
              v.boxes.push(box([1.00+pin*.35,-.17,-3.07],[.18,.13,.27],"neutral"));
            }
          }
          v.boxes.push(box([-7.6,.16,0],[.28,2.4,8.5],"neutral"),box([0,.16,-4.18],[15,2.4,.28],"neutral"));
          if(i<2){
            const p=i===0 ? 0 : t;
            v.boxes.push(box([0,2.45+p*.9,-p*3.5],[15.2,.24,8.4],"neutral",{alpha:1-p*.78}));
            if(i===0)v.labels.push(label([0,2.64,0],"個人電腦機殼","text",{badge:true}));
          }
          return v;
        },i ? choices : undefined,"檢視零件"));
    },[],{pitch:.73,mobilePitch:.82});

  add("program-in-memory",82,"stored-program","同一台電腦跑兩種程式","儲存程式",
    "選擇求和或找最大值，換一組資料，再追 PC 從哪裡開始讀指令。",({program,data})=>{
      const values=data.split(",").map(Number), addUp=program==="sum";
      const address=addUp ? "0x20" : "0x80";
      const op=addUp ? "ADD" : "MAX";
      const outputs=values.map((_,i)=>addUp ? values.slice(0,i+1).reduce((a,b)=>a+b,0) : Math.max(...values.slice(0,i+1)));
      const rows=[
        ["載入","指令與資料都放在記憶體","藍色是輸入資料。上方是兩段教學指令，其排列位置與程式的用途分開。",-1],
        ["設定 PC","從 "+address+" 開始","同一顆 CPU 依新的 PC 位置開始取指。這裡用 ADD 和 MAX 表示兩個簡化的程式。",-1],
        ...outputs.map((value,i)=>["第 "+(i+1)+" 次讀取","處理資料 "+values[i],"依 "+op+" 規則更新結果。切換到另一個程式，再觀察相同資料產生的結果。",i]),
        ["完成","輸出 "+outputs.at(-1),"輸出取決於選了哪一段程式與輸入的資料。硬體可以在不重新接線的情況下完成另一種工作。",2]
      ];
      return rows.map(([phase,title,note,at],i)=>step(phase,title,note,[["起始 PC",i ? address : "尚未設定"],["輸入",values.join("、")],
        ["運算",op],["目前結果",at>=0 ? outputs[at] : "—"]],t=>{
        const v=board();
        const locations=[platform(v,-4.7,-2.3,"0x20 · 求和","gold","LOAD → ADD",{active:i>0&&addUp}),
          platform(v,4.7,-2.3,"0x80 · 找最大值","violet","LOAD → MAX",{active:i>0&&!addUp})];
        const chips=strip(v,values,{z:.31,active:at<0?[]:[at],names:["D0","D1","D2"]});
        const cpu=platform(v,0,3,"CPU","mint",at>=0 ? "結果 "+outputs[at] : "等待取指");
        if(i===1)send(v,[cpu,locations[addUp?0:1]],address,"gold",t);
        if(i>1&&i<rows.length-1)send(v,[chips[at],cpu],values[at],"blue",t);
        return v;
      }));
    },[select("program","載入程式",[["sum","求和程式"],["max","最大值程式"]]),
      select("data","放入的資料",[["2,7,3","2、7、3"],["-5,-2,-7","−5、−2、−7"]])]);
})();
