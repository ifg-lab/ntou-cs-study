"use strict";

(() => {
  const { register, step, select, text, box, label, line, choice, board, send } = StudySpatialScenes;
  register("stack-in-space","lecture-07",23,"call-stack","看函式框架推入、回傳與退出","函式堆疊",
    "選擇傳值或傳參考，看到 f、g 疊進來。函式回傳時，追著數值回到等它的那一行。", ({ param }) => {
      const states = Chapter6TraceLabs.traceCalls(param);
      const palette = {main:"mint",f:"blue",g:"violet"};
      const slab = i => [(i-1)*.55, -.51+i*1.13, i*.69];
      return states.map((source,index) => {
        const previous = states[index-1]?.frames ?? [];
        const frames = source.frames, top = frames.at(-1), alias = param === "reference" && frames.some(frame => frame.name === "f");
        const inspections = frames.map(frame => choice(frame.name, frame.name+"()",
          [["返回位置",frame.returnLine ? "第 "+frame.returnLine+" 行" : "程式入口"],
            ...frame.variables.map(([name,value,role]) => [role === "內層區塊" ? name+"（區塊）" : name,value+" · "+role])]));
        const facts = [["執行位置","第 "+source.line+" 行"],["堆疊頂端",top?.name ?? "已清空"],
          ...(source.handoff ? [["回傳去向",source.handoff[0]+"() → "+source.handoff[1]+"() 第 "+source.handoff[3]+" 行"]] : [])];
        return step("第 "+source.line+" 行",source.title,source.detail,facts,(t,selected) => {
          const v = board([box([0,-1.07,.38],[10.8,.34,6.4],"dim",{base:true})],
            [label([0,-.52,4.07],"函式呼叫堆疊","text",{badge:true})]);
          for (const [i,frame] of frames.entries()) {
            const at = slab(i);
            if (!previous.some(item => item.name === frame.name)) at[1] += (1-t)*2.4;
            const hue = palette[frame.name], focus = selected === frame.name || frame === top;
            v.boxes.push(box(at,[8.3,.54,3.28],hue,{id:frame.name,active:focus}));
            v.labels.push(label([at[0]-2.81,at[1]+.5,at[2]+.63],frame.name+"()",hue,{id:frame.name,badge:true,primary:focus}));
            frame.variables.forEach(([name,value,role],nth) => {
              const x = at[0] - .31 + nth*2.43;
              v.boxes.push(box([x,at[1]+.43,at[2]+.18],[2.00,.27,1.02],role === "內層區塊" ? "rose" : hue,{active:role === "內層區塊"}));
              const isAlias = alias && name === "x" && (frame.name === "main" || frame.name === "f");
              v.labels.push(label([x,at[1]+.75,at[2]+.18],(isAlias ? frame.name+"." : "")+name+" = "+value,
                isAlias ? "gold" : "text",{small:true,primary:isAlias,badge:isAlias}));
            });
          }
          const departed = previous.at(-1);
          if (departed && !frames.some(item => item.name === departed.name) && t<.98) {
            const at = slab(previous.length-1);
            at[1] += t*1.7;
            v.boxes.push(box(at,[8.3,.54,3.28],palette[departed.name],{alpha:1-t}));
          }
          if (alias) {
            const [main,f] = [slab(0),slab(1)];
            const entry = at => [at[0]-.31,at[1]+.58,at[2]-.25];
            const a = entry(main), b = entry(f), x = 4.95;
            v.lines.push(line([a,[x,a[1],a[2]],[x,b[1],b[2]],b],"gold",{glow:true,dashed:true}));
            v.labels.push(label([x,1.38,.10],"同一份 x","gold",{badge:true,small:true}));
          }
          if (source.handoff) {
            const [a,b] = [slab(previous.length-1),slab(frames.length-1)];
            send(v,[[a[0]+3.75,a[1]+.8,a[2]],[b[0]+4.7,b[1]+1.08,b[2]+1.44],[b[0]+2.1,b[1]+.7,b[2]]],
              String(source.handoff[2]),"gold",t);
          }
          return v;
        },inspections,"查看這層框架");
      });
    },{ fields:[select("param","f 的參數",[["value","int x · 傳值"],["reference","int& x · 傳參考"]])],
      yaw:-.39,pitch:.48,mobilePitch:.55 });

  register("ast-build","lecture-07",28,"compiler-pipeline","讓程式碼一節一節長成語法樹","語法分析",
    "先拆出 token，再看每個運算子把哪些值接在一起。換成 (2 + 3) * 4，比較樹根和結果。", ({ expression }) => {
      const input = expression.trim();
      const result = Chapter6Compiler.compile("x = "+input+";");
      const tokens = result.tokens.filter(token => token.position >= 4 && token.position < 4 + input.length);
      const root = result.tree?.right;
      const tokenStrip = (v,color="blue") => {
        const spacing = Math.min(1.55,14.5/Math.max(tokens.length-1,1));
        tokens.forEach(({value,kind},index) => {
          const at = [(index-(tokens.length-1)/2)*spacing,-.42,3.3], hue = kind === "運算子" ? "violet" : color;
          v.boxes.push(box(at,[spacing*.85,.34,1.08],hue));
          v.labels.push(label([at[0],0,at[2]],value,"text",{small:true}));
        });
        return v;
      };
      const messages = [["原始算式",input || "（空白）"]];
      const steps = [
        step("原始碼","先看原本輸入的算式","管線的第一步是讀入字元。這個示範把你的算式放到 x 的指派右側。",messages,
          () => board([box([0,-.55,0],[11.1,.46,2.65],"dim")],[label([0,.08,0],input || "等待輸入","gold",{badge:true,primary:true})])),
        step("詞彙分析",tokens.length+" 個 Token","整數、括號和運算子各自有類別。括號決定哪些項目先組成一棵子樹，在這種 AST 裡會省略括號節點。",
          [["Token",tokens.map(token => token.value).join(" · ") || "尚未取得"]],() => tokenStrip(board()))
      ];
      if (!root) {
        steps.push(step("檢查錯誤","算式還無法組成語法樹",result.error?.message ?? "請輸入由整數、括號與四則運算符組成的算式。",
          [["出錯位置","算式第 "+Math.max(1,(result.error?.position ?? 4)-3)+" 個字元"]],() => tokenStrip(board(),"rose")));
        return steps;
      }
      const nodes = [];
      let leaves = 0, maxDepth = 0;
      function layout(node,depth,parent) {
        const item = { id:"n"+node.position, value:node.value, depth, parent, children:[] };
        maxDepth = Math.max(maxDepth,depth);
        if (node.left) {
          item.children = [layout(node.left,depth+1,item),layout(node.right,depth+1,item)];
          item.rank = (item.children[0].rank + item.children[1].rank)/2;
        } else item.rank = leaves++;
        nodes.push(item);
        return item;
      }
      layout(root,0,null);
      if (leaves > 9 || maxDepth > 6) {
        steps.push(step("縮短算式","這棵樹太密，請縮短算式","可用較少的運算元，或從上方選一個範例，逐個看分支怎麼接。",
          [["運算元",leaves],["樹深度",maxDepth]],() => tokenStrip(board(),"rose")));
        return steps;
      }
      const position = (node,lift=0) => [(node.rank-(leaves-1)/2) * Math.min(4.3,12.6/Math.max(1,leaves-1)),
        .81 - node.depth*.24 + lift, -3.35 + node.depth * Math.min(2.12,5.5/Math.max(1,maxDepth))];
      function tree(count,phase,t,selected) {
        const v = tokenStrip(board());
        const visible = nodes.slice(0,count);
        for (const node of visible) {
          const current = phase && node === visible.at(-1);
          const at = position(node,current ? (1-t)*1.61 : 0);
          if (node.parent && visible.includes(node.parent)) {
            const parent = position(node.parent,phase && node.parent === visible.at(-1) ? (1-t)*1.61 : 0);
            v.lines.push(line([parent,at],selected === node.parent.id ? "gold" : "blue",{glow:true}));
          }
          const hue = node.children.length ? "violet" : "mint";
          v.boxes.push(box(at,[1.34,.51,.95],hue,{id:node.id,active:current}));
          v.labels.push(label([at[0],at[1]+.45,at[2]],node.value,"text",{id:node.id,badge:true,small:true,primary:current}));
        }
        return v;
      }
      function inspect(count) {
        return nodes.slice(0,count).map(node => choice(node.id,node.value+" · 字元 "+(node.id.slice(1)-3),
          [["節點類別",node.children.length ? "二元運算子" : "運算元"],["左右分支",node.children.map(item => item.value).join("、") || "葉節點"]]));
      }
      let placed = 0;
      for (const [i,node] of nodes.entries()) {
        if (node.children.length) { placed = i; break; }
        placed = i+1;
      }
      steps.push(step("放入運算元","把第一批運算元放進樹","沒有子節點的運算元是葉節點。接下來把需要一起運算的值接到同一個運算子下。",
        [["已放入",nodes.slice(0,placed).map(node => node.value).join("、")]],(t,selected)=>tree(placed,true,t,selected),inspect(placed)));
      for (let i=placed; i<nodes.length; i++) {
        const node = nodes[i];
        const isOp = Boolean(node.children.length);
        steps.push(step(isOp ? "接上 "+node.value : "放入 "+node.value,
          isOp ? "運算子 "+node.value+" 接起兩個分支" : "放入下一個運算元 "+node.value,
          isOp ? "左分支是 "+node.children[0].value+"，右分支是 "+node.children[1].value+"。由子樹先算，再回到上層運算子。" :
            "這一個值先成為葉節點，之後會接到使用它的運算子下方。",
          [["目前節點",node.value],["樹根",node.parent ? "等待上層接合" : node.value]],
          (t,selected)=>tree(i+1,true,t,selected),inspect(i+1)));
      }
      const output = result.trace.at(-1)?.memory?.x;
      steps.push(step("檢查結果",result.error ? "語法樹完成，後續步驟報錯" : "整個算式的值是 "+output,
        result.error?.message ?? "從葉節點算起，最後才做樹根的運算。回到上方換一個有括號的範例，比較根節點會變成什麼。",
        [["樹根",root.value],["寫回 x",result.error ? "未完成" : output]],(t,selected)=>tree(nodes.length,false,t,selected),inspect(nodes.length)));
      return steps;
    },{ fields:[text("expression","四則運算式","2 + 3 * 4",38)],
      presets:[["原始範例","2 + 3 * 4"],["加上括號","(2 + 3) * 4"],["同級運算","8 - 3 - 2"]],
      yaw:-.16,pitch:.80,mobileYaw:0,mobilePitch:.94 });
})();
