"use strict";

const StudyMotion = (() => {
  const active = new WeakMap();
  const ease = "cubic-bezier(.2,.72,.24,1)";

  function cancel(element) {
    active.get(element)?.cancel();
    active.delete(element);
  }

  function run(element,frames,duration=280,delay=0) {
    cancel(element);
    if (StudyPreferences.motionReduced() || !element.animate) return;
    const motion=element.animate(frames,{duration,delay,easing:ease,fill:"backwards"});
    active.set(element,motion);
    return motion;
  }

  function enter(element,offset=7) {
    if (element) return run(element,[
      {opacity:.45,transform:"translateY("+offset+"px)"},
      {opacity:1,transform:"none"}
    ],230);
  }

  function middle(rect) {
    return [rect.left+rect.width/2,rect.top+rect.height/2];
  }

  function transfer(container,label,from,to,{delay=0,duration=380,reverse=false,trace=false}={}) {
    if (!from || !to || StudyPreferences.motionReduced() || !container.animate) return;
    const [x,y]=middle(from),[endX,endY]=middle(to);
    const host=container.getBoundingClientRect();
    if (!host.width || !from.width || !to.width) return;
    const token=document.createElement("span");
    token.className="study-motion-token";
    token.setAttribute("aria-hidden","true");
    token.textContent=label;
    token.style.left=(x-host.left)+"px";
    token.style.top=(y-host.top)+"px";
    const shift=(a,b)=>"translate("+a+"px,"+b+"px)";
    const dx=endX-x,dy=endY-y;
    let guide;
    if (trace) {
      guide=document.createElement("span");
      guide.className="study-motion-link";
      guide.setAttribute("aria-hidden","true");
      guide.style.left=token.style.left;
      guide.style.top=token.style.top;
      guide.style.width=Math.hypot(dx,dy)+"px";
      guide.style.rotate=Math.atan2(dy,dx)+"rad";
      container.append(guide);
      run(guide,[{opacity:0},{opacity:.68,offset:.42},{opacity:0}],duration,delay);
    }
    container.append(token);
    const flight=run(token,[
      {transform:shift(0,0),opacity:.72},
      {transform:shift(dx*.55,dy*.55-(trace ? 0 : 14)),opacity:1,offset:.55},
      {transform:shift(dx,dy),opacity:.65}
    ],duration,delay);
    if (reverse) token.dataset.returning="";
    const remove=()=>{token.remove();guide?.remove();};
    flight.finished.then(remove,remove);
    return token;
  }

  function clearTransfers(host) {
    host.querySelectorAll(":scope > :is(.study-motion-token,.study-motion-link)").forEach(node=>{cancel(node);node.remove();});
  }

  function settle() {
    if (!StudyPreferences.motionReduced()) return;
    document.getAnimations().forEach(animation=>{
      const target=animation.effect?.target;
      if (target && active.get(target)===animation) cancel(target);
    });
  }
  document.addEventListener("study-preferences",settle);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",settle);

  return {run,enter,cancel,transfer,clearTransfers};
})();
