"use strict";

const StudyInterface = (() => {
  const engine = window.anime;
  const reduced = () => document.hidden || document.documentElement.dataset.reduceMotion === "true" || StudyPreferences.motionReduced();
  const effects = new Map();
  const easing = "outCubic";

  function track(animation, cleanup) {
    effects.set(animation, cleanup);
    animation.then(() => {
      if (!effects.delete(animation)) return;
      cleanup?.();
    });
    return animation;
  }

  function animate(target, parameters, cleanup) {
    if (!target || !engine || reduced()) return;
    return track(engine.animate(target, { ease: easing, ...parameters }), cleanup);
  }

  function cancel(animation) {
    if (effects.delete(animation)) animation.cancel();
  }

  function stop() {
    if (!reduced()) return;
    for (const [effect, cleanup] of effects) {
      effect.revert();
      cleanup?.();
    }
    effects.clear();
  }
  new MutationObserver(stop).observe(document.documentElement,{attributes:true,attributeFilter:["data-reduce-motion"]});
  document.addEventListener("study-preferences", stop);
  document.addEventListener("visibilitychange", stop);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", stop);

  function entrance(targets) {
    if (!engine || reduced()) return;
    const timeline = engine.createTimeline({ defaults: { ease: easing, duration: 270 } });
    targets.filter(target => target && !target.hidden).forEach((target, index) => {
      timeline.add(target, { opacity: [.42, 1] }, index * 65);
    });
    track(timeline);
  }

  function positions(root, selector, key) {
    return new Map([...root.querySelectorAll(selector)].map(node => [key(node), node.getBoundingClientRect()]));
  }

  // Use the old and new rectangles so replacement markup can keep stable visual positions.
  function moveRows(root, old, selector, key) {
    if (reduced()) return;
    for (const node of root.querySelectorAll(selector)) {
      const before = old.get(key(node));
      if (!before) continue;
      const after = node.getBoundingClientRect();
      const dx = before.left - after.left, dy = before.top - after.top;
      if (Math.abs(dx) + Math.abs(dy) > 1) {
        StudyMotion.run(node, [
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: "none" }
        ], 330);
      }
    }
  }

  function packet(path, token, cleanup) {
    if (!engine || !path || !token || reduced()) return;
    return animate(token, {
      ...engine.svg.createMotionPath(path),
      duration: 740,
      ease: "linear"
    }, cleanup);
  }

  function drawPath(path, duration = 310) {
    if (!engine || !path || reduced() || !path.getTotalLength) return;
    try {
      if (!path.getTotalLength()) return;
      const animation = animate(engine.svg.createDrawable(path), { draw: ["0 0", "0 1"], duration });
      animation?.then(() => {
        if (path.isConnected) animation.revert();
      });
    } catch {
      // A path inside a closed disclosure can be measured on its next visible step.
    }
  }

  function stepBar(container, total, active) {
    container.style.setProperty("--step-position", `${total < 2 ? 100 : 100 * active / (total - 1)}%`);
    container.dataset.step = String(active + 1);
    if (container.matches("input[type=range]")) container.style.setProperty("--step-total",Math.max(1,total-1));
  }

  // Sample React Bits Glare Hover's twin profile once, then move a single
  // gradient on the compositor. Reuse the course color in every theme.
  const smootherstep = t => t * t * t * (t * (t * 6 - 15) + 10);

  const bump = (t, center, half) => {
    const distance = Math.abs(t - center);
    return distance >= half ? 0 : smootherstep(1 - distance / half);
  };

  const highlights = Array.from({ length: 33 }, (_,index) => {
    const t = index / 32;
    const amount = bump(t, .36, .16) + .85 * bump(t, .7, .06) + .26 * bump(t, .5, .5);
    return `color-mix(in srgb, var(--key) ${(amount * 13).toFixed(1)}%, transparent) ${(t * 100).toFixed(1)}%`;
  });
  document.querySelector("#course-list").style.setProperty("--card-glare",`linear-gradient(111deg, ${highlights.join(", ")})`);

  // The easing of the spotlight's color stops comes from React Bits SpotlightCard.
  // https://github.com/DavidHDev/react-bits/blob/main/src/content/Components/SpotlightCard/SpotlightCard.jsx
  const softness = .65;
  const core = (1 - softness) ** 1.5 * .85;
  const stopColor = (alpha, at) => `color-mix(in srgb, var(--accent) ${(alpha * 10).toFixed(2)}%, transparent) ${(at * 100).toFixed(2)}%`;
  const glow = [stopColor(1, 0)];
  for (let index = 0; index <= 14; index++) {
    const t = core + (1 - core) * index / 14;
    const g = (t - core) / (1 - core);
    const smooth = 1 - g * g * (3 - 2 * g);
    const tail = Math.exp(-4.6 * g * g) * (1 - g ** 6);
    glow.push(stopColor(smooth + (tail - smooth) * softness, t));
  }
  document.documentElement.style.setProperty("--study-spotlight-stops", glow.join(", "));
  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || reduced()) return;
    const card = event.target.closest?.(".course-card,.studio-hub-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--study-spot-x", `${event.clientX - rect.left}px`);
    card.style.setProperty("--study-spot-y", `${event.clientY - rect.top}px`);
    if (card.matches(".course-card") && rect.width && rect.height) {
      const entry = card.closest(".course-entry");
      const x = Math.min(.5, Math.max(-.5, (event.clientX - rect.left) / rect.width - .5));
      const y = Math.min(.5, Math.max(-.5, (event.clientY - rect.top) / rect.height - .5));
      entry.style.setProperty("--art-tilt-x", `${-y * 14}deg`);
      entry.style.setProperty("--art-tilt-y", `${x * 18}deg`);
    }
  }, { passive: true });

  // Aceternity 3D Card maps the pointer's distance from the card center to two rotation axes.
  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || reduced()) return;
    const card = event.target.closest?.(".cover-tree,.cover-abstraction");
    if (!card) return;
    const { left, top, width, height } = card.getBoundingClientRect();
    const x = (event.clientX - left - width / 2) / 38;
    const y = (event.clientY - top - height / 2) / 38;
    card.style.setProperty("--cover-rotate-x", `${Math.min(5, Math.max(-5, y))}deg`);
    card.style.setProperty("--cover-rotate-y", `${Math.min(7, Math.max(-7, x))}deg`);
  }, { passive: true });

  function copyConfirmed(button) {
    button.classList.add("copy-confirmed");
    setTimeout(() => button.classList.remove("copy-confirmed"), 1100);
  }

  return { animate, cancel, entrance, positions, moveRows, packet, drawPath, stepBar, copyConfirmed, reduced };
})();
