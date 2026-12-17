"use strict";

const examPaperIdPattern = "(?:\\d{4}-(?:quiz[1-9]|midterm|final)|networks-homework)";
const examSourceLabel = paper => {
  const date = paper.year ? `${paper.year} 年${paper.month ? ` ${paper.month} 月` : ""}` : "年份未標示";
  return `${date} · ${paper.name}`;
};

// Use the Chapter numbers printed on the site. Only the storage/URL adapter is one-based.
// The first location is the canonical home of a saved question. Other locations are taught
// independently. "range" and "parts" gate practice. "also" links related reading only.
const examSyllabus = (() => {
  const questions = new Map();
  const span = value => Array.isArray(value) ? value : [value, value];
  function at(chapter, page, { range = page, parts, reading, also = [], extension } = {}) {
    const ranges = parts
      ? Object.entries(parts).map(([part, pages]) => [...span(pages), part])
      : [span(range)];
    return { lecture: chapter + 1, page, ranges, reading: [...(reading ?? ranges), ...also.map(span)], extension };
  }
  function place(ids, subject, ...locations) {
    for (const ref of ids.split(" ")) {
      if (questions.has(ref)) throw new Error("Duplicate exam mapping " + ref);
      questions.set(ref, { subject, locations });
    }
  }

  place("2026-quiz4/1", "公鑰加密與數位憑證", at(4,116,{range:[116,117]}));
  place("2026-quiz4/2", "資訊安全與隱私", at(4,119));
  place("2026-quiz4/3", "時間與空間複雜度", at(5,54,{range:[54,57],also:[[71,73],78,81]}));
  place("2026-quiz4/4", "多次查詢的搜尋與排序成本", at(5,34,{parts:{a:26,b:[31,39]},also:[[80,81,"b"]]}));
  place("2026-quiz4/6", "XOR 找唯一的數", at(1,6,{extension:"運用 XOR 的互斥或規則，將成對出現的值抵消。"}), at(5,54,{extension:"練習線性掃描與常數額外空間，XOR 可對照 Chapter 1 p.6。"}));
  place("2026-quiz4/7", "命令式與宣告式", at(6,5,{also:[8,97]}), at(8,35,{extension:"以 SQL 查詢當宣告式寫法的例子。"}));
  place("2026-quiz4/8", "編譯、直譯與執行", at(6,35,{range:[30,35],also:[38,47,48]}));
  place("2026-quiz4/9", "形式參數與引數", at(6,22,{range:[22,23],also:[24,25]}));
  place("2026-quiz4/10", "跳躍與 if–else", at(6,15,{range:[15,16]}), at(5,13));
  place("2026-quiz4/11", "最大子陣列 Kadane", at(5,67,{extension:"從迴圈的時間分析延伸到最大連續子陣列，課堂加分題。"}));

  // Chapter 0 · 歷史與基本觀念
  place("2026-quiz1/1 2022-quiz1/5", "儲存程式", at(0,81,{also:[82,83]}), at(2,10));
  place("2026-quiz3/5", "Internet 與全球資訊網", at(4,86,{also:[58]}), at(0,96));

  // Chapter 1 · 資料儲存
  place("2026-quiz1/2 2022-quiz1/1", "真值表與布林化簡", at(1,5,{range:[5,7],also:[8]}));
  place("2022-quiz1/2", "正反器與記憶體容量", at(1,23,{also:[16,33]}));
  place("2025-midterm/1", "DRAM、EEPROM 與快閃記憶體", at(1,31,{parts:{a:31,b:32,c:42}}));
  place("2022-quiz1/3", "揮發性記憶體", at(1,31));
  place("2026-quiz1/3 2022-quiz1/4", "ROM、EPROM 與 EEPROM", at(1,32));
  place("2022-quiz1/9", "磁碟容量、速率與影像儲存", at(1,36,{parts:{a:[36,38],b:[37,38],c:51}}));
  place("2025-midterm/3", "點陣圖與向量圖", at(1,48,{also:[51]}));
  place("2022-quiz1/6", "有號與無號整數", at(1,64,{parts:{a:[63,64],b:[57,58]}}));
  place("2026-midterm/1 2026-quiz1/4", "二補數與有號溢位", at(1,67,{range:[64,67]}));
  place("2026-quiz1/5 2025-midterm/2 2022-quiz1/7", "八位元浮點數", at(1,75,{range:[75,76],also:[74,77,79]}));
  place("2022-quiz1/8", "溢位、下溢與截斷", at(1,77,{also:[67,82]}));
  place("2026-midterm/2 2026-quiz1/6 2025-midterm/4", "Huffman 編碼", at(1,92));
  place("2022-quiz1/11", "游程編碼 RLE", at(1,92));
  place("2022-quiz1/10", "同位檢查", at(1,97,{also:[96]}));
  place("2026-quiz1/10 2025-midterm/5", "RAID 5 資料重建", at(1,101,{range:[100,101]}));

  // Chapter 2 · 資料操作
  place("2025-midterm/6", "CPU 的組成", at(2,4));
  place("2026-midterm/3 2026-quiz1/7", "CISC 與 RISC", at(2,12,{also:[13]}));
  place("2026-midterm/4 2026-quiz1/8", "機器指令分類", at(2,14));
  place("2026-quiz1/9", "PC 與 IR", at(2,24,{also:[27,28]}));
  place("2026-quiz2/1", "機器碼解碼與追蹤", at(2,24,{parts:{a:[19,23],b:[24,28]}}));
  place("2025-midterm/9", "機器碼追蹤與位元組順序", at(2,27,{parts:{a:[23,29],b:[23,34]},reading:[[23,29,"a"],[30,34,"b"]]}));
  place("2018-quiz2/4", "大端序與小端序", at(2,34,{parts:{a:33,b:[31,32]},also:[34]}));
  place("2025-midterm/13", "顯示卡與記憶體通道", at(2,37,{parts:{a:37,b:7},extension:"p.7 說明記憶體控制器的連線，DDR 與通道數的比較見原題詳解。"}));
  place("2026-quiz2/4", "記憶體映射 I/O 與 DMA", at(2,39,{range:[39,42],reading:[[39,40],[42,42]]}));
  place("2018-quiz2/2 2025-quiz2/4", "DMA 資料搬移", at(2,42));
  place("2026-quiz2/6", "裝置交握 Handshaking", at(2,42));
  place("2026-quiz2/5 2025-midterm/7 2018-quiz2/12", "平行與序列傳輸", at(2,43,{also:[44,46]}));
  place("2026-quiz2/3", "傳輸瓶頸與單位換算", at(2,45,{also:[44,52]}));
  place("2025-quiz2/5 2018-quiz2/11", "端到端傳輸時間", at(2,52,{also:[45]}), at(4,44,{extension:"從網路媒介的速率延伸到傳輸時間，單位換算可回 Chapter 2 p.52。"}));
  place("2018-quiz2/13", "未壓縮影像與 USB 頻寬", at(2,52,{also:[44,45]}), at(1,51));
  place("2025-midterm/8 2026-quiz2/2", "管線執行時間", at(2,59,{also:[57]}));
  place("2018-quiz2/3", "管線、資料冒險與超純量", at(2,59,{parts:{a:59,b:[60,61],c:59,d:63}}));

  // Chapter 3 · 作業系統
  place("2026-midterm/5 2026-quiz2/7 2025-midterm/10", "作業系統的功能", at(3,9,{also:[6,[10,14]]}));
  place("2025-final/1 2025-quiz2/7", "多工、多道程式與分時", at(3,18,{also:[[19,21]]}));
  place("2018-quiz2/6", "負載平衡與擴充", at(3,18), at(4,54,{also:[52,53]}));
  place("2025-midterm/11", "多道程式", at(3,19,{also:[18,20]}));
  place("2026-midterm/7 2026-quiz2/9", "多道程式、搶占、核心與分時", at(3,18,{
    parts:{a:19,b:22,c:28,d:18}, also:[[20,20,"a"],[76,76,"c"],[38,38,"d"]]
  }));
  place("2018-quiz2/10 2025-midterm/12", "搶占與非搶占", at(3,22));
  place("2026-midterm/6 2026-quiz2/8", "時間片與程序切換", at(3,23,{
    parts:{a:[22,23],b:23},also:[38]
  }));
  place("2018-quiz2/5", "核心的職責", at(3,28,{also:[76]}));
  place("2018-quiz2/8 2025-quiz2/1 2025-final/2", "虛擬記憶體", at(3,30,{also:[31]}));
  place("2025-quiz2/2", "開機載入器", at(3,34));
  place("2018-quiz2/1", "I/O 密集與 CPU 密集程序", at(3,37,{also:[11,19]}));
  place("2025-quiz2/3", "排程器與派遣器", at(3,37,{also:[23,38]}));
  place("2018-quiz2/7", "單核心的並行執行", at(3,38,{also:[23,40]}));
  place("2026-midterm/9", "並行與平行", at(3,40,{also:[41]}), at(6,91));
  place("2026-midterm/8 2025-quiz2/6 2018-quiz2/9", "死結與飢餓", at(3,43,{also:[42,45,61,64]}));

  // Chapter 4 · 網路
  place("2026-quiz3/7 networks-homework/3 2025-quiz2/11", "Client/Server 與 P2P", at(4,12,{range:[12,13],also:[51]}));
  place("2026-quiz3/2 networks-homework/1", "CSMA/CD 與 CSMA/CA", at(4,29,{also:[30]}));
  place("2025-quiz2/8 2025-final/3", "媒體存取與隱藏終端", at(4,29,{parts:{a:29,b:30}}));
  place("networks-homework/2", "Hub、Switch、Router 與 Repeater", at(4,31,{range:[31,39],reading:[[31,31],[33,35],[38,39]]}));
  place("2025-quiz2/9", "網路設備與 DHCP", at(4,32,{parts:{a:[39,41],b:[36,37],c:32,d:43,e:[69,73]}}));
  place("2026-quiz3/1", "網路拓撲、設備與傳輸媒介", at(4,39,{range:[38,48],reading:[[38,41],[44,48]],also:[19,22]}));
  place("2025-quiz2/12", "雲端服務模型", at(4,55,{range:[55,57],also:[53]}));
  place("networks-homework/4", "電路交換與封包交換", at(4,59));
  place("2026-quiz3/4 2025-quiz2/10", "IPv4 與 IPv6 位址空間", at(4,62,{also:[64]}));
  place("networks-homework/5", "網域名稱系統 DNS", at(4,74,{also:[75,77,80,81,82]}));
  place("2026-quiz3/3", "網路服務協定", at(4,83,{also:[84,113]}));
  place("networks-homework/6", "HTML 標記", at(4,88,{also:[89,90]}));
  place("networks-homework/7", "XML 與資料表示", at(4,93,{also:[94]}));
  place("2026-quiz3/6", "用戶端與伺服器端程式", at(4,97));
  place("2026-quiz3/8 networks-homework/8", "TCP/IP 四層模型", at(4,101,{also:[98,100,[107,110]]}));
  place("2026-quiz3/9", "TCP 與 UDP", at(4,111,{also:[105,110]}));
  place("2026-quiz3/11", "RJ45 與 T568B 線序", at(4,114,{also:[49]}));
  place("2026-quiz3/10", "DoS 與 DDoS", at(4,115));

  // Chapter 5 · 演算法
  place("2025-quiz3/3", "約瑟夫問題 Josephus", at(5,27,{extension:"用初始化、測試與更新追蹤環狀淘汰，原題附 C++ 程式。"}));
  place("2025-quiz3/5", "while 與 do–while", at(5,28,{range:[28,30]}),at(6,17));
  place("2025-quiz3/2", "二元搜尋", at(5,37,{range:[34,40]}));
  place("2026-quiz4/5 2025-final/10 2025-quiz3/4", "最小生成樹", at(5,45,{range:[43,47],also:[41,42]}));
  place("2025-final/4 2025-quiz3/1", "搜尋最大值與效率", at(5,65,{range:[64,69],also:[91]}));

  // Chapter 6 · 程式語言
  place("2025-quiz3/10", "HTML 與程式語言", at(6,7),at(4,88));
  place("2025-quiz3/8 2025-final/6", "二維陣列與列優先排列", at(6,12,{range:[11,12]}),at(7,20,{range:[18,20]}));
  place("2025-quiz3/6 2025-final/5", "編譯器的三個階段", at(6,28,{range:[28,29],also:[50,51,57,82]}));
  place("2025-quiz3/7", "交叉編譯", at(6,32,{also:[31]}));
  place("2025-quiz3/9", "上下文無關文法與語法樹", at(6,64,{range:[62,64],also:[58,59]}));

  // Chapter 7 · 資料抽象
  place("2025-final/11", "二元搜尋樹與走訪", at(7,43,{
    parts:{a:57,b:60,c:[40,43],d:[12,14],e:[45,46]},
    also:[[43,44,"a"],[58,59,"a"],[61,62,"b"],[15,15,"d"],[40,42,"e"]]
  }));

  // Chapter 8 · 資料庫系統
  place("2025-final/8", "分散式資料庫與 CAP 定理", at(8,10,{
    extension:"p.10 介紹分散式資料庫。原題進一步問網路分區時，一致性和可用性如何取捨。"
  }));
  place("2025-final/7", "關聯選取 SELECT", at(8,28,{also:[27]}));
  place("2025-final/9", "雜湊索引與碰撞", at(8,47,{range:[47,50]}));
  return questions;
})();

// Restore the printed wording and subparts once for both the search index and the exam viewer.
function examItemsForPaper(paper) {
  if (paper.items) return paper.items;
  const items = [];
  const original = paper.questions.trim().split("\n");
  const decoded = line => line.replace(/(?<!\\)\\n/g, "\n").replace(/\\\\/g, "\\");
  for (const row of examTranscripts[paper.id].trim().split("\n")) {
    const bar = row.indexOf("|");
    const field = row.slice(0, bar), value = row.slice(bar + 1);
    const current = items.at(-1);
    if (field === "C") current.code = decoded(value);
    else if (field === "D") current.continuation = decoded(value);
    else if (field === "F") current.figure = value;
    else if (field === "A") {
      const part = value.indexOf("|");
      current.parts ??= [];
      current.parts.push([String.fromCharCode(97 + current.parts.length), Number(value.slice(0, part)), value.slice(part + 1)]);
    } else {
      const [title, summary, keywords] = original[items.length].split("|");
      items.push({ number: items.length + 1, title, prompt: decoded(value), points: Number(field),
        keywords: [summary, keywords].filter(Boolean).join(" ") });
    }
  }
  return items;
}

function examCatalogEntries(papers) {
  return papers.flatMap(paper => examItemsForPaper(paper).map(item => {
    const { subject, locations } = examSyllabus.get(paper.id + "/" + item.number);
    const topics = locations.map(({ lecture, page }) => [lecture, page]);
    return { ...item, paper, subject, locations, topics };
  }));
}

function examCountForChapter(lecture) {
  let count = 0;
  for (const { locations } of examSyllabus.values()) {
    if (locations.some(item => item.lecture === lecture)) count++;
  }
  return count;
}

function examReviewHome(id) {
  const [paper, number, part] = id.split("/");
  return examSyllabus.get(paper + "/" + number)?.locations.find(location =>
    !part || location.ranges.some(([, , label]) => !label || label === part));
}

function examReviewPages(id, lecture, fallback) {
  const [paper, number, part] = id.split("/");
  const location = examSyllabus.get(paper + "/" + number)?.locations.find(item => item.lecture === lecture);
  if (!location) return fallback ? [fallback, fallback] : [];
  const range = location.ranges.find(([, , label]) => !label || part === label);
  return range ? range.slice(0, 2) : [location.page, location.page];
}

function indexExamReadingLinks(papers) {
  const byLecture = new Map();
  for (const { paper, number, locations } of examCatalogEntries(papers)) {
    for (const {lecture, reading} of locations) {
      const references = byLecture.get(lecture) ?? [];
      for (const [start, end, part] of reading) references.push({ paper, number, part, start, end });
      byLecture.set(lecture, references);
    }
  }
  for (const references of byLecture.values()) references.sort((a, b) =>
    (a.end - a.start) - (b.end - b.start) || (b.paper.year ?? 0) - (a.paper.year ?? 0) ||
    (b.paper.month ?? 0) - (a.paper.month ?? 0) || a.number - b.number);
  return byLecture;
}
