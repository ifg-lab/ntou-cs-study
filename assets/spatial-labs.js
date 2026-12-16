"use strict";

const StudySpatial = (() => {
  const esc = StudySite.escape;
  const colors = {
    mint: "#75ead2", blue: "#81baff", gold: "#ffc480", rose: "#ff91a9",
    violet: "#c6afff", neutral: "#59788f", dim: "#364d63", text: "#edf7ff"
  };
  const hueFor = color => colors[color] ?? (/^#[a-f0-9]{6}$/i.test(color ?? "") ? color : colors.neutral);
  const desktop = matchMedia("(min-width: 801px) and (pointer: fine)");
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
  const tint = (hex, amount, dark = "#101d2d") => {
    const rgb = (value, i) => parseInt(value.slice(i * 2 + 1, i * 2 + 3), 16);
    return "rgb(" + [0, 1, 2].map(i => Math.round(rgb(hex, i) * amount + rgb(dark, i) * (1 - amount))).join(",") + ")";
  };

  function createBoard(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return { draw() {}, hit() {} };
    let hits = [];
    let width, height, ratio;
    const point = ([x, y, z], view) => {
      const yaw = view.yaw, pitch = view.pitch;
      const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
      const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
      const y1 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
      const depth = y * Math.sin(pitch) + z1 * Math.cos(pitch);
      const scale = Math.min(width / 19, height / 10.5) * view.zoom;
      const perspective = 32 / (32 - depth);
      return [width / 2 + x1 * scale * perspective, height * .53 - y1 * scale * perspective, depth];
    };

    function polygon(points, fill, stroke, lineWidth = 1) {
      ctx.beginPath();
      points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
    }

    function draw(scene, view, selected) {
      const size = canvas.getBoundingClientRect();
      if (!size.width || !size.height) return;
      const nextRatio = Math.min(devicePixelRatio || 1, 2);
      if (width !== size.width || height !== size.height || ratio !== nextRatio) {
        [width, height, ratio] = [size.width, size.height, nextRatio];
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      hits = [];
      const drawingView = { ...view, zoom: view.zoom * (scene.magnification ?? 1) };
      const project = point3d => point(scene.focus ? point3d.map((value, axis) => value - scene.focus[axis]) : point3d, drawingView);
      const background = ctx.createRadialGradient(width * .47, height * .23, 10, width * .5, height * .4, width * .7);
      background.addColorStop(0, "#182d44");
      background.addColorStop(1, "#0a1320");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);

      const floor = -1.3;
      const corners = [[-11, floor, -7], [11, floor, -7], [11, floor, 7], [-11, floor, 7]];
      polygon(corners.map(project), "#15273a", "#2b4a60");
      for (let x = -10; x <= 10; x++) polygon([[x, floor, -7], [x, floor, 7]].map(project), null,
        x === 0 ? "#36596e" : "#20384b");
      for (let z = -6; z <= 6; z++) polygon([[-11, floor, z], [11, floor, z]].map(project), null,
        z === 0 ? "#36596e" : "#20384b");

      function paintTraces() {
        for (const line of scene.lines ?? []) {
          const hue = hueFor(line.color);
          const points = line.points.map(project);
          ctx.save();
          if (line.dashed) ctx.setLineDash([5, 7]);
          if (line.glow) { ctx.shadowColor = hue; ctx.shadowBlur = 9; }
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          polygon(points, null, line.quiet ? tint(hue, .55) : hue, line.glow ? 2.7 : 1.3);
          ctx.restore();
          if (line.arrow && points.length > 1) {
            const [x2, y2] = points.at(-1), [x1, y1] = points.at(-2);
            const angle = Math.atan2(y2 - y1, x2 - x1);
            polygon([[x2, y2], [x2 - 8 * Math.cos(angle - .52), y2 - 8 * Math.sin(angle - .52)],
              [x2 - 8 * Math.cos(angle + .52), y2 - 8 * Math.sin(angle + .52)]], hue);
          }
        }
      }
      const faces = [];
      for (const box of scene.boxes ?? []) {
        const [x, y, z] = box.at;
        const [dx, dy, dz] = box.size.map(value => value / 2);
        const vertices = [
          [x-dx,y-dy,z-dz], [x+dx,y-dy,z-dz], [x+dx,y-dy,z+dz], [x-dx,y-dy,z+dz],
          [x-dx,y+dy,z-dz], [x+dx,y+dy,z-dz], [x+dx,y+dy,z+dz], [x-dx,y+dy,z+dz]
        ].map(project);
        for (const [indices, light] of [
          [[4,5,6,7], .77], [[3,7,6,2], .44], [[1,5,4,0], .41],
          [[2,6,5,1], .30], [[0,4,7,3], .36], [[0,3,2,1], .22]
        ]) {
          const points = indices.map(i => vertices[i]);
          const [a,b,c] = points;
          if ((b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]) < .01) continue;
          faces.push({ points, depth: points.reduce((sum, p) => sum + p[2], 0) / points.length, light, box });
        }
      }
      faces.sort((a,b) => a.depth - b.depth);
      function paintFace({ points, light, box }) {
        const active = box.active || (box.id && box.id === selected);
        const hue = hueFor(box.color ?? "blue");
        ctx.save();
        ctx.globalAlpha = box.alpha ?? 1;
        if (active && light > .7) { ctx.shadowColor = hue; ctx.shadowBlur = 14; }
        polygon(points, tint(hue, active ? Math.min(.92, light + .18) : light),
          tint(hue, active ? 1 : .67), active ? 1.25 : .8);
        ctx.restore();
      }
      for (const face of faces) if (face.box.base) paintFace(face);
      for (const surface of scene.surfaces ?? []) {
        ctx.save();
        ctx.globalAlpha = surface.alpha ?? 1;
        polygon(surface.points.map(project), surface.color ? tint(hueFor(surface.color),surface.brightness ?? .75) : null,
          surface.stroke ? hueFor(surface.stroke) : null, surface.width ?? 1);
        ctx.restore();
      }
      paintTraces();
      for (const face of faces) if (!face.box.base) paintFace(face);
      const labels = [...(scene.labels ?? [])].sort((a,b) => Number(Boolean(a.primary)) - Number(Boolean(b.primary)));
      for (const label of labels) {
        let [x, y] = project(label.at);
        const font = clamp(width * (label.small ? .024 : .03), label.small ? 8 : 10, label.small ? 12 : 15);
        const hue = hueFor(label.color ?? "text");
        ctx.font = (label.primary ? "700 " : "600 ") + font + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const limit = width * .4;
        const textWidth = Math.min(ctx.measureText(label.text).width, limit);
        x = clamp(x, 3 + textWidth / 2, width - 3 - textWidth / 2);
        y += label.offset ?? 0;
        if (label.badge) {
          ctx.fillStyle = "#0b1624";
          ctx.strokeStyle = tint(hue, .65);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(x - textWidth / 2 - 5, y - font * .68, textWidth + 10, font * 1.36, 4);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = hue;
        ctx.fillText(label.text, x, y, limit);
        if (label.id) hits.push({ id: label.id, x, y, width: textWidth + 17, height: font * 1.9 });
      }
    }
    function hit(x, y) {
      return hits.findLast(item => Math.abs(x - item.x) <= item.width / 2 && Math.abs(y - item.y) <= item.height / 2)?.id;
    }
    return { draw, hit };
  }

  const viewFor = (scene, top = false) => ({ yaw: top ? 0 : desktop.matches ? scene.yaw ?? -.32 : scene.mobileYaw ?? -.1,
    pitch: top ? 1.46 : desktop.matches ? scene.pitch ?? .63 : scene.mobilePitch ?? scene.pitch ?? .70,
    zoom: 1 });
  const reduced = () => document.documentElement.dataset.reduceMotion === "true" || StudyPreferences.motionReduced();
  let session;

  function entry(scene, inline = false) {
    const button = '<button type="button" class="' + (inline ? "utility" : "spatial-launch") + '" data-spatial-open="' + scene.id + '">' +
      (inline ? "在 3D 實驗中觀察" : '開啟 3D 實驗 <span aria-hidden="true">↗</span>') + "</button>";
    if (inline) return '<div class="spatial-inline">' + button + "</div>";
    return `<section class="spatial-entry">
      <div class="spatial-entry-mark" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="spatial-entry-copy"><p>3D 互動實驗</p><h3>${esc(scene.title)}</h3><span>${esc(scene.teaser)}</span></div>${button}
    </section>`;
  }

  function index(scenes, href, query = "") {
    const words = query.normalize("NFKC").toLowerCase().trim().split(/\s+/);
    const matches = scenes.filter(scene => words.every(word =>
      (`3d p.${scene.page} ${scene.title} ${scene.label} ${scene.teaser}`).normalize("NFKC").toLowerCase().includes(word)));
    if (!matches.length) return "";
    return `<details class="spatial-index"${query.trim() ? " open" : ""}><summary>3D 互動實驗 <span>${matches.length} 個</span></summary>
      <div class="spatial-index-links">${matches.map(scene => `<a href="${href(scene)}">
        <span>p.${scene.page} · ${esc(scene.label)}</span><strong>${esc(scene.title)}</strong></a>`).join("")}</div></details>`;
  }

  function configMarkup(fields) {
    return fields.map(field => {
      const control = field.options
        ? `<select class="field" data-spatial-field="${field.id}">${field.options.map(([value, title]) =>
          `<option value="${esc(value)}"${String(value) === String(field.value) ? " selected" : ""}>${esc(title)}</option>`).join("")}</select>`
        : `<input class="field" data-spatial-field="${field.id}" type="${field.type}" value="${esc(field.value)}"
            ${field.type === "range" ? `min="${field.min}" max="${field.max}" step="1"` : `maxlength="${field.max ?? 48}" spellcheck="false" autocomplete="off"`}>`;
      return `<label><span>${esc(field.label)}${field.type === "range" ? ' <output></output>' : ""}</span>${control}</label>`;
    }).join("");
  }

  function close() { session?.finish(); }

  function open(scene, opener, helpers) {
    close();
    const modal = document.createElement("dialog");
    modal.className = "spatial-dialog" + (scene.task ? " has-spatial-task" : "");
    modal.setAttribute("aria-labelledby", "spatial-title");
    modal.innerHTML = `<div class="spatial-shell">
      <header class="spatial-header"><div><p>3D 互動實驗 · p.${scene.page}</p><h2 id="spatial-title">${esc(scene.title)}</h2></div>
        <button class="utility spatial-close" type="button" data-spatial-action="close" autofocus>關閉 <span aria-hidden="true">×</span></button></header>
      <div class="spatial-body">
        <section class="spatial-stage" aria-label="立體場景"><div class="spatial-board">
          <canvas aria-hidden="true"></canvas><span class="spatial-stage-label" data-spatial-stage-label></span></div>
          <div class="spatial-view-tools" role="group" aria-label="視角">
            <button type="button" class="utility" data-spatial-action="orbit" aria-pressed="true">立體</button>
            <button type="button" class="utility" data-spatial-action="top" aria-pressed="false">俯視</button>
            <button type="button" class="utility" data-spatial-action="zoom-out" aria-label="縮小">−</button>
            <button type="button" class="utility" data-spatial-action="zoom-in" aria-label="放大">＋</button>
            <span>拖曳可旋轉</span>
          </div>
          <p class="spatial-mobile-tip">${scene.task ? "用操作區的按鈕推進實驗" : "用下方的上一步、下一步切換場景"}</p>
        </section>
        <section class="spatial-info" aria-label="實驗步驟與資料">
          ${scene.fields?.length ? `<form class="spatial-options">${configMarkup(scene.fields)}
            ${scene.presets?.length ? `<div class="spatial-presets" role="group" aria-label="算式範例">${scene.presets.map(([label],i) =>
              `<button class="utility" type="button" data-spatial-preset="${i}">${esc(label)}</button>`).join("")}</div>` : ""}
            ${scene.fields.some(field => field.type === "text") ? '<button class="utility" type="submit">套用輸入</button>' : ""}</form>` : ""}
          <p class="spatial-objective">${esc(scene.teaser)}</p>
          <div class="spatial-step" aria-live="polite" aria-atomic="true"><p class="spatial-kicker"></p><h3></h3><p data-spatial-note></p></div>
          <div class="spatial-task" hidden><p class="spatial-task-title"></p><div class="spatial-task-actions"></div>
            <p data-task-feedback role="status"></p></div>
          <dl class="spatial-facts"></dl><div class="spatial-inspector" hidden><p class="spatial-inspector-title"></p>
            <div class="spatial-inspector-choices"></div><dl class="spatial-inspector-facts" aria-live="polite"></dl></div>
        </section>
      </div>
      <footer class="spatial-transport">
        <button type="button" class="btn secondary" data-spatial-action="prev">← 上一步</button>
        <label class="spatial-progress"><span class="visually-hidden">跳到實驗步驟</span><select class="field" data-spatial-jump></select></label>
        <button type="button" class="btn" data-spatial-action="next">下一步 →</button>
        <div class="spatial-transport-tools"><button type="button" class="utility" data-spatial-action="shortcut" hidden></button>
        <button type="button" class="utility" data-spatial-action="reset">回到開始</button>
        <button type="button" class="utility" data-spatial-action="play" aria-pressed="false">播放</button></div>
      </footer></div>`;
    document.body.append(modal);
    const abort = new AbortController();
    const on = (element, name, listener, options) => element.addEventListener(name, listener, { ...options, signal: abort.signal });
    const canvas = modal.querySelector("canvas");
    const board = createBoard(canvas);
    const action = key => modal.querySelector('[data-spatial-action="' + key + '"]');
    const jump = modal.querySelector("[data-spatial-jump]");
    const form = modal.querySelector("form");
    const inspector = modal.querySelector(".spatial-inspector");
    const list = modal.querySelector(".spatial-inspector-choices");
    const state = { view: viewFor(scene), top: false, steps: [], index: 0, selected: null };
    let timer, frame, progress = 1, drag, task;
    const taskPanel = modal.querySelector(".spatial-task");
    const taskActions = taskPanel.querySelector(".spatial-task-actions");
    const taskFeedback = taskPanel.querySelector("[data-task-feedback]");
    const stage = () => state.steps[state.index];
    const facts = data => (data ?? []).map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join("");
    const draw = () => { if (modal.open && stage()) board.draw(stage().scene(progress, state.selected), state.view, state.selected); };
    const stop = () => { clearInterval(timer); timer = undefined; action("play").textContent = "播放"; action("play").setAttribute("aria-pressed", "false"); };
    const settle = () => { cancelAnimationFrame(frame); progress = 1; draw(); };

    function inspect(id) {
      const choice = stage().inspect?.find(item => item.id === id);
      if (!choice) return;
      state.selected = id;
      for (const button of list.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.inspect === id));
      inspector.querySelector(".spatial-inspector-facts").innerHTML = facts(choice.facts);
      draw();
    }
    function describe() {
      const step = stage();
      modal.querySelector("[data-spatial-stage-label]").textContent = scene.label + " · " + step.phase;
      modal.querySelector(".spatial-kicker").textContent = step.phase + " · " + (task ? "第 "+(state.index+1)+" 步" : (state.index+1)+"／"+state.steps.length);
      modal.querySelector(".spatial-step h3").textContent = step.title;
      if (!task) StudyCourseMotion.stages(modal.querySelector(".spatial-step"),state.steps.length,state.index+1);
      modal.querySelector("[data-spatial-note]").textContent = step.note;
      modal.querySelector(".spatial-facts").innerHTML = facts(step.facts);
      action("prev").disabled = state.index === 0;
      const latest = state.index === state.steps.length - 1;
      const readyForAction = task && step.actions?.some(item => !item.disabled);
      action("next").disabled = latest && !readyForAction;
      action("next").textContent = task ? latest ? readyForAction ? "操作區 ↓" : "操作完成" : "重做一步 →" : "下一步 →";
      describeTask(step);
      action("play").disabled = state.steps.length < 2 || reduced();
      jump.value = state.index;
      inspector.hidden = !step.inspect?.length;
      list.innerHTML = (step.inspect ?? []).map(choice => `<button class="utility" type="button" data-inspect="${esc(choice.id)}"
        aria-pressed="false">${esc(choice.label)}</button>`).join("");
      inspector.querySelector(".spatial-inspector-title").textContent = step.inspectTitle ?? "選擇要檢查的部件";
      const selected = step.inspect?.find(item => item.id === state.selected) ?? step.inspect?.[0];
      state.selected = selected?.id ?? null;
      if (selected) inspect(selected.id);
      else inspector.querySelector(".spatial-inspector-facts").replaceChildren();
    }
    function describeTask(step) {
      taskPanel.hidden = !task;
      if (!task) return;
      taskPanel.querySelector(".spatial-task-title").textContent = step.actionTitle ?? "你的操作";
      taskActions.innerHTML = (step.actions ?? []).map(({id,label,selected,disabled}) =>
        `<button type="button" class="utility" data-task-action="${esc(id)}"
          ${disabled ? " disabled" : ""}${selected === undefined ? "" : ` aria-pressed="${Boolean(selected)}"`}>${esc(label)}</button>`).join("");
      setFeedback(step.feedback);
    }

    function setFeedback(feedback) {
      const [tone,message] = feedback ?? [];
      taskFeedback.textContent = message ?? "";
      taskFeedback.dataset.tone = tone ?? "";
    }

    function useTask(id) {
      const before = stage();
      if (!before.actions?.some(item => item.id === id && !item.disabled)) return;
      const result = task.apply(before.snapshot,id);
      if (!result.state) { setFeedback(result.feedback); return; }
      const nextStep = task.paint(result.state);
      nextStep.snapshot = result.state;
      nextStep.feedback = result.feedback;
      state.steps = [...state.steps.slice(0,state.index+1),nextStep];
      syncJump();
      go(state.index+1);
      const target = [...taskActions.querySelectorAll("button:not(:disabled)")].find(button => button.dataset.taskAction === id) ??
        taskActions.querySelector("button:not(:disabled)") ?? action("reset");
      target.focus({ preventScroll:true });
    }

    function syncJump() {
      jump.innerHTML = state.steps.map((step,index) => `<option value="${index}">${index+1}／${state.steps.length} · ${esc(step.phase)}</option>`).join("");
    }

    function animate() {
      cancelAnimationFrame(frame);
      progress = 0;
      const start = performance.now(), duration = stage().duration ?? 760;
      function tick(now) {
        const linear = clamp((now - start) / duration, 0, 1);
        progress = 1 - Math.pow(1 - linear, 2.4);
        draw();
        if (linear < 1 && modal.open && !reduced()) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    function go(index, motion = true) {
      state.index = clamp(index, 0, state.steps.length - 1);
      const moving = motion && !reduced();
      progress = moving ? 0 : 1;
      describe();
      if (moving) animate();
      else settle();
      if (!modal.open || state.index === state.steps.length - 1) stop();
    }
    function rebuild(keepStep = false) {
      const options = Object.fromEntries([...(form?.querySelectorAll("[data-spatial-field]") ?? [])].map(field => [field.dataset.spatialField, field.value]));
      for (const field of form?.querySelectorAll('input[type="range"]') ?? []) {
        const def = scene.fields.find(item => item.id === field.dataset.spatialField);
        field.closest("label").querySelector("output").textContent = (def.prefix ?? "/") + field.value + (def.suffix ?? "");
      }
      stop();
      task = scene.task?.({ ...options, helpers });
      if (task) {
        const first = task.paint(task.initial);
        first.snapshot = task.initial;
        state.steps = [first];
      } else state.steps = scene.build({ ...options, helpers });
      action("play").hidden = Boolean(task);
      const shortcut = state.steps.shortcut;
      action("shortcut").hidden = !shortcut;
      action("shortcut").textContent = shortcut?.label ?? "";
      syncJump();
      state.selected = null;
      go(keepStep ? state.index : 0, false);
    }
    function setView(top) {
      state.top = top;
      state.view = viewFor(scene, top);
      action("orbit").setAttribute("aria-pressed", String(!top));
      action("top").setAttribute("aria-pressed", String(top));
      draw();
    }

    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    function syncMotion() {
      if (reduced()) { stop(); settle(); }
      action("play").disabled = state.steps.length < 2 || reduced();
    }
    const motionObserver = new MutationObserver(syncMotion);
    motionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-reduce-motion"] });
    function finish() {
      if (session?.modal !== modal) return;
      session = undefined;
      stop();
      cancelAnimationFrame(frame);
      observer.disconnect();
      motionObserver.disconnect();
      abort.abort();
      if (modal.open) modal.close();
      modal.remove();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    }
    session = { modal, finish };
    on(modal, "close", finish);
    on(modal, "click", event => {
      const key = event.target.closest("[data-spatial-action]")?.dataset.spatialAction;
      const id = event.target.closest("[data-inspect]")?.dataset.inspect;
      if (id) inspect(id);
      const taskAction = event.target.closest("[data-task-action]");
      if (taskAction) useTask(taskAction.dataset.taskAction);
      if (key === "close") finish();
      if (key === "next" && task && state.index === state.steps.length - 1) {
        const first = taskActions.querySelector("button:not(:disabled)");
        taskPanel.scrollIntoView({ block: "nearest", behavior: "instant" });
        first?.focus({ preventScroll:true });
      } else if (key === "prev" || key === "next") { stop(); go(state.index + (key === "next" ? 1 : -1)); }
      const preset = event.target.closest("[data-spatial-preset]");
      if (preset) {
        form.querySelector('[data-spatial-field="expression"]').value = scene.presets[Number(preset.dataset.spatialPreset)][1];
        rebuild();
      }
      if (key === "reset") { if (task) rebuild(); else { stop(); go(0, false); } }
      if (key === "shortcut") { stop(); go(state.steps.shortcut.index); }
      if (key === "orbit" || key === "top") setView(key === "top");
      if (key?.startsWith("zoom")) {
        state.view.zoom = clamp(state.view.zoom * (key === "zoom-in" ? 1.14 : .88), .78, 1.65);
        draw();
      }
      if (key === "play") {
        if (timer) { stop(); return; }
        if (state.index === state.steps.length - 1) go(0, false);
        action("play").textContent = "暫停";
        action("play").setAttribute("aria-pressed", "true");
        timer = setInterval(() => go(state.index + 1), 1900);
      }
    });
    on(modal, "keydown", event => {
      const arrow = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      if (!arrow || event.target.closest("input, select, textarea, .spatial-inspector, .spatial-view-tools")) return;
      event.preventDefault();
      const target = state.index + arrow;
      if (target >= 0 && target < state.steps.length) { stop(); go(target); }
    });
    on(jump, "change", () => { stop(); go(Number(jump.value), false); });
    if (form) {
      on(form, "submit", event => { event.preventDefault(); rebuild(); });
      on(form, "input", event => {
        if (event.target.matches('input[type="range"]')) rebuild(true);
      });
      on(form, "change", event => { if (event.target.tagName === "SELECT") rebuild(); });
    }
    on(canvas, "pointerdown", event => {
      if (!desktop.matches || event.button !== 0 || event.pointerType === "touch") return;
      canvas.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, view: { ...state.view }, moved: false };
    });
    on(canvas, "pointermove", event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      state.view.yaw = clamp(drag.view.yaw - dx / 130, -.92, .92);
      state.view.pitch = clamp(drag.view.pitch + dy / 170, .28, 1.48);
      draw();
    });
    on(canvas, "pointerup", event => {
      if (drag?.moved) { drag = undefined; return; }
      drag = undefined;
      const rect = canvas.getBoundingClientRect();
      const id = board.hit(event.clientX - rect.x, event.clientY - rect.y);
      if (id) inspect(id);
    });
    on(canvas, "pointercancel", () => { drag = undefined; });
    on(desktop, "change", () => { drag = undefined; setView(false); });
    on(document, "visibilitychange", () => { if (document.hidden) { stop(); settle(); } });
    on(matchMedia("(prefers-reduced-motion: reduce)"), "change", syncMotion);
    modal.showModal();
    rebuild();
  }
  return { entry, index, open, close, mix };
})();
