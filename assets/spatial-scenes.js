"use strict";

const StudySpatialScenes = (() => {
  const scenes = new Map();
  const register = (id, course, page, activity, title, label, teaser, build, options = {}) =>
    scenes.set(id, { id, course, page, activity, title, label, teaser, build, ...options });
  const select = (id, label, options, value = options[0][0]) => ({ id, label, options, value });
  const text = (id, label, value, max) => ({ id, label, value, max, type: "text" });
  const range = (id, label, value, min, max, suffix = "", prefix = "") => ({ id, label, value, min, max, suffix, prefix, type: "range" });
  const step = (phase, title, note, facts, scene, inspect, inspectTitle) => ({ phase, title, note, facts, scene, inspect, inspectTitle });
  const box = (at, size, color, more) => ({ at, size, color, ...more });
  const label = (at, text, color = "text", more) => ({ at, text: String(text), color, ...more });
  const line = (points, color = "neutral", more) => ({ points, color, ...more });
  const choice = (id, label, facts) => ({ id, label, facts });
  const activityFor = (course, id) => StudyActivities.list(course).find(item => item.concept === id);
  const mix = (a, b, t) => StudySpatial.mix(a, b, t);
  const raise = ([x, y, z], height) => [x, y + height, z];
  const board = (boxes = [], labels = [], lines = []) => ({ boxes, labels, lines, surfaces: [] });
  const action = (id, label, options) => ({ id, label, ...options });
  const next = (state, feedback) => ({ state, feedback });
  const reject = message => ({ feedback: ["retry", message] });

  function platform(v, x, z, title, hue = "blue", data = "", { width = 3.5, depth = 2.1, active = false, id } = {}) {
    v.boxes.push(box([x,-1.05,z],[width+.33,.24,depth+.31],"dim",{base:true}));
    v.boxes.push(box([x,-.47,z],[width,.67,depth],hue,{active,id}));
    v.labels.push(label([x,.07,z],title,"text",{badge:true,id,small:true,primary:active}));
    if (data !== "") v.labels.push(label([x,-.24,z+depth*.53],data,hue,{badge:true,small:true}));
    return [x,.22,z];
  }

  function drawFlow(stations, edges, moving, t, selected) {
    const v = board();
    const byId = new Map(stations.map(([id,x,z,title,hue,data]) =>
      [id, platform(v,x,z,title,hue,data,{active: moving?.slice(0,2).includes(id) || selected === id,id})]));
    for (const [a,b] of edges) {
      if (moving?.[0] === a && moving[1] === b || moving?.[0] === b && moving[1] === a) continue;
      v.lines.push(line([byId.get(a),byId.get(b)],"neutral",{quiet:true,dashed:true}));
    }
    if (moving) {
      const [a,b,word,hue] = moving;
      const first = raise(byId.get(a),.55), last = raise(byId.get(b),.55);
      const apex = raise(mix(first,last,.5),.85);
      send(v,[first,apex,last],word,hue ?? "gold",t);
    }
    return v;
  }

  function arc(x, y, z, radius, start, end, segments = 32) {
    return Array.from({length:segments+1},(_,i) => {
      const theta = start + (end-start)*i/segments;
      return [x + Math.sin(theta)*radius,y,z + Math.cos(theta)*radius];
    });
  }
  function strip(v, values, { center = 0, z = 0, y = -.5, span = 13.6, height = .5, depth = 1.34, colors = [], active = [], names = [] } = {}) {
    const dx = Math.min(2.05,span/Math.max(values.length,1));
    return values.map((value,index) => {
      const x = center+(index-(values.length-1)/2)*dx;
      const hue = colors[index] ?? "blue";
      v.boxes.push(box([x,y,z],[dx*.88,height,depth],hue,{active:active.includes(index)}));
      v.labels.push(label([x,y+height/2+.12,z],value,"text",{small:true,primary:active.includes(index)}));
      if (names[index] !== undefined) v.labels.push(label([x,y-.11,z+depth*.61],names[index],"text",{small:true,badge:true}));
      return [x,y+height/2,z];
    });
  }

  function send(visual, points, text, color, t) {
    if (points.length < 2) return;
    const progress = t * (points.length - 1), leg = Math.min(points.length - 2, Math.floor(progress));
    const at = mix(points[leg], points[leg + 1], progress - leg);
    visual.lines.push(line(points, color, { glow: true, arrow: true }));
    visual.boxes.push(box(at, [.72,.33,.55], color, { active:true }));
    visual.labels.push(label(raise(at,.68), text, color, { badge:true, primary:true, offset:-4 }));
  }

  const forCourse = course => [...scenes.values()].filter(scene => scene.course === course).sort((a,b) => a.page - b.page || a.id.localeCompare(b.id));
  return { register, step, select, text, range, box, label, line, choice, activityFor, raise, mix, board, send,
    platform, drawFlow, arc, strip, action, next, reject, forCourse,
    get: id => scenes.get(id), forPage: (course, page) => forCourse(course).filter(scene => scene.page === page),
    forActivity: (course, activity) => [...scenes.values()].find(scene => scene.course === course && scene.activity === activity) };
})();
