"use strict";

const examConcepts = [
  ["crypto-certificate","公鑰加密與數位憑證 · Public-Key Encryption & Certificates",["2026-quiz4/1"]],
  ["security-privacy","資訊安全與隱私 · Security & Privacy",["2026-quiz4/2"]],
  ["complexity","時間與空間複雜度 · Time & Space Complexity",["2026-quiz4/3"]],
  ["membership","搜尋與排序的成本 · Membership Queries",["2026-quiz4/4"]],
  ["xor-single","XOR 與只出現一次的數 · XOR",["2026-quiz4/6"]],
  ["paradigms","程式設計典範 · Programming Paradigms",["2026-quiz4/7"]],
  ["interpret-compile","編譯與直譯 · Compilation & Interpretation",["2026-quiz4/8"]],
  ["parameters","形參與引數 · Parameters & Arguments",["2026-quiz4/9"]],
  ["branch","結構化分支 · If–Else",["2026-quiz4/10"]],
  ["kadane","最大子陣列 · Maximum Subarray",["2026-quiz4/11"]],
  ["stored-program","儲存程式 · Stored-program Concept",["2026-quiz1/1","2022-quiz1/5"]],
  ["algorithm-cost","演算法成本 · Algorithm Complexity",["2025-quiz3/1","2025-final/4"]],
  ["boolean","真值表與卡諾圖 · Boolean Logic & K-map",["2026-quiz1/2","2022-quiz1/1"]],
  ["memory-types","記憶體類型 · RAM, ROM, EEPROM & Flash",["2026-quiz1/3","2025-midterm/1","2022-quiz1/3","2022-quiz1/4"]],
  ["flip-flops","正反器與容量 · Flip-flops",["2022-quiz1/2"]],
  ["signed-bits","有號整數與二補數 · Two’s Complement",["2026-midterm/1","2026-quiz1/4","2022-quiz1/6"]],
  ["floating-point","浮點數與精度 · Floating Point",["2026-quiz1/5","2025-midterm/2","2022-quiz1/7","2022-quiz1/8"]],
  ["image","點陣圖與向量圖 · Image Representation",["2025-midterm/3","2022-quiz1/9","2018-quiz2/13"]],
  ["disk","磁碟容量與速率 · Disk Capacity",["2022-quiz1/9"]],
  ["huffman","霍夫曼編碼 · Huffman Coding",["2026-midterm/2","2026-quiz1/6","2025-midterm/4"]],
  ["rle","游程編碼 · Run-length Encoding",["2022-quiz1/11"]],
  ["parity","同位檢查與 RAID 5 · Parity & RAID 5",["2026-quiz1/10","2025-midterm/5","2022-quiz1/10"]],
  ["instruction-set","指令集與指令分類 · ISA, CISC & RISC",["2026-midterm/3","2026-midterm/4","2026-quiz1/7","2026-quiz1/8"]],
  ["cpu-cycle","CPU 與指令週期 · PC, IR & Fetch",["2026-quiz1/9","2025-midterm/6","2026-quiz2/1","2025-midterm/9"]],
  ["endian","大端序與小端序 · Endianness",["2025-midterm/9","2018-quiz2/4"]],
  ["machine-code","機器碼追蹤 · Brookshear Machine",["2026-quiz2/1","2025-midterm/9"]],
  ["pipeline","指令管線與資料危害 · Pipelining",["2026-quiz2/2","2025-midterm/8","2018-quiz2/3"]],
  ["dma","直接記憶體存取 · DMA & MMIO",["2026-quiz2/4","2025-quiz2/4","2018-quiz2/2"]],
  ["device-transfer","裝置通訊 · Parallel, Serial & Handshaking",["2026-quiz2/5","2026-quiz2/6","2025-midterm/7","2018-quiz2/12","2018-quiz2/13"]],
  ["graphics-memory","顯示晶片與記憶體通道 · Graphics & DDR",["2025-midterm/13"]],
  ["throughput","頻寬、傳輸時間與瓶頸 · Throughput",["2026-quiz2/3","2025-quiz2/5","2018-quiz2/11","2018-quiz2/13"]],
  ["os","作業系統與核心 · OS Functions & Kernel",["2026-midterm/5","2026-midterm/7","2026-quiz2/7","2026-quiz2/9","2025-midterm/10","2018-quiz2/5"]],
  ["boot","開機載入 · Boot Loader",["2025-quiz2/2"]],
  ["scheduling","排程與搶先 · Scheduling & Preemption",["2026-midterm/7","2026-quiz2/9","2025-quiz2/3","2025-midterm/12","2018-quiz2/1","2018-quiz2/10"]],
  ["context-switch","時間片與程序切換 · Time Slice & Context Switching",["2026-midterm/6","2026-quiz2/8","2025-quiz2/3","2018-quiz2/7"]],
  ["multitasking","多工、分時與多道程式 · Multitasking & Time-sharing",["2026-midterm/7","2026-quiz2/9","2025-final/1","2025-quiz2/7","2025-midterm/11","2018-quiz2/7"]],
  ["parallelism","平行、並行與負載平衡 · Parallelism & Concurrency",["2026-midterm/9","2018-quiz2/6","2018-quiz2/7"]],
  ["virtual-memory","虛擬記憶體 · Virtual Memory",["2025-final/2","2025-quiz2/1","2018-quiz2/8"]],
  ["deadlock","死結與飢餓 · Deadlock & Starvation",["2026-midterm/8","2025-quiz2/6","2018-quiz2/9"]],
  ["media-access","媒體存取與隱藏終端 · CSMA & Hidden Terminal",["2026-quiz3/2","2025-final/3","2025-quiz2/8","networks-homework/1"]],
  ["network-devices","網路設備與 DHCP · Network Devices & DHCP",["2026-quiz3/1","2025-quiz2/9","networks-homework/2"]],
  ["ip-address","IP 位址空間 · IPv4 & IPv6",["2026-quiz3/4","2025-quiz2/10"]],
  ["network-models","服務角色與檔案發送 · Client–server & P2P",["2026-quiz3/7","2025-quiz2/11","networks-homework/3"]],
  ["network-switching","電路與封包交換 · Circuit & Packet Switching",["networks-homework/4"]],
  ["dns","名稱解析 · DNS",["networks-homework/5"]],
  ["tcp-ip","TCP/IP 四層 · TCP/IP Layers",["2026-quiz3/8","networks-homework/8"]],
  ["service-protocols","網路服務協定 · Network Service Protocols",["2026-quiz3/3"]],
  ["internet-web","網際網路與全球資訊網 · Internet & Web",["2026-quiz3/5"]],
  ["web-execution","網頁程式執行位置 · Client Side & Server Side",["2026-quiz3/6"]],
  ["transport-protocols","傳輸層協定 · TCP & UDP",["2026-quiz3/9"]],
  ["availability","拒絕服務與可用性 · DoS & DDoS",["2026-quiz3/10"]],
  ["cabling","RJ45 接線 · T568B",["2026-quiz3/11"]],
  ["cloud","雲端與分散式系統 · Cloud & Distributed Systems",["2025-quiz2/12","2018-quiz2/6"]],
  ["binary-search","二分搜尋 · Binary Search",["2025-quiz3/2"]],
  ["josephus","約瑟夫問題 · Josephus",["2025-quiz3/3"]],
  ["mst","最小生成樹 · Minimum Spanning Tree",["2026-quiz4/5","2025-final/10","2025-quiz3/4"]],
  ["loops","迴圈結構 · While & Do–while",["2025-quiz3/5"]],
  ["compiler","編譯與文法 · Compiler & CFG",["2025-final/5","2025-quiz3/6","2025-quiz3/7","2025-quiz3/9"]],
  ["html","網頁標記 · HTML",["2025-quiz3/10","networks-homework/6"]],
  ["xml","結構化資料標記 · XML",["networks-homework/7"]],
  ["arrays","二維陣列 · Row-major Layout",["2025-final/6","2025-quiz3/8"]],
  ["cap","分散式資料庫與 CAP 定理 · CAP Theorem",["2025-final/8"]],
  ["tables","關聯選取 · Relational Selection (SELECT)",["2025-final/7"]],
  ["hashing","雜湊索引與碰撞 · Hashing",["2025-final/9"]],
  ["tree","二元搜尋樹與走訪 · BST Traversal",["2025-final/11"]]
];

// Only grouped when the question asks for nearly the same work. Similar concepts still appear together above.
const examRepetitions = [
  ["2026-quiz1/1","2022-quiz1/5"],
  ["2026-midterm/1","2026-quiz1/4"],
  ["2026-midterm/2","2026-quiz1/6"],
  ["2026-midterm/3","2026-quiz1/7"],
  ["2026-midterm/4","2026-quiz1/8"],
  ["2026-midterm/5","2026-quiz2/7"],
  ["2026-midterm/6","2026-quiz2/8"],
  ["2026-midterm/7","2026-quiz2/9"],
  ["2025-final/1","2025-quiz2/7"],
  ["2025-final/2","2025-quiz2/1"],
  ["2025-final/3","2025-quiz2/8"],
  ["2025-final/4","2025-quiz3/1"],
  ["2025-final/5","2025-quiz3/6"],
  ["2025-final/6","2025-quiz3/8"],
  ["2025-quiz2/4","2018-quiz2/2"]
];

const examPartSteps = {
  "2026-quiz4/3": { a: [0], b: [1] },
  "2026-quiz4/4": { a: [0,3], b: [1,2,3] },
  "2026-midterm/6": { a: [0], b: [1,2] },
  "2026-quiz2/8": { a: [0], b: [1,2] },
  "2026-midterm/7": { a: [0], b: [1], c: [2], d: [3] },
  "2026-quiz2/9": { a: [0], b: [1], c: [2], d: [3] },
  "2025-final/3": { a: [0], b: [1,2] },
  "2025-quiz2/8": { a: [0], b: [1,2] },
  "2025-quiz2/9": { a: [0], b: [1], c: [2], d: [3], e: [4] },
  "2025-midterm/9": { a: [0,1], b: [0,1,2,3] },
  "2026-midterm/2": { a: [0,1,2], b: [3] },
  "2026-quiz1/2": { a: [0], b: [1,2] },
  "2026-quiz1/6": { a: [0,1,2], b: [3] },
  "2026-quiz2/1": { a: [0,1], b: [1,2,3] },
  "2026-quiz2/2": { a: [0], b: [1,2] },
  "2025-final/7": { a: [0,2], b: [1,2] },
  "2025-final/11": { a: [0], b: [1], c: [2], d: [3], e: [4] },
  "2025-midterm/1": { a: [0], b: [1], c: [2] },
  "2025-midterm/4": { a: [0,1], b: [2,3] },
  "2025-midterm/13": { a: [0], b: [1,2] },
  "2022-quiz1/1": { a: [0], b: [1,2] },
  "2022-quiz1/6": { a: [0,1,2], b: [0] },
  "2022-quiz1/9": { a: [0], b: [1], c: [2] },
  "2022-quiz1/10": { a: [0], b: [1] },
  "2018-quiz2/3": { a: [0], b: [1], c: [2], d: [3] },
  "2018-quiz2/4": { a: [0,1], b: [0,2] }
};

// Tables needed when a single part is opened from a lesson or the redo list.
// Keep multi-part comparison tables on the full solution to avoid revealing other answers.
const examPartTables = {
  "2026-quiz1/2": { a: [0] },
  "2026-quiz2/1": { a: [0], b: [1] },
  "2026-quiz2/2": { b: [0] },
  "2025-final/7": { a: [0], b: [1] },
  "2025-midterm/9": { a: [0], b: [0] },
  "2022-quiz1/1": { a: [0] },
  "2022-quiz1/10": { a: [0], b: [0] }
};

const examAnswerComparisons = {
  huffman: {
    takeaway: "樹和碼表畫完後，先確認最後一小題要的是長度，還是完整的位元串。",
    rows: [
      {
        refs: ["2026-midterm/2/b", "2026-quiz1/6/b"],
        task: "求編碼長度",
        deliver: "列出每個符號的「頻率 × 碼長」並加總，答案標 bits。也可加總每輪合併權重。題目只問資料本體所用的位元數。"
      },
      {
        refs: ["2025-midterm/4/b"],
        task: "寫完整編碼",
        deliver: "沿用第 (a) 小題的樹和碼表，依原字串順序逐字替換，再把所有碼字串接。可先用空格分組自查。"
      }
    ]
  },
  "floating-point": {
    takeaway: "三份考卷都用 Excess-3。先寫清楚尾數格式與精度規則，再判斷題目要的是回讀值還是運算後的值。",
    rows: [
      {
        refs: ["2026-quiz1/5"],
        task: "編碼 0.3，再讀回十進位",
        deliver: "寫出正規化、S／E／M 三欄和讀回的十進位值。編碼和解碼全程用同一套尾數與捨入規則。"
      },
      {
        refs: ["2025-midterm/2"],
        task: "兩個 float8 值相減",
        deliver: "分別寫出 √2 和 √3 存進 float8 後的值。用這兩個值相減，再寫回 float8，最後交 c 的值。"
      },
      {
        refs: ["2022-quiz1/7"],
        task: "先存 0.2，再把它加倍",
        deliver: "先算變數 a 實際存下的值，再用 a＋a 算 b 並寫回，最後依程式的 printf 格式列出輸出。"
      }
    ]
  },
  "context-switch": {
    takeaway: "先辨認題目是問輪替機制、負責的元件，還是要算切換時間占比。",
    rows: [
      {
        refs: ["2026-midterm/6/b", "2026-quiz2/8/b"],
        task: "比較時間片長短並算開銷",
        deliver: "(a) 寫短時間片和長時間片各自的取捨。(b) 保存與恢復各 10 ms，先加成一次切換的 20 ms。依兩種時間片各寫一個分母與百分比。"
      },
      {
        refs: ["2025-quiz2/3"],
        task: "區分 Scheduler 和 Dispatcher",
        deliver: "分開寫誰從就緒佇列選下個程序，誰保存、恢復狀態並移交 CPU。"
      },
      {
        refs: ["2018-quiz2/7"],
        task: "說明單核心怎麼輪替執行",
        deliver: "用一組 A、B 程序描述觸發切換、保存 A、恢復 B，再回到 A 的過程。交代兩者如何在同一段時間各有進展。"
      }
    ]
  }
};
