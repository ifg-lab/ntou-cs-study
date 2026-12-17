"use strict";

const StudyDiagnosis = (() => {
  // Each pair tests the same rule in a fresh situation. Distractors carry their own feedback.
  const topics = [
    ["stored","儲存程式",0,82,"2026-quiz1/1",
      ["儲存程式電腦要執行另一個程式，最直接需要改變什麼？","將新指令載入主記憶體","更換 CPU 的電路","重新安排輸入裝置",
       "CPU 可以從記憶體取不同的指令。同一套硬體可執行不同程式。","把可變的指令內容和執行指令的硬體分開想。","鍵盤等輸入裝置可以維持原樣。"],
      ["哪一種設計體現儲存程式的概念？","CPU 依指定位置從記憶體讀取指令","每換程式就重新接線","只能讀取資料，指令固定在電路裡",
       "指令以編碼存放，CPU 從記憶體讀取並執行。","重新接線是用硬體改變程式的做法。","能讀資料並不足以說明指令也儲存在記憶體。"]],
    ["encoding","編碼與解讀",0,82,"2026-quiz1/1",
      ["同一段位元最後能代表不同資訊嗎？","可以，取決於解讀方式","只可能代表一個整數","一定能從位元猜出原作者意圖",
       "位元本身是一串 0 與 1，資料格式和程式的用法決定如何解讀。","整數是其中一種編碼。","描述格式的規則或上下文才提供這些資訊。"],
      ["一段已放在主記憶體的位元，要怎麼成為 CPU 執行的指令？","CPU 在取指階段從對應位址讀取它並解碼","它出現在任何資料欄位都會執行","把資料寫入記憶體就立刻執行",
       "CPU 的取指流程決定接下來讀取哪段編碼。","只作為資料傳送或讀取時，並不經過指令解碼。","寫入與取指是不同操作。"]],
    ["twos","二補數",1,67,"2026-midterm/1",
      ["用 8 位元二補數解讀 11111111，值是多少？","−1","255","−127",
       "最高位權重是 −128，後七位合計 127，因此結果為 −1。","255 是 8 位元無號整數的解讀。","−127 是把最高位當單獨符號時常見的誤算。"],
      ["用 8 位元二補數解讀 10000000，值是多少？","−128","128","0",
       "最高位是唯一的 1，它的位權是 −128。","128 使用了無號解讀。","二補數的符號位也有位權。"]],
    ["huffman","霍夫曼編碼",1,92,"2026-midterm/2",
      ["出現次數 2、3、4、8，要先合併哪兩個？","2 和 3","2 和 8","4 和 8",
       "每輪都取目前權重最小的兩棵樹。","最大的樹要保留到它成為最小兩棵之一。","霍夫曼合併先看低頻項。"],
      ["第一輪把 2、3 合成 5 後，剩 4、5、8，第二輪怎麼選？","4 和 5","4 和 8","5 和 8",
       "上一輪的合併節點會回到候選集合，下一輪仍選最小兩個。","新產生的 5 也要列入比較。","先找出 4，再從 5 與 8 比較。"],"#chapter-01/learn//92/huffman-workbench/3d"],
    ["pipeline","指令管線",2,59,"2026-quiz2/2",
      ["理想管線允許不同指令同時進入不同階段，直接改善的是什麼？","單位時間完成的指令數","每一階段必定零延遲","所有資料相依都消失",
       "重疊處理可以提高整體吞吐量。","每個階段仍要花時間。","資料尚未產生時，後續指令仍可能等待。"],
      ["四階段管線每階段 1 拍、沒有停頓，填滿後多久可完成一條指令？","每 1 拍完成一條","每 4 拍才完成一條","一開始第 1 拍就完成第一條",
       "第一條要經過四個階段，填滿之後每拍可有一條完成。","4 拍是單條指令通過全部階段的時間。","第一條仍須走完所有階段。"]],
    ["endian","位元組順序",2,31,"2025-midterm/9",
      ["將 0x1234 按 little-endian 存放，較低位址的位元組是什麼？","0x34","0x12","0x43",
       "little-endian 把最低有效的位元組放在最低位址。","0x12 是最高有效位元組。","要比較整個位元組，位元組內的十六進位數字順序維持。"],
      ["將 0xA1B2C3D4 按 big-endian 存放，從低位址讀到高位址的順序是？","A1 B2 C3 D4","D4 C3 B2 A1","1A 2B 3C 4D",
       "big-endian 先放最高有效位元組。","這是 little-endian 的低到高位址順序。","大小端交換的單位是位元組。"],"#chapter-02/learn//31/byte-order-deck/3d"],
    ["time-slice","時間片與切換",3,38,"2026-midterm/6",
      ["固定切換成本下，將時間片調短通常會怎樣？","切換更頻繁，切換開銷比例上升","切換更少","每次切換自動縮短",
       "同樣一段執行時間中，時間片縮短通常會安排更多次切換。","一次能連續執行的時間變少。","改時間片並不改變題目給的一次切換成本。"],
      ["每執行 100 ms 切換一次，切換花 20 ms。切換占整段時間多少？","約 16.7%","20%","約 83.3%",
       "分母是執行和切換的總時間，20 ÷ (100 + 20)。","20% 的分母只有執行時間。","83.3% 是有效執行時間的比例。"],"#chapter-03/learn//38/time-slice-cost/3d"],
    ["deadlock","死結與飢餓",3,46,"2026-midterm/8",
      ["P1 持有 A 等 B，P2 持有 B 等 A，兩者都無法釋放。這是什麼？","死結","所有程序持續有進展","只有單一程序遭到排程飢餓",
       "等待形成環，兩個程序都不能繼續。","兩個程序都停住了。","此處有互相依賴的資源等待。"],
      ["高優先權工作一直插隊，低優先權工作很久都排不到，但系統仍在執行。這是什麼？","飢餓","死結","每個程序都搶先完成",
       "有些程序繼續執行，但某個程序長期拿不到資源。","題目沒有描述一組工作互等且全停。","低優先權程序一直拿不到 CPU。"],"#chapter-03/learn//46/deadlock-starvation/3d"],
    ["forward","交換器與路由器",4,40,"2026-quiz3/1",
      ["收到一個訊框時，交換器用哪個欄位學到連接埠？","來源 MAC","目的 MAC","目的 IP",
       "送來訊框的來源 MAC 就在進入的連接埠之後。","目的 MAC 決定如何轉送，無法指出從哪裡送來。","這題考第 2 層交換器。"],
      ["目的 IP 在另一個網段，第一個乙太網路訊框的目的 MAC 是？","預設閘道的 MAC","遠端網站的 MAC","用戶端自己的 MAC",
       "先把訊框交給同 LAN 的下一跳，IP 封包的目的 IP 仍是遠端網站。","遠端網站的 MAC 不在這個 LAN 上。","來源欄位才使用用戶端 MAC。"],"#studio/network/gateway"],
    ["transport","TCP 與 UDP",4,111,"2026-quiz3/9",
      ["TCP 的某段資料遺失。接收應用程式最後需要依序讀到完整位元組，通常靠什麼？","序號、確認與重傳","DNS 重查網域","交換器學習來源 MAC",
       "TCP 以序號追蹤位元組並利用確認與重傳處理遺失。","DNS 只負責名稱解析。","交換器的 MAC 表用於區域內轉送。"],
      ["即時語音寧可略過太晚到的資料。用 UDP 時，哪個敘述正確？","應用程式可以自己決定如何處理遺失或亂序","UDP 保證依序重傳","UDP 送每一筆前都做 TCP 三次交握",
       "UDP 傳送獨立資料報，應用程式依需求處理遺失和亂序。","UDP 本身不提供依序交付或重傳。","UDP 不用 TCP 的三次交握。"],"#chapter-04/learn//111/tcp-gap/3d"],
    ["binary","二分搜尋",5,34,"2025-quiz3/2",
      ["已排序陣列的中間值比目標小，應保留哪一側？","中間位置右側","中間位置左側","中間位置和它左側",
       "升序陣列左側只會更小或相等，中間值也已比較過。","左側的值不可能比中間值大。","新範圍從 mid + 1 開始。"],
      ["在 [2, 4, 7, 9, 11] 找 4，第一次檢查到 7，下一輪的候選是？","2、4","7、9、11","2、4、7",
       "7 和它右側較大，都已排除。","7 以及右側大於目標。","7 已確認大於目標。"]],
    ["graph","BFS 與 DFS",5,42,"",
      ["每一步花費相同的迷宮，要找最少步數可用哪個容器？","BFS 的 queue","DFS 的 stack","只比較鄰格座標大小",
       "BFS 以距離分層走訪，先抵達的終點有最少步數。","DFS 先找到的路徑可能更長。","座標大小與起點距離沒有必然關係。"],
      ["佇列目前由前至後是 A、B，這時加入 C，下一次取出誰？","A","C","B",
       "最早加入而尚未離開的是 A。","最後加入先離開是堆疊的規則。","A 還在 B 前面。"],"#studio/cpp/bfs"],
    ["compiler","組譯與連結",6,43,"",
      ["main.o 使用了 math.o 定義的函式，哪個階段把參照和定義配起來？","連結","前處理","剛開始解析語法",
       "連結器把目的檔中未解決的符號配對到定義。","前處理會處理巨集和引用標頭等工作。","語法分析處理單份程式的結構。"],
      ["程式看得見函式宣告，但忘了把實作的目的檔交給連結器。可能看到什麼？","未定義的符號","詞彙分析一定失敗","自動用空函式代替",
       "宣告讓編譯器接受呼叫，連結仍需要找到定義。","原始碼可通過詞彙與語法分析。","連結器需要實際定義來滿足呼叫。"],"#chapter-06/learn//43/object-file-linking/3d"],
    ["alias","物件參照",6,84,"",
      ["A 和 B 指向同一個可變物件，透過 A 修改欄位，透過 B 讀到什麼？","該物件的新值","永遠讀到舊值","一定產生新物件",
       "A、B 是同一物件的兩條參照。修改的是共享物件。","B 的參照仍然指向被修改的那個物件。","寫入欄位並未要求複製。"],
      ["先建立一份獨立複本，再修改複本的整數欄位，原本的欄位會怎樣？","保持原值","一起被修改","被清為 0",
       "兩個物件各有自己的整數欄位。","只有共同指向同一份狀態才會互相看到更改。","複製與更改沒有清零原始值的步驟。"],"#chapter-06/learn//84/object-alias-copy/3d"],
    ["circular","環形佇列",7,31,"",
      ["容量 5、tail 是下一次寫入位置。第 4 格寫完後，tail 移到哪裡？","索引 0","索引 5","留在索引 4",
       "更新式是 (4+1)%5，因此繞回 0。","合法索引只到 4。","成功寫入後，位置會向前移。"],
      ["容量 5、head 和 tail 都是 2、count 是 5。狀態為何？","全滿","空","有 2 筆",
       "count 等於容量。head 與 tail 相等也可能出現在空的情況。","空的判斷條件是 count=0。","指標指向位置，count 才是資料筆數。"],"#chapter-07/learn/lists/31/circular-queue"],
    ["bst","二元搜尋樹",7,42,"2025-final/11",
      ["目標 35，正在看 BST 的節點 40。接下來保留哪一側？","左子樹","右子樹","這個節點和右子樹",
       "左子樹的鍵全部小於 40，所以較小的 35 若存在，一定在左側。","右子樹全部大於 40。","目前鍵已比較完畢。"],
      ["要用嚴格遞增的順序印出 BST 鍵值，選哪個順序？","左、自己、右","自己、左、右","左、右、自己",
       "整棵左子樹比較小，印完才印自己，再印右子樹。","這是前序。","這是後序。"],"#chapter-07/learn/search-heap/41/bst-operations"],
    ["database-join","JOIN 與無損分解",8,31,"",
      ["左表有一列鍵值 4，右表有兩列鍵值 4。等值內結合為這一列產生幾筆結果？","2 筆","1 筆","0 筆",
       "兩筆右表資料都符合，各配一次。","連接不會只取第一筆。","存在等值鍵，所以有配對。"],
      ["兩個部門有同名職稱。拆表後用職稱結合，怎麼確認分解有問題？","出現原表沒有的員工與部門組合","欄名的順序換了","員工編號的字數變短",
       "多出的配對表示原表無法被精確還原。","欄順序不會消除錯配。","實驗從未修改員工編號。"],"#chapter-08/learn/query/31/db-relations"],
    ["database-transactions","交易回滾與鎖定",8,39,"",
      ["甲已扣款、乙尚未入帳時交易失敗。要做什麼？","撤銷未提交的扣款","只保留扣款","當成已成功提交",
       "回滾使這組交易不留下部分效果。","只扣一邊破壞交易完整性。","完成兩個異動後才可提交。"],
      ["庫存 20，A、B 同時讀 20，各減 2 後都寫回 18。正確的最後庫存是多少？","16","18","20",
       "兩筆都完成，各扣 2，應得 16。","18 是遺失一次更新後的結果。","20 代表兩筆異動都沒有生效。"],"#chapter-08/learn/integrity/39/db-transaction"]
  ];
  // Vary where the right answer appears, preserving the feedback attached to each option.
  const questions=(question,order)=>{
    const [prompt,...values]=question;
    return [prompt,order.map(index=>({label:values[index],feedback:values[3+index],correct:index===0}))];
  };

  const practiceMapping = {
    stored: [77,85], encoding: [86,94], twos: [62,69], huffman: [91,93], pipeline: [57,63], endian: [30,32],
    "time-slice": [22,23,37,39], deadlock: [43,47], forward: ["switch-source","switch-destination","default-gateway","router-ip"],
    transport: ["transport","transport-ports","tcp-handshake"], binary: [33,40], graph: [41,48], compiler: [40,45], alias: [81,86], circular: [28,29], bst: [38,44],
    "database-join": ["query","decomposition"], "database-transactions": ["transactions"]
  };
  function isRelated(question, topic) {
    const [a,b,c,d] = practiceMapping[topic[0]];
    return typeof a==="string" ? practiceMapping[topic[0]].includes(question.concept) :
      (question.page>=a&&question.page<=b)||(question.page>=c&&question.page<=d);
  }

  function render(root, mode, escape) {
    const selected=topics.find(topic=>topic[0]===mode);
    const chapterRoute=studyCatalog.find(chapter=>chapter.slug===mode&&!chapter.pending);
    const wrongByTopic=new Map();
    root.innerHTML='<div class="studio-diagnosis-layout"><aside class="studio-card studio-diagnosis-index"><h2>按章選考點</h2><p>每個考點有兩題概念檢核。進度保存在這個裝置。</p><label>章別<select class="field" data-diag-chapter><option value="all">全部章節</option>'+studyCatalog.filter(ch=>!ch.pending).map(ch=>'<option value="'+ch.chapter+'">'+ch.label+' · '+escape(ch.title)+'</option>').join("")+'</select></label><div data-diag-index></div></aside><div class="studio-card" data-diag-body></div></div>';
    const filter=root.querySelector("[data-diag-chapter]"), body=root.querySelector("[data-diag-body]");
    if(selected||chapterRoute)filter.value=String(selected?.[2]??chapterRoute.chapter);
    const key=id=>"diagnosis:"+id;
    const done=id=>StudyWorkspace.attempt(key(id));
    const inScope=()=>topics.filter(item=>filter.value==="all"||Number(filter.value)===item[2]);
    function index(){
      root.querySelector("[data-diag-index]").innerHTML='<ul class="studio-topic-list">'+inScope().map(([id,label,chapter])=>{
        const record=done(id), state=record?.answers[1]!==undefined?(record.checks.includes(1)?"已通過":"可再練"):record?"待複習":"待診斷";
        return '<li><a href="#studio/diagnosis/'+id+'" '+(selected?.[0]===id?'aria-current="page"':'')+'><span><small>Chapter '+chapter+'</small><strong>'+label+'</strong></span><span>'+state+(wrongByTopic.get(id)?.length?' · '+wrongByTopic.get(id).length+' 道錯題':'')+'</span></a></li>';
      }).join("")+'</ul>';
    }
    function landing(){
      const first=[...inScope()].filter(([id])=>!done(id)?.checks.includes(1))
        .sort((a,b)=>(wrongByTopic.get(b[0])?.length??0)-(wrongByTopic.get(a[0])?.length??0))[0];
      body.innerHTML='<h2>選一個考點開始</h2><p>先答一題找出觀念缺口，再看講義或做實驗。讀完回來，換一題檢查自己能不能用出同一個觀念。</p>'+
        (first?'<a class="btn" href="#studio/diagnosis/'+first[0]+'">'+(wrongByTopic.has(first[0])?"依錯題建議":"繼續")+' · '+first[1]+'</a>':"<p>這個範圍的考點都已通過第二題。仍可重新練習。</p>");
    }
    if(!selected)landing();
    else{
      const [id,label,chapter,page,exam,prompt,recheck,lab]=selected;
      const order=[[1,0,2],[2,1,0],[0,2,1]];
      const offset=topics.indexOf(selected);
      const rounds=[questions(prompt,order[offset%3]),questions(recheck,order[(offset+1)%3])];
      let record=done(id);
      let stage=record?(record.answers[1]===undefined?"review":"result"):"first";
      let message="";
      const ref='<div class="studio-actions"><a class="utility" href="#chapter-0'+chapter+'/learn//'+page+'">講義 p.'+page+'</a>'+
        (lab?'<a class="utility" href="'+lab+'">操作對應實驗</a>':"")+
        (exam&&exam!=="#"?'<a class="utility" href="#past-exams/'+exam+'">查看相關原題</a>':"")+'</div>';
      function paint(){
        const stageTitle={first:"第一次檢核",review:"檢討與複習",second:"換題再試",result:"第二次檢核結果"}[stage];
        const first=rounds[0][1][Number(record?.answers[0])], last=rounds[1][1][Number(record?.answers[1])];
        const quiz=stage==="first"?rounds[0]:stage==="second"?rounds[1]:null;
        body.innerHTML='<p class="studio-kicker">Chapter '+chapter+' · '+stageTitle+'</p><h2 tabindex="-1">'+label+'</h2>'+
          (quiz?'<p class="studio-task">'+quiz[0]+'</p><div class="studio-option-list">'+quiz[1].map((option,index)=>'<button class="utility" data-diag-answer="'+index+'">'+option.label+'</button>').join("")+'</div>':
            '<div class="studio-current"><strong>'+(stage==="review"?(first?.correct?"第一題答對":"第一題需要補強"):(last?.correct?"已通過第二題":"第二題仍需複習"))+'</strong><p>'+escape((last??first)?.feedback??"請重新開始。")+'</p>'+
            (stage==="review"&&!first?.correct?'<p><strong>這題要抓住的觀念</strong> '+rounds[0][1].find(option=>option.correct).feedback+'</p>':"")+'</div>'+ref+
            '<div class="studio-actions">'+(stage==="review"?'<button class="btn" data-diag-recheck>我複習完了，換一題</button>':'<button class="btn" data-diag-recheck>再試第二題</button><button class="utility" data-diag-reset>重新做兩題</button>')+'</div>')+
          '<p role="status" data-diag-status>'+escape(message)+'</p><div data-diag-original-practice></div>';
        paintRelated();
      }
      body.addEventListener("click",event=>{
        const button=event.target.closest("button");if(!button)return;
        if(button.dataset.diagAnswer!==undefined){
          const n=Number(button.dataset.diagAnswer), i=stage==="first"?0:1, answers=i?[record.answers[0],String(n)]:[String(n)];
          const checks=i&&record.checks.includes(0)?[0]:[];
          if(rounds[i][1][n].correct)checks.push(i);
          if(StudyWorkspace.saveAttempt(key(id),answers,checks))message="";
          else message="無法寫入本機儲存。本次結果仍可查看。";
          record={answers,checks};stage=i?"result":"review";
        }else if(button.hasAttribute("data-diag-recheck"))stage="second";
        else if(button.hasAttribute("data-diag-reset"))stage="first";
        paint();
        index();
        body.querySelector("h2").focus({preventScroll:true});
      });
      paint();
    }
    function paintRelated(){
      const target=body.querySelector("[data-diag-original-practice]");
      if(!target)return;
      const entries=wrongByTopic.get(selected[0]);
      target.innerHTML=entries?.length?'<details><summary>相關的選擇練習錯題（'+entries.length+'）</summary><ul>'+
        entries.map(question=>'<li><a href="'+StudySite.courseLink(studyCatalog[selected[2]].id,"practice",question.unit,question.id)+'">p.'+question.page+' · '+escape(question.prompt)+'</a></li>').join("")+'</ul></details>':"";
    }
    filter.onchange=()=>{index();if(!selected)landing();};
    index();
    const attempted=studyCatalog.filter(ch=>!ch.pending&&Object.keys(StudySite.getProgress(ch.id).practice).length);
    Promise.allSettled(attempted.map(async ch=>{
      const questions=await StudySite.loadCourseQuestions(ch);
      const { practice }=StudySite.getProgress(ch.id);
      const wrong=questions.filter(question=>question.options[practice[question.id]]?.correct===false);
      for(const topic of topics.filter(item=>item[2]===ch.chapter)){
        const matching=wrong.filter(question=>isRelated(question,topic));
        if(matching.length)wrongByTopic.set(topic[0],matching);
      }
    })).then(()=>{if(root.isConnected){index();if(selected)paintRelated();else landing();}});
  }
  return { render };
})();
