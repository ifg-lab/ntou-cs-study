"use strict";

const StudyArt = (() => {
  const TAU=2*Math.PI;
  const clamp=value=>Math.max(0,Math.min(1,value));
  const ease=p=>1-(1-p)**3;
  const gold="#edbd89",line="#467778";
  const thumbnailSize=[168,100];

  function path(ctx,points,{fill,stroke,width=1,closed=false}={}) {
    ctx.beginPath();
    points.forEach(([x,y],index)=>index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (closed) ctx.closePath();
    if (fill) {ctx.fillStyle=fill;ctx.fill();}
    if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }

  function dot(ctx,x,y,r,fill,stroke) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,TAU);
    ctx.fillStyle=fill;
    ctx.fill();
    if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  }

  function rect(ctx,x,y,w,h,r,fill,stroke) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle=fill;
    ctx.fill();
    if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  }

  function along(points,progress) {
    const lengths=points.slice(1).map(([x,y],index)=>Math.hypot(x-points[index][0],y-points[index][1]));
    let offset=clamp(progress)*lengths.reduce((sum,length)=>sum+length,0);
    for (const [index,length] of lengths.entries()) {
      if (offset<=length) {
        const [x,y]=points[index], [toX,toY]=points[index+1];
        const fraction=length ? offset/length : 0;
        return [x+(toX-x)*fraction,y+(toY-y)*fraction];
      }
      offset-=length;
    }
    return points.at(-1);
  }

  function glow(ctx,x,y,r,color) {
    const halo=ctx.createRadialGradient(x,y,0,x,y,r);
    halo.addColorStop(0,color);
    halo.addColorStop(1,"transparent");
    dot(ctx,x,y,r,halo);
  }

  function fit(canvas,w,h,draw) {
    const {clientWidth,clientHeight}=canvas;
    const ctx=canvas.getContext("2d");
    if (!clientWidth || !clientHeight || !ctx) return;
    const pixelRatio=Math.min(devicePixelRatio || 1,2);
    const width=Math.round(clientWidth*pixelRatio),height=Math.round(clientHeight*pixelRatio);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    const scale=Math.min(width/w,height/h);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.setTransform(scale,0,0,scale,(width-w*scale)/2,(height-h*scale)/2);
    ctx.lineCap="round";
    ctx.lineJoin="round";
    draw(ctx);
  }

  const chips=[
    [-137,-97,69,32,9],[-131,-39,58,28,9], [113,-109,88,35,12], [119,93,65,41,11],
    [-146,108,83,26,9],[183,14,28,56,12],[-181,34,25,53,8],[34,123,69,24,7],
    [39,-131,45,21,7]
  ];
  const paths=[
    [[-101,-27],[-128,-27],[-142,-14],[-203,-14]],
    [[-100,13],[-126,13],[-146,34],[-178,34]],
    [[-100,37],[-123,37],[-145,59],[-206,59]],
    [[-72,66],[-72,93],[-98,119],[-147,119]],
    [[-34,66],[-34,114],[-45,126],[-93,126]],
    [[7,67],[7,93],[34,123]],
    [[38,27],[80,27],[97,43],[153,43],[178,16]],
    [[39,47],[61,47],[91,77],[135,77]],
    [[40,-44],[75,-44],[104,-74],[175,-74],[196,-96]],
    [[37,-24],[89,-24],[110,-44],[200,-44]],
    [[5,-68],[5,-111],[17,-128],[58,-128]],
    [[-49,-67],[-49,-115],[-64,-130],[-173,-130]],
    [[-74,-68],[-74,-86],[-90,-101],[-165,-101]],
    [[-207,-86],[-182,-86],[-166,-72],[-119,-72]]
  ];
  const holes=[[-207,-144],[205,-144],[205,145],[-208,145]];
  const bevel=(x,y,c)=>[[-x+c,-y],[x-c,-y],[x,-y+c],[x,y-c],[x-c,y],[-x+c,y],[-x,y-c],[-x,-y+c]];

  function heroDrawing(ctx,progress,mobile) {
    const p=ease(progress);
    const angle=mobile ? .54 : .53-.18*p;
    const pitch=mobile ? .53 : .57-.08*p;
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const centerX=mobile ? 440 : 444-22*p;
    const centerY=302-22*(mobile ? 0 : p);
    const point=([x,y,z=0])=>[centerX+x*cos-y*sin,centerY+(x*sin+y*cos)*pitch-z];
    const poly=(points,style)=>path(ctx,points.map(point),style);
    const plane=(points,z)=>points.map(([x,y])=>[x,y,z]);

    const base=bevel(242,181,20);
    const traces=bevel(231,169,18);
    const gap=p*16;
    const shadow=ctx.createRadialGradient(444,392,10,444,392,270);
    shadow.addColorStop(0,"#030c16c9");
    shadow.addColorStop(1,"#09162000");
    ctx.save();
    ctx.translate(0,167);
    ctx.scale(1,.59);
    dot(ctx,444,375,334,shadow);
    ctx.restore();

    function slab(outline,top,depth,palette) {
      for (const k of [2,3,4,5,6]) {
        const a=outline[k],b=outline[k+1];
        poly(plane([a,b],top).concat(plane([b,a],top-depth)),{
          fill:k<4 ? palette[1] : palette[2],stroke:palette[3],width:.8,closed:true
        });
      }
      poly(plane(outline,top),{fill:palette[0],stroke:palette[3],width:1.15,closed:true});
    }
    slab(base,-55-gap,10,["#173b47","#122632","#0e2930","#5a8c84"]);
    poly(plane(bevel(223,163,17),-55-gap),{closed:true,stroke:"#5b827e",width:.8});
    for (const x of [-182,-105,-28,48,125,199]) {
      poly([[x,-142,-55-gap],[x,-85,-55-gap],[x+21,-65,-55-gap],[x+21,142,-55-gap]],{
        stroke:"#387071",width:1.3
      });
    }

    for (const [x,y] of holes) {
      poly([[x,y,-55-gap],[x,y,-19]],{stroke:"#8f775a",width:5});
      poly([[x,y,-55-gap],[x,y,-19]],{stroke:gold,width:1.1});
    }
    slab(traces,-27-gap*.35,6,["#21494a","#153737","#182f38","#6f9b8c"]);
    poly(plane(bevel(216,153,11),-27-gap*.35),{closed:true,stroke:"#497b71",width:1});
    for (const x of [-162,-107,-53,0,53,107,162]) {
      poly([[x,-145,-27],[x,-119,-27],[x+13,-103,-27]],{stroke:"#90b8aa",width:1.3});
      poly([[x,140,-27],[x,127,-27],[x-14,112,-27]],{stroke:"#90b8aa",width:1.3});
    }

    for (const [x,y] of holes) {
      poly([[x,y,-27-gap*.35],[x,y,-3]],{stroke:"#b58d65",width:4.7});
      poly([[x,y,-27-gap*.35],[x,y,-3]],{stroke:"#f1bf8a",width:1});
    }
    const board=ctx.createLinearGradient(190,120,670,470);
    board.addColorStop(0,"#3b8279");
    board.addColorStop(.45,"#245557");
    board.addColorStop(1,"#122f40");
    slab(base,0,8,[board,"#16353e","#102936","#83ada0"]);
    poly(plane(bevel(226,164,14),1),{closed:true,stroke:"#85b0a2",width:1});
    poly(plane(bevel(217,154,13),1),{closed:true,stroke:"#4d887f",width:1});
    for (let x=-201;x<=210;x+=16) {
      for(let y=-145;y<=145;y+=15) {
        if (Math.abs(x+30)<88 && Math.abs(y)<82) continue;
        const [px,py]=point([x,y,1]);
        dot(ctx,px,py,.95,"#abcdb17a");
      }
    }

    paths.forEach((route,index)=>{
      const points=plane(route,2).map(point);
      path(ctx,points,{stroke:index%3===0 ? "#b79073" : "#65a69a",width:index%3===0 ? 1.5 : 1.1});
      dot(ctx,...points.at(-1),2.2,index%3===0 ? gold : "#a6d5c0");
      if (index%3===0 || index===4) {
        const progress=clamp(p*1.31-(index%5)*.07+.14);
        const [x,y]=along(points,progress);
        glow(ctx,x,y,14,"#e2ffc5c9");
        dot(ctx,x,y,2.75,"#f4ffd3");
      }
    });

    for (const [x,y] of holes) {
      const [px,py]=point([x,y,2]);
      ctx.save();
      ctx.translate(px,py);
      ctx.scale(1,pitch);
      dot(ctx,0,0,9,"#c59672","#f4c7a4");
      dot(ctx,0,0,5.2,"#122834");
      ctx.restore();
    }

    function box(x,y,w,h,z,colors,zBase=2) {
      const coords=plane(bevel(w/2,h/2,Math.min(w,h)*.13),z);
      const outline=coords.map(([a,b])=>[a+x,b+y]);
      slab(outline,z,z-zBase,colors);
    }

    for (let i=-5;i<=5;i++) {
      const offset=i*11.4;
      for (const side of [-1,1]) {
        poly([[-30+side*64,offset,4],[-30+side*77,offset,2],[-30+side*83,offset,2]],{stroke:"#e3aa71",width:3.8});
        poly([[-30+offset,side*61,4],[-30+offset,side*75,2],[-30+offset,side*82,2]],{stroke:"#e3aa71",width:3.8});
      }
    }
    [...chips].sort(([x,y],[a,b])=>(x-a)*sin+(y-b)*cos).forEach(([x,y,w,h,z])=>{
      for (let o=-w/2+10;o<w/2-5;o+=11) {
        poly([[x+o,y-h/2-5,2],[x+o,y+h/2+5,2]],{stroke:"#d0a488",width:2});
      }
      box(x,y,w,h,z,["#244453","#102733","#172f38","#76a19d"]);
      poly(plane([[x-w/3,y-1],[x+w/3,y-1]],z+.2),{stroke:"#81b0ad",width:1});
    });
    box(-30,0,145,138,12,["#395556","#15262d","#163437","#8fa697"]);
    box(-30,0,130,122,24,["#2e4e56","#0e2433","#1b343c","#a3c0af"],12);
    const metal=ctx.createLinearGradient(345,225,560,340);
    metal.addColorStop(0,"#f0c29c");
    metal.addColorStop(.38,"#e1b48a");
    metal.addColorStop(1,"#956d58");
    box(-30,0,103,98,28,[metal,"#815c53","#86624c","#fdddb5"],24);
    box(-30,0,78,73,31,["#142c37","#143039","#122631","#f0c59d"],28);
    poly(plane([[-64,-26],[-63,-30],[-57,-33],[-13,-33]],31.1),{stroke:"#7ea9a1",width:1.1});
    ctx.save();
    const [labelX,labelY]=point([-30,1,31.2]);
    ctx.transform(cos,sin*pitch,-sin,cos*pitch,labelX,labelY);
    ctx.font="700 27px Consolas,monospace";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillStyle="#f7dabc";
    ctx.fillText("CPU",0,-6);
    ctx.font="700 8px Consolas,monospace";
    ctx.letterSpacing="2px";
    ctx.fillStyle="#a2c9be";
    ctx.fillText("PROCESSOR",0,18);
    ctx.restore();

    [[189,-109],[-189,-107],[171,120],[-185,77]].forEach(([x,y],index)=>{
      const [px,py]=point([x,y,8]);
      const radius=12+8*clamp(p*3-index*.24);
      glow(ctx,px,py,radius,"#ddffbc9d");
      dot(ctx,px,py,2.1,"#eaffc5");
    });
  }

  const stages=[
    {nodes:[[30,50],[84,50],[138,50]],links:[[0,1],[1,2]],glyphs:["IN","∧","OUT"],accent:"#e6ba96"},
    {nodes:[[37,37],[68,37],[99,37],[130,37],[84,74]],links:[[0,4],[1,4],[2,4],[3,4]],glyphs:["0","1","0","1","M"],accent:"#b2d9f2"},
    {nodes:[[34,51],[83,32],[83,70],[134,51]],links:[[0,1],[0,2],[1,3],[2,3]],glyphs:["PC","IR","ALU","↗"],accent:"#eac298"},
    {nodes:[[31,51],[66,51],[101,51],[136,51]],links:[[0,1],[1,2],[2,3]],glyphs:["P1","P2","P1","P2"],accent:"#e7baac"},
    {nodes:[[32,59],[81,35],[135,59],[81,77]],links:[[0,1],[1,2],[1,3]],glyphs:["01","SW","IP","02"],accent:"#8fdcc6"},
    {nodes:[[84,24],[50,50],[118,50],[30,77],[70,77],[98,77],[138,77]],links:[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]],glyphs:["13","4","24","2","7","18","31"],accent:"#edbf95",round:true},
    {nodes:[[84,25],[47,54],[122,54],[28,79],[66,79]],links:[[0,1],[0,2],[1,3],[1,4]],glyphs:["+","*","z","x","y"],accent:"#b3d8f1",round:true},
    {nodes:[[33,51],[84,51],[135,51]],links:[[0,1],[1,2]],glyphs:["id","data","∅"],accent:"#bcd6a8"},
    {nodes:[[31,33],[31,69],[86,51],[139,51]],links:[[0,2],[1,2],[2,3]],glyphs:["ID","FK","JOIN","SQL"],accent:"#c7b9f3"}
  ];

  function thumbnail(ctx,scene,progress) {
    const {nodes,links,glyphs,accent,round}=scene;
    const surface=ctx.createLinearGradient(3,0,168,100);
    surface.addColorStop(0,"#152d38");
    surface.addColorStop(1,"#21444a");
    ctx.fillStyle=surface;
    ctx.fillRect(0,0,168,100);
    for(let x=7;x<168;x+=12) for(let y=7;y<100;y+=12) dot(ctx,x,y,.68,"#96c7c05f");
    links.forEach(([a,b],index)=>{
      path(ctx,[nodes[a],nodes[b]],{stroke:line,width:1.5});
      const amount=clamp(progress*1.65-index*.13);
      if (amount>0) path(ctx,[nodes[a],along([nodes[a],nodes[b]],amount)],{stroke:accent,width:1.55});
      if (amount>0 && amount<1) {
        const [x,y]=along([nodes[a],nodes[b]],amount);
        dot(ctx,x,y,2.5,"#f3ffe5");
      }
    });
    nodes.forEach(([x,y],index)=>{
      const hit=index===0 || progress>(index+1)/(nodes.length+1);
      const fill=hit ? accent : "#254750";
      if (round) dot(ctx,x,y,10.5,fill,accent);
      else rect(ctx,x-13,y-10.5,26,21,4,fill,accent);
      ctx.fillStyle=hit ? "#1b2b33" : "#eef9f5";
      ctx.font="700 10px Consolas,monospace";
      ctx.textAlign="center";
      ctx.textBaseline="middle";
      ctx.fillText(glyphs[index],x,y+.7);
    });
  }

  const motionReady=window.matchMedia("(hover: none), (pointer: coarse)");
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const observed=new Map();
  const replayed=new Set();
  const motionOff=()=>StudyPreferences.motionReduced();

  function paintThumbnail(canvas,p) {
    const scene=stages[Number(canvas.dataset.artChapter)-1];
    if (scene) fit(canvas,...thumbnailSize,ctx=>thumbnail(ctx,scene,p));
  }

  function play(canvas) {
    const state=observed.get(canvas);
    if (!state) return;
    cancelAnimationFrame(state.frame);
    if (motionOff()) {paintThumbnail(canvas,.85);return;}
    const start=performance.now();
    function frame(time) {
      if (!canvas.isConnected || !canvas.clientWidth) return;
      const p=clamp((time-start)/850);
      paintThumbnail(canvas,ease(p));
      if (p<1 && !motionOff()) state.frame=requestAnimationFrame(frame);
    }
    state.frame=requestAnimationFrame(frame);
  }

  const visibility="IntersectionObserver" in window ? new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting || !motionReady.matches || motionOff() || replayed.has(target.dataset.artChapter)) continue;
      replayed.add(target.dataset.artChapter);
      play(target);
    }
  },{threshold:.6}) : null;
  const resize="ResizeObserver" in window ? new ResizeObserver(entries=>{
    for (const {target} of entries) paintThumbnail(target,.8);
  }) : null;

  function observe(host) {
    for (const [canvas,{frame}] of observed) {
      if (canvas.isConnected) continue;
      cancelAnimationFrame(frame);
      resize?.unobserve(canvas);
      visibility?.unobserve(canvas);
      observed.delete(canvas);
    }
    for (const canvas of host.querySelectorAll("canvas[data-art-chapter]")) {
      if (observed.has(canvas)) continue;
      observed.set(canvas,{frame:0});
      paintThumbnail(canvas,.8);
      resize?.observe(canvas);
      visibility?.observe(canvas);
      const card=canvas.closest("a");
      card?.addEventListener("pointerenter",event=>{if(event.pointerType==="mouse")play(canvas);});
      card?.addEventListener("focus",()=>play(canvas));
    }
  }

  const cover=document.querySelector("#home-board");
  const small=window.matchMedia("(max-width: 680px)");
  const paintCover=progress=>{
    if (cover) fit(cover,880,small.matches ? 390 : 600,ctx=>{
      if (small.matches) ctx.translate(0,-116);
      heroDrawing(ctx,motionOff() ? 0 : progress,small.matches);
    });
  };
  const coverPosition=()=>Number(cover?.closest("#home").style.getPropertyValue("--cover-progress")) || 0;

  function refresh() {
    paintCover(coverPosition());
    if (!motionOff()) return;
    for (const [canvas,{frame}] of observed) {
      cancelAnimationFrame(frame);
      paintThumbnail(canvas,.8);
    }
  }
  document.addEventListener("study-preferences",refresh);
  reduced.addEventListener("change",refresh);
  if (cover && "ResizeObserver" in window) new ResizeObserver(()=>paintCover(coverPosition())).observe(cover);
  paintCover(0);

  return {observe,paintCover};
})();
