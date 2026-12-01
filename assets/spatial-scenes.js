"use strict";

const StudySpatialScenes = (() => {
  const scenes = new Map();
  const register = (id, course, page, activity, title, label, teaser, build, options = {}) =>
    scenes.set(id, { id, course, page, activity, title, label, teaser, build, ...options });
  const select = (id, label, options, value = options[0][0]) => ({ id, label, options, value });
  const text = (id, label, value, max) => ({ id, label, value, max, type: "text" });
  const step = (phase, title, note, facts, scene, inspect, inspectTitle) => ({ phase, title, note, facts, scene, inspect, inspectTitle });
  const box = (at, size, color, more) => ({ at, size, color, ...more });
  const label = (at, text, color = "text", more) => ({ at, text: String(text), color, ...more });
  const line = (points, color = "neutral", more) => ({ points, color, ...more });
  const choice = (id, label, facts) => ({ id, label, facts });
  const activityFor = (course, id) => StudyActivities.list(course).find(item => item.concept === id);
  const mix = (a, b, t) => StudySpatial.mix(a, b, t);
  const raise = ([x, y, z], height) => [x, y + height, z];
  const board = (boxes = [], labels = [], lines = []) => ({ boxes, labels, lines });

  function send(visual, points, text, color, t) {
    if (points.length < 2) return;
    const progress = t * (points.length - 1), leg = Math.min(points.length - 2, Math.floor(progress));
    const at = mix(points[leg], points[leg + 1], progress - leg);
    visual.lines.push(line(points, color, { glow: true, arrow: true }));
    visual.boxes.push(box(at, [.72,.33,.55], color, { active:true }));
    visual.labels.push(label(raise(at,.68), text, color, { badge:true, primary:true, offset:-4 }));
  }

  return { register, step, select, text, box, label, line, choice, activityFor, raise, mix, board, send,
    get: id => scenes.get(id), forPage: (course, page) => [...scenes.values()].find(scene => scene.course === course && scene.page === page),
    forActivity: (course, activity) => [...scenes.values()].find(scene => scene.course === course && scene.activity === activity) };
})();
