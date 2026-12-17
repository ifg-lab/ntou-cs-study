"use strict";

const abstractionEdition = "abstraction-78";

// Stable page mapping for Chapter 7 records kept by the earlier 55-page edition.
function abstractionPageFromLegacy(page) {
  if (page >= 1 && page <= 10) return page;
  if (page === 11) return 12;
  if (page >= 12 && page <= 44) return page + 2;
  if (page >= 45 && page <= 47) return page + 34;
  if (page >= 48 && page <= 54) return page + 24;
  if (page === 55) return 82;
  return page;
}

function originalSlidePath(chapterId, page) {
  const version = chapterId === "lecture-08" ? "?v=" + abstractionEdition : "";
  return `assets/${chapterId}/slides/slide-${page}.jpg${version}`;
}

const studyCatalog = [
  {"id":"lecture-01","number":"01","title":"概論","english":"Introduction","pages":99,"questions":33,"activities":4,"study":true,"reading":true,"translations":"intro-direct-translation","examPoints":100,"bonusPoints":10},
  {"id":"lecture-02","number":"02","title":"資料儲存","english":"Data storage","pages":101,"questions":54,"activities":8,"study":true,"reading":true,"translations":"storage-direct-translation","examPoints":100,"bonusPoints":10},
  {"id":"lecture-03","number":"03","title":"資料操作","english":"Data manipulation","pages":63,"questions":36,"activities":6,"study":true,"reading":true,"translations":"manipulation-direct-translation","examPoints":100,"bonusPoints":10},
  {"id":"lecture-04","number":"04","title":"作業系統","english":"Operating systems","pages":89,"questions":38,"activities":5,"study":true,"reading":true,"translations":"os-direct-translation","examPoints":100,"bonusPoints":10},
  {
    id: "lecture-05",
    number: "05",
    title: "網路與網際網路",
    english: "Computer networks",
    pages: 119,
    questions: 161,
    activities: 72,
    study: true,
    reading: true,
    translations: "network-source-layout",
    examPoints: 100,
    bonusPoints: 10
  },
  {"id":"lecture-06","number":"06","title":"演算法","english":"Algorithms","pages":91,"questions":48,"activities":23,"study":true,"reading":true,"translations":"algorithm-direct-translation","examPoints":0,"bonusPoints":0},
  {"id":"lecture-07","number":"07","title":"程式語言","english":"Programming Languages","pages":97,"questions":43,"activities":19,"translations":"programming-languages","examPoints":0,"bonusPoints":0},
  {"id":"lecture-08","number":"08","title":"資料抽象","english":"Data Abstraction","pages":82,"sourcePages":78,"questions":47,"activities":11,"study":true,"inlineStudy":true,"translations":"abstraction-78","examPoints":0,"bonusPoints":0},
  {"id":"lecture-09","number":"09","title":"資料庫系統","english":"Database Systems","pages":49,"lastPage":53,"sourcePages":54,"omittedPages":[17,18,23,29,54],"questions":36,"activities":9,"study":true,"inlineStudy":true,"translations":"database-reading","examPoints":0,"bonusPoints":0}
].map(entry => {
  const chapter = Number(entry.number) - 1;
  return { ...entry, chapter, slug: `chapter-${String(chapter).padStart(2, "0")}`, label: `Chapter ${chapter}` };
});
