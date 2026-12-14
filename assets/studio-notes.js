"use strict";

const StudyNotebook = (() => {
  const imagePath=pageKey=>{
    const [id,page]=pageKey.split("/");
    return "assets/"+id+"/slides/slide-"+page+".jpg";
  };
  const clamp=number=>Math.max(0,Math.min(1,number));
  const framePosition=(bounds,rect)=>[
    clamp((bounds.left-rect.left)/rect.width),clamp((bounds.top-rect.top)/rect.height),
    clamp((bounds.right-rect.left)/rect.width),clamp((bounds.bottom-rect.top)/rect.height)
  ];
  const rectStyle=(box,[x,y,toX,toY])=>{
    box.style.inset=(y*100)+"% "+((1-toX)*100)+"% "+((1-toY)*100)+"% "+(x*100)+"%";
  };
  let pending;
  const pageKeyOf=(course,slide)=>course.id+"/"+slide.page;

  function captureRange(selection, layer, pageKey) {
    const frame=layer.closest(".slide-text-frame");
    if (!frame || !selection.rangeCount) return {};
    const frameRect=frame.getBoundingClientRect(), selected=selection.getRangeAt(0).getBoundingClientRect();
    const region=framePosition(selected,frameRect);
    return region[0]<region[2]&&region[1]<region[3]?{region,pageKey}:{};
  }

  function bind(lesson, course, slide, lessonHref) {
    const image=lesson.querySelector(".original-figure [data-slide-text]");
    const pageKey=pageKeyOf(course,slide);
    const caption=lesson.querySelector(".slide-figure-actions");
    if(image && caption){
      const button=document.createElement("button");
      button.className="utility";button.type="button";button.textContent="框選存筆記";
      button.setAttribute("aria-haspopup","dialog");
      caption.prepend(button);
      button.onclick=()=>captureImage(pageKey,course,slide,lessonHref,button);
    }
    if(!pending)return;
    if(pending.href!==location.hash&&pending.pageKey!==pageKey) return;
    const match=pending;
    pending=null;
    if(!match)return;
    requestAnimationFrame(()=>{
      if(!lesson.isConnected)return;
      if(image&&match.region){
        lesson.querySelector('[data-lesson-pane="original"]')?.click();
        const details=image.closest("details");
        details.open=true;
        const mark=document.createElement("div");
        mark.className="studio-source-mark";
        mark.setAttribute("aria-label","筆記原始位置");
        rectStyle(mark,match.region);
        image.parentElement.append(mark);
        const locate=()=>{ if(mark.isConnected)mark.scrollIntoView({block:"center"}); };
        if(image.complete&&image.naturalWidth)locate();
        else image.addEventListener("load",locate,{once:true});
      }else if(match.ink&&image){
        lesson.querySelector('[data-lesson-pane="original"]')?.click();
        image.closest("details").open=true;
        const entry=lesson.querySelector("[data-open-slide-ink]");
        if(entry){
          entry.dataset.noteInkSurface=match.surface;
          entry.focus({preventScroll:true});
          entry.scrollIntoView({block:"center"});
          entry.click();
          delete entry.dataset.noteInkSurface;
        }
      }else if(match.quote){
        const notes=lesson.querySelector(".lesson-notes");
        const toFind=match.quote.trim().replace(/\s+/g," ").slice(0,45);
        const target=Array.from(notes.querySelectorAll("p, li, td, h2, h3")).find(block=>block.textContent.replace(/\s+/g," ").includes(toFind)) || notes;
        lesson.querySelector('[data-lesson-pane="notes"]')?.click();
        target.classList.add("studio-found-quote");
        target.scrollIntoView({block:"center"});
      }
    });
  }

  function captureImage(pageKey,course,slide,lessonHref,button){
    const modal=document.createElement("dialog");
    modal.className="records-dialog studio-crop-dialog";modal.setAttribute("aria-label","框選投影片");
    modal.innerHTML='<header class="workspace-heading"><div><p class="studio-kicker">'+course.label+' · p.'+slide.page+'</p><h2>框選投影片</h2></div><form method="dialog"><button class="utility">關閉</button></form></header>'+
      '<p>在圖上拖出要保留的範圍，也可以用下方數值調整。</p><div class="studio-crop-frame"><img alt="投影片原圖" draggable="false"><div class="studio-crop-box" hidden></div></div>'+
      '<form data-crop-form><div class="studio-crop-fields">'+["左界","上界","右界","下界"].map((title,i)=>'<label>'+title+'（%）<input class="field" type="number" name="edge-'+i+'" min="0" max="100" value="'+(i<2?15:85)+'" required></label>').join("")+
      '</div><label>筆記（選填）<textarea class="field" rows="2" maxlength="800"></textarea></label><div class="studio-actions"><button class="btn" type="submit" disabled>儲存到我的筆記</button></div><p role="status"></p></form>';
    document.body.append(modal);
    const picture=modal.querySelector("img"), frame=modal.querySelector(".studio-crop-frame"), box=modal.querySelector(".studio-crop-box");
    const form=modal.querySelector("[data-crop-form]"),status=form.querySelector("[role=status]"), submit=form.querySelector("button");
    const edges=Array.from(form.querySelectorAll("input"));
    let drag, loaded=false;
    const read=()=>edges.map(field=>field.valueAsNumber/100);
    function update(){
      const region=read();
      const valid=form.checkValidity()&&region[2]-region[0]>=.01&&region[3]-region[1]>=.01;
      box.hidden=!valid||!loaded;submit.disabled=!valid||!loaded;
      if(valid&&loaded)rectStyle(box,region);
      return valid?region:null;
    }
    function position(event){
      const rect=frame.getBoundingClientRect();
      return [clamp((event.clientX-rect.left)/rect.width),clamp((event.clientY-rect.top)/rect.height)];
    }
    frame.addEventListener("pointerdown",event=>{
      if(!loaded || event.button!==0 || !event.isPrimary)return;
      drag={point:position(event),pointer:event.pointerId};frame.setPointerCapture(event.pointerId);event.preventDefault();
    });
    frame.addEventListener("pointermove",event=>{
      if(drag?.pointer!==event.pointerId)return;
      const [x,y]=position(event),[a,b]=drag.point;
      const bounds=[Math.min(a,x),Math.min(b,y),Math.max(a,x),Math.max(b,y)];
      bounds.forEach((value,i)=>{edges[i].value=Math.round(value*100);});
      update();
    });
    const release=event=>{if(drag?.pointer===event.pointerId)drag=null;};
    frame.addEventListener("lostpointercapture",release);frame.addEventListener("pointerup",release);
    form.addEventListener("input",update);
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const region=update();
      if(!region)return;
      const id=StudyWorkspace.saveClip({region,pageKey,kind:"region",source:course.label+" · p."+slide.page+" · 圖片",href:lessonHref(slide.page),note:form.querySelector("textarea").value});
      if(!id){status.textContent="無法儲存。請檢查瀏覽器的儲存空間。";return;}
      modal.close();
      const receipt=document.createElement("a");
      receipt.className="utility";receipt.href="#studio/notes";receipt.textContent="已儲存 · 查看筆記";
      button.insertAdjacentElement("afterend",receipt);
    });
    picture.onload=()=>{loaded=true;status.textContent="";update();};
    picture.onerror=()=>{status.textContent="投影片載入失敗。";};
    picture.src=imagePath(pageKey);
    modal.addEventListener("close",()=>{modal.remove();button.focus({preventScroll:true});},{once:true});
    modal.showModal();
  }

  function render(root, mode, escape) {
    root.innerHTML='<section class="studio-card"><div class="studio-note-header"><div><h2>本機筆記</h2><p>依章節篩選所有文字、截取和手寫紀錄。</p></div><div class="studio-actions"><a class="utility" href="#review">複習清單</a><button class="utility" data-note-backup>備份筆記</button></div></div>'+
      '<div class="studio-note-filters"><label>章別<select class="field" data-notes-chapter><option value="all">全部章節</option>'+studyCatalog.filter(ch=>!ch.pending).map(ch=>'<option value="'+ch.id+'">'+ch.label+' · '+escape(ch.title)+'</option>').join("")+'</select></label>'+
      '<label>搜尋筆記<input class="field" data-notes-query type="search" placeholder="找關鍵字、頁數或章別" maxlength="100"></label></div><p data-notes-status role="status"></p><div data-note-items></div></section>';
    const filter=root.querySelector("[data-notes-chapter]"), query=root.querySelector("[data-notes-query]"), results=root.querySelector("[data-note-items]");
    if (studyCatalog.some(chapter => chapter.id === mode && !chapter.pending)) filter.value = mode;
    let sheets={};
    let edits=null;
    const statuses=root.querySelector("[data-notes-status]");
    const chapterSlug=id=>studyCatalog.find(entry=>entry.id===id)?.slug;
    const chapterForHref=href=>studyCatalog.find(entry=>href.startsWith("#"+entry.slug+"/")||href.startsWith("#"+entry.id+"/"));
    function allEntries(){
      const clips=Object.entries(StudyWorkspace.clips()).reverse().map(([id,clip])=>({...clip,id,type:clip.kind==="region"?"region":"quote",chapter:chapterForHref(clip.href)?.id}));
      const notes=studyCatalog.filter(ch=>!ch.pending).flatMap(ch=>Object.entries(StudySite.getProgress(ch.id).notes??{}).map(([page,note])=>({
        id:ch.id+"/"+page,chapter:ch.id,href:"#"+ch.slug+"/learn//"+page,pageKey:ch.id+"/"+page,
        source:ch.label+" · p."+page+" · "+note.title,note:note.text,type:"note"
      })));
      const ink=Object.entries(sheets).map(([key,strokes])=>{
        const [chapter,page,surface]=key.split("/"), ch=studyCatalog.find(entry=>entry.id===chapter);
        return {id:key,chapter,href:"#"+chapterSlug(chapter)+"/learn//"+page,pageKey:chapter+"/"+page,source:ch.label+" · p."+page+
          (surface==="paper"?" · 空白筆記":" · 投影片批註"),type:"ink",strokes,surface,ink:true};
      });
      return [...clips,...notes,...ink];
    }
    function paint(){
      const normalized=query.value.trim().toLowerCase();
      const entries=allEntries().filter(entry=>(filter.value==="all"||entry.chapter===filter.value)&&[entry.source,entry.note,entry.quote].some(value=>value?.toLowerCase().includes(normalized)));
      statuses.textContent=entries.length?entries.length+" 筆筆記":"";
      const openFolders=new Set([...results.querySelectorAll("[data-note-folder][open]")].map(folder=>folder.dataset.noteFolder));
      const hadFolders=Boolean(results.querySelector("[data-note-folder]"));
      const groups=new Map();
      for (const entry of entries) {
        const chapter=entry.chapter??"other";
        if (!groups.has(chapter)) groups.set(chapter,[]);
        groups.get(chapter).push(entry);
      }
      const card=(entry,index)=>'<article class="studio-note-item"><p class="studio-kicker">'+escape({region:"投影片截取",quote:"文字便條",note:"逐頁筆記",ink:"手寫"}[entry.type])+'</p>'+
        '<h3>'+escape(entry.source)+'</h3>'+(entry.type==="region"||entry.type==="ink"?'<canvas data-note-preview="'+index+'" width="380" height="170" role="img" aria-label="'+escape(entry.type==="ink"?"手寫筆跡預覽":"投影片截取預覽")+'"></canvas>':"")+
        (entry.quote&&entry.type!=="region"?'<blockquote>'+escape(entry.quote)+'</blockquote>':"")+
        (edits===entry.id?'<form class="studio-form" data-note-edit-form data-note-id="'+entry.id+'"><label>我的筆記<textarea class="field" rows="3" maxlength="800">'+escape(entry.note)+'</textarea></label><div class="studio-actions"><button class="btn" type="submit">儲存</button><button class="utility" type="button" data-note-cancel>取消</button></div></form>':entry.note?'<p class="studio-note-copy">'+escape(entry.note)+'</p>':"")+
        '<div class="studio-actions"><a class="utility" href="'+escape(entry.href)+'" data-note-open="'+index+'">回原頁 '+(entry.ink?"看手寫":"")+'</a>'+
        (["quote","region"].includes(entry.type)?'<button class="utility" data-note-edit="'+entry.id+'">編輯</button><button class="utility" data-note-delete="'+entry.id+'">刪除</button>':"")+'</div></article>';
      const grid=items=>'<div class="studio-notes-grid">'+items.map(entry=>card(entry,entries.indexOf(entry))).join("")+'</div>';
      results.innerHTML=entries.length?(filter.value!=="all" ? grid(entries) : [...groups].map(([chapter,items],index)=>{
        const entry=studyCatalog.find(course=>course.id===chapter);
        const label=entry ? entry.label+" · "+entry.title : "其他筆記";
        const open=normalized||openFolders.has(chapter)||(!hadFolders&&index===0)||items.some(item=>item.id===edits);
        return '<details class="study-note-folder" data-note-folder="'+escape(chapter)+'"'+(open?' open':'')+'><summary><span>'+escape(label)+'</span><small>'+items.length+' 則</small></summary>'+grid(items)+'</details>';
      }).join("")):
        '<p>這個範圍還沒有筆記。可在逐頁教學選取文字、框選投影片、手寫或加入逐頁筆記。</p><a class="btn secondary" href="#courses">回課程目錄</a>';
      results.onclick=event=>{
        const open=event.target.closest("[data-note-open]");
        if(open&&event.button===0&&!event.ctrlKey&&!event.shiftKey&&!event.metaKey){pending=entries[Number(open.dataset.noteOpen)];return;}
        const button=event.target.closest("button");if(!button)return;
        if(button.dataset.noteEdit){edits=button.dataset.noteEdit;paint();results.querySelector("[data-note-edit-form] textarea")?.focus();}
        else if(button.hasAttribute("data-note-cancel")){edits=null;paint();}
        else if(button.dataset.noteDelete){
          if(button.dataset.confirmation!=="true"){button.dataset.confirmation="true";button.textContent="確認刪除";return;}
          if(StudyWorkspace.removeClip(button.dataset.noteDelete)){edits=null;paint();statuses.textContent="筆記已刪除。";}
          else statuses.textContent="無法刪除筆記。";
        }
      };
      results.onsubmit=event=>{
        event.preventDefault();
        const form=event.target;
        if(StudyWorkspace.editClip(form.dataset.noteId,form.querySelector("textarea").value)){edits=null;paint();statuses.textContent="筆記已更新。";}
        else statuses.textContent="無法儲存筆記。";
      };
      for(const canvas of results.querySelectorAll("[data-note-preview]")){
        const entry=entries[Number(canvas.dataset.notePreview)];
        if(entry.surface==="paper"){StudySlideInk.drawPaperPreview(canvas,entry.strokes);continue;}
        const img=new Image();
        img.onload=()=>{
          if(!canvas.isConnected)return;
          if(entry.ink){StudySlideInk.drawSlidePreview(canvas,img,entry.strokes,{background:true,maxWidth:480});return;}
          const [x,y,a,b]=entry.region, w=(a-x)*img.naturalWidth,h=(b-y)*img.naturalHeight;
          canvas.height=Math.max(1,Math.round(canvas.width*h/w));
          canvas.getContext("2d").drawImage(img,x*img.naturalWidth,y*img.naturalHeight,w,h,0,0,canvas.width,canvas.height);
        };
        img.onerror=()=>{if(canvas.isConnected)canvas.hidden=true;};
        img.src=imagePath(entry.pageKey);
      }
    }
    root.querySelector("[data-note-backup]").onclick=()=>document.querySelector("#study-records").click();
    filter.onchange=paint;query.oninput=paint;
    paint();
    StudySlideInk.exportSheets().then(value=>{if(root.isConnected){sheets=value;paint();}});
  }
  return { bind, captureRange, render };
})();
