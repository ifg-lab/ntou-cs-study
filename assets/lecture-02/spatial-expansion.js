"use strict";

(() => {
  const {register,step,select,text,range,box,label,line,choice,board,arc,strip,mix,send,platform,action,next,reject} = StudySpatialScenes;
  const add = (id,page,activity,title,lane,task,build,options={}) =>
    register(id,"lecture-02",page,activity,title,lane,task,build,options);
  const hex = value => "0x"+value.toString(16).toUpperCase().padStart(2,"0");
  const showTime = ms => ms.toFixed(2)+" ms";

  add("hard-disk",37,null,"拆開硬碟看磁頭怎麼讀資料","硬碟存取",
    "換磁軌、磁區或轉速。分別量到尋道、旋轉等待和讀取一個磁區的時間。",({track,sector,rpm})=>{
      const tau=2*Math.PI, count=12, target=Number(track), index=Number(sector);
      const radii=[1.75,2.72,3.71], from=1, rev=60_000/Number(rpm);
      const seek=target===from ? 0 : 1.2+1.8*Math.abs(target-from);
      const rotate=rev*index/count, read=rev/count;
      const rows=[
        ["找磁區","辨認哪一面、哪一軌、哪個磁區","本例抽取一個盤面。磁頭一開始在第 2 軌，正對磁區 0。先選這次要讀的位置。"],
        ["尋道","把磁頭移到第 "+(target+1)+" 軌",seek ? "磁頭沿半徑方向換軌。示意尋道時間用 1.2 ms 加上每移一軌 1.8 ms。" : "目標已在同一軌，示意模型不需要另花尋道時間。"],
        ["旋轉等待","等磁區 "+index+" 轉到磁頭下",rotate ? "這裡把尋道完成時對準的磁區固定為 0，方便分開比較兩種等待。" : "目標磁區正對磁頭，此步的旋轉等待為 0。"],
        ["傳輸","讀出一個磁區的資料","再讓磁區完整經過磁頭。圖用每軌 12 個等長磁區示意，讀取時間為一圈的 1/12。"]
      ];
      function draw(phase,t){
        const v=board([box([0,-1.12,0],[14.5,.26,10.15],"dim",{base:true})]);
        const x=-1.3, z=0, centerY=-.48;
        const angle=-tau*index/count*(phase<2 ? 0 : phase===2 ? t : 1) - (phase===3 ? t*tau/count : 0);
        for (const y of [-.85,-.72,centerY]) v.surfaces.push({points:arc(x,y,z,4.38,0,tau),color:y===centerY?"#66829e":"#355068",brightness:.72,stroke:"blue"});
        for (const [i,r] of radii.entries()) v.lines.push(line(arc(x,centerY+.013,z,r,angle,angle+tau),"blue",{quiet:i!==target,glow:i===target}));
        for(let i=0;i<count;i++){
          const [p]=arc(x,centerY+.021,z,4.32,angle+i*tau/count,angle+i*tau/count,1);
          v.lines.push(line([[x,centerY+.021,z],p],"neutral",{quiet:true}));
        }
        const centerAngle=angle+index*tau/count;
        const a=centerAngle-tau/count*.39,b=centerAngle+tau/count*.39;
        v.surfaces.push({points:[...arc(x,centerY+.037,z,radii[target]+.44,a,b,8),
          ...arc(x,centerY+.037,z,radii[target]-.44,b,a,8)],color:"gold",brightness:.9,stroke:"gold"});
        const spindle=arc(x,centerY+.15,z,.53,0,tau);
        v.surfaces.push({points:spindle,color:"blue",brightness:.95,stroke:"mint"});
        const headRange = phase===0 ? radii[from] : phase===1 ? mix([radii[from]],[radii[target]],t)[0] : radii[target];
        const head=[x,.39,headRange], arm=[4.76,.39,2.43];
        v.boxes.push(box([4.8,-.43,2.43],[2.33,1.2,1.85],"blue"),box(head,[.85,.23,.43],"violet",{active:phase>0}));
        v.lines.push(line([arm,[2.9,.54,2.43],head],"violet",{glow:phase>0}));
        v.labels.push(label([4.8,.35,3.63],"致動器","blue",{badge:true}),label([head[0],.80,head[2]],"讀寫頭","violet",{badge:true,small:true}),
          label([x,.57,-4.2],"目標 · 軌 "+(target+1)+"／區 "+index,"gold",{badge:true}));
        if(phase===3)send(v,[[head[0],.9,head[2]],[2.1,1.4,3.55],[5.8,.3,3.91]],"資料","mint",t);
        return v;
      }
      return rows.map(([phase,title,note],i)=>step(phase,title,note,[["尋道",i>=1?showTime(seek):"—"],["旋轉延遲",i>=2?showTime(rotate):"—"],
        ["傳輸",i>=3?showTime(read):"—"],["合計",i>=3?showTime(seek+rotate+read):"—"]],t=>draw(i,t)));
    },{fields:[select("track","目標磁軌",[[0,"第 1 軌"],[1,"第 2 軌"],[2,"第 3 軌"]],2),
      range("sector","目標磁區",4,0,11),select("rpm","每分鐘轉速",[[5400,"5,400 rpm"],[7200,"7,200 rpm"]],7200)],pitch:.84,mobilePitch:.94});

  const rawStripes=[[0x31,0x56,0xc0],[0x6f,0xb8,0x05],[0x9e,0x43,0xd2]];
  const stripes=rawStripes.map((data,row)=>{
    const parity=3-row;
    let d=0;
    return Array.from({length:4},(_,col)=>col===parity ? {id:"P",value:data.reduce((a,b)=>a^b,0)} :
      {id:"D"+(d+1),value:data[d++]});
  });
  add("raid-rebuild",101,null,"拔掉磁碟後，從同一條帶復原","RAID 5",
    "挑選能參與重建的區塊，跟著每次 XOR 的結果。也可以換成兩顆磁碟同時故障。",null,{
      fields:[select("failed","哪顆磁碟故障",[[0,"磁碟 1"],[1,"磁碟 2"],[2,"磁碟 3"],[3,"磁碟 4"]],1),
        select("second","同時故障",[[0,"只有一顆"],[1,"再壞一顆"]]),select("stripe","要重建的條帶",[[0,"條帶 A"],[1,"條帶 B"],[2,"條帶 C"]])],
      task:({failed,second,stripe})=>{
        const col=Number(failed), row=Number(stripe), down=[col,...(second==="1"?[(col+1)%4]:[])];
        const initial={used:[],value:0,last:null};
        const tag=i=>String.fromCharCode(65+i);
        const complete=s=>down.length===1&&s.used.length===3;
        function paint(s){
          const done=complete(s), invalid=down.length>1;
          const result=step(done?"復原完成":"挑選區塊",done?"已復原 "+stripes[row][col].id+" = "+hex(s.value):invalid?"同一條帶缺少兩塊":"選取條帶 "+tag(row)+" 的健康區塊",
            done?"同一條帶的全部區塊連同 P 做 XOR 會得到 0。把已知值合起來，就能算出唯一缺的值。":
              invalid?"RAID 5 每條帶只有一份同位資訊，兩顆磁碟失效時沒有足夠資料唯一確定兩個遺失值。":
                "每按一塊就 XOR 一次。健康區塊各選一次，而且三塊都要來自同一條帶。",
            [["故障磁碟",down.map(i=>i+1).join("、")],["已納入",s.used.map(i=>"磁碟 "+(i+1)).join("、")||"—"],["目前 XOR",hex(s.value)]],t=>{
              const v=board();
              stripes.forEach((cells,r)=>cells.forEach((cell,c)=>{
                const x=(c-1.5)*3.36,z=(r-1)*2.08, absent=down.includes(c), recovered=done&&r===row&&c===col;
                const active=r===row&&(s.used.includes(c)||recovered);
                const hue=recovered?"mint":absent?"rose":cell.id==="P"?"violet":"blue";
                v.boxes.push(box([x,-.65+(recovered?.27*t:0),z],[2.95,.63,1.63],hue,{active,alpha:absent&&!recovered?.52:1}));
                v.labels.push(label([x,.03,z],cell.id+" · "+(absent&&!recovered?"遺失":hex(cell.value)),"text",{small:true}));
                if(c===0)v.labels.push(label([-7.43,.11,z],"條帶 "+tag(r),"text",{small:true,badge:true}));
              }));
              for(let c=0;c<4;c++)v.labels.push(label([(c-1.5)*3.36,.15,-3.55],"磁碟 "+(c+1),down.includes(c)?"rose":"text",{badge:true,small:true}));
              const sum=platform(v,0,3.55,"XOR 累加器","gold",hex(s.value),{active:done});
              if(s.last!==null)send(v,[[(s.last-1.5)*3.36,.36,(row-1)*2.08],sum],hex(stripes[row][s.last].value),"gold",t);
              return v;
            });
          result.actionTitle="選擇一個區塊";
          result.actions=done||invalid?[]:stripes.flatMap((cells,r)=>cells.map((item,c)=>
            action(r+"-"+c,tag(r)+" · 磁碟 "+(c+1),{selected:r===row&&s.used.includes(c)})));
          return result;
        }
        function apply(s,id){
          const [r,c]=id.split("-").map(Number);
          if(r!==row)return reject("請找同一條帶 "+tag(row)+"。不同條帶的 P 由另一組資料算出。");
          if(down.includes(c))return reject("磁碟 "+(c+1)+" 無法讀取。請選其餘健康磁碟。");
          if(s.used.includes(c))return reject("這塊已經算過。相同值再 XOR 一次會抵消。");
          const value=s.value^stripes[row][c].value;
          return next({used:[...s.used,c],value,last:c},["ok",hex(s.value)+" XOR "+hex(stripes[row][c].value)+" = "+hex(value)]);
        }
        return {initial,paint,apply};
      },pitch:.84,mobilePitch:.94});

  const huffmanSets=[[["A",7],["B",4],["C",2],["D",1],["E",1]],[["A",5],["B",3],["C",2],["D",2]]];
  add("huffman-workbench",92,null,"自己挑兩個權重建霍夫曼樹","Huffman 編碼",
    "挑出目前最小的兩項再合併。完成後沿葉節點查編碼和總位元數。",null,{
      fields:[select("case","符號頻率",[[0,"A7、B4、C2、D1、E1"],[1,"A5、B3、C2、D2"]])],
      task:options=>{
        const set=huffmanSets[Number(options.case)];
        const initial={queue:set.map(([id,weight])=>({id,weight,children:[]})),selected:[],merged:null};
        const weights=queue=>queue.map(node=>node.weight).sort((a,b)=>a-b);
        function paint(s){
          const done=s.queue.length===1,codes={};
          let ordinal=0;
          const nodes=[],edges=[];
          function place(node,depth,bits){
            const entry={node,depth,bits,rank:ordinal};
            if(node.children.length){
              const children=node.children.map((child,i)=>place(child,depth+1,bits+i));
              entry.rank=(children[0].rank+children[1].rank)/2;
              children.forEach((child,i)=>edges.push([entry,child,i]));
            }else{codes[node.id]=bits;ordinal++;}
            nodes.push(entry);
            return entry;
          }
          s.queue.forEach(root=>place(root,0,""));
          const total=done?set.reduce((sum,[id,frequency])=>sum+frequency*codes[id].length,0):null;
          const pos=(entry,t)=>[(entry.rank-(ordinal-1)/2)*2.84,.84+(entry.node.id===s.merged ? (1-t)*1.2 : 0)-entry.depth*.28,-2.85+entry.depth*1.32];
          const result=step(done?"查編碼":"合併子樹",done?"整棵樹完成 · "+total+" bits":"從剩下的 "+s.queue.length+" 項選兩項",
            done?"左支寫 0，右支寫 1。用每個字元頻率乘碼長再相加。這裡只計資料本體。":"葉節點和已合併的子樹用同一套權重比較。權重相同可任選符合最小的那一項。",
            [["目前權重",weights(s.queue).join("、")],["選取",s.selected.join("、")||"—"],
              ...(done?[["Huffman 資料本體",total+" bits"],["固定碼長",set.reduce((n,e)=>n+e[1],0)*Math.ceil(Math.log2(set.length))+" bits"]]:[])],(t,selected)=>{
              const v=board();
              const path=done?codes[selected]??"":null;
              for(const [a,b,bit] of edges){
                const licensed=done&&path?.startsWith(b.bits);
                const p=pos(a,t),q=pos(b,t);
                v.lines.push(line([p,q],licensed?"gold":"blue",{glow:licensed}));
                v.labels.push(label(mix(p,q,.55),bit,licensed?"gold":"text",{small:true,badge:true}));
              }
              for(const entry of nodes){
                const p=pos(entry,t),root=s.queue.includes(entry.node),active=s.selected.includes(entry.node.id)||path?.startsWith(entry.bits);
                v.boxes.push(box(p,[1.65,.60,.98],root?"violet":"mint",{active}));
                v.labels.push(label([p[0],p[1]+.46,p[2]],(entry.node.children.length?"":entry.node.id+" · ")+entry.node.weight,
                  "text",{id:done&&!entry.node.children.length?entry.node.id:undefined,badge:true,small:true,primary:root}));
              }
              return v;
            },done?set.map(([id,frequency])=>choice(id,id,[["從根到葉的編碼",codes[id]],["碼長",codes[id].length+" bits"],["總貢獻",frequency*codes[id].length+" bits"]])):undefined,
            "選一個字元追編碼");
          result.actions=done?[]:[...s.queue.map(node=>action(node.id,node.id+" · "+node.weight,{selected:s.selected.includes(node.id)})),
            action("merge","合併選取的兩項",{disabled:s.selected.length!==2})];
          return result;
        }
        function apply(s,id){
          if(id!=="merge"){
            if(s.selected.includes(id))return next({...s,selected:s.selected.filter(item=>item!==id),merged:null});
            if(s.selected.length>=2)return reject("已有兩項。可以先取消其中一項，再選另一個。");
            return next({...s,selected:[...s.selected,id],merged:null});
          }
          const pair=s.selected.map(id=>s.queue.find(node=>node.id===id)).sort((a,b)=>a.weight-b.weight||a.id.localeCompare(b.id));
          if(pair.map(node=>node.weight).join(",")!==weights(s.queue).slice(0,2).join(","))
            return reject("這組不能先合併。請回到目前項目中找出權重最低的兩個。");
          const joined={id:pair.map(node=>node.id).join(""),weight:pair[0].weight+pair[1].weight,children:pair};
          return next({queue:[...s.queue.filter(node=>!s.selected.includes(node.id)),joined],selected:[],merged:joined.id},
            ["ok",pair[0].weight+" + "+pair[1].weight+" = "+joined.weight+"。把新子樹放回候選區。"]);
        }
        return {initial,paint,apply};
      },pitch:.83,mobilePitch:.93});

  const art=["111111","122221","123321","123321","122221","111111"];
  const pixelColors=["#121d39","#2c4b91","#55b1ba","#e9c877"];
  add("pixel-color",48,null,"放大到一個像素，拆出 RGB","點陣圖",
    "選一格像素並拖動 R、G、B。並排看單格和整張圖怎麼改變。",({pixel,red,green,blue})=>{
      const target=Number(pixel),parts=[red,green,blue].map(Number);
      const mixed="#"+parts.map(x=>x.toString(16).padStart(2,"0")).join("");
      return [
        ["像素格","找出你要改的像素","同一張點陣圖由一格格像素組成。換位置只會改選取的那一格。"],
        ["RGB 分量","三個強度一起決定顏色","三條柱子分別表示 0 到 255 的紅、綠、藍。把相同分量拖到相同強度就會得到灰階。"],
        ["核對色碼","合成色碼 "+mixed.toUpperCase(),"每個分量用兩位十六進位。三個分量各 8 位元，這個示意用 24 位元表示一格。"]
      ].map(([phase,title,note],i)=>step(phase,title,note,[["列、欄",Math.floor(target/6)+1+"、"+(target%6+1)],["R／G／B",parts.join("／")],["色碼",mixed.toUpperCase()]],t=>{
        const v=board([box([-3.54,-1.10,0],[7.22,.24,7.42],"dim",{base:true})]);
        art.join("").split("").forEach((value,n)=>{
          const x=-6.42+n%6*1.14,z=(Math.floor(n/6)-2.5)*1.11;
          const color=n===target?mixed:pixelColors[Number(value)];
          v.boxes.push(box([x,-.71,z],[1.04,.30,1.01],color,{active:n===target}));
          if(n===target)v.labels.push(label([x,-.31,z],"選","text",{badge:true,small:true}));
        });
        for(const [k,hue] of ["#ee5a6e","#67cf83","#5689fc"].entries()){
          const x=2.1+k*1.84,h=.13+parts[k]/255*(2.9*(i>0 ? .65+.35*t : .35));
          v.boxes.push(box([x,-.93+h/2,-.9],[1.45,h,1.55],hue,{active:i===1}));
          v.labels.push(label([x,-.77+h,-.9],["R","G","B"][k]+":"+parts[k],"text",{badge:true,small:true}));
        }
        v.boxes.push(box([3.96,-.56,2.15],[4.74,.65,1.7],mixed,{active:i===2}));
        v.labels.push(label([3.96,.06,2.15],mixed.toUpperCase(),"text",{small:true,badge:true}));
        return v;
      }));
    },{fields:[select("pixel","要著色的像素",[[14,"第 3 列第 3 欄"],[15,"第 3 列第 4 欄"],[20,"第 4 列第 3 欄"],[21,"第 4 列第 4 欄"]]),
      range("red","紅 R",48,0,255),range("green","綠 G",146,0,255),range("blue","藍 B",210,0,255)],pitch:.87,mobilePitch:.95});

  add("float-fields-3d",75,"floating-fields","拆八位浮點數，再觀察捨入","課堂八位浮點數",
    "依課本順序拆符號、指數和小數欄。固定指數，拖動理想尾數，看看哪些目標會被捨入成同一格。",({raw,offset})=>{
      const bits=raw.trim();
      if(!/^[01]{8}$/.test(bits))return [step("輸入","請輸入 8 個 0 或 1","前 1 位是符號，接著 3 位指數，最後 4 位是小數欄。",[],()=>board())];
      const exp=parseInt(bits.slice(1,4),2)-3,m=parseInt(bits.slice(4),2),sign=bits[0]==="1"?-1:1;
      const value=sign*m/16*2**exp;
      const target=Math.max(0,Math.min(15,m+Number(offset)/4));
      const low=Math.floor(target),diff=target-low;
      const rounded=diff<.5?low:diff>.5?low+1:low+low%2;
      const approximation=sign*rounded/16*2**exp;
      const fields=[
        ["原始位元","把八位資料拆成 1＋3＋4","這裡用課堂的偏移指數與 0.bbbb 有效數模型。"],
        ["符號與指數","實際指數 e = "+exp,"用三位元的無號值減偏移量 3，符號欄另外決定正負。"],
        ["位移小數點","0."+bits.slice(4)+"₂ × 2^("+exp+")","乘以 2 的正次方會向右移二進位點，負次方往左移。再乘上符號就得到讀出的數值。"],
        ["量化比較","最接近的四位尾數為 "+rounded.toString(2).padStart(4,"0"),"固定符號和指數，尾數每格差 1/16。這個比較採最近值，正好在中間時選最低位為 0 的格。"]
      ];
      return fields.map(([phase,title,note],i)=>step(phase,title,note,[["符號",sign===1?"+":"−"],["指數",exp],
        ["原始數值",value],...(i===3?[["目標數值",sign*target/16*2**exp],["此格式近似值",approximation]]:[])],t=>{
        const v=board();
        strip(v,[...bits],{z:-1.75,colors:["rose","blue","blue","blue","mint","mint","mint","mint"],active:i===0?[]:i===1?[0,1,2,3]:[4,5,6,7],
          names:["S","指數高位","","指數低位","½","¼","⅛","¹⁄₁₆"]});
        if(i>=2){
          const registers=Array.from({length:5},(_,k)=>Math.max(0,Math.min(11,m-2))+k);
          strip(v,registers.map(n=>(n/16).toFixed(4)),{z:2.13,colors:registers.map(n=>n===rounded?"gold":"dim"),active:registers.map((n,j)=>n===rounded?j:-1)});
          const x=(target-registers[2])*2.05;
          v.labels.push(label([x,.48+(i===3?.22*(1-t):0),2.2],i===3?"理想尾數："+target/16:"原始尾數："+m/16,"mint",{badge:true,small:true}));
        }
        return v;
      }));
    },{fields:[text("raw","八位浮點格式","01011011",8),range("offset","從原尾數偏移",1,-4,4," × ¼ 格")],pitch:.81,mobilePitch:.9});

  const parityStart=[1,0,0,1,1,0,1,0];
  add("parity-flips",97,"parity","翻兩個位元，偶同位會發現嗎","偶同位檢查",
    "先翻一格再檢查，然後翻第二格。觀察計數和檢查結果是否回到偶數。",null,{
      task:()=>{
        const initial={bits:[...parityStart],checked:false,recent:null};
        return {initial,paint(s){
          const count=s.bits.reduce((a,b)=>a+b,0),diff=s.bits.filter((value,i)=>value!==parityStart[i]).length;
          const result=step(s.checked?"核對":"翻轉位元",s.checked ? count%2?"奇數個 1 · 發現錯誤":diff?"偶數個 1 · 這次錯誤沒被發現":"偶數個 1 · 通過":
            "你已改動 "+diff+" 個位置","偶同位只檢查 1 的總數是否為偶數。它無法保證偶數個位元翻轉時仍能偵測。",
            [["收到的位元",s.bits.join("")],["與原字串不同",diff+" 位"],["檢查計到的 1",s.checked?count:"等待檢查"]],t=>{
              const v=board();
              strip(v,parityStart,{z:-1.82,colors:parityStart.map(()=>"dim")});
              strip(v,s.bits,{z:1.31,colors:s.bits.map((value,i)=>value!==parityStart[i]?"rose":i===7?"violet":"blue"),
                active:s.recent===null?[]:[s.recent],y:-.45+.15*Math.sin(Math.PI*t)});
              v.labels.push(label([-7.1,-.01,-1.82],"傳送","text",{badge:true}),label([-7.1,-.01,1.31],"收到","text",{badge:true}));
              return v;
            });
          result.actions=[...s.bits.map((val,i)=>action(String(i),"第 "+(i+1)+" 位 · "+val,{selected:val!==parityStart[i]})),
            action("check","執行偶同位檢查")];
          return result;
        },apply(s,id){
          if(id==="check")return next({...s,checked:true,recent:null});
          const i=Number(id);
          return next({bits:s.bits.map((value,n)=>i===n?1-value:value),checked:false,recent:i});
        }};
      },pitch:.8,mobilePitch:.92});
})();
