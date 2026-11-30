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
  let heroPlayed=false;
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
  }

  function paintScroll() {
    scrollFrame=0;
    header.toggleAttribute("data-ui-scrolled",scrollY>10);
    if (heroPlayed || home.hidden || document.hidden) return;
    const heroBox=hero.getBoundingClientRect();
    const top=Math.max(header.getBoundingClientRect().bottom,heroBox.top);
    const bottom=Math.min(innerHeight,heroBox.bottom,homeContent.getBoundingClientRect().top);
    if (!heroBox.height || bottom-top<Math.min(145,heroBox.height*.33)) return;
    heroPlayed=true;
    enter(hero.querySelector(".home-art"),{duration:270,offset:6,opacity:.58});
    if (!hero.querySelector(".home-actions :focus-visible")) {
      enter(hero.querySelector(".home-actions"),{duration:220,offset:5,delay:64});
    }
  }

  function queueScroll() {
    if (!scrollFrame) scrollFrame=requestAnimationFrame(paintScroll);
  }

  function paintNav() {
    navFrame=0;
    const selected=nav.querySelector("a:is([aria-current='page'],[aria-current='location'])");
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
    const keyFor=target=>target.dataset.studyChapter || target.id || target.className;
    const reveal=new IntersectionObserver(records=>{
      for (const {target,isIntersecting} of records) {
        if (!isIntersecting || !target.isConnected || document.hidden) continue;
        reveal.unobserve(target);
        const key=keyFor(target);
        if (viewed.has(key)) continue;
        viewed.add(key);
        if (!target.contains(document.activeElement)) enter(target,{offset:7,duration:235,opacity:.63});
      }
    },{rootMargin:"0px 0px -28px 0px",threshold:.04});
    const observe=target=>{if (!viewed.has(keyFor(target))) reveal.observe(target);};
    observe(home.querySelector(".home-study-routes"));
    observe(home.querySelector("#updates-card"));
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
      if (previous!==next && numeric(previous) && numeric(next)) play(value,[{opacity:.48},{opacity:1}],170);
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
  return {page,answer};
})();
