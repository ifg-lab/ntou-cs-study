"use strict";

(() => {
  const {register,step,select,text,range,box,label,line,choice,board,drawFlow,send,strip,platform,action,next,reject} = StudySpatialScenes;
  const add=(id,page,activity,title,lane,teaser,build,options={})=>register(id,"lecture-04",page,activity,title,lane,teaser,build,options);
  const wide={pitch:.83,mobilePitch:.95,yaw:-.12};

  add("paging-walk",31,"virtual-memory","跟著頁表定位，遇到缺頁就載入","虛擬記憶體",
    "改變虛擬位址。比較已在 RAM、需要從磁碟載入，以及位址落在未映射頁的情況。",({address})=>{
      const va=/^\d{1,4}$/.test(address.trim())?Number(address):NaN;
      if(!Number.isInteger(va)||va>1023)return [step("輸入","請輸入 0 到 1023 的整數","示意位址空間有 4 頁，每頁 256 bytes。",[],()=>board())];
      const page=Math.floor(va/256),offset=va%256,valid=page!==3,fault=page===1;
      const frame=[2,3,0,null][page],physical=valid?frame*256+offset:null;
      const stations=[["cpu",-6.28,-1.15,"CPU","gold"],["pte",-1.87,-2.13,"頁表","violet"],
        ["ram",3.09,-2.13,"實體 RAM","mint"],["disk",5.78,2.51,"儲存裝置","blue"]];
      const links=[["cpu","pte"],["pte","ram"],["disk","ram"]];
      const stages=[
        ["拆位址","虛擬位址 "+va+" 分成頁號和位移","除以每頁的 256 bytes 取商，得到頁號。餘數是這個位元組離該頁起點的距離。",["cpu","pte","頁 "+page]],
        ["查頁表",!valid?"這頁未映射":fault?"頁合法，但還沒載入 RAM":"頁已在實體頁框 "+frame,
          !valid?"合法的缺頁可載入。此處未映射，不可替未配置的區域任意載入資料。":
            fault?"頁表的存在位元表示這頁現在不在 RAM。這次存取觸發缺頁。":"映射有效，位移可直接沿用到對應的實體頁框。"]];
      if(fault)stages.push(["載入","把第 1 頁載入空的頁框 3","系統找到可用頁框與後備資料。等待 I/O 期間，排程器可先讓別的程序執行。",["disk","ram","第 1 頁"]],
        ["更新頁表","記錄第 1 頁已在頁框 3","I/O 完成後更新映射，原指令稍後重新嘗試。這個例子有空頁框，因此不需要淘汰。",["ram","pte","更新存在位元"]]);
      if(valid)stages.push(["存取資料","實體位址是 "+physical,frame+" × 256 ＋ "+offset+" ＝ "+physical+"。轉換保留頁內位移。",["pte","ram","位置 "+physical]]);
      return stages.map(([phase,title,note,move],i)=>step(phase,title,note,[["虛擬位址",va],["虛擬頁",page],["頁內位移",offset],
        ["頁框",valid&&(!fault||i>=3)?frame:"—"],["實體位址",valid&&i===stages.length-1?physical:"—"]],t=>{
          const v=drawFlow(stations,links,move,t);
          const entries=["框 2",i>=3&&fault?"框 3":"未載入","框 0","未映射"];
          strip(v,entries,{center:-2,z:1.52,colors:["blue","violet","blue","rose"],active:[page],names:["頁 0","頁 1","頁 2","頁 3"]});
          return v;
        }));
    },{fields:[text("address","虛擬位址（十進位）","308",4)],...wide});

  add("deadlock-starvation",46,"deadlock","看停止的等待環與繼續運作的飢餓","資源分配",
    "用同一個畫面比較互相卡住和長期輪不到。動手解除一個卡點，查看有誰可以繼續。",null,{
      fields:[select("case","比較情境",[["deadlock","死結 · 兩個資源"],["starvation","飢餓 · 優先權排程"]])],...wide,
      task:options=>{
        const starve=options.case==="starvation",initial={tick:0,aging:false};
        function paint(s){
          const n=s.tick,cycle=!starve&&n===4;
          const completed=starve&&s.aging&&n>=5;
          const title=starve ? completed?"低優先權程序終於執行":n?"高優先權工作已完成 "+n+" 個":"低優先權程序正在等待" :
            ["兩項資源都空著","A 取得印表機","B 取得掃描器","A 等 B 的掃描器","四個箭頭形成等待環","B 釋放資源，A 可以繼續"][n];
          const info=starve ? completed?"示意把等待時間換成優先權。其他工作之前能完成，因此這不是整組程序一起停住。":
            "每拍都有高優先權工作進來。在這個排程政策下，它們可以持續完成，低優先權工作仍一直等。":"實線代表資源目前由誰持有，金色箭頭代表程序正在等待哪項資源。";
          const result=step(starve?"優先權排程":cycle?"死結":"配置資源",title,info,
            starve?[["低優先權 L",completed?"取得 CPU":"在就緒佇列"],["已完成的高優先權工作",completed?n-1:n],["優先權老化",s.aging?"開啟":"關閉"]]:
              [["A",n===0?"尚未取得":n===3||cycle?"等待掃描器":n===5?"取得兩項資源":"持有印表機"],
              ["B",n<2?"尚未取得":cycle?"等待印表機":n===5?"退出並釋放":"持有掃描器"],["循環等待",cycle?"有":"無"]],t=>{
            const v=board();
            if(starve){
              const high=platform(v,-4.75,-1.6,"高優先權佇列","mint","持續有新工作");
              const low=platform(v,-4.75,2.58,"低優先權 · L","violet",completed?"已離開佇列":"等待 "+n+" 拍");
              const cpu=platform(v,4.24,.21,"CPU","gold",completed?"正在處理 L":n?"工作 H"+n:"等待派遣",{active:Boolean(n)});
              if(n)send(v,[completed?low:high,cpu],completed?"L":"H"+n,completed?"violet":"mint",t);
            }else{
              const a=platform(v,-5.1,-1.65,"程序 A","blue"),b=platform(v,5.04,1.77,"程序 B","violet");
              const printer=platform(v,4.98,-1.71,"印表機","mint"),scanner=platform(v,-5.1,1.72,"掃描器","gold");
              if(n>=1)v.lines.push(line([printer,a],"mint",{arrow:true}));
              if(n>=2&&n<=4)v.lines.push(line([scanner,b],"violet",{arrow:true}));
              if(n>=3&&n<=4)v.lines.push(line([a,scanner],"gold",{arrow:true,glow:cycle}));
              if(cycle)send(v,[b,printer],"等待","rose",t);
              if(n===5)send(v,[scanner,a],"取得","mint",t);
              if(cycle)v.labels.push(label([0,.51,0],"循環等待","rose",{primary:true,badge:true}));
            }
            return v;
          });
          result.actions=starve ? (completed?[]:[action("go","執行下一拍",{disabled:s.tick>=8}),action("age","開啟等待加權",{selected:s.aging})]) :
            n>=5?[]:[action("go",["A 要印表機","B 要掃描器","A 再要掃描器","B 再要印表機","讓 B 退出並釋放掃描器"][n])];
          return result;
        }
        function apply(s,id){
          if(id==="age")return next({...s,aging:!s.aging},["ok","切換後再執行一拍。這裡等待達 4 拍就提高 L 的優先權。"]);
          return next({...s,tick:s.tick+1});
        }
        return {initial,paint,apply};
      }});

  add("time-slice-cost",38,"time-sharing","量出時間片與上下文切換的成本","分時排程",
    "拖動時間片，追蹤每次切換如何儲存與恢復暫存器。最後核對切換開銷占總時間的比例。",({quantum})=>{
      const q=Number(quantum),todo={A:600,B:600},jobs=["A","B"],steps=[];
      let runtime=0,overhead=0,previous=null;
      while(jobs.length){
        const running=jobs.shift();
        if(previous&&previous!==running){
          overhead+=10;steps.push(["儲存",previous,running,10,runtime,overhead,{...todo}]);
          overhead+=10;steps.push(["恢復",previous,running,10,runtime,overhead,{...todo}]);
        }
        const run=Math.min(todo[running],q);
        todo[running]-=run;runtime+=run;
        steps.push(["執行",running,running,run,runtime,overhead,{...todo}]);
        if(todo[running]>0)jobs.push(running);
        previous=running;
      }
      const total=runtime+overhead;
      return [["準備",null,null,0,0,0,{A:600,B:600}],...steps].map(([phase,from,to,duration,done,spent,left],i)=>{
        const ending=i===steps.length;
        const t=i===0?"兩個程序各需要 600 ms 的 CPU 時間":phase==="執行"?to+" 執行了 "+duration+" ms":
          phase==="儲存"?"儲存 "+from+" 的暫存器":"載回 "+to+" 的暫存器";
        return step(ending?"統計":phase,t,ending?"切換占比＝切換時間 ÷（實際計算＋切換）。此例忽略首次開始與最後轉閒置的成本。":
          phase==="執行"?"用完時間片就輪到別的程序，剩餘時間比時間片短時可以提早完成。":"每次程序間換手計兩段，各 10 ms。這兩段沒有在執行 A 或 B 的工作。",
          [["有效執行",done+" ms"],["切換耗時",spent+" ms"],["A 剩餘",left.A+" ms"],["B 剩餘",left.B+" ms"],
            ...(ending?[["總經過時間",total+" ms"],["開銷比例",(100*spent/total).toFixed(2)+"%"]]:[])],t=>{
          const v=board();
          const a=platform(v,-5.38,-1.5,"程序 A 內容","blue","剩餘 "+left.A+" ms");
          const b=platform(v,5.38,-1.5,"程序 B 內容","violet","剩餘 "+left.B+" ms");
          const cpu=platform(v,0,1.80,"CPU",phase==="執行"?(to==="A"?"blue":"violet"):"gold",
            phase==="執行"?to+" 正在執行":phase,{active:Boolean(from)});
          if(phase==="儲存")send(v,[cpu,from==="A"?a:b],"PC、暫存器","gold",t);
          if(phase==="恢復")send(v,[to==="A"?a:b,cpu],"載入狀態","mint",t);
          const recent=steps.slice(Math.max(0,i-7),i);
          strip(v,recent.map(([phase,a])=>phase==="執行"?a:phase==="儲存"?"存":"載"),
            {z:4.18,depth:.8,colors:recent.map(([phase,a])=>phase==="執行"?a==="A"?"blue":"violet":"gold"),active:[recent.length-1]});
          return v;
        });
      });
    },{fields:[range("quantum","時間片（ms）",200,100,600," ms")],...wide});

  const transitions={
    ready:{run:"running"},
    running:{yield:"ready",io:"waiting",finish:"done"},
    waiting:{complete:"ready"},
    done:{}
  };
  const states={ready:"就緒",running:"執行",waiting:"等待",done:"結束"};
  add("process-states",37,null,"把程序在就緒、執行和等待之間移動","程序狀態",
    "試著先派遣程序、讓它等待讀檔。I/O 完成後，再看看是否已經取得 CPU。",null,{
      ...wide,task:()=>{
        const initial={where:"ready",from:null,event:"程序已進入就緒佇列"};
        const events={run:"派遣到 CPU",yield:"時間片用完",io:"提出 I/O",complete:"I/O 完成",finish:"程式結束"};
        return {initial,paint(s){
          const move=s.from?[s.from,s.where,"程序 P",s.where==="waiting"?"violet":"mint"]:null;
          const result=step(states[s.where],s.event,
            s.where==="waiting"?"I/O 尚未完成，程序暫時不能用 CPU。":s.where==="ready"?"目前只表示可以執行，仍要等排程器派遣。":
              s.where==="running"?"程序現在用 CPU，可以被搶佔、提出 I/O 或結束。":"程序完成，作業系統可清理資源。",
            [["目前狀態",states[s.where]],["剛才",s.from?states[s.from]:"—"]],t=>drawFlow([
              ["ready",-5,-1.8,"就緒佇列","blue"],["running",4.65,-1.8,"CPU","mint"],["waiting",-5,2.38,"等待 I/O","violet"],
              ["done",4.65,2.38,"已結束","gold"]].map(item=>[...item,item[0]===s.where?"程序 P":"—"]),
            [["ready","running"],["running","waiting"],["waiting","ready"],["running","done"]],move,t));
          result.actions=s.where==="done"?[]:Object.entries(events).map(([id,label])=>action(id,label));
          return result;
        },apply(s,id){
          const target=transitions[s.where][id];
          if(!target)return reject("程序目前是「"+states[s.where]+"」，不能執行這個事件。先看看它是否已經取得 CPU 或正在等 I/O。");
          return next({where:target,from:s.where,event:events[id]+" → "+states[target]});
        }};
      }});

  add("core-timeline",40,null,"同兩個工作換成一核心和兩核心","並行與平行",
    "A 要 3 拍，B 要 4 拍。比較工作進展是否交錯，以及是否真正同時在兩個核心執行。",({cores})=>{
      const dual=cores==="2",schedule=dual?[["A","B"],["A","B"],["A","B"],["—","B"]]:["A","B","A","B","A","B","B"].map(p=>[p]);
      return schedule.map((jobs,index)=>step("第 "+(index+1)+" 拍",jobs[0]==="A"&&jobs[1]==="B"?"這一拍同時執行 A、B":"這一拍執行 "+jobs.filter(x=>x!=="—").join("、"),
        dual?"每個核心一次執行一個工作。兩格同欄且都佔用時，才表示這一拍有平行執行。":"同一核心的工作互相交錯，時間軸上能看到兩者都有進展，但每拍只有一個工作佔用該核心。",
        [["核心 1",jobs[0]],...(dual?[["核心 2",jobs[1]]]:[]),["本例總拍數",schedule.length]],t=>{
          const v=board();
          for(let i=0;i<Number(cores);i++){
            const row=schedule.map(job=>job[i]??"—");
            strip(v,row.map((x,n)=>n<=index?x:""),{z:i*3-1.2,colors:row.map((x,n)=>n>index||x==="—"?"dim":x==="A"?"mint":"violet"),
              active:[index],names:row.map((_,n)=>n+1),y:-.49+.12*Math.sin(Math.PI*t)});
            v.labels.push(label([-7.45,.25,i*3-1.2],"核心 "+(i+1),"text",{badge:true,small:true}));
          }
          return v;
        }));
    },{fields:[select("cores","CPU 核心數",[[1,"1 核心"],[2,"2 核心"]])],...wide});

  add("file-blocks",85,"linux-path","從檔名找到分散的磁碟區塊","目錄與資料區塊",
    "選一個檔案。追查目錄、檔案描述資料和每個資料區塊，再按原檔順序讀回。",({file})=>{
      const picture=file==="image",blocks=picture?[9,2,14]:[3,15],inode=picture?104:117;
      const rows=[
        ["查目錄","找到 "+(picture?"photo.raw":"notes.txt"),"路徑指向目錄。目錄項目把名稱連到描述檔案的資料。",-1],
        ["讀取索引","檔案描述項目 "+inode,"這個教學檔案系統用簡化 inode 列出要讀的區塊。實際配置依檔案系統而異。",-1],
        ...blocks.map((block,i)=>["讀區塊","讀取磁碟區塊 "+block,"依檔案的邏輯順序讀取。磁碟位置可以不連續，也不必逐一增加。",i]),
        ["重組檔案","檔案已完整讀回","各區塊要依檔案順序拼接。若依磁碟編號排序，會改變內容。",blocks.length]
      ];
      return rows.map(([phase,title,note,i],n)=>step(phase,title,note,
        [["目錄","/home/student"],["描述項目",n?inode:"—"],["區塊順序",n?blocks.join(" → "):"—"],["已讀",i<0?"無":blocks.slice(0,i+1).join(" → ")]],t=>{
          const v=board();
          const dir=platform(v,-5.71,-3.01,"目錄","blue",picture?"photo.raw":"notes.txt"),
            index=platform(v,0,-3.01,"檔案描述","violet",n?inode:"查找中"), buffer=platform(v,5.68,-3.01,"讀取緩衝區","mint",i>=0?blocks.slice(0,i+1).join(" → "):"空");
          const positions=Array.from({length:16},(_,j)=>[-5.42+(j%8)*1.54,-.42,Math.floor(j/8)*1.54+.35]);
          positions.forEach((p,j)=>{
            const used=blocks.includes(j);
            v.boxes.push(box(p,[1.34,.49,1.27],used?"blue":"dim",{active:blocks[i]===j}));
            v.labels.push(label([p[0],0,p[2]],j,"text",{small:true}));
          });
          if(n===1)send(v,[dir,index],inode,"gold",t);
          if(i>=0&&i<blocks.length)send(v,[positions[blocks[i]],buffer],"資料 "+(i+1),"mint",t);
          return v;
        }));
    },{fields:[select("file","讀取檔案",[["image","photo.raw"],["notes","notes.txt"]])],...wide});
})();
