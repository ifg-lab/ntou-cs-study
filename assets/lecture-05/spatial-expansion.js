"use strict";

(() => {
  const {register,step,select,text,range,box,label,line,choice,board,send,strip,platform,action,next,reject,activityFor} = StudySpatialScenes;
  const add=(id,page,activity,title,lane,teaser,build,options={})=>register(id,"lecture-05",page,activity,title,lane,teaser,build,options);
  const view={pitch:.85,mobilePitch:.94,yaw:-.12};
  const packets=id=>Chapter04PacketTraces.find(item=>item.concept===id);
  const frameColors=["blue","mint","violet","gold","rose"];
  const names={client:"用戶端",switch:"交換器",gateway:"閘道",peer:"同網段主機",segment:"同一 LAN",dhcp:"DHCP 伺服器",server:"接收端"};

  add("fragments-rebuild",104,"ipv4-fragment-trace","打亂到達順序，再自己拼回 IPv4 封包","IPv4 分片",
    "調低 MTU，任選分片的送達順序。抽走其中一片時，檢查接收端為什麼不能交付完整封包。",null,{
      fields:[select("mtu","每一跳的 MTU",[[620,"620 bytes"],[1000,"1,000 bytes"],[1500,"1,500 bytes"],[3000,"3,000 bytes"]],1000)],
      ...view,task:({mtu,helpers})=>{
        const pieces=helpers.fragments(2500,Number(mtu));
        const initial={arrived:[],lost:[],last:null,done:false};
        const pointer=(part)=>[-7.05+(part.offset*8+part.data/2)*14.1/2480,-.49,1.85];
        function paint(s){
          const total=s.arrived.reduce((acc,index)=>acc+pieces[index].data,0),last=s.arrived.some(n=>!pieces[n].more);
          const result=step(s.done?"交付完成":"重組緩衝區",s.done?"所有 "+total+" bytes 已收齊":
            pieces.length===1?"此 MTU 不需要分片":"可依任意順序送達 "+pieces.length+" 個分片",
            s.done?"接收端先用 Offset × 8 定位各片，完整覆蓋且知道終點後才交付。":
            "灰色區是還沒收到的資料。MF＝0 的片段告知資料結尾。送達的順序可以改變，區間位置仍由 Offset 決定。",
            [["原始 IPv4 封包","2,500 bytes"],["實際資料","2,480 bytes"],["已收到",total+" bytes"],["已知資料結尾",last?"知道":"尚未得知"],
              ["這次丟失",s.lost.length?s.lost.map(n=>"第 "+(n+1)+" 片").join("、"):"無"]],t=>{
            const v=board([box([0,-1.04,-2.2],[14.8,.26,2.22],"dim",{base:true}),box([0,-1.04,1.85],[14.8,.26,2.22],"dim",{base:true})]);
            pieces.forEach((part,i)=>{
              const p=pointer(part),wide=part.data*14.1/2480-.05,color=frameColors[i%frameColors.length];
              const waiting=s.arrived.includes(i), lost=s.lost.includes(i);
              v.boxes.push(box([p[0],-.53,-2.2],[wide,.62,1.55],lost?"rose":color,{alpha:waiting?.45:1}));
              v.labels.push(label([p[0],-.02,-2.2],lost?"丟失 "+(i+1):"片 "+(i+1),"text",{small:true}));
              v.boxes.push(box(p,[wide,.65,1.42],waiting?color:"dim",{active:s.last===i}));
              v.labels.push(label([p[0],.02,1.85],waiting?part.offset*8:"···","text",{small:true}));
              if(s.last===i)send(v,[[p[0],.16,-2.2],[p[0],.66,-.12],[p[0],.16,1.85]],"Offset "+part.offset,color,t);
            });
            v.labels.push(label([-5.38,.22,-3.42],"送端分片","text",{badge:true}),label([-5.38,.22,3.16],"資料位置（byte）","text",{badge:true}));
            return v;
          },pieces.map((p,i)=>choice("part-"+i,"第 "+(i+1)+" 片",[["Offset",p.offset+" × 8"],
            ["資料區間",p.offset*8+"–"+(p.offset*8+p.data-1)],["資料長度",p.data+" bytes"],["MF",p.more]])),"核對分片欄位");
          result.actions=s.done?[]:[
            ...pieces.map((p,i)=>action("arrive-"+i,"送達片 "+(i+1),{disabled:s.lost.includes(i),selected:s.arrived.includes(i)})),
            ...pieces.flatMap((p,i)=>s.arrived.includes(i)||s.lost.includes(i)?[]:[action("drop-"+i,"丟失片 "+(i+1))]),
            action("check","檢查是否可交付")
          ];
          return result;
        }
        function apply(s,id){
          if(id==="check"){
            if(s.arrived.length!==pieces.length)return reject("還有缺口。"+(s.lost.length?"分片可等待到逾時，這組不會被當成完整封包交付。":"可以再送達剩下的分片。"));
            return next({...s,done:true,last:null},["ok","全部資料區間連續，且已收到最後一片。"]);
          }
          const [what,n]=id.split("-");const i=Number(n);
          if(what==="drop")return next({...s,lost:[...s.lost,i],last:null},["retry","已抽走第 "+(i+1)+" 片。"]);
          if(s.arrived.includes(i))return reject("這一片已放進同一個 Offset，不會重複計入資料長度。");
          return next({...s,arrived:[...s.arrived,i],last:i},["ok","把資料放在位元組 "+pieces[i].offset*8+" 起。"]);
        }
        return {initial,paint,apply};
      }
    });

  function packetVisual(lab,event,t,selected,design){
    const v=board(),points={};
    lab.graph.nodes.forEach(({id,label,x,y},i)=>{
      const [px,pz]=design?.[id]??[(x-50)*.185,(y-50)*.103];
      const color=frameColors[i%frameColors.length], involved=event.path.includes(id)||event.branches?.some(path=>path.includes(id));
      points[id]=platform(v,px,pz,names[id]??label,color,"",{width:id==="client"?2.85:3.02,active:involved,id});
      if(id==="dhcp" || id==="server")for(const [j,dy] of [.18,.47,.76].entries())
        v.boxes.push(box([px-.56,dy,pz-.03],[1.91,.22,1.18],j===2?"mint":"blue",{active:involved}));
    });
    for(const [a,b] of lab.graph.links)v.lines.push(line([points[a],points[b]],"neutral",{quiet:true,dashed:true}));
    for(const branch of event.branches??[])send(v,branch.map(id=>points[id]),"複本","violet",t);
    const hue=event.lost?"rose":event.phase==="ARP"?"gold":"mint";
    if(event.path.length>1)send(v,event.path.map(id=>points[id]),event.label,hue,event.lost?Math.min(.55,t):t);
    return v;
  }
  function layerChoices(layers){
    return layers.map(item=>choice(item.name,item.name,item.fields.map(field=>[field.label,field.value])));
  }
  const arpLayout={client:[-6.55,0],switch:[-2.04,0],gateway:[4.62,-2.23],peer:[4.62,2.15]};
  add("arp-first-hop",42,"arp-packet-trace","先猜 ARP 要問誰，再追廣播和回覆","ARP 下一跳",
    "切換同一子網或遠端網站。先選出要查的 IP，再看誰實際回覆自己的 MAC。",({mode,prediction})=>{
      const lab=packets("arp-packet-trace"),events=lab.modes[Number(mode)].events();
      const expected=events[0].check, answer=expected.options[expected.correct];
      return events.map((event,i)=>{
        const trial=Number(prediction);
        const verdict=trial<0?"尚未預測":i===0?"等待下一步核對":trial===expected.correct?"預測正確":"請對照 ARP Target IP";
        return step(event.phase,event.title,i===0?"先按本地前綴判斷目的 IP 是否同子網。選完預測，再看 Request 內的目標。":event.note,
          [["動作",event.label],["你的選擇",trial<0?"—":expected.options[trial]],["核對",verdict],...(i>0?[["這次查的 IP",answer]]:[])],
          (t,selected)=>packetVisual(lab,event,t,selected,arpLayout),layerChoices(event.layers),"查看 ARP 和 Ethernet 欄位");
      });
    },{fields:[select("mode","收件者在哪裡",[[0,"網站在其他子網"],[1,"主機在同一子網"]]),
      select("prediction","預測 ARP 要查的 IP",[[-1,"先看題目"],[0,"192.0.2.1 · 閘道"],[1,"192.0.2.20 · 鄰居"],[2,"198.51.100.24 · 遠端網站"]])],...view});

  add("switch-learning",40,"switch-router-packets","讓交換器從訊框學會每個埠","MAC 位址表",
    "輪流從三台電腦送訊框。觀察每次學到的是來源，並檢查目標已知時只會往哪個埠送。",null,{
      ...view,task:()=>{
        const endpoints={A:[-5.79,-2.52,"02:00:00:00:00:0A",1],B:[5.79,-2.52,"02:00:00:00:00:0B",2],C:[.09,3.49,"02:00:00:00:00:0C",3]};
        const initial={from:null,to:null,table:{},deliver:[]};
        function paint(s){
          const flood=s.deliver.length>1;
          const result=step("交換器",s.from?flood?"目的未知，向其他埠泛洪":"找到目的埠，只轉送一份":"從空的 MAC 表開始",
            s.from?flood?"這仍是單播訊框，目的 MAC 一樣。未知單播複製到同 VLAN 的其他埠。":
              "交換器先更新進站來源的紀錄，再查目的 MAC。目的埠已知，就只往該埠送。":
              "先試 A → B，再試 B → A。沒有收到任何訊框前，這台交換器還不知道哪台裝置在哪裡。",
            [["這一則訊框",s.from?s.from+" → "+s.to:"—"],["轉送出去",s.deliver.map(id=>"埠 "+endpoints[id][3]).join("、")||"—"],
              ...Object.entries(endpoints).map(([id,[,,mac]])=>[id+" · "+mac,s.table[id]?"埠 "+s.table[id]:"尚未學到"])],t=>{
            const v=board();const sw=platform(v,0,-.32,"交換器","mint",flood?"泛洪":s.from?"已知單播":"等待訊框",{width:3.68});
            const points={};
            for(const [id,[x,z,,port]] of Object.entries(endpoints)){
              points[id]=platform(v,x,z,"電腦 "+id,"blue","埠 "+port,{active:s.deliver.includes(id)||s.from===id});
              v.lines.push(line([points[id],sw],"blue",{quiet:true,dashed:true}));
            }
            if(s.from){
              const raw=t<.44;
              if(raw)send(v,[points[s.from],sw],"進入埠 "+endpoints[s.from][3],"gold",t/.44);
              else for(const dest of s.deliver)send(v,[sw,points[dest]],dest===s.to?"送給 "+s.to:"複本","mint",(t-.44)/.56);
            }
            return v;
          });
          result.actions=["AB","BA","CB","AC"].map(pair=>action(pair,pair[0]+" 傳到 "+pair[1]));
          return result;
        }
        function apply(s,id){
          const [from,to]=id;const learnt={...s.table,[from]:endpoints[from][3]};
          return next({from,to,table:learnt,deliver:learnt[to]?[to]:Object.keys(endpoints).filter(name=>name!==from)},
            ["ok","從埠 "+endpoints[from][3]+" 學到 "+from+" 的來源 MAC。"]);
        }
        return {initial,paint,apply};
      }});

  add("dhcp-lease-3d",70,"dhcp-packet-trace","看新裝置在哪一步拿到租約","DHCP 租約",
    "跟著 DORA 四步往返。切換成沒有伺服器回覆，分辨等待逾時和已取得設定。",({availability})=>{
      const lab=packets("dhcp-packet-trace"),events=lab.modes[Number(availability)].events();
      const layout={client:[-6.08,1.83],segment:[0,1.83],dhcp:[5.94,-.51]};
      return events.map((event,i)=>step(event.phase,event.title,event.note,[["DORA",event.label],
        ["租約",event.label==="ACK"?"已確認":event.label==="Offer"?"僅提出":"尚未取得"],
        ...(event.summary?[["結果",event.summary]]:[])],(t,selected)=>{
          const v=packetVisual(lab,event,t,selected,layout),steps=["Discover","Offer","Request","ACK"];
          const pos=steps.indexOf(event.label);
          strip(v,steps,{z:-2.38,colors:steps.map((_,n)=>n>pos?"dim":n===pos?"mint":"blue"),active:[pos]});
          return v;
        },layerChoices(event.layers),"查看封包與提供的租約"));
    },{fields:[select("availability","伺服器狀態",[[0,"有 DHCP 伺服器"],[1,"沒有伺服器回覆"]])],...view});

  add("tcp-gap",111,"transport-packet-trace","中間一段掉了，累積 ACK 會等哪裡","TCP 送達與重傳",
    "移除第 2 段或保留全部三段，對照接收端收到、暫存和資料補齊的順序。",({traffic})=>{
      const lab=packets("transport-packet-trace"),events=lab.modes[traffic==="drop"?0:2].events();
      const layout={client:[-5.89,-.89],server:[5.91,-.88]};
      return events.map((event,i)=>{
        const after=events.slice(0,i+1);
        const previousSlots=after.findLast(item=>item.packetSlots)?.packetSlots;
        const delivered=after.filter(item=>/^資料 [1-3]$/.test(item.label)&&!item.lost).map(item=>Number(item.label.at(-1)));
        const slots=previousSlots??[1,2,3].map(n=>[String(n),delivered.includes(n)?"收到":
          after.some(item=>item.label==="資料 "+n&&item.lost)?"遺失":"未到"]);
        const ack=event.layers.find(item=>item.name==="TCP")?.fields.find(field=>field.label === "Acknowledgment");
        return step(event.phase,event.title,event.note,[["動作",event.label],["此則確認號",ack?.value??"—"],
          ...(event.summary?[["結果",event.summary]]:[]),...slots.map(([n,status])=>["資料 "+n,status])],
          (t,selected)=>{
            const v=packetVisual(lab,event,t,selected,layout);
            strip(v,slots.map(([n,status])=>n+" · "+status),{z:2.63,span:13.5,
              colors:slots.map(([,status])=>status==="遺失"?"rose":status==="暫存"?"gold":status==="未到"?"dim":"mint")});
            return v;
          },layerChoices(event.layers),"核對 TCP 欄位");
      });
    },{fields:[select("traffic","傳輸情境",[["drop","移除第二段"],["ok","三段都送達"]])],...view});

  add("route-prefix-layers",40,"router-ip","用最長的相符前綴選出口","IPv4 路由表",
    "試目的位址 10.0.1.25。它會符合多條路由，請比較前綴長度，找出實際採用的出口。",({destination,helpers})=>{
      const model=activityFor("lecture-05","router-ip").run({destination},helpers);
      if(!model.facts)return [step("輸入",model.headline,"例如 10.0.1.25 或 203.0.113.5。",[],()=>board())];
      const candidates=model.facts,winner=candidates.findIndex(([,status])=>status==="符合");
      return [...candidates.map(([name,verdict])=>[name,verdict]),["選出口",model.headline]].map(([phase,title],i)=>{
        const output=i===candidates.length;
        return step(output?"選出口":"檢查第 "+(i+1)+" 條",output?title:phase+" · "+title,model.explanation,
          [["目的位址",destination],...candidates.slice(0,i+1),...(output?[["選擇結果",model.headline]]:[])],t=>{
            const v=board();
            const input=platform(v,-6.2,0,"目的 IP","gold",destination);
            const outputPoint=platform(v,6.1,0,"出口","mint",output?candidates[winner][0].split(" · ")[1]:"待決定");
            const layers=candidates.map(([name,status],n)=>{
              const z=(n-1.5)*1.62,chosen=output&&winner===n;
              v.boxes.push(box([0,-.52+((i===n||chosen)?.35*t:0),z],[6.12,.52,1.28],n>i?"dim":status==="符合"?"blue":"rose",{active:i===n||chosen}));
              v.labels.push(label([0,.09,z],name,"text",{small:true,badge:true}));
              return [0,.53,z];
            });
            if(output)send(v,[input,layers[winner],outputPoint],"採用","mint",t);
            else send(v,[input,layers[i]],title,"gold",t);
            return v;
          });
      });
    },{fields:[text("destination","目的 IPv4","10.0.1.25",15)],...view});
})();
