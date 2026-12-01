"use strict";

(() => {
  const {register,step,select,range,box,label,line,choice,board,send,strip,mix,platform} = StudySpatialScenes;
  const add=(id,page,activity,title,lane,teaser,build,options={})=>register(id,"lecture-06",page,activity,title,lane,teaser,build,options);
  const view={pitch:.85,mobilePitch:.96,yaw:-.10};
  const midpoint=(a,b)=>mix(a,b,.5);

  add("mst-parallel",45,"mst","同圖並排比較 Kruskal 和 Prim","最小生成樹",
    "一起走過兩種演算法。跳到 Kruskal 第一次遇到環的位置，對照另一側 Prim 的跨界邊。",({root})=>{
      const {mstTrace}=Lecture06Templates;
      const traces=[mstTrace("demo","kruskal"),mstTrace("demo",root==="A"?"prim-first":"prim-last")];
      const {points,graph}=traces[0];
      const count=Math.max(...traces.map(trace=>trace.steps.length));
      function graphFor(v,side,state,t){
        const x0=side?4.06:-4.06;
        const vertices=Object.fromEntries(Object.entries(points).map(([key,[x,y]])=>[key,[x0+(x-50)*.076,-.10,(y-50)*.084]]));
        v.boxes.push(box([x0,-1.07,0],[7.62,.26,8.1],"dim",{base:true}));
        const sealed=state.chosen.length===Object.keys(points).length-1;
        graph.forEach(([a,b,weight],i)=>{
          const one=vertices[a],two=vertices[b],cycle=state.cycle.includes(i)||state.cycle.length>0&&state.edge===i;
          const check=state.edge===i, chosen=state.chosen.includes(i);
          const hue=cycle?"rose":check?"gold":chosen?"mint":state.candidates.includes(i)?"blue":"neutral";
          const p=midpoint(one,two);
          v.lines.push(line([one,two],hue,{quiet:hue==="neutral",glow:cycle||check||chosen}));
          v.labels.push(label([p[0],p[1]+.20,p[2]],weight,hue,{small:true,badge:true,primary:cycle}));
        });
        Object.entries(vertices).forEach(([id,p])=>{
          const entered=state.visited.includes(id);
          v.boxes.push(box([p[0],-.53+(entered?.18*t:0),p[2]],[.77,.54,.60],entered?"mint":"violet",{active:entered}));
          v.labels.push(label([p[0],.14,p[2]],id,"text",{small:true,badge:true}));
        });
        v.labels.push(label([x0,.6,-4.34],(side?"Prim":"Kruskal")+" · "+(sealed?"完成":"進行中"),side?"violet":"mint",{badge:true,small:true}));
      }
      const steps=Array.from({length:count},(_,i)=>{
        const [k,p]=traces.map(trace=>trace.steps[Math.min(i,trace.steps.length-1)]);
        const ending=i===count-1,cycle=k.cycle.length>0;
        return step(ending?"成本比較":cycle?"形成環":"選邊 "+(i+1),ending?"核對兩邊的總權重":cycle?"Kruskal 略過會形成環的邊":"比較兩種方法的候選範圍",
          ending?"同一個連通無向加權圖，兩種方法都能找到最小總權重。起點可影響 Prim 的次序。":
          "左側從全圖由輕到重處理，右側只看一端在樹內、一端在樹外的邊。兩側各走自己的下一個檢查。",
          [["Kruskal",k.title],["Prim",p.title],["Kruskal 目前權重",k.stats[1][1]],["Prim 目前權重",p.stats[1][1]]],t=>{
            const v=board();graphFor(v,0,k,t);graphFor(v,1,p,t);return v;
          },[choice("kruskal","Kruskal",[["重點",k.note],["已選",k.chosen.map(j=>graph[j].slice(0,2).join("–")).join("、")||"—"]]),
            choice("prim","Prim",[["重點",p.note],["跨界候選",p.candidates.map(j=>graph[j].slice(0,2).join("–")).join("、")||"—"]])],"查看選邊細節");
      });
      const firstCycle=traces[0].steps.findIndex(item=>item.cycle.length);
      if(firstCycle>=0)steps.shortcut={index:firstCycle,label:"看形成環"};
      return steps;
    },{fields:[select("root","Prim 起點",[["A","從 A 開始"],["F","從 F 開始"]])],...view});

  add("insertion-lift",31,"insertion-sort","把 key 提起，看相等元素會不會換位","插入排序",
    "用有重複值的資料，切換右移判斷 > 與 ≥。逐步看到空位怎麼移動。",({caseName,rule})=>{
      const {steps,values}=Lecture06Templates.sortTrace(caseName,rule);
      const getX=i=>(i-(values.length-1)/2)*2.60;
      const views=steps.map((s,i)=>{
        const prior=steps[i-1], done=i===steps.length-1;
        return step(done?"核對順序":"排序 "+(i+1),s.title,s.note,
          s.stats.concat([["目前順序",s.order.map(j=>j<0?"空位":values[j]).join(" → ")]]).
            concat(s.key<0?[]:[["手上的 key",values[s.key]]]),t=>{
            const v=board([box([0,-1.02,.48],[14.1,.26,2.61],"dim",{base:true})]);
            s.order.forEach((id,slot)=>{
              const previous=prior?.order.indexOf(id)??-1;
              const fromX=previous>=0 ? getX(previous) : getX(slot);
              const x=fromX+(getX(slot)-fromX)*t;
              if(id<0){v.labels.push(label([getX(slot),-.15,.5],"空位","gold",{badge:true}));return;}
              const lift=prior?.key===id?(1-t)*1.4:0;
              const hue=slot<s.sorted?"mint":"blue";
              v.boxes.push(box([x,-.54+lift,.5],[2.24,.60,1.7],hue,{active:Boolean(lift)||previous>=0&&previous!==slot}));
              v.labels.push(label([x,.01+lift,.5],values[id],"text",{small:true,badge:true}));
            });
            if(s.key>=0){
              const rise=prior?.key===s.key?1:.23+.77*t;
              const at=[getX(s.hole),-.48+rise*1.75,.5-rise*2];
              v.boxes.push(box(at,[2.24,.6,1.7],"gold",{active:true}));
              v.labels.push(label([at[0],at[1]+.57,at[2]],"key · "+values[s.key],"gold",{badge:true,small:true}));
            }
            return v;
          });
      });
      const first=steps.findIndex(s=>s.title.includes("第一次打亂"));
      if(first>=0)views.shortcut={index:first,label:"看第一次換位"};
      return views;
    },{fields:[select("caseName","資料",[["ties","有重複值"],["names","講義姓名"],["equal","全相等"]]),
      select("rule","右移的條件",[["stable","> key"],["unstable","≥ key"]])],...view});

  const tree={A:["B","C"],B:["D","E"],C:[null,"F"],D:[],E:[],F:[]};
  const position={A:[0,.67,-2.78],B:[-4.1,.16,-.34],C:[4.12,.16,-.34],D:[-6.23,-.28,2.05],E:[-2.02,-.28,2.05],F:[6.27,-.28,2.05]};
  add("tree-three-orders",42,null,"讓光點沿樹枝追三種走訪","二元樹走訪",
    "換前序、中序或後序。光點移動表示真的沿樹枝走，只有寫入結果的那一步才算訪問。",({order})=>{
      const visits=[],history=[],treeEdges=Object.entries(tree).flatMap(([parent,children])=>children.filter(Boolean).map(child=>[parent,child]));
      const emit=(node,from,write,note)=>{
        if(write)visits.push(node);
        history.push({node,from,write,note,visits:[...visits]});
      };
      function walk(node,parent=null){
        const [left,right]=tree[node];
        emit(node,parent,false,parent?"沿子邊進入 "+node+"。":"從樹根 A 開始。");
        if(order==="pre")emit(node,null,true,"前序在走兩側子樹前先記本節點。");
        if(left){walk(left,node);emit(node,left,false,"左子樹完成，回到 "+node+"。");}
        if(order==="in")emit(node,null,true,"中序在左子樹完成後記本節點，再走右側。");
        if(right){walk(right,node);emit(node,right,false,"右子樹完成，回到 "+node+"。");}
        if(order==="post")emit(node,null,true,"後序等兩側都處理完才記本節點。");
      }
      walk("A");
      return history.map((s,i)=>step(s.write?"寫下節點":"沿樹枝移動",i===history.length-1?"走訪完成":s.write?"寫下 "+s.node:"走到 "+s.node,s.note,
        [["目前節點",s.node],["已寫下",s.visits.join(" → ")||"—"]],t=>{
          const v=board();
          for(const[a,b]of treeEdges)v.lines.push(line([position[a],position[b]],"blue",{glow:s.node===a&&s.from===b||s.node===b&&s.from===a}));
          for(const [name,at]of Object.entries(position)){
            const recorded=s.visits.includes(name), current=s.node===name;
            v.boxes.push(box(at,[1.49,.63,1.16],current?"gold":recorded?"mint":"blue",{active:current}));
            v.labels.push(label([at[0],at[1]+.46,at[2]],name,"text",{badge:true}));
          }
          if(s.from)send(v,[position[s.from],position[s.node]],"移動","gold",t);
          strip(v,s.visits,{z:4.12,depth:.64,colors:s.visits.map(()=>"mint"),active:s.write?[s.visits.length-1]:[]});
          return v;
        }));
    },{fields:[select("order","走訪種類",[["pre","前序：根、左、右"],["in","中序：左、根、右"],["post","後序：左、右、根"]])],...view});

  add("memo-fibonacci",75,"fibonacci","展開費氏遞迴，再看看哪些分支被省下","記憶化",
    "切換直接遞迴或記憶化，用原來的 F(n) 比較呼叫次數與快取命中。",({n,mode})=>{
      const {nodes,steps}=Lecture06Templates.fibTrace(n,mode);
      const positions=new Map();
      let leaves=0;
      function visit(node){
        if(!node.left&&!node.right){positions.set(node,leaves);return leaves++;}
        const a=visit(node.left),b=visit(node.right);const middle=(a+b)/2;positions.set(node,middle);return middle;
      }
      visit(nodes[0]);
      const coord=node=>[(positions.get(node)-(leaves-1)/2)*Math.min(2.35,13.2/Math.max(1,leaves-1)),.73-node.depth*.21,-3.45+node.depth*1.53];
      return steps.map((s,i)=>step(s.line===1?"快取命中":i===steps.length-1?"回傳結果":"遞迴 "+(i+1),s.title,s.note,s.stats,t=>{
        const v=board(),activeNode=nodes[s.active];
        s.seen.forEach(id=>{
          const node=nodes[id],p=coord(node),computed=Object.hasOwn(s.results,id),hit=id===s.active&&s.line===1;
          if(node.parent)v.lines.push(line([coord(node.parent),p],hit?"gold":"blue",{glow:id===s.active}));
          v.boxes.push(box([p[0],p[1]+(activeNode===node?.12*Math.sin(Math.PI*t):0),p[2]],[Math.min(1.32,14/leaves*.67),.42,.72],hit?"gold":computed?"mint":"blue",{active:id===s.active}));
          v.labels.push(label([p[0],p[1]+.37,p[2]],"F"+node.n+(computed?"="+s.results[id]:""),"text",{small:true,badge:hit}));
        });
        return v;
      }));
    },{fields:[select("n","要算哪一個 F(n)",[[4,"F(4)"],[5,"F(5)"]]),select("mode","計算方式",[["plain","直接遞迴"],["cache","記憶化"]])],...view});

  add("prefix-difference",61,"difference-updates","看前綴和與差分如何改動一段","區間資料",
    "選範圍和加值量。先用前綴和求原區間，再只改差分兩個邊界，還原新陣列。",({from,to,delta})=>{
      const l=Number(from),r=Number(to),k=Number(delta),a=[2,1,4,2,5,3];
      if(l>r)return [step("輸入","左端點要小於或等於右端點","請選合法的閉區間 [l,r]。",[],()=>board())];
      const d=a.map((v,i)=>v-(a[i-1]??0)),changed=[...d,0];
      changed[l-1]+=k;changed[r]-=k;
      const accumulate=items=>{let sum=0;return items.map(value=>sum+=value);};
      const pref=[0,...accumulate(a)],sum=pref[r]-pref[l-1],out=accumulate(changed).slice(0,a.length);
      const sections=[
        ["原陣列","圈出第 "+l+" 到第 "+r+" 格","索引從 1 開始。選取的區間含左右端點。",a,d],
        ["前綴和","用 P["+r+"] − P["+(l-1)+"] = "+sum,"前綴相減時，左界前面的部分會抵消。P[0] 表示空前綴。",pref,a],
        ["改差分","差分在左右兩個邊界更新","D[l] 加 "+k+"，D[r+1] 減 "+k+"。靠右若超過原陣列，就放在結尾哨兵格。",changed,[...d,0]],
        ["還原","把差分從左到右累加","累加時加值會沿整段傳下去，再於 r+1 抵消。要還原的是前六格。",out,changed]
      ];
      return sections.map(([phase,title,note,front,back],i)=>step(phase,title,note,
        [["區間","["+l+","+r+"]"],["原區間總和",sum],["加值",k],...(i===3?[["新陣列",out.join("、")]]:[])],t=>{
          const v=board();
          const enabled=i===1?[l-1,r]:i===2?[l-1,r]:Array.from({length:r-l+1},(_,j)=>l-1+j);
          const tone=i===2?"gold":"mint";
          const caption=[["原 A","差分 D"],["前綴 P","原 A"],["新的 D","原 D"],["還原 A","新的 D"]][i];
          const start=i===1?0:1;
          strip(v,front,{z:1.40,active:enabled,colors:front.map((_,j)=>enabled.includes(j)?tone:"blue"),names:front.map((_,j)=>start+j),
            height:.53+.19*Math.sin(Math.PI*t)});
          strip(v,back,{z:-1.90,colors:back.map(()=>"dim"),names:back.map((_,j)=>j+1)});
          v.labels.push(label([-7.38,.19,1.4],caption[0],tone,{badge:true,small:true}),label([-7.38,.19,-1.90],caption[1],"text",{badge:true,small:true}));
          return v;
        }));
    },{fields:[range("from","區間左端",2,1,6),range("to","區間右端",4,1,6),range("delta","整段加多少",3,-5,6)],...view});
})();
