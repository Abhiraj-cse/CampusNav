/*!
 * CampusMap - drop-in campus navigation (pure SVG, no libraries needed)
 *
 * HOW TO USE (2 steps):
 *   1. Put campus-map.js and campus-map.png in the same folder.
 *   2. In your page add:   <div data-campus-map></div>
 *                          <script src="campus-map.js"></script>
 *
 * Everything is namespaced (cm-...) so it will not clash with your own CSS/JS.
 */
(function (global) {
  'use strict';

  /* ================= 1. EDIT THIS SECTION ================= */

  // The map picture and its size in pixels.
  const IMAGE = { file: 'campus-map.png', width: 680, height: 680 };

  // Scale: how many image pixels equal 1 metre (from the Google Earth scale bar).
  const PX_PER_METER = 2.37;
  const WALK_M_PER_MIN = 80;

  // Buildings: change "name" (and optionally add "info") for each one.
  // x, y = position on the picture in pixels. Use edit mode to read them off.
  const BUILDINGS = [
    { id: 'b1', name: 'Building 1', x: 237, y: 190, info: '' },
    { id: 'b2', name: 'Building 2', x: 158, y: 320, info: '' },
    { id: 'b3', name: 'Building 3', x: 332, y: 127, info: '' },
    { id: 'b4', name: 'Building 4', x: 400, y: 132, info: '' },
    { id: 'b5', name: 'Building 5', x: 310, y: 300, info: '' },
    { id: 'b6', name: 'Building 6', x: 410, y: 255, info: '' },
    { id: 'b7', name: 'Building 7', x: 510, y: 215, info: '' },
    { id: 'b8', name: 'Building 8', x: 525, y: 295, info: '' },
    { id: 'b9', name: 'Building 9', x: 395, y: 455, info: '' },
    { id: 'b10', name: 'Building 10', x: 545, y: 440, info: '' },
    { id: 'b11', name: 'Building 11', x: 165, y: 475, info: '' }
  ];

  // Path junctions (corners / crossings on the footpaths and roads).
  const JUNCTIONS = {
    r1: [100, 395],
    r2: [230, 388],
    r3: [295, 382],
    r4: [365, 376],
    r5: [450, 366],
    r6: [560, 358],
    r7: [625, 350],
    s1: [272, 120],
    s2: [278, 230],
    n1: [350, 170],
    n2: [470, 178],
    e1: [612, 200],
    e2: [618, 280],
    w1: [125, 470]
  };

  // Which junctions are joined by a walkable path.
  // Every building automatically links to its nearest junction.
  // (To force a different one add  via: 'r2'  to that building.)
  const EDGES = [
    ['r1', 'r2'],
    ['r2', 'r3'],
    ['r3', 'r4'],
    ['r4', 'r5'],
    ['r5', 'r6'],
    ['r6', 'r7'],
    ['s1', 's2'],
    ['s2', 'r3'],
    ['s1', 'n1'],
    ['n1', 'n2'],
    ['n2', 'e1'],
    ['e1', 'e2'],
    ['e2', 'r7'],
    ['r1', 'w1']
  ];

  /* ================= END OF EDIT SECTION ================= */

  const NS = 'http://www.w3.org/2000/svg';
  const W = IMAGE.width, H = IMAGE.height;
  const SCRIPT_DIR = (function () {
    const s = document.currentScript;
    return s && s.src ? s.src.replace(/[^\/]*$/, '') : '';
  })();

  /* ---------- styles (injected once) ---------- */
  const CSS = `
.cm-root{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;max-width:680px;margin:0 auto;color:#1b2430}
.cm-root *{box-sizing:border-box}
.cm-bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}
.cm-bar label{flex:1 1 140px;display:flex;flex-direction:column;gap:2px;font-size:12px;color:#4a5668}
.cm-bar select{width:100%;padding:8px;font-size:15px;border:1px solid #c5ccd6;border-radius:8px;background:#fff;color:#1b2430}
.cm-btns{display:flex;gap:8px;align-items:flex-end}
.cm-btn{padding:9px 14px;font-size:15px;border:0;border-radius:8px;background:#1e3a5f;color:#fff;cursor:pointer}
.cm-btn.cm-ghost{background:#e6ebf2;color:#1e3a5f}
.cm-status{min-height:22px;margin:4px 0 8px;font-size:14px}
.cm-stage{position:relative;width:100%;aspect-ratio:1/1;border-radius:12px;overflow:hidden;background:#dfe5dc;border:1px solid #c5ccd6}
.cm-svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.cm-marker{cursor:pointer;outline:none}
.cm-dot{fill:#1e3a5f;stroke:#fff;stroke-width:2.5}
.cm-num{fill:#fff;font:700 11px system-ui,sans-serif;text-anchor:middle;dominant-baseline:central;pointer-events:none}
.cm-label{display:none;font:600 12px system-ui,sans-serif;fill:#10202f;stroke:#fff;stroke-width:3.5px;paint-order:stroke;text-anchor:middle;pointer-events:none}
.cm-marker:hover .cm-dot,.cm-marker:focus .cm-dot{fill:#2b6cb0}
.cm-start .cm-dot{fill:#1f9d55}
.cm-end .cm-dot{fill:#d62839}
.cm-zoomed .cm-label,.cm-start .cm-label,.cm-end .cm-label,.cm-marker:hover .cm-label,.cm-marker:focus .cm-label{display:block}
.cm-path{fill:none;stroke:#ffe600;stroke-width:2;stroke-dasharray:4 4}
.cm-casing{fill:none;stroke:#fff;stroke-width:9;stroke-linecap:round;stroke-linejoin:round}
.cm-route{fill:none;stroke:#d62839;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
.cm-zoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px}
.cm-zoom button{width:36px;height:36px;padding:0;font-size:20px;line-height:1;border:0;border-radius:8px;background:#fff;color:#1e3a5f;box-shadow:0 1px 4px rgba(0,0,0,.3);cursor:pointer}
.cm-toast{position:absolute;left:8px;bottom:8px;display:none;padding:6px 10px;border-radius:8px;background:rgba(16,32,47,.92);color:#fff;font-size:13px}
.cm-error{padding:16px;color:#8a1c28;background:#fdecee;border-radius:8px;font-size:14px}
.cm-legend{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px}
.cm-legend button{width:100%;text-align:left;padding:7px 9px;border:1px solid #d3d9e2;border-radius:8px;background:#fff;color:#1b2430;font-size:14px;cursor:pointer}
.cm-legend b{display:inline-block;min-width:24px;color:#1e3a5f}
`;
  function injectCSS() {
    if (document.getElementById('cm-style')) return;
    const s = document.createElement('style');
    s.id = 'cm-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- tiny helpers ---------- */
  function svgEl(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function html(tag, cls, parent, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ---------- path graph + shortest route (Dijkstra) ---------- */
  function buildGraph(buildings) {
    const pos = {}, adj = {};
    function add(id, p) { pos[id] = p; adj[id] = []; }
    function link(a, b) {
      const d = Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]);
      adj[a].push({ to: b, d: d });
      adj[b].push({ to: a, d: d });
    }
    Object.keys(JUNCTIONS).forEach(function (k) { add('j:' + k, JUNCTIONS[k]); });
    EDGES.forEach(function (e) {
      const a = 'j:' + e[0], b = 'j:' + e[1];
      if (!pos[a] || !pos[b]) { console.warn('CampusMap: unknown junction in EDGES', e); return; }
      link(a, b);
    });
    buildings.forEach(function (b) {
      const id = 'b:' + b.id;
      add(id, [b.x, b.y]);
      let best = b.via && pos['j:' + b.via] ? 'j:' + b.via : null;
      if (!best) {
        let bd = Infinity;
        Object.keys(JUNCTIONS).forEach(function (k) {
          const d = Math.hypot(b.x - JUNCTIONS[k][0], b.y - JUNCTIONS[k][1]);
          if (d < bd) { bd = d; best = 'j:' + k; }
        });
      }
      if (best) link(id, best);
    });
    return { pos: pos, adj: adj };
  }

  function shortestPath(graph, start, end) {
    const dist = {}, prev = {}, todo = {};
    Object.keys(graph.adj).forEach(function (n) { dist[n] = Infinity; todo[n] = true; });
    dist[start] = 0;
    for (;;) {
      let u = null;
      for (const n in todo) if (u === null || dist[n] < dist[u]) u = n;
      if (u === null || dist[u] === Infinity) break;
      delete todo[u];
      if (u === end) break;
      graph.adj[u].forEach(function (e) {
        if (dist[u] + e.d < dist[e.to]) { dist[e.to] = dist[u] + e.d; prev[e.to] = u; }
      });
    }
    if (dist[end] === Infinity) return null;
    const path = [];
    for (let n = end; n; n = prev[n]) path.unshift(n);
    return { path: path, px: dist[end] };
  }

  /* ---------- main ---------- */
  function init(target, opts) {
    opts = opts || {};
    const root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root) { console.error('CampusMap: container not found:', target); return null; }
    if (root.__campusMap) return root.__campusMap;
    injectCSS();

    root.innerHTML = '';
    root.classList.add('cm-root');

    const buildings = opts.buildings || BUILDINGS;
    const graph = buildGraph(buildings);
    const byId = {};
    buildings.forEach(function (b, i) { byId[b.id] = b; b._n = i + 1; });
    const showPaths = !!(opts.showPaths || opts.edit);

    /* ----- DOM ----- */
    let fromSel = null, toSel = null;
    const status = html('div', 'cm-status');
    if (opts.ui !== false) {
      const bar = html('div', 'cm-bar', root);
      const l1 = html('label', '', bar, 'From');
      fromSel = html('select', '', l1);
      const l2 = html('label', '', bar, 'To');
      toSel = html('select', '', l2);
      [fromSel, toSel].forEach(function (s) {
        s.appendChild(new Option('Select a building', ''));
        buildings.forEach(function (b) { s.appendChild(new Option(b.name, b.id)); });
      });
      const btns = html('div', 'cm-btns', bar);
      const go = html('button', 'cm-btn', btns, 'Navigate');
      go.type = 'button';
      const clr = html('button', 'cm-btn cm-ghost', btns, 'Clear');
      clr.type = 'button';
      go.addEventListener('click', function () {
        if (!fromSel.value || !toSel.value) { setStatus('Choose both a start and a destination.'); return; }
        state.from = fromSel.value; state.to = toSel.value;
        navigate(state.from, state.to);
      });
      clr.addEventListener('click', clear);
      fromSel.addEventListener('change', function () { state.from = fromSel.value || null; });
      toSel.addEventListener('change', function () { state.to = toSel.value || null; });
    }
    root.appendChild(status);

    const stage = html('div', 'cm-stage', root);
    const svg = svgEl('svg', { 'class': 'cm-svg', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet' }, stage);
    const img = svgEl('image', { x: 0, y: 0, width: W, height: H }, svg);
    const src = opts.image || SCRIPT_DIR + IMAGE.file;
    img.setAttribute('href', src);
    img.addEventListener('error', function () {
      stage.innerHTML = '';
      html('div', 'cm-error', stage, 'Map image not found: ' + src + '. Keep ' + IMAGE.file + ' in the same folder as campus-map.js.');
    });

    const pathLayer = svgEl('g', {}, svg);
    const routeLayer = svgEl('g', {}, svg);
    const markerLayer = svgEl('g', {}, svg);

    if (showPaths) {
      EDGES.forEach(function (e) {
        const a = JUNCTIONS[e[0]], b = JUNCTIONS[e[1]];
        if (!a || !b) return;
        svgEl('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], 'class': 'cm-path', 'vector-effect': 'non-scaling-stroke' }, pathLayer);
      });
    }

    const toast = html('div', 'cm-toast', stage);
    const zoomBox = html('div', 'cm-zoom', stage);
    const zIn = html('button', '', zoomBox, '+'); zIn.type = 'button'; zIn.setAttribute('aria-label', 'Zoom in');
    const zOut = html('button', '', zoomBox, '\u2212'); zOut.type = 'button'; zOut.setAttribute('aria-label', 'Zoom out');
    const zReset = html('button', '', zoomBox, '\u21BA'); zReset.type = 'button'; zReset.setAttribute('aria-label', 'Reset view');

    /* ----- state ----- */
    const state = { from: null, to: null };
    const markers = {};
    const vb = { x: 0, y: 0, w: W, h: H };

    buildings.forEach(function (b) {
      const g = svgEl('g', { 'class': 'cm-marker', tabindex: '0', role: 'button', 'aria-label': b.name }, markerLayer);
      svgEl('circle', { r: 11, 'class': 'cm-dot' }, g);
      const t = svgEl('text', { 'class': 'cm-num' }, g); t.textContent = String(b._n);
      const lab = svgEl('text', { 'class': 'cm-label', y: 26 }, g); lab.textContent = b.name;
      const title = svgEl('title', {}, g); title.textContent = b.name;
      g.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (drag.moved) return;
        pick(b.id);
      });
      g.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(b.id); }
      });
      markers[b.id] = g;
    });

    /* ----- view (pan / zoom) ----- */
    function applyView() {
      svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h);
      const k = vb.w / W;
      buildings.forEach(function (b) {
        markers[b.id].setAttribute('transform', 'translate(' + b.x + ',' + b.y + ') scale(' + k + ')');
      });
      root.classList.toggle('cm-zoomed', vb.w < W * 0.6);
    }
    function clampView() {
      vb.w = clamp(vb.w, W / 6, W);
      vb.h = vb.w * H / W;
      vb.x = clamp(vb.x, 0, W - vb.w);
      vb.y = clamp(vb.y, 0, H - vb.h);
    }
    function toSvg(cx, cy) {
      const m = svg.getScreenCTM();
      if (!m) return { x: vb.x + vb.w / 2, y: vb.y + vb.h / 2 };
      const p = svg.createSVGPoint(); p.x = cx; p.y = cy;
      const q = p.matrixTransform(m.inverse());
      return { x: q.x, y: q.y };
    }
    function zoomAt(f, cx, cy) {
      const nw = clamp(vb.w * f, W / 6, W), nh = nw * H / W;
      vb.x = cx - (cx - vb.x) * (nw / vb.w);
      vb.y = cy - (cy - vb.y) * (nh / vb.h);
      vb.w = nw; vb.h = nh;
      clampView(); applyView();
    }
    function resetView() { vb.x = 0; vb.y = 0; vb.w = W; vb.h = H; applyView(); }
    function fitTo(points) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      points.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      const size = clamp(Math.max(x1 - x0, y1 - y0) + 140, W / 6, W);
      vb.w = size; vb.h = size * H / W;
      vb.x = (x0 + x1) / 2 - vb.w / 2;
      vb.y = (y0 + y1) / 2 - vb.h / 2;
      clampView(); applyView();
    }
    zIn.addEventListener('click', function () { zoomAt(0.7, vb.x + vb.w / 2, vb.y + vb.h / 2); });
    zOut.addEventListener('click', function () { zoomAt(1 / 0.7, vb.x + vb.w / 2, vb.y + vb.h / 2); });
    zReset.addEventListener('click', resetView);
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      const p = toSvg(e.clientX, e.clientY);
      zoomAt(e.deltaY < 0 ? 0.85 : 1 / 0.85, p.x, p.y);
    }, { passive: false });

    /* drag to pan, pinch to zoom (window listeners, so marker clicks keep working) */
    const drag = { moved: false };
    const pointers = {};
    let pinchDist = 0, startX = 0, startY = 0;
    function count() { return Object.keys(pointers).length; }
    svg.addEventListener('pointerdown', function (e) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (count() === 1) { drag.moved = false; startX = e.clientX; startY = e.clientY; }
      if (count() === 2) {
        const ids = Object.keys(pointers), a = pointers[ids[0]], b = pointers[ids[1]];
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
        drag.moved = true;
      }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
    function onMove(e) {
      const prevP = pointers[e.pointerId];
      if (!prevP) return;
      const n = count();
      if (n === 1) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 5) drag.moved = true;
        if (drag.moved) {
          const m = svg.getScreenCTM();
          if (m && m.a) {
            vb.x -= (e.clientX - prevP.x) / m.a;
            vb.y -= (e.clientY - prevP.y) / m.d;
            clampView(); applyView();
          }
        }
      }
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (n === 2) {
        const ids = Object.keys(pointers), a = pointers[ids[0]], b = pointers[ids[1]];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0 && d > 0) {
          const mid = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2);
          zoomAt(pinchDist / d, mid.x, mid.y);
        }
        pinchDist = d;
      }
    }
    function onUp(e) {
      delete pointers[e.pointerId];
      if (count() < 2) pinchDist = 0;
      if (count() === 0) {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        // let the click handlers (fired right after pointerup) see "moved", then reset
        setTimeout(function () { drag.moved = false; }, 0);
      }
    }

    /* edit mode: click empty map to read pixel coordinates */
    let toastTimer = null;
    svg.addEventListener('click', function (e) {
      if (!opts.edit || drag.moved) return;
      const p = toSvg(e.clientX, e.clientY);
      const txt = 'x: ' + Math.round(p.x) + ',  y: ' + Math.round(p.y);
      console.log('CampusMap position ->', txt);
      toast.textContent = txt;
      toast.style.display = 'block';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.style.display = 'none'; }, 4000);
      try { navigator.clipboard.writeText(Math.round(p.x) + ', ' + Math.round(p.y)); } catch (err) { /* ignore */ }
    });

    /* ----- selecting + navigating ----- */
    function setStatus(t) { status.textContent = t; }
    function paintMarkers() {
      buildings.forEach(function (b) {
        const g = markers[b.id];
        g.classList.toggle('cm-start', b.id === state.from);
        g.classList.toggle('cm-end', b.id === state.to);
      });
      if (fromSel) fromSel.value = state.from || '';
      if (toSel) toSel.value = state.to || '';
    }
    function clearRoute() { routeLayer.innerHTML = ''; }
    function clear() {
      state.from = null; state.to = null;
      clearRoute(); paintMarkers(); resetView();
      setStatus('Tap a building to set your start, then another for your destination.');
    }
    function pick(id) {
      if (!state.from || (state.from && state.to)) {
        state.from = id; state.to = null;
        clearRoute(); paintMarkers();
        setStatus('Start: ' + byId[id].name + '. Now tap your destination.');
      } else if (id === state.from) {
        setStatus('That is your start. Tap a different building as the destination.');
      } else {
        state.to = id;
        navigate(state.from, state.to);
      }
      if (typeof opts.onSelect === 'function') opts.onSelect(byId[id]);
    }
    function navigate(fromId, toId) {
      if (!byId[fromId] || !byId[toId]) { setStatus('Unknown building.'); return null; }
      state.from = fromId; state.to = toId;
      clearRoute(); paintMarkers();
      if (fromId === toId) { setStatus('You are already there.'); return null; }
      const r = shortestPath(graph, 'b:' + fromId, 'b:' + toId);
      if (!r) { setStatus('No walking path found between these two. Check the EDGES list.'); return null; }
      const pts = r.path.map(function (id) { return graph.pos[id]; });
      const str = pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
      svgEl('polyline', { points: str, 'class': 'cm-casing', 'vector-effect': 'non-scaling-stroke' }, routeLayer);
      svgEl('polyline', { points: str, 'class': 'cm-route', 'vector-effect': 'non-scaling-stroke' }, routeLayer);
      fitTo(pts);
      const meters = Math.round(r.px / PX_PER_METER / 5) * 5;
      const mins = Math.max(1, Math.round(meters / WALK_M_PER_MIN));
      setStatus(byId[fromId].name + ' \u2192 ' + byId[toId].name + '  \u00B7  about ' + meters + ' m  \u00B7  ~' + mins + ' min walk');
      return { path: r.path, meters: meters, minutes: mins };
    }

    /* ----- legend (number -> name) ----- */
    if (opts.legend !== false) {
      const ul = html('ul', 'cm-legend', root);
      buildings.forEach(function (b) {
        const li = html('li', '', ul);
        const btn = html('button', '', li); btn.type = 'button';
        html('b', '', btn, String(b._n));
        btn.appendChild(document.createTextNode(b.name));
        btn.addEventListener('click', function () { pick(b.id); });
      });
    }

    applyView();
    setStatus('Tap a building to set your start, then another for your destination.');

    const api = { navigate: navigate, select: pick, clear: clear, resetView: resetView, buildings: buildings };
    root.__campusMap = api;
    return api;
  }

  global.CampusMap = { init: init };

  /* auto-start for <div data-campus-map></div> */
  function autoStart() {
    const nodes = document.querySelectorAll('[data-campus-map]');
    for (let i = 0; i < nodes.length; i++) {
      init(nodes[i], {
        edit: nodes[i].getAttribute('data-edit') === 'true',
        image: nodes[i].getAttribute('data-image') || undefined
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoStart);
  else autoStart();
})(window);
