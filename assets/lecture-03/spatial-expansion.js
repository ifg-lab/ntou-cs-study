"use strict";

(() => {
  const {register,step,select,text,box,label,line,choice,board,send,strip,platform,action,next,reject,activityFor} = StudySpatialScenes;
  const add=(id,page,activity,title,topic,teaser,build,options={})=>register(id,"lecture-03",page,activity,title,topic,teaser,build,options);
  const cpu = [["cpu",-6.17,.61,"CPU","gold"],["device",-.45,-2.28,"裝置控制器","violet"],["ram",5.96,.58,"RAM","mint"]];
  const by = new Map(cpu.map(([id,x,z])=>[id,[x,.47,z]]));
  add("dma-compare",42,"io","並排概念比較 CPU 搬運與 DMA","I/O 搬運",
    "換搬運方式和資料量，跟著訊號看開始、搬運和完成三個階段。",({mode,blocks})=>{
      const dma=mode==="dma", n=Number(blocks);
      const source=activityFor("lecture-03","io");
      const stages=[["準備","控制器有 "+n+" 塊資料",source.goal,"—"],
        ["設定",dma?"CPU 設定 DMA":"CPU 準備逐塊讀寫",
          dma?source.steps[0].detail:"程式控制 I/O 的示意。CPU 負責讀取裝置資料並寫入 RAM。","CPU → 控制器",["cpu","device","目的位址"]],
        ...Array.from({length:n},(_,i)=>[
          "第 "+(i+1)+" 塊",dma?"DMA 硬體寫入 RAM":"CPU 讀入再寫出",
          dma?source.steps[1].detail:"先把控制器的資料讀進 CPU，再執行寫入 RAM 的指令。",
          dma?"控制器 → RAM":"控制器 → CPU → RAM",dma?["device","ram","區塊 "+(i+1)]:["device","cpu","ram","區塊 "+(i+1)]]),
        ["完成",dma?"控制器通知 CPU":"程式完成逐塊搬運",dma?source.steps[2].detail:"這批轉移由 CPU 自己執行完畢。示意比較的是工作分工，沒有指定兩種方式的實際頻寬。","搬運完畢",
          dma?["device","cpu","中斷"]:null]];
      return stages.map(([phase,title,note,route,move],i)=>step(phase,title,note,
        [["資料量",n+" 塊"],["這一步的路徑",route],["目前寫入",Math.max(0,Math.min(n,i-1))+" 塊"]],t=>{
          const v=board();
          for(const [id,x,z,name,hue] of cpu)platform(v,x,z,name,hue,id==="cpu"&&i>=2&&i<n+2&&dma?"可執行其他工作":"",
            {active:move?.slice(0,-1).includes(id)});
          v.lines.push(line([by.get("cpu"),by.get("device"),by.get("ram")],"blue",{quiet:true}));
          for(let j=0;j<n;j++){
            v.boxes.push(box([5.96+(j-(n-1)/2)*.77,-.15,2.44],[.62,.53,.68],j<i-1?"mint":"dim",{active:j===i-2}));
          }
          if(move)send(v,move.slice(0,-1).map(id=>by.get(id)),move.at(-1),dma?"mint":"gold",t);
          return v;
        }));
    },{fields:[select("mode","搬運方式",[["dma","DMA"],["program","CPU 逐塊讀寫"]]),
      select("blocks","資料量",[[2,"2 塊"],[4,"4 塊"],[6,"6 塊"]],4)],pitch:.76,mobilePitch:.83});

  add("gate-wiring",35,"bit-mask","接線後親眼看布林閘怎麼算","布林電路",
    "選訊號來源，再選一個輸入插孔。預設可接成 NOT(A AND B)，接好後切換 A、B 或直接驗證真值表。",null,{
      fields:[select("g1","G1 類型",[["AND","AND"],["OR","OR"],["NOT","NOT"]]),
        select("g2","G2 類型",[["NOT","NOT"],["AND","AND"],["OR","OR"]])],
      task:({g1,g2})=>{
        const initial={a:0,b:0,wires:{},source:null,checked:false};
        const stations=[["a",-6.18,-2.0,"A","gold"],["b",-6.18,2.03,"B","gold"],["g1",-1.95,.0,"G1 · "+g1,"blue"],["g2",2.12,0,"G2 · "+g2,"violet"],["out",6.29,0,"輸出","mint"]];
        const terminals=[["g1-x","G1 輸入 1"],...(g1==="NOT"?[]:[["g1-y","G1 輸入 2"]]),
          ["g2-x","G2 輸入 1"],...(g2==="NOT"?[]:[["g2-y","G2 輸入 2"]])];
        const sourceNames={a:"A",b:"B",g1:"G1",g2:"G2"};
        function solve(s,a=s.a,b=s.b){
          const out={a,b};
          for(const [id,type] of [["g1",g1],["g2",g2]]){
            const x=out[s.wires[id+"-x"]], y=out[s.wires[id+"-y"]];
            out[id]=x===undefined||type!=="NOT"&&y===undefined?undefined:type==="AND"?x&y:type==="OR"?x|y:1-x;
          }
          return out;
        }
        function paint(s){
          const values=solve(s),connected=values.g2!==undefined;
          const truth=[[0,0],[0,1],[1,0],[1,1]].map(([a,b])=>[a+" · "+b,solve(s,a,b).g2??"未接好"]);
          const result=step(connected?"核對輸出":"接線",connected?"目前輸出＝"+values.g2:"把訊號接到閘的輸入",
            connected?"切換 A、B，或一次檢查 00、01、10、11 四組。G2 是最後輸出。":"可以把 A、B 接到 G1，再把 G1 接到 G2。NOT 只需一個輸入。來源只能流向後級。",
            [["A",s.a],["B",s.b],["G1 輸出",values.g1??"—"],["這個電路的輸出",values.g2??"—"],...(s.checked?truth:[])],t=>{
              const v=board(), origins={};
              stations.forEach(([id,x,z,name,hue])=>{
                const value=values[id==="out"?"g2":id];
                origins[id]=platform(v,x,z,name,hue,value??"尚無訊號",{width:id.startsWith("g")?3.04:2.58,active:s.source===id||value===1});
              });
              for(const [plug,from] of Object.entries(s.wires)){
                const [to,port]=plug.split("-"), p=origins[to];
                const end=[p[0]-1.1,.18,port==="x"?-.52:.57];
                const begin=origins[from];
                const points=[begin,[begin[0]+.39,.29,begin[2]],[end[0]-.24,.31,end[2]],end];
                if(s.modified===plug)send(v,points,String(values[from]??"—"),values[from]===1?"mint":"blue",t);
                else v.lines.push(line(points,values[from]===1?"mint":"blue",{arrow:true,glow:values[from]===1}));
              }
              v.lines.push(line([origins.g2,origins.out],values.g2===1?"mint":"neutral",{arrow:true,glow:values.g2===1}));
              return v;
            });
          result.actionTitle=s.source?"把 "+sourceNames[s.source]+" 接去哪裡？":"選訊號來源或切換輸入";
          result.actions=[action("toggle-a","切換 A"),action("toggle-b","切換 B"),
            ...Object.entries(sourceNames).map(([id,name])=>action("src-"+id,"來源 "+name,{selected:s.source===id})),
            ...(s.source?terminals.map(([id,name])=>action("wire-"+id,name+(s.wires[id]?" ← "+sourceNames[s.wires[id]]:""))):[]),
            action("verify","核對四組輸入",{disabled:!connected})];
          return result;
        }
        function apply(s,id){
          if(id==="verify")return next({...s,checked:true,modified:null});
          if(id==="toggle-a"||id==="toggle-b"){const key=id.at(-1);return next({...s,[key]:1-s[key],modified:null});}
          if(id.startsWith("src-"))return next({...s,source:id.slice(4),modified:null});
          const plug=id.slice(5), gate=plug.split("-")[0], from=s.source;
          if(from==="g2"||gate==="g1"&&from==="g1")return reject("這條線會讓訊號回到同一級或前級。請接 A、B，或從 G1 接到 G2。");
          return next({...s,source:null,wires:{...s.wires,[plug]:from},checked:false,modified:plug},
            ["ok",sourceNames[from]+" 已接到 "+terminals.find(([name])=>name===plug)[1]+"。"]);
        }
        return {initial,paint,apply};
      },pitch:.8,mobilePitch:.9});

  add("byte-order-deck",31,"endianness","把一個整數拆成四格位址","端序",
    "輸入 32 位十六進位數字。切換大小端，再按位址讀回每格。",({raw,order})=>{
      const result=activityFor("lecture-03","endianness").run({raw,order});
      if(!result.packetStrip)return [step("輸入",result.headline,"可包含 0x，最多 8 個十六進位數字。",[],()=>board())];
      const pairs=result.packetStrip.map(item=>item.label.split("："));
      const bytes=pairs.map(([,v])=>v), original=raw.trim().replace(/^0x/i,"").toUpperCase().padStart(8,"0");
      const rows=[["拆開","原值 0x"+original,"四個位元組各有 8 位元。要看它們在記憶體的順序，從低位址開始讀。",-1],
        ...pairs.map(([a,b],i)=>["寫入",a+" 放入 "+b,result.explanation,i]),
        ["核對","依低位址讀回 "+bytes.join(" "), "讀回原本的整數還需要知道端序。大端序以最高有效位元組在低位址，小端序反過來。",4]];
      return rows.map(([phase,title,note,active],i)=>step(phase,title,note,[["原始整數","0x"+original],
        ["已寫入位址",pairs.slice(0,active+1).map(([a])=>a).join("、")||"—"],["低到高的位元組",bytes.slice(0,active+1).join(" ")||"—"]],t=>{
          const v=board();
          const source=strip(v,original.match(/../g),{z:-2.23,colors:["gold","gold","gold","gold"],names:["最高","","","最低"]});
          const destination=strip(v,bytes.map((b,j)=>j<=active?b:"空"),{z:1.94,active:[active],names:pairs.map(([a])=>a)});
          if(active>=0&&active<4)send(v,[source[order==="little"?3-active:active],destination[active]],bytes[active],"mint",t);
          return v;
        }));
    },{fields:[text("raw","十六進位數字","0x12345678",10),select("order","排列方式",[["little","小端序"],["big","大端序"]])],
      pitch:.82,mobilePitch:.91});

  add("machine-branch",25,"instruction-trace","追 PC 穿過條件跳躍","機器碼分支",
    "只改 R0。追蹤哪次執行 B126 改了 PC，以及最後寫進 M[4F] 的值。",({compare})=>{
      const machine=activityFor("lecture-03","instruction-trace");
      const memory=machine.initialResult().facts;
      const process=machine.initialState();
      const snapshots=[];
      while(process.phase!=="done"&&snapshots.length<16){
        const old=process.pc??32, fetching=process.phase===undefined||process.phase==="fetch";
        const result=machine.run({compare},null,process);
        snapshots.push({old,fetching,result,pc:process.pc,ir:process.ir});
      }
      const addr=n=>n.toString(16).toUpperCase();
      return snapshots.map(({old,fetching,result,pc,ir})=>step(fetching?"取指":"執行",result.headline,result.explanation,
        result.packetStrip.map(item=>[item.label.split(" ")[0],item.label.split(" ").slice(1).join(" ") ]).concat(result.facts),t=>{
          const v=board();
          const addresses=memory.map(([a])=>a);
          const cells=strip(v,memory.map(([,data])=>data.split(" ")[0]),{z:-2.0,names:addresses,active:[(old-32)/2]});
          const irSpot=platform(v,-4.07,2.16,"IR","violet",ir,{active:fetching});
          const pcSpot=platform(v,.02,2.15,"PC","mint",addr(pc),{active:pc!==old});
          platform(v,4.11,2.16,"R1／M[4F]","gold",result.packetStrip[3].label);
          if(fetching&&cells[(old-32)/2])send(v,[cells[(old-32)/2],irSpot],ir,"gold",t);
          if(!fetching&&pc!==old&&cells[(pc-32)/2])send(v,[pcSpot,cells[(pc-32)/2]],"跳到 "+addr(pc),"mint",t);
          return v;
        }));
    },{fields:[select("compare","R0 的值",[[5,"05 · 相等"],[6,"06 · 不相等"]])],pitch:.82,mobilePitch:.92});
})();
