"use strict";

const StudyCourseMotion = (() => {
  const root=document.documentElement, q=s=>document.querySelector(s);
  const media=matchMedia("(prefers-reduced-motion: reduce)");
  const reduced=()=>media.matches||StudyInterface.reduced();
  const effects=new Set();
  const clamp=x=>Math.max(0,Math.min(1,x));
  const cleanup=()=>{
    if(!reduced())return;
    for(const a of effects)a.cancel();
    repaint();
  };
  function play(node, frames, duration=350, delay=0, done) {
    if(!node?.animate||reduced()) {done?.();return;}
    const a=node.animate(frames,{duration,delay,easing:"cubic-bezier(.22,.76,.22,1)",fill:"backwards"});
    effects.add(a);
    const end=()=>{effects.delete(a);done?.();};
    a.finished.then(end,end);
    return a;
  }
  media.addEventListener("change",cleanup);
  document.addEventListener("visibilitychange",cleanup);
  document.addEventListener("study-preferences",cleanup);
  new MutationObserver(cleanup).observe(root,{attributes:true,attributeFilter:["data-reduce-motion"]});

  // A single continuous stroke per subject keeps the chapter mark legible during a morph.
  const symbols=[
    "M6 9 H58 V34 H6 Z M22 41 H42 M32 34 V41",
    "M5 12 H59 V33 H5 Z M14 17 V27 M26 17 V27 M38 17 V27 M50 17 V27",
    "M12 6 H52 V40 H12 Z M21 14 H43 V32 H21 Z M2 15 H12 M2 30 H12 M52 15 H62 M52 30 H62",
    "M4 35 H60 M8 35 V12 H20 V35 H28 V22 H40 V35 H48 V6 H56 V35",
    "M8 33 L32 7 L56 33 H8 M8 33 L32 23 L56 33 M32 23 V7 M32 23 V41",
    "M4 41 L16 24 L28 41 M16 24 L32 5 L48 24 M36 41 L48 24 L60 41",
    "M20 9 L5 23 L20 37 M39 5 L25 41 M44 9 L59 23 L44 37",
    "M3 12 H23 V32 H3 Z M23 22 H40 M33 15 L40 22 L33 29 M41 12 H61 V32 H41 Z",
    "M8 10 C8 1 56 1 56 10 C56 19 8 19 8 10 V35 C8 44 56 44 56 35 V10 M8 22 C8 31 56 31 56 22"
  ];
  const symbol=q("#course-symbol path");
  let currentIcon=0,morph;
  symbol.setAttribute("d",symbols[0]);
  function changeIcon(event) {
    const entry=event.target.closest(".course-entry");
    if(!entry)return;
    const n=Number(entry.dataset.studyChapter.slice(-2))-1;
    if(n===currentIcon||!symbols[n])return;
    currentIcon=n;
    q("#course-symbol").style.color=getComputedStyle(entry).getPropertyValue("--chapter-accent");
    StudyInterface.cancel(morph);
    const path=symbols[n];
    if(reduced()||!window.anime?.svg?.morphTo){symbol.setAttribute("d",path);return;}
    const target=symbol.cloneNode(false);
    target.setAttribute("d",path);
    morph=StudyInterface.animate(symbol,{d:anime.svg.morphTo(target,.3),duration:490,ease:"inOutCubic"},
      ()=>symbol.setAttribute("d",symbols[currentIcon]));
  }
  q("#course-list").addEventListener("pointerover",changeIcon);
  q("#course-list").addEventListener("focusin",changeIcon);

  // Preserve the source rectangle across the chapter's asynchronous asset load.
  let origin;
  document.addEventListener("click",event=>{
    const link=event.target.closest("[data-chip],.course-card");
    if(!link||reduced()||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const rect=link.getBoundingClientRect();
    origin={hash:link.hash,rect,time:performance.now(),chip:link.hasAttribute("data-chip")};
    if(!origin.chip)return;
    const board=q("#home-board");
    const box=board.getBoundingClientRect();
    const ghost=document.createElement("canvas");
    ghost.width=board.width;ghost.height=board.height;
    ghost.getContext("2d").drawImage(board,0,0);
    overlay(ghost,box);
    ghost.style.background="var(--navy)";
    ghost.style.transformOrigin=`${rect.x+rect.width/2-box.x}px ${rect.y+rect.height/2-box.y}px`;
    play(ghost,[{transform:"scale(1)",opacity:1},{transform:"scale(2.55)",opacity:.9,offset:.58},{transform:"scale(3)",opacity:0}],560,0,()=>ghost.remove());
  },true);
  function overlay(node,b) {
    node.ariaHidden="true";
    node.inert=true;
    Object.assign(node.style,{position:"fixed",zIndex:20,margin:0,pointerEvents:"none",
      top:b.y+"px",left:b.x+"px",width:b.width+"px",height:b.height+"px"});
    document.body.append(node);
  }
  function settleCover(hero) {
    const start=origin;
    origin=null;
    if(start && start.hash===location.hash && performance.now()-start.time<3800) {
      const b=hero.getBoundingClientRect(),r=start.rect;
      const x=r.x+r.width/2-b.x-b.width/2,y=r.y+r.height/2-b.y-b.height/2;
      if(b.width&&b.height)play(hero,[
        {opacity:.26,transform:`translate(${x}px,${y}px) scale(${r.width/b.width},${r.height/b.height})`},
        {opacity:1,transform:"none"}
      ],535,start.chip?110:0);
    }
    const plane=document.createElement("div");
    plane.className="chapter-depth";
    plane.setAttribute("aria-hidden","true");
    hero.prepend(plane);
    const shift=(x,y)=>{
      hero.style.setProperty("--depth-x",x+"px");
      hero.style.setProperty("--depth-y",y+"px");
    };
    hero.addEventListener("pointermove",event=>{
      if(event.pointerType!=="mouse"||reduced())return;
      const b=hero.getBoundingClientRect();
      shift((event.clientX-b.x)/b.width*26-13,(event.clientY-b.y)/b.height*24-12);
    },{passive:true});
    hero.addEventListener("pointerleave",()=>shift(0,0));
  }
  function reshape(main,before,outline,collapsed) {
    if(reduced())return;
    const b=main.getBoundingClientRect();
    if(!b.width||Math.abs(b.x-before.x)<1)return;
    play(main,[{transform:`translateX(${before.x-b.x}px) scaleX(${before.width/b.width})`,transformOrigin:"left top"},
      {transform:"none",transformOrigin:"left top"}],365);
    if(!collapsed)play(outline,[{opacity:0,transform:"translateX(-15px)"},{opacity:1,transform:"none"}],240,115);
  }

  // Stack poses follow React Bits Stack. A copy of the outgoing slide keeps
  // the incoming text layer and ink layer available to pointer events immediately.
  function beforePage(main,section,previous,page) {
    if(section!=="learn"||Math.abs(page-previous)!==1||reduced())return;
    const direction=page>previous?1:-1;
    const image=main.querySelector(".original-figure[open] img:not([hidden])");
    if(!image)return {direction};
    const b=image.getBoundingClientRect();
    if(b.width>0&&b.y<innerHeight&&b.bottom>0) {
      const ghost=image.cloneNode();
      ghost.removeAttribute("data-slide-text");
      ghost.removeAttribute("data-slide-src");
      overlay(ghost,b);
      play(ghost,[{opacity:1,transform:"none"},
        {opacity:0,transform:`translate(${-direction*24}%, -4%) rotate(${-direction*8}deg) scale(.88)`}],320,0,()=>ghost.remove());
    }
    return {direction};
  }
  let surface,scrollFrame=0;
  const log=q("#updates-earlier");
  const requestPaint=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(repaint);};
  function repaint() {
    scrollFrame=0;
    if(surface?.isConnected) {
      const y=surface.getBoundingClientRect().top;
      // Aceternity Container Scroll: interpolate rotation and scale to a flat
      // reading surface as the first line reaches the middle of the viewport.
      const p=reduced()||innerWidth<740?0:clamp((y/innerHeight-.41)/.51);
      surface.style.setProperty("--arrival",p.toFixed(3));
    }
    if(log.clientHeight) {
      const max=log.scrollHeight-log.clientHeight;
      const p=max>0?log.scrollTop/max:1;
      log.style.setProperty("--log-ratio",clamp(p));
      const top=log.getBoundingClientRect().top;
      let active;
      for(const day of log.children) {
        if(day.getBoundingClientRect().top<top+45)active=day;
        else break;
      }
      if(active&&!active.hasAttribute("data-now")) {
        log.querySelector("[data-now]")?.removeAttribute("data-now");
        active.setAttribute("data-now","");
      }
    }
  }
  if ("ResizeObserver" in window) new ResizeObserver(requestPaint).observe(log);
  log.addEventListener("scroll",requestPaint,{passive:true});
  addEventListener("scroll",requestPaint,{passive:true});
  addEventListener("resize",requestPaint,{passive:true});

  // The original Dock uses a cosine-squared peak. Scaling the buttons instead
  // of changing their width keeps page navigation and text selection stable.
  function dock(main) {
    const tools=main.querySelector(".reader-tools");
    const translation=tools.querySelector("[data-dock-translation]");
    translation?.addEventListener("click",()=>main.querySelector("[data-translate-slide]")?.click());
    const buttons=[...tools.querySelectorAll("button:not(.reader-desktop-jump)")];
    function magnify(focus) {
      for(const button of buttons) {
        const b=button.getBoundingClientRect();
        const reach=focus===null?1:Math.abs(focus-b.x-b.width/2)/122;
        const amount=reach<1?Math.cos(reach*Math.PI/2)**2:0;
        button.style.setProperty("--lift",amount.toFixed(3));
      }
    }
    tools.addEventListener("pointermove",event=>{
      if(event.pointerType==="mouse"&&!reduced())magnify(event.clientX);
    },{passive:true});
    tools.addEventListener("pointerleave",()=>magnify(null));
    tools.addEventListener("focusin",e=>{
      const b=e.target.getBoundingClientRect();
      magnify(b.x+b.width/2);
    });
    tools.addEventListener("focusout",()=>magnify(null));
  }
  const flag=`<svg viewBox="0 0 384 512" aria-hidden="true"><path d="M0 48V487.7C0 501.1 10.9 512 24.3 512c5 0 9.9-1.5 14-4.4L192 400 345.7 507.6c4.1 2.9 9 4.4 14 4.4c13.4 0 24.3-10.9 24.3-24.3V48c0-26.5-21.5-48-48-48H48C21.5 0 0 21.5 0 48z"/></svg>`;
  function bookmark(button) {
    const target=q("#review-link");
    if(reduced()||!target?.offsetWidth)return;
    const from=button.getBoundingClientRect(),to=target.getBoundingClientRect();
    if(from.bottom<0||from.top>innerHeight)return;
    const item=document.createElement("span");
    item.className="moving-bookmark";item.innerHTML=flag;
    const x=from.x+from.width/2,y=from.y+from.height/2;
    const dx=to.x+to.width/2-x,dy=to.y+to.height/2-y;
    overlay(item,{x:x-12,y:y-13,width:24,height:26});
    play(item,[{transform:"scale(.65)",opacity:0},
      {transform:"translateY(-22px) scale(1.2) rotate(-12deg)",opacity:1,offset:.22},
      {transform:`translate(${dx*.54}px,${dy*.54-34}px) rotate(12deg)`,opacity:1,offset:.59},
      {transform:`translate(${dx}px,${dy}px) scale(.36)`,opacity:0}],650,0,()=>item.remove());
    play(target,[{transform:"scale(1)"},{transform:"scale(1.08)"},{transform:"none"}],260,515);
  }
  function selection(toolbar,lesson,quote) {
    const assistant=lesson.parentElement.querySelector('[data-page-study="ask"]');
    const compare=lesson.querySelector("[data-translate-slide]");
    const action=(label,handler)=>{
      const button=document.createElement("button");
      button.type="button";button.textContent=label;button.className="utility";
      button.addEventListener("click",()=>{toolbar.hidden=true;handler();});
      toolbar.append(button);
    };
    toolbar.setAttribute("role","group");
    toolbar.setAttribute("aria-label","處理選取的文字");
    if(assistant) action("問 AI",()=>{
      assistant.click();
      const input=q("#page-study-question");
      if(input&&!input.disabled) {
        const text=Array.from(quote()||"").slice(0,450).join("");
        input.value=("請依本頁內容解釋這段文字，並舉一個例子。\n"+text).slice(0,input.maxLength);
        input.focus();
      }
    });
    if(compare)action("本頁翻譯",()=>compare.click());
  }

  // React Bits CountUp ease-out curve. Preserve the final text for screen
  // readers, and avoid re-writing any value when the reading timer refreshes.
  function count(host,selector) {
    if(reduced())return;
    [...host.querySelectorAll(selector)].forEach((node,i)=>{
      const text=node.textContent,number=text.match(/\d[\d,]*/);
      if(!number||!Number(number[0].replaceAll(",",""))||text.startsWith("不到"))return;
      const end=Number(number[0].replaceAll(",",""));
      const visual=document.createElement("span");
      const label=document.createElement("span");
      visual.ariaHidden="true";
      label.className="visually-hidden";label.textContent=text;
      node.replaceChildren(visual,label);
      const counter={value:0};
      const finish=()=>{if(node.contains(visual))node.textContent=text;};
      const paint=()=>{
        const value=Math.round(counter.value).toLocaleString("zh-TW");
        visual.textContent=text.replace(number[0],value);
      };
      paint();
      if(!StudyInterface.animate(counter,{value:end,duration:720,delay:i*65,ease:"outCubic",onUpdate:paint},finish))finish();
    });
  }
  function departure(row) {
    if(reduced())return ()=>{};
    const rect=row.getBoundingClientRect(),copy=row.cloneNode(true);
    return ()=>{
      overlay(copy,rect);
      copy.classList.add("leaving-review");
      play(copy,[{transform:"none",opacity:1},{transform:"translateX(18px) scaleY(.22)",opacity:0}],240,0,()=>copy.remove());
    };
  }
  function ranking(rows,before,oldRanks,keyFor) {
    if(reduced())return;
    [...rows.children].forEach((node,i)=>{
      const name=keyFor(node);
      const previous=oldRanks.indexOf(name);
      if(previous===-1) {
        play(node,[{opacity:.35,transform:"translateY(10px)"},{opacity:1,transform:"none"}],315,Math.min(i,6)*44);
        return;
      }
      const dy=before.get(name).y-node.getBoundingClientRect().y;
      if(Math.abs(dy)<1)return;
      const rising=previous>i;
      node.style.zIndex=rising?"2":"1";
      play(node,[{transform:`translateY(${dy}px)`},{transform:`translate(${rising?10:-10}px,${dy*.48}px)`,offset:.48},{transform:"none"}],600,0,()=>node.style.removeProperty("z-index"));
      play(node.querySelector(".weekly-rank"),[{transform:"scale(.86)"},{transform:"scale(1.25)"},{transform:"none"}],360,280);
    });
  }
  let streakCourse;
  const streakIds=new Set();
  function streak(feedback,id,question,correct) {
    if(id!==streakCourse||!correct)streakIds.clear();
    streakCourse=id;
    if(!correct)return;
    streakIds.add(question);
    const value=streakIds.size;
    const mark=document.createElement("strong");
    mark.className="practice-run";
    mark.textContent=value===1?"答對 1 題":"連續答對 "+value+" 題";
    mark.dataset.tier=String(Math.min(3,Math.floor(value/3)));
    feedback.prepend(mark);
    play(mark,[{transform:"scale(.75)",opacity:0},{transform:`scale(${1+Math.min(.16,value*.025)})`,offset:.58},{transform:"none",opacity:1}],400);
  }
  function complete(label) {
    q(".chapter-complete")?.remove();
    const note=document.createElement("div");
    note.className="chapter-complete";
    note.setAttribute("role","status");
    note.textContent="✓　"+label+" 全部閱讀完畢";
    document.body.append(note);
    play(note,[{transform:"translateY(15px) scale(.9)",opacity:0},{transform:"none",opacity:1}],470);
    if(!reduced())for(let i=0;i<16;i++) {
      const star=document.createElement("i");
      const a=i*Math.PI/8;
      note.append(star);
      play(star,[{opacity:1,transform:"none"},{opacity:0,transform:`translate(${Math.cos(a)*145}px,${Math.sin(a)*78}px) rotate(150deg)`}],1080,0,()=>star.remove());
    }
    setTimeout(()=>note.remove(),3600);
  }

  function exam(score,questions,scores) {
    let panel=score.parentElement.parentElement.querySelector(".score-map");
    const first=!panel;
    if(first) {
      panel=document.createElement("details");
      panel.className="score-map";
      panel.open=questions.length<=12;
      panel.innerHTML="<summary>各考點得分</summary><ol></ol>";
      score.parentElement.after(panel);
      panel.addEventListener("toggle",()=>{
        if(panel.open)panel.querySelectorAll("li").forEach((li,i)=>play(li,[{opacity:.2,transform:"translateY(8px)"},{opacity:1,transform:"none"}],360,Math.min(i,8)*55));
      });
      play(score,[{opacity:.3,transform:"translateY(8px)"},{opacity:1,transform:"none"}],410);
      count(score.parentElement,".midterm-score");
    }
    const list=panel.querySelector("ol");
    questions.forEach((question,i)=>{
      let li=list.children[i];
      if(!li) {
        li=document.createElement("li");
        li.innerHTML="<span></span><i aria-hidden='true'><b></b></i><strong></strong>";
        li.firstChild.textContent=`${i+1}. ${question.title||"第 "+(i+1)+" 題"}`;
        list.append(li);
      }
      const points=scores[i+1], marked=Number.isFinite(points);
      const str=(marked?points:"待評")+" / "+question.points;
      if(li.lastChild.textContent===str)return;
      li.lastChild.textContent=str;
      const bar=li.querySelector("b"),start=bar.style.transform||"scaleX(0)";
      bar.style.transform="scaleX("+clamp((points||0)/Math.max(1,question.points))+")";
      if(panel.open)play(bar,[{transform:start},{transform:bar.style.transform}],510,first?i*45:0);
    });
  }
  function stages(holder,total,done) {
    if(!holder||total<2)return;
    let track=holder.querySelector(":scope > .stage-track");
    if(!track){
      track=document.createElement("span");track.className="stage-track";
      track.setAttribute("role","progressbar");
      track.setAttribute("aria-label","實驗步驟");
      holder.append(track);
    }
    track.setAttribute("aria-valuemin","0");
    track.setAttribute("aria-valuenow",done);
    track.setAttribute("aria-valuemax",total);
    track.style.setProperty("--steps",Math.min(50,total));
    track.style.setProperty("--position",clamp(done/total));
  }
  function render(main,section,id,outgoing) {
    if(section!=="practice"||id!==streakCourse)streakIds.clear();
    surface=null;
    if(section==="overview") {
      const cover=main.querySelector(".hero");
      requestAnimationFrame(()=>{
        if(!cover?.isConnected)return;
        settleCover(cover);
        count(main,".stat strong");
      });
    }
    if(section==="learn") {
      dock(main);
      const image=main.querySelector(".original-figure");
      surface=image?.closest(".original-slide-region")||image;
      if(surface) {
        surface.classList.add("arriving-slide");
        requestPaint();
      }
      const target=surface?.querySelector("figure");
      if(outgoing && target)play(target,[
        {opacity:.25,transform:`translateX(${outgoing.direction*13}%) rotate(${outgoing.direction*3}deg) scale(.93)`},
        {opacity:1,transform:"none"}
      ],435);
    }
  }
  return {play,reshape,beforePage,render,bookmark,selection,ranking,complete,departure,streak,stages,exam,count};
})();
