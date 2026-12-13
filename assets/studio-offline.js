"use strict";

const StudyOffline = (() => {
  const format = bytes => new Intl.NumberFormat("zh-TW", { maximumFractionDigits:1, minimumFractionDigits:0 }).format(bytes / (1024*1024)) + " MB";
  const support = () => "serviceWorker" in navigator && "caches" in window;
  let worker;
  async function activeWorker(registration){
    const updating=registration.installing??registration.waiting;
    if(updating && updating.state!=="activated" && updating.state!=="redundant"){
      await new Promise(resolve=>{
        let timeout;
        function finish(){
          clearTimeout(timeout);
          updating.removeEventListener("statechange",changed);
          resolve();
        }
        function changed(){if(["activated","redundant"].includes(updating.state))finish();}
        updating.addEventListener("statechange",changed);
        timeout=setTimeout(finish,6000);
        changed();
      });
    }
    return registration.active??(await navigator.serviceWorker.ready).active;
  }
  async function start(){
    if(!support())throw Error("此瀏覽器或目前瀏覽模式無法下載離線教材。");
    if(!worker)worker=navigator.serviceWorker.register("study-offline-worker.js").then(activeWorker).catch(error=>{
      worker=undefined;throw error;
    });
    return worker;
  }

  async function talk(type,id,progress){
    const target=await start();
    return new Promise((resolve,reject)=>{
      const channel=new MessageChannel();
      let expires;
      const extend=()=>{
        clearTimeout(expires);
        expires=setTimeout(()=>{
          channel.port1.close();
          reject(Error("暫時無法收到下載進度。可以稍後回來查看。"));
        },60000);
      };
      extend();
      channel.port1.onmessage=({data})=>{
        if(data.progress){extend();progress?.(data);return;}
        channel.port1.close();clearTimeout(expires);
        if(data.ok)resolve(data.chapters);
        else reject(Error(data.error));
      };
      target.postMessage({type,id},[channel.port2]);
    });
  }

  function render(root, mode, escape){
    let downloaded={}, manifest, busy, activeOperation, started=false;
    root.innerHTML='<p class="studio-task">先下載一章，通勤時也能看投影片、中英對照、詳解和做選擇練習。筆記及進度跟原本一樣保存在本機。</p>'+
      '<div class="studio-card studio-offline-status"><h2>此裝置的下載</h2><p data-offline-status role="status">正在讀取下載資料…</p><p data-offline-size></p><p>AI 助教和全站公告需要連線。瀏覽器清除網站資料時，會一併清除離線教材和本機紀錄。</p></div><div class="studio-paper-list" data-offline-list></div>';
    const display=root.querySelector("[data-offline-status]"), list=root.querySelector("[data-offline-list]");
    const available=studyCatalog.filter(ch=>!ch.pending);
    const checkNetwork=()=>{ if(root.isConnected)paint(); };
    function paint(){
      const total=Object.values(downloaded).reduce((sum,entry)=>sum+entry.bytes,0);
      const count=Object.keys(downloaded).filter(id=>id!=="shell").length;
      root.querySelector("[data-offline-size]").textContent=count?"已下載 "+count+" 章 · 約 "+format(total):"尚未下載任何章節。";
      list.innerHTML=available.map(ch=>{
        const has=downloaded[ch.id], part=manifest?.chapters?.[ch.id], updating=has&&part&&(has.version!==part.version||downloaded.shell?.version!==manifest.shell.version);
        const isActive=busy===ch.id;
        const estimate=part?format(part.bytes+(downloaded.shell?0:manifest.shell.bytes)):"";
        return '<article class="studio-card" '+(mode===ch.id?'data-selected':'')+'><p class="studio-kicker">'+ch.label+'</p><h2>'+escape(ch.title)+'</h2>'+
          '<p>'+ch.pages+' 頁'+(has?' · 已下載 '+format(has.bytes):estimate?' · 約 '+estimate:'')+(updating?' · 有新版':'')+'</p>'+
          (isActive&&activeOperation==="download"?'<ol class="offline-download-steps" aria-label="離線下載階段"><li aria-current="step">準備清單</li><li>下載檔案</li><li>確認可離線使用</li></ol><label>下載進度<progress max="100" value="0"></progress></label><p data-download-progress></p>':'')+
          '<div class="studio-actions">'+(has?'<a class="utility" href="#'+ch.slug+'/learn">開啟教材</a>':'')+
          (isActive?'<button class="utility" data-offline-cancel>取消</button>':(has&&!updating?'':'<button class="btn" data-offline-download="'+ch.id+'" '+(!support()||!started||!manifest||busy||!navigator.onLine?'disabled':'')+'>'+(updating?"更新教材":"下載章節")+'</button>')+
          (has?'<button class="utility" data-offline-remove="'+ch.id+'" '+(busy?'disabled':'')+'>移除下載</button>':''))+'</div></article>';
      }).join("");
    }
    function progress(data){
      const bar=list.querySelector("progress"),detail=list.querySelector("[data-download-progress]");
      if(!bar)return;
      bar.value=data.total?Math.round(data.done/data.total*100):0;
      detail.textContent=bar.value+"% · 這次下載 "+format(data.transferred);
      const current = bar.value === 100 ? 2 : 1;
      list.querySelectorAll(".offline-download-steps li").forEach((item, index) => {
        item.toggleAttribute("data-completed", index < current);
        if (index === current) item.setAttribute("aria-current", "step");
        else item.removeAttribute("aria-current");
      });
    }
    list.addEventListener("click",async event=>{
      const button=event.target.closest("button");if(!button)return;
      if(button.hasAttribute("data-offline-cancel")){
        button.disabled=true;
        try{await talk("cancel",busy);}catch(error){display.textContent=error.message;}
        return;
      }
      const id=button.dataset.offlineDownload??button.dataset.offlineRemove;if(!id||busy)return;
      const removing=button.dataset.offlineRemove!==undefined;
      if(removing&&button.dataset.confirmation!=="true"){button.dataset.confirmation="true";button.textContent="確認移除";return;}
      activeOperation = removing ? "remove" : "download";
      busy=id;paint();
      display.textContent=removing?"正在移除教材…":"正在下載教材…";
      try {
        downloaded=await talk(removing?"remove":"download",id,progress);
        display.textContent=removing?"教材已移除。你的筆記與進度仍可在網站使用。":"下載完成。可以離線開啟教材。";
      } catch(error){display.textContent=error.message;}
      finally{busy=null;paint();}
    });
    function manifestData(){
      return fetch("assets/offline-manifest.json", {cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json();}).catch(()=>null);
    }
    window.addEventListener("online",checkNetwork);window.addEventListener("offline",checkNetwork);
    Promise.all([talk("status"), manifestData()]).then(([data, available])=>{
      if(!root.isConnected)return;
      downloaded=data;manifest=available;started=true;
      display.textContent=manifest?"":navigator.onLine?"暫時無法讀取新版下載清單。":"目前離線，可以開啟已下載章節。";
      paint();
    }).catch(()=>{
      if(root.isConnected){display.textContent="目前的瀏覽環境無法開啟離線儲存。可在一般瀏覽視窗重試。";paint();}
    });
    paint();
    return ()=>{window.removeEventListener("online",checkNetwork);window.removeEventListener("offline",checkNetwork);};
  }

  return { render };
})();
