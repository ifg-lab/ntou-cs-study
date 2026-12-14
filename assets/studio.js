"use strict";

const StudyStudio = (() => {
  const links = {
    network: { label: "網路模擬工作台", chapter: "Chapter 4 · 網路與網際網路", description: "接上網路線、修好設定，跟著封包從區域網路一路走到網站。", icon: '<circle cx="12" cy="12" r="2"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="12" cy="21" r="2"/><path d="m6 7 4.5 3.5m3 0L18 7m-6 7v5"/>' },
    cpp: { label: "C++ 同步除錯台", chapter: "Chapter 5 · 演算法", description: "用同一份迷宮比較 BFS 和 DFS，逐步觀察程式、佇列與堆疊。", icon: '<path d="m9 7-5 5 5 5m6-10 5 5-5 5m-2-13-2 16"/>' },
    trace: { label: "演算法同步圖解", chapter: "Chapter 5、7 · 演算法與資料抽象", description: "一步一步看二元搜尋、堆積與鏈結串列如何改變，對照執行中的 C++。", icon: '<path d="M12 4v5m-6 4v5m12-5v5m-6-9-6 4m6-4 6 4"/><circle cx="12" cy="4" r="2"/><circle cx="6" cy="20" r="2"/><circle cx="18" cy="20" r="2"/>' },
    diagnosis: { label: "考前診斷", chapter: "Chapter 0–8 · 概念檢核", description: "找出卡住的觀念，回講義或操作實驗，再用另一題確認。", icon: '<path d="M3 16h4l3-8 3 11 3-7h5M3 4h18M3 22h18"/>' },
    exam: { label: "整卷作答與訂正", chapter: "歷屆小考、期中考和期末考", description: "照著原卷作答、在圖形題畫草稿，交卷後看參考答案與給分重點。", icon: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h5m-4 4 2 2 4-4"/>' },
    notes: { label: "我的筆記", chapter: "逐頁教學 · 本機儲存", description: "集中翻閱文字便條、截取的投影片和手寫，從筆記跳回原頁。", icon: '<path d="M4 5h6c2 0 2 2 2 2s0-2 2-2h6v14h-6c-2 0-2 1-2 1s0-1-2-1H4Zm8 2v13m3-10h3m-11 0h3"/>' },
    booklet: { label: "可分享的複習題本", chapter: "講義 · 考古題 · 互動實驗", description: "把要複習的內容排成一條路線，做成連結分享給同學。", icon: '<path d="M8 12h8m-4-4v8M6 3h12a2 2 0 0 1 2 2v15l-8-3-8 3V5a2 2 0 0 1 2-2Z"/>' },
    offline: { label: "離線章節", chapter: "Chapter 0–8 · 下載到裝置", description: "把有需要的教材帶在裝置上，連線中斷也能繼續讀。", icon: '<path d="M6 15H4a3 3 0 0 1 0-6 5 5 0 0 1 9-3 4 4 0 0 1 7 2 4 4 0 0 1 0 7h-2m-6-4v10m-4-4 4 4 4-4"/>' }
  };
  const groups = [
    ["互動實驗", ["network", "cpp", "trace"]],
    ["考前練習", ["diagnosis", "exam", "booklet"]],
    ["筆記與離線教材", ["notes", "offline"]]
  ];
  const icon = entry => '<svg aria-hidden="true" viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+entry.icon+'</svg>';
  let teardown;
  function render(container, area, mode, escape) {
    const entry=Object.hasOwn(links,area)?links[area]:null;
    const trace=area==="trace"?StudyTrace.entry(mode):null;
    const heading=trace?.name??entry?.label??"學習工作台";
    const kicker=trace?`${trace.chapter} · p.${trace.page}`:entry?.chapter??"海洋大學計算機概論";
    const description=trace?"每按一步，圖解會和 C++ 同步。":entry?.description??"依照正在讀的章節做實驗、練原題，整理下一次要複習的內容。";
    container.dataset.studioArea=entry?area:"home";
    document.title=heading+"｜海洋大學計算機概論";
    container.innerHTML='<header class="studio-heading"><div><p class="studio-kicker">'+kicker+'</p><h1 tabindex="-1">'+escape(heading)+'</h1>'+
      '<p>'+description+'</p></div>'+(entry?'<a class="studio-back utility" href="#studio">← 全部工具</a>':"")+'</header>';
    if(entry){
      const panel=document.createElement("div");
      panel.className="studio-body";
      container.append(panel);
      const renderer={
        network:()=>StudyNetworkStudio.render(panel,mode,escape),
        cpp:()=>StudyCppStudio.render(panel,mode,escape),
        trace:()=>StudyTrace.render(panel,mode,escape),
        diagnosis:()=>StudyDiagnosis.render(panel,mode,escape),
        exam:()=>StudyExamStudio.index(panel,escape),
        notes:()=>StudyNotebook.render(panel,mode,escape),
        offline:()=>StudyOffline.render(panel,mode,escape),
        booklet:()=>StudyBooklet.render(panel,mode,escape)
      };
      teardown=renderer[area]();
    }else{
      container.insertAdjacentHTML("beforeend",groups.map(([label,ids])=>
        '<section class="studio-group"><h2>'+escape(label)+'</h2><div class="studio-hub">'+ids.map(id=>{
          const item=links[id];
          return '<a class="studio-hub-card" href="#studio/'+id+'"><span class="studio-hub-icon">'+icon(item)+'</span><span><small>'+item.chapter+'</small><strong>'+escape(item.label)+'</strong><span>'+escape(item.description)+'</span></span><span class="studio-arrow" aria-hidden="true">↗</span></a>';
        }).join("")+'</div></section>').join(""));
    }
    return container.querySelector("h1");
  }
  return {
    render,
    leave() { teardown?.(); teardown=undefined; },
    modules: Object.freeze({ network:"studio-network", cpp:"studio-cpp", trace:"studio-trace", diagnosis:"studio-diagnosis", offline:"studio-offline", booklet:"studio-booklet" })
  };
})();
