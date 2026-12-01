"use strict";

(() => {
  const {register,step,select,range,box,label,line,choice,board,send,strip,platform,drawFlow,action,next,reject} = StudySpatialScenes;
  const add=(id,page,activity,title,lane,teaser,build,options={})=>register(id,"lecture-07",page,activity,title,lane,teaser,build,options);
  const view={pitch:.83,mobilePitch:.94,yaw:-.13};

  add("interleave-counter",93,"thread-lock","自己排執行緒，重現遺失更新","讀取、加一、寫回",
    "讓 A、B 都先讀到同一個值，手動排出只增加 1 的順序。開啟鎖，把同樣的選擇再試一次。",null,{
      ...view,fields:[select("lock","保護整段更新",[["none","不加鎖（教學交錯模型）"],["mutex","A、B 共用同一把鎖"]])],
      task:({lock})=>{
        const guarded=lock==="mutex";
        const initial={count:0,owner:null,last:null,memory:{A:{stage:0,value:null},B:{stage:0,value:null}}};
        const names=["讀 count","區域值加一","寫回 count","已完成"];
        function paint(s){
          const done=Object.values(s.memory).every(item=>item.stage===3), lost=done&&s.count!==2;
          const result=step(done?"核對":guarded?"使用互斥鎖":"自由交錯",
            done?(lost?"兩次更新只留下 "+s.count:"兩次更新都留下，count = "+s.count):s.last?s.last.thread+" · "+names[s.last.operation]:"共享 count 從 0 開始",
            done?lost?"兩個執行緒都根據 0 計算，兩次各寫回 1，後寫的覆蓋前寫的。":
              "第二次讀取看到第一次寫回的值。這次完整保留兩次加一。":guarded?
              "第一個讀取者先上鎖，直到寫回才解鎖。另一個執行緒在這段期間不能讀 count。":
              "每個執行緒的區域值獨立保存。試讓兩邊在任何人寫回之前各讀一次，看看最後的共享值。",
            [["共享 count",s.count],["鎖",guarded?s.owner??"無人持有":"未使用"],
              ...["A","B"].map(id=>[id+" 的區域值",s.memory[id].value??"尚未讀取"]),
              ...["A","B"].map(id=>[id+" 的下一步",names[s.memory[id].stage]])],t=>{
              const v=board();
              const a=platform(v,-5.51,-.96,"執行緒 A","blue",names[s.memory.A.stage],{active:s.owner==="A"||s.last?.thread==="A"});
              const b=platform(v,5.51,-.96,"執行緒 B","violet",names[s.memory.B.stage],{active:s.owner==="B"||s.last?.thread==="B"});
              const c=platform(v,0,2.57,"共享 count","mint",s.count,{active:Boolean(s.last?.operation===2)});
              v.lines.push(line([a,c],"blue",{quiet:true,dashed:true}),line([b,c],"violet",{quiet:true,dashed:true}));
              if(guarded){
                v.boxes.push(box([0,.51,-2.11],[2.43,1.1,1.5],s.owner?"gold":"dim",{active:!!s.owner}));
                v.labels.push(label([0,1.25,-2.11],s.owner?"鎖由 "+s.owner+" 持有":"鎖可取得","gold",{badge:true,small:true}));
              }
              ["A","B"].forEach((id,i)=>{
                const x=i?5.51:-5.51;
                v.boxes.push(box([x,.45,-.96],[1.42,.45,1.12],i?"violet":"blue"));
                v.labels.push(label([x,.84,-.96],s.memory[id].value??"—","text",{badge:true}));
              });
              if(s.last){
                const p=s.last.thread==="A"?a:b;
                if(s.last.operation===0)send(v,[c,p],s.last.value,"gold",t);
                if(s.last.operation===2)send(v,[p,c],s.last.value,"mint",t);
              }
              return v;
            });
          result.actions=["A","B"].map(id=>action(id,id+" · "+names[s.memory[id].stage],{disabled:s.memory[id].stage===3}));
          return result;
        }
        function apply(s,id){
          const current=s.memory[id],operation=current.stage;
          if(guarded&&operation===0&&s.owner&&s.owner!==id)return reject(id+" 還不能讀取。讓 "+s.owner+" 寫回並解鎖，再回來試。");
          const value=operation===0?s.count:operation===1?current.value+1:current.value;
          const owner=guarded?(operation===0?id:operation===2?null:s.owner):null;
          return next({count:operation===2?value:s.count,owner,last:{thread:id,operation,value},
            memory:{...s.memory,[id]:{stage:operation+1,value}}});
        }
        return {initial,paint,apply};
      }});

  add("object-file-linking",43,"build-linking","把兩個原始檔接成一支程式","編譯與連結",
    "先各自編譯，再為 main.o 找到它要呼叫的函式。拿掉或重複加入定義，觀察連結錯誤。",({setting})=>{
      const ok=setting==="complete",missing=setting==="missing";
      const stages=[
        ["來源檔","main.cpp 呼叫 square(4)","main.cpp 看得到 square 的宣告。函式的實作在 math.cpp。",""],
        ["編譯","各自產生目的檔","main.o 留下尚待解析的 square 參照。math.o 提供 square 的定義。","main.o · math.o"],
        ["連結",ok?"把未解析的參照接到定義":missing?"找不到 square 的定義":"square 有兩個定義",
          ok?"連結器依名稱等資訊解析跨檔案的參照，並調整需要修正的位置。":
            missing?"math.o 沒加入連結。宣告足以讓呼叫通過編譯，卻無法取代最後必須存在的定義。":
              "示意把兩份相同的非 inline 外部定義放進同一支程式。連結器會回報重複符號。",ok?"連結成功":"連結失敗"],
        ...(ok?[["執行","main 收到 16","可執行檔中的呼叫已接到實作，執行 square(4) 得到 16。","16"]]:[])
      ];
      return stages.map(([phase,title,note,output],i)=>step(phase,title,note,[["main 的需求","square(int)"],["供應方",missing?"math.o 未加入":ok?"math.o":"math.o ＋ math2.o"],["結果",output||"—"]],t=>{
        const v=board();
        const source=platform(v,-5.67,-2.1,i===0?"main.cpp":"main.o","blue",i?"需要 square":"宣告與呼叫");
        const implementation=platform(v,5.67,-2.1,i===0?"math.cpp":"math.o",missing?"dim":"mint",missing?"未加入":"定義 square");
        if(!ok&&!missing)platform(v,5.67,2.0,"math2.o","rose","也定義 square");
        const linker=platform(v,0,1.34,i<3?"連結器":"程式執行","gold",output,{active:i>=2});
        if(i>=2){
          send(v,[source,linker],i===3?"square(4)":"未解析","blue",t);
          if(!missing)send(v,[implementation,linker],i===3?"16":"實作",ok?"mint":"rose",t);
        }
        return v;
      }));
    },{fields:[select("setting","參與連結的檔案",[["complete","main.o 和 math.o"],["missing","移除 math.o"],["duplicate","加入兩份 square 定義"]])],...view});

  add("object-alias-copy",84,"object-state","改動一個物件，看看誰會一起變","別名與副本",
    "先用同一份物件，再建立獨立副本。分別從 A、B 加一，觀察記憶體裡實際改到哪一塊。",null,{
      ...view,fields:[select("mode","建立 B 的方式",[["alias","Counter& B = A"],["copy","Counter B = A（本例按值複製）"]])],
      task:({mode})=>{
        const alias=mode==="alias";
        const initial={left:5,right:5,last:null};
        return {initial,paint(s){
          const observedB=alias?s.left:s.right;
          const result=step(alias?"共用物件":"各自有副本",s.last?"透過 "+s.last+" 更新 count":"A.count 從 5 開始",
            alias?"B 是 A 的別名，兩個名稱都會看到同一個物件的 count。":"建立 B 時把初始 count 複製一次。之後修改 A 或 B，只改對應物件。",
            [["A.count",s.left],["B.count",observedB],["物件數",alias?1:2]],t=>{
              const v=board();
              const a=platform(v,-4.57,-2.20,"名稱 A","blue"),b=platform(v,4.57,-2.20,"名稱 B","violet");
              const x=platform(v,alias?0:-4.57,2.21,"物件 1","mint","count = "+s.left,{active:s.last==="A"||alias&&s.last==="B"});
              const y=alias?x:platform(v,4.57,2.21,"物件 2","gold","count = "+s.right,{active:s.last==="B"});
              v.lines.push(line([a,x],"blue",{arrow:true}),line([b,y],"violet",{arrow:true}));
              if(s.last)send(v,s.last==="A"?[a,x]:[b,y],"+1","gold",t);
              return v;
            });
          result.actions=[action("A","透過 A 加一"),action("B","透過 B 加一")];
          return result;
        },apply(s,id){return next(id==="A"||alias?{...s,left:s.left+1,last:id}:{...s,right:s.right+1,last:id});}};
      }});

  add("area-virtual-dispatch",90,null,"同一行 area()，看實際進入哪個方法","動態派送",
    "把 Shape 參考改指向 Square 或 Circle，再用同一個呼叫比對所選的實作和結果。",({object})=>{
      const circle=object==="circle",method=circle?"Circle::area()":"Square::area()";
      const result=circle?"4π，約 "+(4*Math.PI).toFixed(3):"16";
      const stages=[
        ["建立物件","兩個類別都提供 area()","Square 的邊長是 4，Circle 的半徑是 2。Shape 定義共同介面。","—"],
        ["繫結","Shape& 現在指向 "+(circle?"Circle":"Square"),"呼叫端透過 Shape 參考使用共同介面。物件的實際型別決定虛擬函式派送。","Shape&"],
        ["派送","進入 "+method,"本例 area() 是虛擬函式，執行時選取對應物件的實作。","area()"],
        ["回傳","面積是 "+result,circle?"圓形用 π × 2 × 2。":"正方形用 4 × 4。",result]
      ];
      return stages.map(([phase,title,note,value],i)=>step(phase,title,note,[["呼叫形式","shape.area()"],["接收物件",circle?"Circle":"Square"],["目前",value]],t=>{
        const v=board();
        const call=platform(v,0,-3.02,"Shape::area()","gold","共同介面",{width:4.4});
        const square=platform(v,-4.79,1.05,"Square::area()","mint","邊長 4",{active:i>=1&&!circle,width:3.92});
        const disc=platform(v,4.79,1.05,"Circle::area()","violet","半徑 2",{active:i>=1&&circle,width:3.92});
        v.lines.push(line([call,square],"mint",{quiet:circle,dashed:circle}),line([call,disc],"violet",{quiet:!circle,dashed:!circle}));
        if(i===2)send(v,[call,circle?disc:square],"虛擬呼叫","gold",t);
        if(i===3)send(v,[circle?disc:square,call],result,"mint",t);
        return v;
      }));
    },{fields:[select("object","Shape 實際參考的物件",[["square","Square · 正方形"],["circle","Circle · 圓形"]])],...view});

  const family=[["ana","bo"],["ana","di"],["bo","cy"],["di","eli"],["eli","fei"]];
  add("prolog-branch-backtrack",97,"prolog-query","把祖孫查詢走成一棵回溯樹","Prolog 查詢",
    "選查詢對象，逐步繫結 Y 和 Who。試 bo，看看第二個子目標找不到資料時回到哪裡。",({person})=>{
      const mids=family.filter(([a])=>a===person).map(([,b])=>b);
      const children=id=>family.filter(([a])=>a===id).map(([,b])=>b);
      const all=[],timeline=[];
      const addStep=(phase,middle,child,title,note)=>timeline.push({phase,middle,child,title,note,found:[...all]});
      addStep("讀入查詢",null,null,"查詢 grandparent("+person+", Who)","兩個子目標都要成立。先選擇符合 parent("+person+", Y) 的事實。");
      for(const middle of mids){
        addStep("繫結 Y",middle,null,"先試 Y = "+middle,"現在才找 parent("+middle+", Who)。其他可能的 Y 留作回溯選項。");
        const options=children(middle);
        if(!options.length)addStep("此分支失敗",middle,null,"找不到 "+middle+" 的子女","第二個子目標不成立，退回選擇 Y 的位置。");
        for(const kid of options){
          all.push(kid);
          addStep("取得一個解",middle,kid,"Who = "+kid,"兩個 parent 事實都成立。繼續查詢時再嘗試其他解。");
        }
        addStep("回溯",middle,null,"回到第一個子目標","這個 Y 的查詢已完成，試下一個 Y。若沒下一個，便結束這次查詢。");
      }
      addStep("結束",null,null,all.length?"依序找到 "+all.join("、"):"沒有符合的 Who",
        mids.length?"已經檢查所有可用的 Y。":"找不到這個人的直接子女，第一個子目標已無解。");
      return timeline.map(s=>step(s.phase,s.title,s.note,[["X",person],["目前 Y",s.middle??"尚未繫結"],["這一步的 Who",s.child??"—"],["已找到",s.found.join("、")||"—"]],t=>{
        const v=board();
        const root=platform(v,0,-3.35,person,"gold","X",{depth:1.42,width:2.65});
        mids.forEach((middle,i)=>{
          const x=(i-(mids.length-1)/2)*7.2;
          const main=platform(v,x,-.45,middle,"blue","Y",{width:2.58,depth:1.38,active:s.middle===middle});
          v.lines.push(line([root,main],s.middle===middle?"gold":"blue",{dashed:s.middle!==middle}));
          const nextLevel=children(middle);
          if(!nextLevel.length){
            const empty=platform(v,x,2.42,"無事實","dim","Who 未繫結",{width:2.63,depth:1.5});
            v.lines.push(line([main,empty],"rose",{dashed:true}));
          }
          nextLevel.forEach((kid,i)=>{
            const p=platform(v,x+(i-(nextLevel.length-1)/2)*2.41,2.42,kid,"mint","Who",{width:2.32,depth:1.49,active:s.child===kid});
            v.lines.push(line([main,p],s.child===kid?"mint":"neutral",{quiet:s.child!==kid}));
            if(s.child===kid)send(v,[main,p],kid,"mint",t);
          });
          if(s.middle===middle&&s.phase==="回溯")send(v,[main,root],"回溯","violet",t);
          if(s.middle===middle&&s.phase==="繫結 Y")send(v,[root,main],middle,"gold",t);
        });
        return v;
      }));
    },{fields:[select("person","查詢誰的孫輩",[["ana","ana"],["di","di"],["bo","bo · 第二個子目標失敗"],["cy","cy · 第一個子目標失敗"]])],...view});
})();
