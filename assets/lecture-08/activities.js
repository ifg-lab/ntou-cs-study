"use strict";

(() => {
  const { escape } = StudySite;
  const btn = (label, action) => '<button type="button" class="utility" data-c7="'+action+'">'+label+'</button>';
  const input = (id, label, value, max=12) => '<label>'+label+'<input class="field" name="'+id+'" value="'+escape(value)+'" maxlength="'+max+'" spellcheck="false"></label>';
  const select = (id,label,items) => '<label>'+label+'<select class="field" name="'+id+'">'+items.map(([value,text])=>'<option value="'+value+'">'+text+'</option>').join("")+'</select></label>';
  const box = (title, body) => '<section class="c7-panel"><h4>'+title+'</h4>'+body+'</section>';
  const grid = (...panels) => '<div class="c7-panels">'+panels.join("")+'</div>';
  const stats = (pairs) => '<dl class="c7-stats">'+pairs.map(([label,value])=>'<div><dt>'+escape(label)+'</dt><dd>'+escape(value)+'</dd></div>').join("")+'</dl>';
  const cells = (values, active=-1, start=0) => '<div class="c7-cells">'+values.map((value,i)=>'<span class="'+(i===active?"c7-active ":"")+(value===null?"c7-empty":"")+'"><small>'+String(i+start)+'</small><b>'+escape(value??"—")+'</b></span>').join("")+'</div>';
  const para = text => '<p>'+escape(text)+'</p>';
  const result = (element, message, good=true) => {
    const output=element.querySelector("[data-c7-message]");
    output.textContent=message;
    output.dataset.good=String(good);
  };
  const value = (element, name) => element.querySelector('[name="'+name+'"]').value.trim();
  const setOutput = (element,markup) => {element.querySelector("[data-c7-board]").innerHTML=markup;};
  const parts = (controls,buttons) => '<div class="c7-controls">'+controls+'</div><div class="c7-buttons">'+buttons+'</div>';
  const scene = (controls, setup) => ({
    render:()=>'<div class="c7-lab">'+controls+'<p class="c7-message" data-c7-message role="status"></p><div data-c7-board></div></div>',
    bind:element=>{
      const root=element.querySelector(".c7-lab");
      const run=setup(root);
      root.addEventListener("click",event=>{
        const button=event.target.closest("[data-c7]");
        if(button)run(button.dataset.c7,button);
      });
    }
  });
  const validSmall = n => /^-?\d{1,3}$/.test(n) ? Number(n) : null;

  function stackScene(contract) {
    const baseline=contract?"用同樣的操作測試兩種實作。試過滿堆疊、合法的 0，再測空堆疊。":"兩個堆疊套用相同操作。先 push 7、push 9，再用 peek 和 pop 比較頂端。";
    return scene(parts(input("item","整數項目","7",4),btn("Push · 放入","push")+btn("Peek · 看頂端","peek")+btn("Pop · 取出","pop")+btn("復原","undo")+btn("清空","reset")),root=>{
      const capacity=4;
      let slots=Array(capacity).fill(null), top=0, head=null, last=[], past=[], current=null;
      const links = () => {const nodes=[]; for(let node=head;node;node=node.next)nodes.push(node); return nodes;};
      const save=()=>{if(past.length>=40)past.shift();past.push({slots:slots.slice(),top,head,last,current});};
      const render=()=>{
        const nodes=links();
        root.querySelector('[data-c7="undo"]').disabled=!past.length;
        const active=top?top-1:-1;
        const chain = nodes.length ? '<div class="c7-chain"><span class="c7-token">HEAD</span>'+nodes.map((node,i)=>'<span aria-hidden="true">→</span><span class="c7-token '+(i===0?"c7-active":"")+'"><small>'+escape(node.address)+'</small><b>'+node.item+'</b><small>next '+escape(node.next?.address??"null")+'</small></span>').join("")+'<span aria-hidden="true">→</span><span class="c7-token">null</span></div>' : para("head = null");
        setOutput(root,grid(
          box("陣列實作", cells(slots,active)+stats([["top · 下一個空位",top],["容量",capacity],["陣列操作",last[0]??"—"]])),
          box("鏈結串列實作",chain+stats([["head · 頂端節點",head?.address??"null"],["節點數",nodes.length],["鏈結操作",last[1]??"—"]]))
        )+box("對外結果",stats([["頂端",top?slots[top-1]:"空"],["大小",top],["狀態",top===capacity?"已滿":top===0?"空堆疊":"可加入"],["這次回傳",current??"—"]])+
          para("此處分別列出資料格存取、配置和指標更新。兩種實作的 push、pop、peek 都只操作頂端，時間為 O(1)。")));
      };
      result(root,baseline);
      render();
      let nextAddress=256;
      return operation=>{
        if(operation==="undo"){
          const frame=past.pop(); if(!frame)return;
          ({slots,top,head,last,current}=frame); render(); result(root,"已復原上一次狀態。"); return;
        }
        if(operation==="reset"){slots=Array(capacity).fill(null);top=0;head=null;past=[];last=[];current=null;nextAddress=256;render();result(root,baseline);return;}
        const written=validSmall(value(root,"item"));
        if(operation==="push"&&written===null){result(root,"請輸入 −999 到 999 的整數。",false);return;}
        if(operation==="push"&&top===capacity){current="已滿";last=["未寫入資料格","未配置節點"];render();result(root,"已滿。兩種實作都維持原本狀態。",false);return;}
        if(operation!=="push"&&!top){current="無項目";last=["未讀取資料格","未存取節點"];render();result(root,"空堆疊。契約回傳『無項目』，合法的 0 還是 0。",false);return;}
        save();
        if(operation==="push"){
          slots[top++]=written;
          head={address:"0x"+nextAddress.toString(16).toUpperCase(),item:written,next:head};
          nextAddress+=16;
          last=["寫入 1 格，top +1","配置 1 節點，更新 next、head"];
          current="放入 "+written;root.querySelector('[name="item"]').value=String(written+2<=999?written+2:7);
        }else if(operation==="pop"){
          current=slots[--top];slots[top]=null;head=head.next;last=["讀取 1 格，top −1","讀取 1 節點，更新 head"];
        }else{
          current=slots[top-1];last=["讀取頂端 1 格","讀取 head 節點"];
        }
        render();result(root,operation==="push"?"兩種實作都成功放入 "+written+"。":(operation==="peek"?"兩種實作都讀到 ":"兩種實作都移除 ")+current+"。");
      };
    });
  }

  const queue=scene(parts(input("item","項目","P",5),btn("Enqueue · 加入尾端","in")+btn("Dequeue · 取出隊首","out")+btn("載入繞回範例","sample")+btn("重置","reset")),root=>{
    const capacity=6;
    let slots=Array(capacity).fill(null), head=0,tail=0,count=0,active=-1;
    const enqueue=item=>{active=tail;slots[tail]=item;tail=(tail+1)%capacity;count++;};
    const dequeue=()=>{active=head;const item=slots[head];slots[head]=null;head=(head+1)%capacity;count--;return item;};
    function render(){
      const positions=slots.map((_,i)=>[110+75*Math.sin(i*Math.PI/3),105-72*Math.cos(i*Math.PI/3)]);
      const link=positions.map(([x,y])=>x+","+y).join(" ");
      const ring='<svg class="c7-ring" viewBox="0 0 220 213" role="img" aria-label="環形佇列實體位置"><polygon points="'+link+'"/>'+
        positions.map(([x,y],i)=>'<g transform="translate('+x+' '+y+')" '+(i===active?'data-active':'')+'><circle r="19"/><text y="5" text-anchor="middle">'+escape(slots[i]??"—")+'</text><text class="c7-ring-index" y="31" text-anchor="middle">'+i+'</text></g>').join("")+
        '<text x="110" y="100" text-anchor="middle">head '+head+'</text><text x="110" y="121" text-anchor="middle">tail '+tail+'</text></svg>';
      const logical=Array.from({length:count},(_,i)=>slots[(head+i)%capacity]);
      setOutput(root,grid(box("實體位置 · 取模繞回",ring+cells(slots,active)),box("邏輯順序 · 先進先出",
        stats([["head · 下次讀",head],["tail · 下次寫",tail],["count",count+" / "+capacity],["空／滿",count===0?"空":count===capacity?"滿":"可加入"]])+
        para(logical.join(" → ")||"目前沒有資料")+para("讀寫後的新索引 = (舊索引 + 1) % 6。"))));
    }
    render();result(root,"試「載入繞回範例」後從標示的 head 讀到 tail，找出下一個會離開的是誰。");
    return action=>{
      if(action==="reset"||action==="sample"){
        slots.fill(null);head=tail=count=0;active=-1;
        if(action==="sample"){for(const item of "PQRST")enqueue(item);for(let i=0;i<3;i++)dequeue();for(const item of "UV")enqueue(item);}
        render();result(root,action==="sample"?"最後一次寫入繞回 slot 0。隊首是 S，從 head 沿環走可讀到 S、T、U、V。":"已清空佇列。");
        return;
      }
      if(action==="in"){
        const item=value(root,"item");
        if(!/^[A-Za-z0-9-]{1,5}$/.test(item)){result(root,"請輸入 1–5 個英文字母或數字。",false);return;}
        if(count===capacity){result(root,"count 等於容量，已滿。頭尾和資料維持原狀。",false);return;}
        enqueue(item);
        if(/^[A-Z]$/.test(item))root.querySelector('[name="item"]').value=item==="Z"?"A":String.fromCharCode(item.charCodeAt(0)+1);
        render();result(root,"已把 "+item+" 放到 slot "+active+"。"+(tail===0?"寫入索引回到 0。":""));
      }else{
        if(!count){result(root,"count 是 0，沒有項目可移除。",false);return;}
        const removed=dequeue();render();result(root,"從 slot "+active+" 取出 "+removed+"。"+(head===0?"讀取索引回到 0。":""));
      }
    };
  });

  const arrays=scene(parts(select("row","列索引",[0,1,2,3].map(i=>[i,i]))+select("column","欄索引",[0,1,2,3,4].map(i=>[i,i]))+
    select("size","元素大小",[[1,"1 byte"],[2,"2 bytes"],[4,"4 bytes"],[8,"8 bytes"]]),btn("找兩種位址","get")+btn("試 p.18 的 A[2][3]","sample")),root=>{
    function render(){
      const r=+value(root,"row"),c=+value(root,"column"),size=+value(root,"size"), row=r*5+c,column=c*4+r;
      const numbers = Array.from({length:20},(_,i)=>[Math.floor(i/5),i%5]);
      const asValue=([x,y])=>"["+x+","+y+"]";
      const layout='<div class="c7-array-grid">'+numbers.map(([x,y])=>'<span class="'+(x===r&&y===c?"c7-active":"")+'">'+asValue([x,y])+'</span>').join("")+'</div>';
      const colOrder=Array.from({length:20},(_,i)=>[i%4,Math.floor(i/4)]);
      setOutput(root,box("概念中的四列五欄陣列",layout)+grid(
        box("Row-major · 先放完一列",cells(numbers.map(asValue),row)+stats([["位移",r+"×5+"+c+" = "+row],["位址","1000 + "+row+"×"+size+" = "+(1000+row*size)]])),
        box("Column-major · 先放完一欄",cells(colOrder.map(asValue),column)+stats([["位移",c+"×4+"+r+" = "+column],["位址","1000 + "+column+"×"+size+" = "+(1000+column*size)]]))
      ));
      result(root,"兩邊亮起的是同一個元素。先看各自跨一列或一欄要跳幾格。");
    }
    root.querySelector(".c7-controls").onchange=render;render();
    return action=>{if(action==="sample"){
      root.querySelector('[name="row"]').value=2;root.querySelector('[name="column"]').value=3;root.querySelector('[name="size"]').value=4;
    }render();};
  });

  const aggregate=scene(parts(select("field","Employee 欄位",[["name","Name"],["age","Age"],["skill","SkillRating"]]),btn("追到欄位位置","get")),root=>{
    const fields={name:["Name",0,2040,"char[25]"],age:["Age",28,3000,"int"],skill:["SkillRating",32,1800,"float"]};
    function render(){
      const [field,offset,pointer,type]=fields[value(root,"field")];
      setOutput(root,grid(box("連續儲存",cells(["Name","padding","Age","SkillRating"],[0,28,32].indexOf(offset)+(offset?1:0))+
        stats([["基址",1000],["欄位偏移",offset],["讀取位置",1000+offset]])),
        box("分散儲存",stats([["先讀欄位指標",field+" → "+pointer],["讀取位置",pointer],["型別",type]])))+
        para("教材假設此布局 Name 後有 3 bytes padding。偏移 28、32 只適用於這裡指定的對齊方式。"));
      result(root,"兩個版本都取得 "+field+"，只是找它的位址的方法不同。");
    }
    root.querySelector(".c7-controls").onchange=render;render();
    return render;
  });

  const linked=scene(parts(input("item","節點標籤","B",6)+select("after","位置",[["HEAD","在串列頭"],["A","在 A 後"],["C","在 C 後"],["F","在 F 後"]]),
    btn("準備插入","insert")+btn("準備刪除指定標籤","delete")+btn("下一個指標更新","next")+btn("重置","reset")),root=>{
    let nodes,head,frames=[],selected="",address;
    function reset(){
      nodes={A:{address:"0x280",next:"C"},C:{address:"0x120",next:"F"},F:{address:"0x310",next:null}};
      head="A";frames=[];address=0x400;selected="";
      result(root,"試著將 B 插到 A 後面。先接新節點的 next，再更新 A 的 next。");
    }
    function render(){
      const logical=[];
      for(let at=head;at&&nodes[at]&&logical.length<10;at=nodes[at].next)logical.push(at);
      setOutput(root,grid(box("從 HEAD 沿箭頭讀",'<div class="c7-chain"><span class="c7-token">HEAD</span>'+logical.map(key=>'<span aria-hidden="true">→</span><span class="c7-token '+(key===selected?"c7-active":"")+'">'+key+'</span>').join("")+'<span aria-hidden="true">→</span><span class="c7-token">null</span></div>'),
        box("按實體位址排列",'<div class="c7-chain">'+Object.entries(nodes).sort((a,b)=>a[1].address.localeCompare(b[1].address)).map(([key,node])=>
          '<span class="c7-token '+(key===selected?"c7-active":"")+'"><small>'+node.address+'</small><b>'+key+'</b><small>next → '+escape(nodes[node.next]?.address??"null")+'</small></span>').join("")+'</div>')));
      root.querySelector('[data-c7="next"]').disabled=!frames.length;
      ["insert","delete"].forEach(key=>{root.querySelector('[data-c7="'+key+'"]').disabled=Boolean(frames.length);});
      const selectNode=root.querySelector('[name="after"]'), before=selectNode.value;
      selectNode.innerHTML=[["HEAD","在串列頭"],...logical.map(key=>[key,"在 "+key+" 後"])].map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join("");
      selectNode.value=before==="HEAD"||nodes[before]?before:"HEAD";
    }
    reset();render();
    return action=>{
      if(action==="reset"){reset();render();return;}
      if(action==="next"){const [message,change]=frames.shift();change();render();result(root,message);return;}
      const item=value(root,"item").toUpperCase(),after=value(root,"after");
      if(!/^[A-Z][A-Z0-9]{0,5}$/.test(item)||item==="HEAD"||item==="NULL"){result(root,"請輸入 1–6 字元的節點名，第一個字元是英文字母。",false);return;}
      selected=item;
      if(action==="insert"){
        if(nodes[item]||Object.keys(nodes).length>=9){result(root,"節點已存在，或這個實驗已到 9 個節點。",false);return;}
        const successor=after==="HEAD"?head:nodes[after].next;
        frames=[
          ["先把 "+item+".next 接到 "+(successor??"null")+"，保留原本的後段。",()=>{nodes[item]={address:"0x"+address.toString(16).toUpperCase(),next:successor};address+=16;}],
          ["再把 "+after+" 接到 "+item+"，現在從 HEAD 可以走到新節點。",()=>{if(after==="HEAD")head=item;else nodes[after].next=item;}]
        ];
        result(root,"按兩次下一步，觀察新節點何時才會進入邏輯串列。");
      }else{
        if(!nodes[item]){result(root,"串列裡沒有 "+item+"，可以改個名稱再試。",false);return;}
        const predecessor=Object.keys(nodes).find(key=>nodes[key].next===item),successor=nodes[item].next;
        frames=[
          ["把 "+(predecessor??"HEAD")+" 接到 "+(successor??"null")+"，繞過 "+item+"。",()=>{if(predecessor)nodes[predecessor].next=successor;else head=successor;}],
          ["串列已沒有指標指向 "+item+"。此時才移除該節點。",()=>{delete nodes[item];}]
        ];
        result(root,"先把前端連到後繼，再移除指定節點。");
      }
      render();
    };
  });

  function treeGraph(nodes, active=null, indexOrigin=1){
    const levels=Math.max(1,...nodes.map(([key])=>Math.floor(Math.log2(key))+1));
    const position=index=>{const row=Math.floor(Math.log2(index)),width=2**row;return [480*(index-width+.5)/width,32+row*49];};
    const exists = new Set(nodes.map(([index])=>index));
    return '<svg class="c7-tree" viewBox="0 0 480 '+(40+levels*49)+'" role="img" aria-label="樹形節點圖">'+nodes.map(([index])=>{
      const parent=Math.floor(index/2);
      if(!exists.has(parent))return "";
      const [x,y]=position(index),[px,py]=position(parent);
      return '<line x1="'+px+'" y1="'+py+'" x2="'+x+'" y2="'+y+'"/>';
    }).join("")+nodes.map(([index,key])=>{
      const [x,y]=position(index), tiny=levels>5&&index>=32;
      return '<g transform="translate('+x+' '+y+')" '+(index===active?'data-active':'')+'><circle r="'+(tiny?8:14)+'"/><text y="4" text-anchor="middle">'+escape(key)+'</text>'+
        '<text class="c7-tree-index" y="'+(tiny?20:29)+'" text-anchor="middle">'+(index-1+indexOrigin)+'</text></g>';
    }).join("")+'</svg>';
  }

  const treeStorage=scene(parts(select("shape","選一棵樹",[["full","緊密的樹"],["sparse","只有右子樹"]])+
    select("origin","陣列索引約定",[[1,"從 1 起"],[0,"從 0 起"]]),btn("比較布局","get")),root=>{
    function render(){
      const nodes=value(root,"shape")==="sparse"?[[1,"A"],[3,"B"],[7,"C"],[15,"D"]]:[[1,"A"],[2,"B"],[3,"C"],[4,"D"],[5,"E"],[6,"F"]];
      const start=+value(root,"origin"),max=nodes.at(-1)[0];
      const all=Array.from({length:max},(_,i)=>nodes.find(([slot])=>slot===i+1)?.[1]??null);
      setOutput(root,grid(box("從概念樹看父子",treeGraph(nodes,null,start)),box("陣列需要保留的位置",cells(all,-1,start)+
        stats([["實際節點數",nodes.length],["陣列位置數",max],["空位",max-nodes.length]])+
        para(start?"左孩子 = 2i，右孩子 = 2i+1。":"左孩子 = 2i+1，右孩子 = 2i+2。"))));
      result(root,"切換到稀疏樹，觀察相同的索引規則留下多少沒有節點的格子。");
    }
    root.querySelector(".c7-controls").onchange=render;render();return render;
  });

  const bstOriginal = [[1,"G"],[2,"D"],[3,"K"],[4,"B"],[5,"F"],[6,"I"],[7,"M"],[8,"A"],[9,"C"],[10,"E"],[12,"H"],[13,"J"],[14,"L"]];
  const bst=scene(parts(input("key","英文字母","J",1),btn("找這個鍵","search")+btn("插入這個鍵","insert")+btn("中序輸出","inorder")+btn("下一步","next")+btn("重置","reset")),root=>{
    let nodes,newSteps=[],trail=[],output=[],active=null;
    function reset(){nodes=new Map(bstOriginal);newSteps=[];trail=[];output=[];active=null;result(root,"跟原投影片 p.38 的樹找 J，先猜 G 的哪一邊要留下。");}
    function render(){
      setOutput(root,grid(box("二元搜尋樹",treeGraph([...nodes].sort((a,b)=>a[0]-b[0]),active)),box("逐步比較",
        stats([["訪問路徑",trail.join(" → ")||"—"],["中序輸出",output.join(" → ")||"—"]])+para("較小走左、較大走右。插入走到空位置才建立節點。"))));
      root.querySelector('[data-c7="next"]').disabled=!newSteps.length;
    }
    reset();render();
    return action=>{
      if(action==="reset"){reset();render();return;}
      if(action==="next"){const run=newSteps.shift();run();render();return;}
      active=null;trail=[];output=[];newSteps=[];
      if(action==="inorder"){
        function walk(i){if(!nodes.has(i))return;walk(i*2);newSteps.push(()=>{active=i;output.push(nodes.get(i));result(root,"先完成左子樹，再印出 "+nodes.get(i)+"，再走右子樹。");});walk(i*2+1);}
        walk(1);render();result(root,"按下一步列印第一個鍵。");
        return;
      }
      const wanted=value(root,"key").toUpperCase();
      if(!/^[A-Z]$/.test(wanted)){result(root,"請輸入 A 到 Z 的一個字母。",false);return;}
      let index=1;
      while(nodes.has(index)){
        const i=index,key=nodes.get(i);
        newSteps.push(()=>{
          active=i;trail.push(key);
          result(root,wanted===key?("找到 "+wanted+(action==="insert"?"，重複鍵維持原樹。":"。")):
            wanted+(wanted<key?" < ":" > ")+key+"，下一步到"+(wanted<key?"左":"右")+"子樹。");
        });
        if(wanted===key)break;
        index=index*2+Number(wanted>key);
      }
      if(!nodes.has(index)){
        const final=index;
        newSteps.push(()=>{
          active=null;
          if(action==="insert"&&final<=63){nodes.set(final,wanted);active=final;result(root,"已在空位置 "+final+" 接上新節點 "+wanted+"。");}
          else if(action==="insert")result(root,"此例的視覺化顯示至第六層，可改用較平衡的樹。",false);
          else result(root,"走到空分支。這棵樹沒有 "+wanted+"。",false);
        });
      }
      render();result(root,"按下一步與根節點 G 比較。");
    };
  });

  const heap=scene(parts(select("order","優先順序",[["min","Min-heap"],["max","Max-heap"]])+input("item","欲插入的整數","2",4),
    btn("準備插入","insert")+btn("準備取出根","pop")+btn("下一步","next")+btn("重置","reset")),root=>{
    let cellsNow,frames=[],active=-1;
    const isMin=()=>value(root,"order")==="min";
    const before=(a,b)=>isMin()?a<b:a>b;
    const record=(data,focus,message)=>frames.push({data:[...data],focus,message});
    const reset=()=>{cellsNow=isMin()?[3,7,8,12]:[12,8,7,3];frames=[];active=-1;};
    function render(){
      setOutput(root,grid(box("保持完全樹的形狀",treeGraph(cellsNow.map((key,i)=>[i+1,key]),active+1,0)),
        box("以陣列存放",cells(cellsNow,active)+stats([["目前根",cellsNow[0]??"空"],["元素數",cellsNow.length]])+para("父節點位於 floor((i − 1) / 2)。向下時先在兩個孩子中選優先者。"))));
      root.querySelector('[data-c7="next"]').disabled=!frames.length;
      for(const key of ["insert","pop"])root.querySelector('[data-c7="'+key+'"]').disabled=Boolean(frames.length);
      root.querySelector('[name="order"]').disabled=Boolean(frames.length);
    }
    reset();render();result(root,"先在最小堆積插入 2，觀察沿父節點走幾層。");
    root.querySelector(".c7-controls").onchange=event=>{if(event.target.name==="order"){reset();render();result(root,"已換成對應的堆積範例。");}};
    return action=>{
      if(action==="reset"){reset();render();result(root,"回到預設堆積。");return;}
      if(action==="next"){
        const frame=frames.shift();cellsNow=frame.data;active=frame.focus;render();result(root,frame.message);return;
      }
      const next=[...cellsNow];
      if(action==="insert"){
        const input=validSmall(value(root,"item"));
        if(input===null||next.length===13){result(root,"請輸入 −999 到 999 的整數，堆積最多可容納 13 項。",false);return;}
        next.push(input);let i=next.length-1;
        record(next,i,"先把 "+input+" 放在最末位置，保留完全樹形狀。");
        while(i>0){
          const parent=Math.floor((i-1)/2);
          if(!before(next[i],next[parent]))break;
          [next[i],next[parent]]=[next[parent],next[i]];record(next,parent,"子項的優先順序比父項高，交換位置 "+i+" 和 "+parent+"。");i=parent;
        }
      }else{
        if(!next.length){result(root,"這個堆積是空的。",false);return;}
        const removed=next[0],last=next.pop();
        if(next.length)next[0]=last;
        let i=0;record(next,0,"取出根 "+removed+(next.length?"，用最後一項 "+last+" 補到根。":"，堆積現在為空。"));
        while(i*2+1<next.length){
          const left=i*2+1,right=left+1,child=right<next.length&&before(next[right],next[left])?right:left;
          if(!before(next[child],next[i]))break;
          [next[i],next[child]]=[next[child],next[i]];record(next,child,"取優先順序較高的孩子，交換位置 "+i+" 和 "+child+"。");i=child;
        }
      }
      record(next,-1,"所有父子都已符合堆積條件。");render();result(root,"用下一步逐個確認放置與交換。");
    };
  });

  const address=scene(parts(select("mode","定址方式",[["immediate","立即"],["direct","直接"],["memory","記憶體間接"],["register","暫存器間接"]])+
    input("value","M[0x20] 的值（十六進位）","07",2),btn("下一步","next")+btn("重置步驟","reset")),root=>{
    let step=0;
    function render(){
      const mode=value(root,"mode"),raw=value(root,"value");
      const data=/^[0-9a-f]{1,2}$/i.test(raw)?"0x"+raw.toUpperCase().padStart(2,"0"):null;
      if(!data){result(root,"請輸入十六進位的 00 到 FF。",false);return;}
      const moves=mode==="immediate"?[["運算元","0x10"]]:mode==="direct"?[["運算元當位址","0x10"],["讀 M[0x10]","0x20"]]:
        mode==="memory"?[["運算元指向","M[0x10]"],["讀到指標","0x20"],["讀 M[0x20]",data]]:
        [["來源暫存器","R4"],["R4 保存指標","0x20"],["讀 M[0x20]",data]];
      const ended=step>=moves.length;
      const output=ended?moves.at(-1)[1]:"等待";
      setOutput(root,grid(box("目前機器狀態",stats([["運算元","0x10"],["R4","0x20"],["M[0x10]","0x20"],["M[0x20]",data]])),
        box("載入 R5 的路徑",stats([...moves.slice(0,step),["R5",output]])+para("R4 的值保持 0x20。"))));
      root.querySelector('[data-c7="next"]').disabled=ended;
      result(root,ended?"已把 "+output+" 載入目的暫存器 R5。":"先預測 R5，接著逐步讀取運算元或記憶體。");
    }
    root.querySelector(".c7-controls").onchange=()=>{step=0;render();};render();
    return action=>{step=action==="reset"?0:step+1;render();};
  });

  const traversal = scene(parts(select("order", "選擇走訪方式", [
    ["breadth","廣度優先 · 佇列"], ["pre","前序 · 根左右"], ["in","中序 · 左根右"], ["post","後序 · 左右根"]
  ]), btn("上一步","prev") + btn("下一步","next") + btn("重來","reset")), root => {
    const nodes = new Map([[1,7], [2,6], [3,10], [4,4], [6,8], [7,13], [8,3], [9,5]]);
    const children = index => [index * 2, index * 2 + 1].filter(child => nodes.has(child));
    let frames, step;
    function makeFrames(order) {
      const frames = [];
      const output = [];
      const pending = [1];
      const save = (active = null) => frames.push({ active, output: [...output], pending: [...pending] });
      save();
      if (order === "breadth" || order === "pre") {
        while (pending.length) {
          const node = order === "breadth" ? pending.shift() : pending.pop();
          const next = children(node);
          pending.push(...(order === "breadth" ? next : next.reverse()));
          output.push(node);
          save(node);
        }
      } else {
        pending.pop();
        function walk(node) {
          if (!nodes.has(node)) return;
          pending.push(node);
          walk(node * 2);
          if (order === "in") { output.push(node); save(node); }
          walk(node * 2 + 1);
          if (order === "post") { output.push(node); save(node); }
          pending.pop();
        }
        walk(1);
      }
      return frames;
    }
    function draw() {
      const order = value(root,"order");
      const { active, output, pending } = frames[step];
      const pendingLabel = order === "breadth" ? "佇列 · 左為隊首" : order === "pre" ? "堆疊 · 右為棧頂" : "目前的遞迴路徑";
      setOutput(root, treeGraph([...nodes], active) + grid(
        box("已輸出", cells(output.map(key => nodes.get(key)))),
        box(pendingLabel, pending.length ? cells(pending.map(key => nodes.get(key))) : para("已空"))
      ));
      root.querySelector('[data-c7="prev"]').disabled = step === 0;
      root.querySelector('[data-c7="next"]').disabled = step === frames.length - 1;
      result(root, step === 0 ? "先猜第一個會輸出的節點，再按下一步。"
        : "這一步輸出 " + nodes.get(active) + "。已造訪 " + step + "／" + nodes.size + " 個節點。");
    }
    function reset() {
      frames = makeFrames(value(root,"order"));
      step = 0;
      draw();
    }
    root.querySelector('[name="order"]').addEventListener("change",reset);
    reset();
    return action => {
      if (action === "reset") reset();
      if (action === "next" || action === "prev") {
        step = Math.max(0, Math.min(frames.length - 1, step + (action === "next" ? 1 : -1)));
        draw();
      }
    };
  });

  const activities = [
    ["stack-adt",9,"用兩種實作做堆疊","先 push 7、push 9，依序 peek、pop。","比較陣列下標與鏈結 head，兩者頂端值是否一致？","peek 和第一次 pop 都得到 9，下一個頂端變回 7。",stackScene(false)],
    ["array-storage",16,"列優先與欄優先同步定位","定位 A[2][3]，再把每項改為 4 bytes。","比較放完一列與放完一欄時需要移動幾格。","元素位移分別是 13 和 14，乘元素大小後才加基址。",arrays],
    ["aggregate-layout",19,"從基址或指標找 Employee 欄位","選 Age，觀察兩種方式的讀取位置。","一種用基址加偏移，另一種先查指標。","依示範布局讀到 1028 或從 3000 取 Age。",aggregate],
    ["linked-edit",24,"動手更新串列指標","先把 B 插在 A 後面，再從串列刪除 B。","分開走兩個指標更新，看新節點何時從 head 可達。","插入後 A→B→C→F，刪除後回到 A→C→F。",linked],
    ["circular-queue",29,"讓佇列尾端繞回開頭","載入繞回範例，預測下一個離開的項目。","區分實體格序號與從 head 走出的邏輯順序。","依序是 S、T、U、V，先取出 S。",queue],
    ["tree-storage",30,"緊密樹與稀疏樹的儲存","切換到只有右孩子的例子，再切換索引基準。","比較節點數和需保留的空格數。","1 起算的右鏈用 1、3、7、15，四個節點之間留了 11 格。",treeStorage],
    ["bst-operations",39,"搜尋、插入與列印 BST","用原投影片的樹找 J，再試找或插入 O。","每次只保留符合比較結果的子樹。","找 J 的比較順序是 G、K、I、J，使用中序可得到遞增輸出。",bst],
    ["heap-lab",46,"在最小堆積移動一個值","把 2 插入，再取出根。先預測下一個交換對象。","先維持完全樹形狀，再沿一條路徑調整。","2 從末端向上成為根，移除後重新向下調整。",heap],
    ["adt-contract",49,"測試堆疊介面的邊界","試空堆疊的 pop，再把合法數值 0 放入。","兩種實作的表示不同，卻都判斷同樣的空與滿。","空回傳無項目，合法的 0 是有項目。",stackScene(true)],
    ["address-modes",52,"逐步走過四種定址方式","在讀取前猜 R5，然後切換定址方式。","第一次讀到的值可能是資料，也可能是下一個地址。","依預設值，四種載入結果分別為 0x10、0x20、0x07、0x07。",address]
  ].map(([concept, page, title, task, observation, check, scene]) => ({
    concept, page: abstractionPageFromLegacy(page), title, category: "DATA ABSTRACTION", intro: task,
    starter: [task, observation, check], scene
  }));
  activities.push({
    concept: "tree-traversal", page: 47, title: "比較同一棵樹的四種走訪",
    category: "DATA ABSTRACTION", intro: "逐步查看節點、待處理的容器和輸出順序。",
    starter: ["從廣度優先開始。", "比較前序、中序、後序何時輸出根節點。", "層序先看距離，深度優先三種差異在何時造訪根。"],
    scene: traversal
  });
  const traceIds={"linked-edit":"linked","heap-lab":"heap"};
  for(const activity of activities) activity.traceId=traceIds[activity.concept];
  StudyActivities.register("lecture-08",activities);
})();
