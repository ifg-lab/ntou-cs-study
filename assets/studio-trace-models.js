
"use strict";

const StudyTraceModels = (() => {
  const parseSearch = (list, target) => {
    const items = list.trim().split(/[\s,，]+/);
    const valid = value => /^-?\d{1,6}$/.test(value);
    if (items.length > 10 || !items.every(valid) || !valid(target.trim()))
      throw Error("請輸入 1 到 10 個整數，以及一個目標。每個數值最多 6 位。");
    const values = items.map(Number);
    if (values.some((value,i) => i && value < values[i-1]))
      throw Error("請先由小到大排列。二元搜尋要依靠已排序的順序來排除資料。");
    return [values,Number(target)];
  };

  function binary(values, x) {
    const frames = [];
    let l=0,r=values.length,mid=null,comparisons=0;
    const add = (line,title,explain,extra={}) => frames.push({
      line,title,explain,l,r,mid,comparisons,values,x,...extra
    });
    add(7,"在這串數字裡找 "+x,"按「下一步」看第一個中點。左界 l 包含在比較範圍內，右界 r 指向範圍外的第一個位置。");
    while (l < r) {
      mid=l+Math.floor((r-l)/2);
      comparisons++;
      const value=values[mid], lower=value < x;
      add(9,"比較 "+value+" 和 "+x,"現在看第 "+(mid+1)+" 個元素（索引 "+mid+"）。",{
        question:{
          text:"和目標比完，下一個比較範圍應該往哪邊縮？",
          options:["比較中點右邊","比較中點左邊，留下中點作為可能答案"],
          answer:lower?0:1,
          hints:["先比較圖上框起來的數值和目標。", value+(lower?" < ":value===x?" = ":" > ")+x+(lower?"。中點及其左邊都太小。":value===x?"。中點吻合，左邊仍可能有更早出現的相同值。":"。中點及其右邊的值至少和中點一樣大。")]
        }
      });
      const oldL=l, oldR=r;
      if (lower) l=mid+1;
      else r=mid;
      add(lower?10:11,lower?"往右收窄":"往左收窄",lower?
        "中點和它左側的比較範圍都比 "+x+" 小，接著從索引 "+l+" 開始。":
        value===x?"先留下中點作為可能答案，接著檢查左邊有沒有更早出現的 "+x+"。":
        "中點比目標大，接下來只需要比較左邊。若左邊都太小，最後仍會檢查交會位置。",{
          ruled:lower?[oldL,l]:[r+Number(value===x),oldR],
          rule:lower?"這些數都太小":value===x?"只需往左找更早的相同值":"這些數都太大"
        });
    }
    mid=null;
    if (l < values.length && values[l] === x) {
      add(13,"找到第一筆，索引 "+l,"l 和 r 會合，a[l] 正好等於目標。從頭計數是第 "+(l+1)+" 個元素。",{result:l});
    } else {
      add(14,"找不到，回傳 −1",l===values.length?
        "l 已等於陣列長度，請先檢查 l < n。跳過讀取 a[l]，直接回傳 −1。":
        "交會位置的值是 "+values[l]+"，與目標 "+x+" 不同，因此回傳 −1。",{result:-1});
    }
    return frames;
  }

  function heap(remove) {
    const values=remove?[2,3,8,12,7]:[3,7,8,12], frames=[];
    const add=(line,title,explain,extra={})=>frames.push({line,title,explain,values:values.slice(),...extra});
    const swap=(a,b)=>{[values[a],values[b]]=[values[b],values[a]];};
    if (!remove) {
      add(6,"任務：把 2 插入最小堆積","最小堆積有兩個條件：樹依層從左到右填滿，父節點的值不大於孩子。");
      values.push(2);
      let i=values.length-1;
      add(7,"先把 2 放在陣列末端","樹上最下層的下一個空格就是這裡。先維持完全二元樹的形狀。",{active:[i]});
      while(i>0){
        const p=Math.floor((i-1)/2);
        const needSwap=values[p]>values[i];
        add(11,"比較 "+values[i]+" 和父節點 "+values[p],"索引 "+i+" 的父節點索引是 ⌊("+i+" − 1) / 2⌋ = "+p+"。",{
          active:[i,p],question:{
            text:"現在應該交換這兩格嗎？",options:["交換","保持原位"],answer:needSwap?0:1,
            hints:["只比較標出的父、子節點。","父節點是 "+values[p]+"，子節點是 "+values[i]+"。父應小於等於子。"]
          }
        });
        if(!needSwap)break;
        const moving=values[i], parent=values[p];
        swap(i,p);
        add(12,"交換 "+moving+" 和 "+parent,moving+" 上移一層。陣列和樹顯示的是同一對位置。",{active:[i,p]});
        i=p;
      }
      add(15,"最小值 2 到達根","每個父節點都小於等於孩子，樹的形狀維持完整；最小值可從 a[0] 取得。",{active:[0]});
    } else {
      add(18,"任務：取出根節點 2","popMin 先保存最小值，再修復留下來的堆積。");
      const result=values[0], last=values.at(-1);
      add(19,"記下要回傳的 2","用變數 result 保存根。最後一格會拿來補根的位置。",{active:[0,values.length-1]});
      values[0]=last;values.pop();
      add(21,"用末端的 7 補到根","縮短陣列後，樹仍依層緊密排列。現在要把可能太大的根往下移。",{active:[0]});
      let i=0;
      while(2*i+1<values.length){
        const l=2*i+1,r=l+1;
        const child=r<values.length&&values[r]<values[l]?r:l;
        const needSwap=values[child]<values[i];
        if(r<values.length) add(25,"在孩子 "+values[l]+" 和 "+values[r]+" 之間選","和較小的孩子比較，才能同時照顧它的兄弟。若兩孩子相等，本程式選左邊。",{
          active:[i,l,r],question:{
            text:"哪個子節點要和父節點比較？",options:["左孩子 "+values[l],"右孩子 "+values[r]],answer:child===l?0:1,
            hints:["先看底下一層的兩個孩子。","左孩子值是 "+values[l]+"，右孩子值是 "+values[r]+"。選值小的。"]
          }
        });
        add(26,"比較 "+values[i]+" 和 "+values[child],needSwap?"父節點太大，必須和這個孩子交換。":"父節點已經比最小的孩子小，兩邊的順序都符合。",{active:[i,child]});
        if(!needSwap)break;
        swap(i,child);
        add(27,"交換後繼續往下檢查",values[child]+" 現在位在索引 "+child+"。",{active:[i,child]});
        i=child;
      }
      add(30,"回傳 "+result+"，新根是 "+values[0],"其餘資料已修成最小堆積；陣列本身仍可以有未排序的位置。",{active:[0]});
    }
    return frames;
  }

  function linked(remove) {
    const next={A:"C",C:"F",F:null};
    if(remove){next.A="B";next.B="C";}
    const frames=[];
    const add=(line,title,explain,extra={})=>{
      const reachable=[];
      for(let node="A";node;node=next[node])reachable.push(node);
      frames.push({line,title,explain,next:{...next},reachable,...extra});
    };
    if (!remove) {
      add(12,"任務：在 A 和 C 中間插入 B","從 head 指向的 A 開始，順著 next 走。請留意 B 何時出現在這條路上。");
      next.B=null;
      add(13,"配置節點 B","B 已經有自己的位址，next 先是 nullptr。從 head 仍只走得到 A、C、F。",{focus:"B"});
      next.B=next.A;
      add(14,"先讓 B 指向 C","讀取原本的 A.next（C），寫進 B.next。A.next 仍指向 C。",{
        focus:"B",question:{
          text:"現在從 head 出發，會走到 B 嗎？",options:["走得到","還走不到"],answer:1,
          hints:["先看 head 指到誰，然後跟著箭頭。","A 的 next 仍指向 C，從 head 會依序走 A、C、F。"]
        }
      });
      next.A="B";
      add(15,"再把 A.next 接到 B","這一行讓 B 接到主串列。沿著 head 會走 A → B → C → F。",{focus:"A"});
    } else {
      add(18,"任務：從串列中刪除 B","先把 B 從路徑移開，再釋放它的記憶體。範例給定前一個節點 A。");
      add(19,"在舊指標上記住 B","victim 保存 B 的位址，之後仍能透過它找到要釋放的節點。",{focus:"B"});
      next.A=next.B;
      add(21,"改接 C，繞過 B","讀出 B.next，再寫進 A.next。現在只從 head 走訪時，B 已經不在路線上。",{
        focus:"A",question:{
          text:"從 head 走不到 B 時，B 的記憶體已經釋放了嗎？",options:["已釋放","B 還佔著記憶體"],answer:1,
          hints:["看看位址 0x400 的格子還在不在。","修改 next 影響走訪路線。victim 仍保存 B 的位址，下一行才會 delete。"]
        }
      });
      delete next.B;
      add(22,"釋放 B 的記憶體","delete victim 結束 B 的生命週期。此後程式不能再解參照 victim。",{released:true});
    }
    return frames;
  }
  return { parseSearch,binary,heap,linked };
})();
