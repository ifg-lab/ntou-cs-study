"use strict";

const StudyBooklet = (() => {
  const draftKey = "ntou-study-booklet-draft-v1";
  const doneKey = "ntou-study-booklet-checked-v1";
  const rootPath = "#studio/booklet";
  const maximum = 24;
  const typeNames = { p: "講義頁", x: "考古題", a: "互動實驗", s: "工作台" };
  const reference = /^(?:p:lecture-0[1-9]:[1-9]\d{0,2}|x:(?:\d{4}-(?:quiz[1-9]|midterm|final)|networks-homework):[1-9]\d?|a:lecture-0[1-9]:[a-z0-9][a-z0-9-]{0,81}|s:network:(?:gateway|dns|cable|sandbox))$/;
  const preset = ["p:lecture-05:38", "x:2026-quiz3:1", "s:network:gateway", "p:lecture-05:110",
    "a:lecture-05:transport-packet-trace", "x:2026-quiz3:8", "x:2026-quiz3:9"];
  const presetName = "Chapter 4 · 第三次小考回練";
  const normalize = value => Array.isArray(value) ? [...new Set(value.filter(item =>
    typeof item === "string" && reference.test(item)))].slice(0, maximum) : [];
  const encode = values => btoa(normalize(values).join("|")).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  function decode(token) {
    if (!/^[A-Za-z0-9_-]{1,2800}$/.test(token ?? "")) return null;
    try {
      const entries = atob(token.replaceAll("-","+").replaceAll("_","/")).split("|");
      const safe = normalize(entries);
      return safe.length === entries.length && encode(safe) === token ? safe : null;
    } catch { return null; }
  }
  const chapter = id => studyCatalog.find(entry => entry.id === id && !entry.pending);
  const urlFor = list => rootPath + "/read-" + encode(list);
  const modes = [
    ["gateway","排查跨網段不通"], ["dns","排查名稱解析"], ["cable","排查網路線"], ["sandbox","自由操作網路"]
  ];
  const refsForStudio = modes.map(([id,title]) => ({ id:"s:network:"+id, type:"s", chapter:"lecture-05", title, label:"Chapter 4 · 網路模擬", href:"#studio/network/"+id, mins:5 }));
  let paperIndex = [];
  const courseCache = new Map();
  function refsForExams() {
    if (!paperIndex.length) paperIndex = StudyPastExams.bookletIndex().map(item => ({
      ...item, id:"x:"+item.paper+":"+item.number, type:"x", mins:item.points>=20?7:4,
      href:"#past-exams/"+item.paper+"/"+item.number,
      retry:"#past-exams/retry/"+item.paper+"/"+item.number
    }));
    return paperIndex;
  }
  async function refsForCourse(id) {
    if (!courseCache.has(id)) {
      const entry = chapter(id);
      if (!entry) return [];
      const result = StudySite.loadCourseContent(entry,{indexOnly:true}).then(({course,activities}) => [
        ...course.slides.map(slide=>({id:"p:"+id+":"+slide.page,type:"p",chapter:id,title:slide.title,label:entry.label+" · p."+slide.page,
          href:StudySite.courseLink(id,"learn",slide.unit ?? course.units.find(unit => unit.start<=slide.page && unit.end>=slide.page).id,slide.page),mins:2})),
        ...activities.map(activity=>({id:"a:"+id+":"+activity.concept,type:"a",chapter:id,title:activity.title,
          label:entry.label+" · p."+activity.page,href:StudySite.courseLink(id,"learn",course.units.find(unit=>unit.start<=activity.page&&unit.end>=activity.page).id,activity.page,activity.concept),mins:4}))
      ]).catch(error=>{courseCache.delete(id);throw error;});
      courseCache.set(id,result);
    }
    return courseCache.get(id);
  }
  async function resolved(ids) {
    const chapters=[...new Set(ids.filter(id=>id.startsWith("p:")||id.startsWith("a:")).map(id=>id.split(":")[1]))];
    const resources=await Promise.allSettled(chapters.map(refsForCourse));
    const refs=[...refsForExams(),...refsForStudio,...resources.flatMap(result=>result.status==="fulfilled"?result.value:[])];
    const index=new Map(refs.map(item=>[item.id,item]));
    return ids.map(id=>index.get(id)??{id,type:id[0], title:"目前無法載入這個項目",label:"可連線後重新整理",mins:0});
  }
  const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
  const keep=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
  const typeBadge=item=>'<span class="booklet-kind" data-kind="'+item.type+'">'+typeNames[item.type]+'</span>';

  function renderReader(root, list, title, escape){
    const token=encode(list);
    const all=load(doneKey,{});
    const prior=Array.isArray(all?.[token])?all[token]:[];
    const checked=new Set(prior.filter(id=>list.includes(id)));
    root.innerHTML='<section class="studio-card booklet-summary"><div><p class="studio-kicker">'+(title===presetName?"網站示範題本":"共享題本")+'</p><h2>'+escape(title)+'</h2><p data-booklet-progress role="status"></p></div><div class="studio-actions">'+
      '<button class="btn" type="button" data-booklet-copy>複製題本連結</button><button class="utility" type="button" data-booklet-edit>複製到我的題本</button></div>'+
      '<progress aria-label="這份題本的完成進度" value="0" max="'+list.length+'"></progress><p data-booklet-status role="status"></p></section><ol class="booklet-route" data-booklet-route><li>正在讀取題本內容…</li></ol>';
    const status=root.querySelector("[data-booklet-status]"), route=root.querySelector("[data-booklet-route]");
    let rows=[];
    function update(){
      const time=rows.reduce((sum,row)=>sum+row.mins,0);
      root.querySelector("[data-booklet-progress]").textContent=checked.size+"／"+list.length+" 項已完成"+(time?" · 約 "+time+" 分鐘":"");
      root.querySelector("progress").value=checked.size;
    }
    const share=root.querySelector("[data-booklet-copy]");
    share.onclick=()=>copyLink(title===presetName ? rootPath+"/ch4-quiz3" : urlFor(list),status,share);
    root.querySelector("[data-booklet-edit]").onclick=()=>{
      const draft=normalize(load(draftKey,[]));
      if(draft.length&&draft.join("|")!==list.join("|")) {
        const button=root.querySelector("[data-booklet-edit]");
        if(button.dataset.confirm!=="true"){
          button.dataset.confirm="true";button.textContent="確認以此題本取代草稿";return;
        }
      }
      if(keep(draftKey,list))location.hash=rootPath;
      else status.textContent="本機空間不足，無法將題本複製到草稿。";
    };
    route.onchange=event=>{
      const checkbox=event.target.closest("[data-booklet-check]");
      if(!checkbox)return;
      const id=checkbox.dataset.bookletCheck;
      if(checkbox.checked)checked.add(id);else checked.delete(id);
      const entries=Object.entries(load(doneKey,{})).filter(([key])=>key!==token).slice(0,29);
      if(!keep(doneKey,{[token]:[...checked],...Object.fromEntries(entries)})) status.textContent="本次勾選可能無法保留到下一次。";
      update();
    };
    resolved(list).then(result=>{
      if(!root.isConnected)return;
      rows=result;
      route.innerHTML=rows.map((row,index)=>'<li class="booklet-item"><span class="booklet-order">'+(index+1)+'</span><div class="booklet-entry-content"><p>'+typeBadge(row)+' <small>'+escape(row.label)+'</small></p><h3>'+escape(row.title)+'</h3>'+
        (row.href?'<a class="utility" target="_blank" rel="noopener" href="'+row.href+'">開啟'+typeNames[row.type]+' ↗</a>':'')+
        (row.retry?'<a class="utility" target="_blank" rel="noopener" href="'+row.retry+'">試寫並自評 ↗</a>':'')+
        '</div><label class="booklet-check"><input type="checkbox" data-booklet-check="'+row.id+'" '+(checked.has(row.id)?"checked":"")+'> 完成</label></li>').join("");
      update();
    });
    update();
  }

  async function copyLink(route,status,control){
    const link = new URL(route, location.href);
    link.search="";
    try{
      await navigator.clipboard.writeText(link.href);status.textContent="已複製連結。";
      if (control) StudyInterface.copyConfirmed(control);
    }catch{
      const input=document.createElement("input");
      input.className="field";
      input.value=link.href;input.readOnly=true;
      input.setAttribute("aria-label","複習題本連結");
      status.replaceChildren(input);input.focus();input.select();
    }
  }

  function editor(root, escape, toAdd) {
    const courses=studyCatalog.filter(entry=>!entry.pending);
    let list=normalize(load(draftKey,[]));
    const suggested=chapter(toAdd?.startsWith("x:")?refsForExams().find(item=>item.id===toAdd)?.chapters.find(chapter):toAdd?.split(":")[1]);
    let chosenChapter=suggested?.id??"lecture-05";
    let activeType=toAdd?.[0]??"p", query="", shelf=[], slots=[], revision=0;
    root.innerHTML='<details class="studio-card booklet-example" open><summary>示範題本 · '+escape(presetName)+'</summary><p>從交換器和預設閘道一路複習到 TCP/IP 四層，穿插 2026 年原題與互動實驗。</p><a class="btn secondary" href="'+rootPath+'/ch4-quiz3">開啟示範題本 →</a></details>'+
      '<div class="booklet-editor"><section class="studio-card booklet-shelf"><h2>選擇要放入的內容</h2><div class="booklet-filters"><label>章別<select class="field" data-booklet-chapter>'+courses.map(entry=>'<option value="'+entry.id+'">'+entry.label+' · '+escape(entry.title)+'</option>').join("")+'</select></label>'+
      '<label>搜尋<input class="field" type="search" data-booklet-query placeholder="如 p.38、TCP、2026" maxlength="100"></label></div>'+
      '<div class="studio-choices" aria-label="內容類型">'+Object.entries(typeNames).map(([key,name])=>'<button class="utility" type="button" data-booklet-type="'+key+'">'+name+'</button>').join("")+
      '</div><ul class="booklet-shelf-list" data-booklet-shelf aria-label="可加入內容"></ul></section>'+
      '<section class="studio-card booklet-draft"><h2>我的複習題本</h2><p data-booklet-count></p><ol class="booklet-route" data-booklet-draft></ol>'+
      '<div class="studio-actions"><button class="btn" data-booklet-preview>預覽並分享</button></div><p data-booklet-status role="status"></p></section></div>';
    const select=root.querySelector("[data-booklet-chapter]");
    select.value=chosenChapter;
    const status=root.querySelector("[data-booklet-status]");
    const listRoot=root.querySelector("[data-booklet-draft]");
    const shelfRoot=root.querySelector("[data-booklet-shelf]");
    if (toAdd) status.textContent="正在核對要加入的教材…";
    function settle(message){
      status.textContent=keep(draftKey,list)?message:"空間不足。可以先分享，重新整理前請保留連結。";
    }
    function paintShelf(){
      const terms=query.trim().normalize("NFKC").toLowerCase().split(/\s+/);
      const selected = shelf.filter(item=>terms.every(term=>[item.title,item.label].join(" ").normalize("NFKC").toLowerCase().includes(term)));
      root.querySelectorAll("[data-booklet-type]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.bookletType===activeType)));
      shelfRoot.innerHTML=selected.length?selected.map(item=>'<li><div><strong>'+escape(item.title)+'</strong><small>'+escape(item.label)+'</small></div><button type="button" class="utility" data-add-booklet="'+item.id+
        '" '+(list.includes(item.id)||list.length>=maximum?"disabled":"")+' aria-label="加入 '+escape(item.title)+'">'+(list.includes(item.id)?"已加入":"＋ 加入")+'</button></li>').join(""):'<li class="booklet-empty">沒有符合的內容。試試其他類型或關鍵字。</li>';
    }
    async function browse(){
      const saved=++revision;
      shelfRoot.innerHTML='<li class="booklet-empty" role="status">載入教材索引…</li>';
      try{
        const id=chosenChapter,type=activeType;
        shelf=type==="x"?refsForExams().filter(entry=>entry.chapters.includes(id)):
          type==="s"?refsForStudio.filter(entry=>entry.chapter===id):(await refsForCourse(id)).filter(entry=>entry.type===type);
        if (saved!==revision || !root.isConnected)return;
        paintShelf();
      }catch{if(root.isConnected&&saved===revision)shelfRoot.innerHTML='<li class="booklet-empty"><button class="utility" data-booklet-retry>載入失敗，重試</button></li>';}
    }
    let draftRevision=0;
    async function paintDraft(focus){
      const saved=++draftRevision, chosen=list.slice();
      const result=await resolved(chosen);
      if(!root.isConnected||saved!==draftRevision)return;
      slots=result;
      const minutes=slots.reduce((sum,item)=>sum+item.mins,0);
      root.querySelector("[data-booklet-count]").textContent=slots.length?slots.length+"／"+maximum+" 項 · 約 "+minutes+" 分鐘":"還沒有加入教材。";
      const preview=root.querySelector("[data-booklet-preview]");
      preview.disabled=!slots.length||slots.some(item=>!item.href);
      listRoot.innerHTML=slots.map((item,index)=>'<li class="booklet-item"><span class="booklet-order">'+(index+1)+'</span><div class="booklet-entry-content"><p>'+typeBadge(item)+' <small>'+escape(item.label)+'</small></p><h3>'+escape(item.title)+'</h3>'+
        '<div class="studio-actions"><button class="utility" data-booklet-move="-1" data-booklet-index="'+index+'" aria-label="往上移 '+escape(item.title)+'" '+(!index?'disabled':'')+'>↑</button>'+
        '<button class="utility" data-booklet-move="1" data-booklet-index="'+index+'" aria-label="往下移 '+escape(item.title)+'" '+(index===slots.length-1?'disabled':'')+'>↓</button>'+
        '<button class="utility" data-booklet-remove="'+index+'">移除</button></div></div></li>').join("");
      if(focus!==undefined) listRoot.querySelector('li:nth-child('+(focus+1)+') button:not([disabled])')?.focus({preventScroll:true});
    }
    root.querySelector("[data-booklet-query]").oninput=event=>{query=event.target.value;paintShelf();};
    select.onchange=()=>{
      chosenChapter=select.value;
      if(activeType==="s"&&chosenChapter!=="lecture-05")activeType="p";
      browse();
    };
    root.addEventListener("click",event=>{
      const button=event.target.closest("button");if(!button)return;
      if(button.dataset.bookletType){activeType=button.dataset.bookletType;browse();return;}
      if(button.hasAttribute("data-booklet-retry")){browse();return;}
      if(button.dataset.addBooklet){
        if(list.length>=maximum||list.includes(button.dataset.addBooklet))return;
        list.push(button.dataset.addBooklet);
        settle("已加入題本。");paintShelf();paintDraft();
      }
      if(button.dataset.bookletRemove!==undefined){
        const index=Number(button.dataset.bookletRemove);
        list.splice(index,1);settle("已移除項目。");paintShelf();paintDraft(Math.min(index,list.length-1));
      }
      if(button.dataset.bookletMove){
        const from=Number(button.dataset.bookletIndex),to=from+Number(button.dataset.bookletMove);
        if(to<0||to>=list.length)return;
        [list[from],list[to]]=[list[to],list[from]];settle("已調整順序。");paintDraft(to);
      }
      if(button.hasAttribute("data-booklet-preview")&&list.length)location.hash=urlFor(list);
    });
    browse();paintDraft();
    if(toAdd)resolved([toAdd]).then(([item])=>{
      if(!root.isConnected)return;
      if(!item?.href){status.textContent="找不到這項公開教材，題本未改動。";return;}
      if(list.includes(toAdd)){status.textContent="這個項目已經在題本中。";return;}
      if(list.length>=maximum){status.textContent="題本已滿，請移除一項後再試。";return;}
      list.push(toAdd);settle("已加入題本。");paintShelf();paintDraft();
    });
  }

  function render(root, mode, escape){
    if(mode==="ch4-quiz3")return renderReader(root,preset,presetName,escape);
    if(mode?.startsWith("read-")){
      const list=decode(mode.slice(5));
      if(list)renderReader(root,list,"共享複習題本",escape);
      else root.innerHTML='<p class="site-message">題本連結不完整或格式不符。</p><a class="btn secondary" href="'+rootPath+'">回我的複習題本</a>';
      return;
    }
    const toAdd=mode?.startsWith("add-")?mode.slice(4):"";
    if(toAdd){
      if(reference.test(toAdd)){
        history.replaceState(history.state,"",rootPath);
        editor(root,escape,toAdd);
      }else editor(root,escape);
      return;
    }
    editor(root,escape);
  }

  return { render, encode, decode };
})();
