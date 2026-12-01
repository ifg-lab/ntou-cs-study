"use strict";

const StudyExamStudio = (() => {
  function index(root, escape){
    const papers=StudyPastExams.papersForPractice();
    root.innerHTML='<p class="studio-task">選擇一份收錄的原卷。交卷前可以換題、畫圖、離開後繼續；交卷後逐題對照詳解和給分要點。</p>'+
      '<div class="studio-paper-list">'+papers.map(paper=>{
        const state=StudyExamDrafts.load(paper.id);
        const drafts=Object.values(state?.answers??{}).some(value=>value.trim())||Object.values(state?.sketches??{}).some(strokes=>strokes.length);
        return '<article class="studio-card"><p class="studio-kicker">'+(paper.chapterNames.map(escape).join(" · ")||"綜合題")+'</p><h2>'+escape(paper.label)+'</h2>'+
          '<p>'+paper.questions+' 大題 · '+paper.points+' 分'+(state?.submitted?' · 已交卷':drafts?' · 有草稿':'')+'</p>'+
          '<div class="studio-actions"><a class="btn" href="#past-exams/'+paper.id+'/mock">'+(state?.submitted?'查看訂正':drafts?'繼續作答':'開始作答')+'</a>'+
          '<a class="utility" href="#past-exams/'+paper.id+'">翻閱原題</a></div></article>';
      }).join("")+'</div>';
  }
  function paperNav(questions, submitted){
    return '<nav class="studio-paper-nav" aria-label="整卷題號"><div><strong>'+(submitted?'跳到要訂正的題目':'跳到要作答的題目')+'</strong><p data-exam-count aria-live="off"></p></div>'+
      '<div class="studio-paper-numbers">'+questions.map((q,index)=>'<button type="button" class="utility" data-exam-jump="'+(index+1)+'" aria-label="第 '+(index+1)+' 題" title="原卷第 '+q.number+' 題">'+(index+1)+'</button>').join("")+'</div><a class="utility" href="#studio/exam">換一份考卷</a></nav>';
  }
  function sketchMarkup(index, strokes, submitted){
    if(submitted&&!strokes?.length)return "";
    return '<details class="studio-sketch" data-exam-sketch="'+index+'"><summary>畫圖作答'+(strokes?.length?' · 已有筆跡':'')+'</summary>'+
      '<div class="studio-sketch-body"><canvas width="800" height="440" role="img" aria-label="第 '+index+' 題手繪作答"></canvas>'+
      (submitted?"":'<div class="studio-actions"><button type="button" class="utility" data-sketch-undo>復原</button><button type="button" class="utility" data-sketch-redo>重做</button><button type="button" class="utility" data-sketch-clear>清空</button></div><p>用滑鼠或手寫筆繪圖。觸控裝置可直接用手指畫。也可以在上方文字欄用文字作答。</p><p role="status"></p>')+'</div></details>';
  }
  function bindSketches(root, draft, keep, refresh){
    for(const details of root.querySelectorAll("[data-exam-sketch]")){
      const key=details.dataset.examSketch, canvas=details.querySelector("canvas"), ctx=canvas.getContext("2d");
      if(!ctx)continue;
      let now=draft.sketches[key]??[], undone=[], active;
      const undo=details.querySelector("[data-sketch-undo]"),redo=details.querySelector("[data-sketch-redo]"),clear=details.querySelector("[data-sketch-clear]");
      const width=canvas.width,height=canvas.height;
      const pixel=([x,y])=>[x*width/1000,y*height/1000];
      const stroke=points=>{
        if(!points.length)return;
        const [x,y]=pixel(points[0]);
        ctx.beginPath();ctx.moveTo(x,y);
        if(points.length===1)ctx.lineTo(x+.1,y);
        for(const point of points.slice(1))ctx.lineTo(...pixel(point));
        ctx.stroke();
      };
      function paint(){
        ctx.clearRect(0,0,width,height);
        ctx.strokeStyle="#213649";ctx.lineWidth=3.25;ctx.lineJoin=ctx.lineCap="round";
        now.forEach(stroke);
        if (active) stroke(active.points);
        if(!undo)return;
        undo.disabled=!now.length;redo.disabled=!undone.length;clear.disabled=!now.length;
      }
      details.querySelector("summary").textContent="畫圖作答"+(now.length?" · 已有筆跡":"");
      details.open=Boolean(draft.submitted && now.length);
      paint();
      if(draft.submitted)continue;
      const status=details.querySelector("[role=status]");
      function save(){
        draft.sketches[key]=now;
        status.textContent=keep()?"已儲存筆跡。":"無法寫入本機，請在離開前備份。",
        clear.textContent="清空";delete clear.dataset.confirm;details.querySelector("summary").textContent="畫圖作答"+(now.length?" · 已有筆跡":"");
        paint();refresh();
      }
      function point(event,bounds){
        const cap=value=>Math.round(Math.max(0,Math.min(1,value))*1000);
        return [cap((event.clientX-bounds.left)/bounds.width),cap((event.clientY-bounds.top)/bounds.height)];
      }
      canvas.addEventListener("pointerdown",event=>{
        if(active||event.button!==0||!event.isPrimary)return;
        if(now.length>=60){status.textContent="畫布已到筆畫上限。請復原幾筆或改在作答欄補充。";return;}
        const bounds=canvas.getBoundingClientRect();
        active={id:event.pointerId,bounds,points:[point(event,bounds)]};canvas.setPointerCapture(event.pointerId);
        event.preventDefault();paint();
      });
      canvas.addEventListener("pointermove",event=>{
        if(active?.id!==event.pointerId)return;
        const samples=event.getCoalescedEvents?.();
        for(const sample of samples?.length?samples:[event]){
          if(active.points.length===240)break;
          const next=point(sample,active.bounds),old=active.points.at(-1);
          if(Math.hypot(next[0]-old[0],next[1]-old[1])>=5)active.points.push(next);
        }
        paint();
      });
      const finish=event=>{
        if(active?.id!==event.pointerId)return;
        now=[...now,active.points];active=null;undone=[];save();
      };
      canvas.addEventListener("pointerup",finish);
      canvas.addEventListener("lostpointercapture",finish);
      canvas.addEventListener("pointercancel",()=>{active=null;paint();});
      undo.onclick=()=>{undone.push(now.at(-1));now=now.slice(0,-1);save();};
      redo.onclick=()=>{now=[...now,undone.pop()];save();};
      clear.onclick=()=>{
        if(clear.dataset.confirm!=="true"){clear.dataset.confirm="true";clear.textContent="確認清空";return;}
        now=[];undone=[];save();
      };
    }
  }
  return { index, paperNav, sketchMarkup, bindSketches };
})();
