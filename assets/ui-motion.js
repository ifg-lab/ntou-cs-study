"use strict";

const StudyUiMotion = (() => {
  const root=document.documentElement;
  const header=document.querySelector(".site-header");
  const nav=document.querySelector("#top-nav");
  const home=document.querySelector("#home");
  const hero=home.querySelector(".home-hero");
  const homeContent=home.querySelector(".home-content");
  const list=home.querySelector("#course-list");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const active=new Set();
  const viewed=new Set();
  let heroPlayed=false,finishDecode=null;
  let scrollFrame=0,navFrame=0;

  function motionDisabled() {
    return document.hidden || root.dataset.reduceMotion==="true" || StudyPreferences.motionReduced();
  }

  function play(target,frames,duration,delay=0) {
    if (!target || motionDisabled()) return;
    const animation=StudyMotion.run(target,frames,duration,delay);
    if (!animation) return;
    active.add(animation);
    const clear=()=>active.delete(animation);
    animation.finished.then(clear,clear);
  }

  function enter(target,{offset=5,opacity=.66,duration=215,delay=0}={}) {
    play(target,[
      {opacity,transform:"translateY("+offset+"px)"},
      {opacity:1,transform:"none"}
    ],duration,delay);
  }

  function cancelMotion() {
    if (!motionDisabled()) return;
    for (const animation of active) animation.cancel();
    active.clear();
    finishDecode?.();
  }

  // Anime.js staggers start times. Never keep an inline transform on a finished
  // element: buttons, keyboard focus rings and hover styles take over again.
  function cascade(nodes,properties,interval,start=0) {
    if (!nodes.length || motionDisabled() || !window.anime?.stagger) return;
    StudyInterface.animate(nodes,{
      ...properties,delay:window.anime.stagger(interval,{start})
    },()=>{
      for (const node of nodes) {
        node.style.removeProperty("opacity");
        node.style.removeProperty("transform");
      }
    });
  }

  // React Bits DecryptedText, adapted to the site's plain text subtitle.
  // The real string stays in the DOM. The overlay reserves the advance of
  // each original glyph so a shuffled letter cannot nudge its neighbors.
  function decodeSubtitle(label) {
    const text=label.textContent;
    const chars=Array.from(text);
    const order=[];
    chars.forEach((char,index)=>{if (char.trim()) order.push(index);});
    const original=document.createElement("span");
    original.textContent=text;
    original.className="decode-source";
    const overlay=document.createElement("span");
    overlay.className="decode-overlay";
    overlay.setAttribute("aria-hidden","true");
    const cells=chars.map(char=>{
      const cell=document.createElement("span");
      cell.dataset.letter=char;
      overlay.append(cell);
      return cell;
    });
    label.replaceChildren(original,overlay);
    const pool="0101<>/+*{}";
    let timer,step=0;
    function finish() {
      clearTimeout(timer);
      label.replaceChildren(text);
      finishDecode=null;
    }
    function paint() {
      if (motionDisabled()) return cancelMotion();
      if (home.hidden || step>=order.length) return finish();
      for (let rank=0; rank<order.length; rank++) {
        const cell=cells[order[rank]];
        if (rank<step) cell.removeAttribute("data-code");
        else cell.dataset.code=pool[Math.floor(Math.random()*pool.length)];
      }
      timer=setTimeout(paint,step++===0 ? 210 : 48);
    }
    finishDecode=finish;
    paint();
  }

  // Aceternity Background Beams: repeated cubic contour with a (7,-8)
  // step. Share the path and sweep through one alpha mask instead of
  // continuously updating a separate SVG gradient for every stroke.
  function coverBeams() {
    const paths=Array.from({length:21},(_,i)=>{
      const n=7+i*2;
      return `<use href="#signal-curve" x="${n*7}" y="${-n*8}"/>`;
    }).join("");
    hero.querySelector(".home-art").insertAdjacentHTML("afterbegin",`
      <svg class="cover-beams" viewBox="0 0 696 316" preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false">
        <defs>
          <path id="signal-curve" d="M-380 -189C-380 -189 -312 216 152 343C616 470 684 875 684 875"/>
          <mask id="signal-tracks" maskUnits="userSpaceOnUse" x="0" y="0" width="696" height="316">
            <g stroke="currentColor" stroke-width=".85" transform="translate(0 316) scale(1 -1)">${paths}</g>
          </mask>
          <linearGradient id="signal-light">
            <stop stop-color="currentColor" stop-opacity="0"/>
            <stop offset=".325" stop-color="currentColor" stop-opacity=".45"/>
            <stop offset=".82" stop-color="currentColor"/>
            <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <g mask="url(#signal-tracks)">
          <rect class="beam-base" width="696" height="316" fill="currentColor"/>
          <rect class="beam-pulse" width="275" height="316" fill="url(#signal-light)"/>
          <rect class="beam-pulse" width="128" height="316" fill="url(#signal-light)"/>
        </g>
      </svg>`);
    for (const [i,pulse] of hero.querySelectorAll(".beam-pulse").entries()) {
      play(pulse,[{transform:"translateX(-280px)",opacity:0},
        {opacity:1,offset:.2},{opacity:.9,offset:.78},
        {transform:"translateX(705px)",opacity:0}],2000,i*520);
    }
  }

  function introduceCover() {
    if (motionDisabled()) return;
    coverBeams();
    StudyArt.assemble();
    // React Bits SplitText flip, using our cancellable native keyframes.
    const title=hero.querySelector("#home-title");
    title.setAttribute("aria-label",title.textContent);
    let index=0;
    for (const part of title.children) {
      const letters=Array.from(part.textContent,char=>{
        const letter=document.createElement("span");
        letter.className="flip-glyph";
        letter.textContent=char;
        return letter;
      });
      part.replaceChildren(...letters);
      for (const letter of letters) {
        play(letter,[{opacity:0,transform:"perspective(6em) rotateX(-90deg)"},
          {opacity:1,transform:"perspective(6em) rotateX(0deg)"}],675,68*index++);
      }
    }
    cascade([...hero.querySelectorAll(".home-kicker,.home-subtitle")],
      {y:[16,0],opacity:[.2,1],duration:550},120);
    cascade([...hero.querySelectorAll(".home-lead > span")],
      {y:[12,0],opacity:[.3,1],duration:420},65,240);
    // Use native keyframes for controls so their pressed-state CSS transition
    // doesn't restart on every frame of the entrance.
    for (const [i,button] of hero.querySelectorAll(".home-actions .btn:not([hidden])").entries()) {
      enter(button,{offset:12,opacity:.38,duration:420,delay:420+i*65});
    }
    decodeSubtitle(hero.querySelector(".home-subtitle"));
  }

  // Only animate visible results, on opening the finder or changing scope.
  // Typing and the ArrowUp/Down shortcuts should feel instantaneous.
  function finder(results) {
    if (motionDisabled()) return;
    const top=results.scrollTop,bottom=top+results.clientHeight;
    const visible=[];
    for (const row of results.children) {
      const y=row.offsetTop;
      if (y>=bottom) break;
      if (y+row.offsetHeight>top) visible.push(row);
    }
    cascade(visible,{y:[9,0],opacity:[.35,1],duration:275},33);
  }

  function readingWeek(dialog) {
    const bars=[...dialog.querySelectorAll("[data-reading-days] progress")];
    cascade(bars,{scaleY:[.06,1],opacity:[.35,1],duration:440},55,95);
  }

  function nextQuestion(container) {
    enter(container.firstElementChild,{offset:12,duration:300,opacity:.45});
    cascade([...container.querySelectorAll(".option")],
      {y:[9,0],opacity:[.45,1],duration:230},39,40);
  }

  // Short, bounded travel keeps full-width rows in view when they replace a
  // multi-column grid. Cancel any pending row reveals before another switch.
  function catalog() {
    if (motionDisabled()) return;
    const rows=[...list.children];
    const visible=rows.filter(row=>{
      const rect=row.getBoundingClientRect();
      return rect.bottom>0 && rect.top<innerHeight;
    });
    for (const row of rows) StudyMotion.cancel(row);
    visible.forEach((row,i)=>{
      viewed.add(row.dataset.studyChapter);
      const from=list.dataset.mode==="list" ? "translateY(-9px)" : "translateY(16px) scale(.98)";
      play(row,[{transform:from,opacity:.32},{transform:"none",opacity:1}],335,i*34);
    });
  }

  // Horizontal adaptation of Aceternity Tracing Beam. Measure the lesson,
  // so the sidebar and related links never change the endpoint.
  const narrow=matchMedia("(max-width:790px)");
  let lesson,bar,footer;
  const measure=window.ResizeObserver && new ResizeObserver(queueScroll);
  function reader(host) {
    measure?.disconnect();
    lesson=host.querySelector(".lesson");
    bar=host.querySelector(".reader-bar");
    footer=host.querySelector(".reader-footer");
    if (lesson && bar && footer) {
      measure?.observe(lesson);
      measure?.observe(bar);
      measure?.observe(footer);
      queueScroll();
    }
  }
  function traceReading() {
    if (!lesson?.isConnected || !bar || !footer || motionDisabled() || root.dataset.view!=="lecture") return;
    const rail=narrow.matches ? footer : bar;
    const bounds=lesson.getBoundingClientRect();
    const top=header.getBoundingClientRect().bottom+(narrow.matches ? 0 : bar.offsetHeight);
    const available=innerHeight-top-footer.offsetHeight;
    const travel=bounds.height-available;
    if (travel<=0 || !rail.offsetWidth) {
      rail.removeAttribute("data-reading-trace");
      return;
    }
    const progress=Math.min(1,Math.max(0,(top-bounds.top)/travel));
    const position=progress.toFixed(4);
    if (rail.dataset.readingTrace===position) return;
    rail.dataset.readingTrace=position;
    rail.style.setProperty("--trace-progress",position);
  }

  function paintScroll() {
    scrollFrame=0;
    traceReading();
    header.toggleAttribute("data-ui-scrolled",scrollY>10);
    if (heroPlayed || home.hidden || document.hidden) return;
    const heroBox=hero.getBoundingClientRect();
    const top=Math.max(header.getBoundingClientRect().bottom,heroBox.top);
    const bottom=Math.min(innerHeight,heroBox.bottom,homeContent.getBoundingClientRect().top);
    if (!heroBox.height || bottom-top<Math.min(145,heroBox.height*.33)) return;
    heroPlayed=true;
    introduceCover();
  }

  function queueScroll() {
    if (!scrollFrame) scrollFrame=requestAnimationFrame(paintScroll);
  }

  function paintNav() {
    navFrame=0;
    const selected=nav.querySelector(":scope > a:is([aria-current='page'],[aria-current='location'])");
    if (!selected?.offsetWidth || !nav.offsetWidth) {
      nav.removeAttribute("data-ui-nav-mark");
      return;
    }
    const rail=nav.getBoundingClientRect();
    const tab=selected.getBoundingClientRect();
    const inset=Math.min(6,tab.width*.12);
    const x=tab.left-rail.left-nav.clientLeft+nav.scrollLeft+inset;
    const y=tab.bottom-rail.top-nav.clientTop+nav.scrollTop-2;
    const width=tab.width-2*inset;
    nav.style.setProperty("--ui-nav-transform","translate3d("+x+"px,"+y+"px,0) scaleX("+width+")");
    nav.setAttribute("data-ui-nav-mark","");
  }

  function queueNav() {
    if (!navFrame) navFrame=requestAnimationFrame(paintNav);
  }

  window.addEventListener("scroll",queueScroll,{passive:true});
  window.addEventListener("resize",()=>{queueScroll();queueNav();},{passive:true});
  window.addEventListener("hashchange",queueScroll);
  document.addEventListener("visibilitychange",()=>{cancelMotion();queueScroll();});
  document.addEventListener("study-preferences",()=>{cancelMotion();queueScroll();queueNav();});
  reduced.addEventListener("change",()=>{cancelMotion();queueScroll();queueNav();});

  const navigation=new MutationObserver(queueNav);
  navigation.observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-current"]});
  if ("ResizeObserver" in window) {
    const resize=new ResizeObserver(()=>{queueNav();queueScroll();});
    resize.observe(nav);
    resize.observe(header);
    resize.observe(hero);
  }
  new MutationObserver(cancelMotion).observe(root,{attributes:true,attributeFilter:["data-reduce-motion"]});

  if ("IntersectionObserver" in window) {
    const keyFor=target=>target.matches(".course-entry") ? target.dataset.studyChapter :
      target.id || target.className;
    const reveal=new IntersectionObserver(records=>{
      let count=0;
      for (const {target,isIntersecting} of records) {
        if (!isIntersecting || !target.isConnected || document.hidden) continue;
        reveal.unobserve(target);
        const key=keyFor(target);
        if (viewed.has(key)) continue;
        viewed.add(key);
        if (target.contains(document.activeElement)) continue;
        const delay=Math.min(4,count++)*72;
        if (target.matches(".course-entry") && list.dataset.mode==="cards") {
          play(target,[
            {opacity:.12,transform:"perspective(900px) translateY(38px) rotateX(-18deg) scale(.955)"},
            {opacity:1,transform:"none"}
          ],565,delay);
        } else enter(target,{offset:22,duration:430,opacity:.3,delay});
      }
    },{rootMargin:"0px 0px -28px 0px",threshold:.04});
    const observe=target=>{if (!viewed.has(keyFor(target))) reveal.observe(target);};
    for (const node of home.querySelectorAll(".home-demo,.home-task,.weekly-board,#updates-card")) observe(node);
    for (const card of list.children) observe(card);
    new MutationObserver(records=>{
      for (const {removedNodes,addedNodes} of records) {
        for (const node of removedNodes) if (node instanceof HTMLElement) reveal.unobserve(node);
        for (const node of addedNodes) if (node instanceof HTMLElement) observe(node);
      }
    }).observe(list,{childList:true});
  }

  const counts=[...document.querySelectorAll("[data-traffic-value]")];
  const countsBefore=new Map(counts.map(value=>[value,value.textContent]));
  const numeric=value=>/^\d[\d,]*$/.test(value);
  const traffic=new MutationObserver(()=>{
    for (const value of counts) {
      const previous=countsBefore.get(value);
      const next=value.textContent;
      countsBefore.set(value,next);
      if (previous!==next && numeric(previous) && numeric(next)) {
        StudyInterface.animate(value, { y: [5, 0], opacity: [.55, 1], duration: 220 });
      }
    }
  });
  for (const value of counts) traffic.observe(value,{childList:true,characterData:true,subtree:true});

  const disclosures="#updates-history,.lesson-compare,.lesson-exam-links details,.practice-refine,.source-notes,"+
    ".archive-question-nav,.archive-paper-nav,.alg-source,.exam-answer-compare-disclosure,.bfs-workspace .c6-grammar-reference";
  const userOpen=new WeakSet();
  document.addEventListener("click",event=>{
    const summary=event.target.closest?.("summary");
    const details=summary?.parentElement;
    if (!details?.matches(disclosures) || details.open || event.target.closest("a,button,input,select,textarea")) return;
    userOpen.add(details);
    requestAnimationFrame(()=>{if (!details.open) userOpen.delete(details);});
  },{capture:true});
  document.addEventListener("toggle",event=>{
    const details=event.target;
    if (!userOpen.delete(details) || !details.open) return;
    for (const part of details.children) {
      if (part.localName!=="summary" && !part.hidden) enter(part,{duration:170,opacity:.69,offset:4});
    }
  },{capture:true});

  function page(container) {
    const elements=container.id==="past-exams"
      ? [".past-exams-heading",".past-tools",".archive-index",".past-paper > header"]
      : [".review-heading",".review-filters",".review-empty:not([hidden]),.review-items > li:first-child"];
    for (const selector of elements) {
      const target=container.querySelector(selector);
      if (target?.getBoundingClientRect().top<innerHeight) enter(target,{duration:170,opacity:.74,offset:2});
    }
  }

  function binaryStep(cells) {
    cells.forEach((cell,i)=>{
      const state=cell.dataset.demoState;
      const transform=state==="found" ? "translateY(-12px) scale(1.08)" :
        state==="compare" ? "translateY(-8px)" : state==="out" ? "translateY(5px) scale(.9)" : "none";
      play(cell,[{transform:"none"},{transform,offset:.43},{transform:"none"}],410,i*26);
    });
  }

  function confirmSave(button) {
    play(button,[{transform:"scale(.96)"},{transform:"scale(1.055)",offset:.44},{transform:"none"}],310);
  }

  function answer(feedback) {
    const mark=feedback.querySelector(".ui-practice-mark");
    const frames=feedback.classList.contains("good")
      ? [{transform:"scale(.83)"},{transform:"scale(1.15)",offset:.51},{transform:"none"}]
      : [{transform:"none"},{transform:"translateX(-2px)",offset:.25},
        {transform:"translateX(2px)",offset:.5},{transform:"translateX(-1px)",offset:.68},{transform:"none"}];
    play(mark,frames,190);
  }

  queueNav();
  queueScroll();
  return {page,answer,catalog,reader,readingWeek,finder,nextQuestion,confirmSave,binaryStep};
})();
