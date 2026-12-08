// Publications page: topic filter, co-author network, and the filter that links them.
// Plain JavaScript, no dependencies. The publication list itself is rendered by Jekyll,
// so the page is complete without this script.
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var list = Array.prototype.slice.call(document.querySelectorAll('.pubs .pub'));
  var years = Array.prototype.slice.call(document.querySelectorAll('.pubs .year'));
  var chips = document.querySelector('.chips');
  var status = document.querySelector('.filter-status');
  var noResults = document.querySelector('.no-results');
  var intros = Array.prototype.slice.call(document.querySelectorAll('[data-topic-intro]'));
  var netSection = document.getElementById('network');

  var state = { topic: '', person: '' };
  var net = null;          // network data once loaded
  var graph = null;        // drawing object

  // ---------- URL state (#topic=…&with=…) ----------

  function readHash() {
    var h = location.hash.replace(/^#/, '');
    h.split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p[0] === 'topic') state.topic = decodeURIComponent(p[1] || '');
      if (p[0] === 'with') state.person = decodeURIComponent(p[1] || '');
    });
  }
  function writeHash() {
    var parts = [];
    if (state.topic) parts.push('topic=' + encodeURIComponent(state.topic));
    if (state.person) parts.push('with=' + encodeURIComponent(state.person));
    var url = location.pathname + location.search + (parts.length ? '#' + parts.join('&') : '');
    history.replaceState(null, '', url);
  }

  // ---------- filtering ----------

  function topicTitle(slug) {
    var b = chips && chips.querySelector('[data-topic="' + slug + '"]');
    return b ? b.textContent : slug;
  }

  // Drop values from the URL that do not name a topic or a co-author.
  function validate() {
    var topics = chips ? Array.prototype.map.call(chips.querySelectorAll('.chip'), function (b) { return b.getAttribute('data-topic'); }) : [];
    if (topics.indexOf(state.topic) === -1) state.topic = '';
    if (state.person && net && (!net.byId[state.person] || state.person === net.center)) state.person = '';
  }

  function apply() {
    validate();
    var personPapers = null;
    if (state.person && net) {
      personPapers = net.papersOf[state.person] || {};
    }
    var shown = 0;
    list.forEach(function (li) {
      var ok = true;
      if (state.topic) {
        ok = (' ' + li.getAttribute('data-topics') + ' ').indexOf(' ' + state.topic + ' ') !== -1;
      }
      if (ok && personPapers) ok = !!personPapers[li.getAttribute('data-id')];
      li.hidden = !ok;
      if (ok) shown++;
    });
    years.forEach(function (y) {
      y.hidden = !y.querySelector('.pub:not([hidden])');
    });
    intros.forEach(function (d) {
      d.hidden = d.getAttribute('data-topic-intro') !== state.topic;
    });
    if (chips) {
      chips.querySelectorAll('.chip').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-topic') === state.topic));
      });
    }
    if (noResults) noResults.hidden = shown > 0;
    renderStatus(shown);
    if (graph) graph.select(state.person);
    var sel = document.getElementById('net-select');
    if (sel && sel.value !== state.person) sel.value = state.person;
    writeHash();
  }

  function renderStatus(shown) {
    if (!status) return;
    if (!state.topic && !(state.person && net)) { status.hidden = true; status.textContent = ''; return; }
    status.hidden = false;
    status.textContent = '';
    var n = document.createElement('strong');
    n.textContent = shown + ' of ' + list.length;
    status.appendChild(n);
    var bits = [];
    if (state.topic) bits.push(topicTitle(state.topic));
    if (state.person && net && net.byId[state.person]) bits.push('with ' + net.byId[state.person].name);
    var s = document.createElement('span');
    s.textContent = bits.join(' · ');
    status.appendChild(s);
    var clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'linkish';
    clear.textContent = 'Clear';
    clear.addEventListener('click', function () {
      state.topic = ''; state.person = ''; apply();
    });
    status.appendChild(clear);
  }

  if (chips) {
    chips.hidden = false;
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      state.topic = b.getAttribute('data-topic');
      apply();
    });
  }

  readHash();
  apply();
  window.addEventListener('hashchange', function () {
    state.topic = ''; state.person = '';
    readHash(); apply();
  });

  // ---------- co-author network ----------

  if (!netSection || !window.fetch) return;

  fetch(netSection.getAttribute('data-src'), { credentials: 'same-origin' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      net = prepare(data);
      netSection.hidden = false;
      graph = makeGraph(netSection, net, function (id) {
        state.person = (state.person === id) ? '' : id;
        apply();
      });
      fillSelect();
      apply();
    })
    .catch(function () { /* network data missing: the list still works */ });

  function prepare(data) {
    var byId = {};
    data.nodes.forEach(function (n) { byId[n.id] = n; n.nb = {}; });
    var links = data.links.filter(function (l) { return byId[l.source] && byId[l.target] && l.source !== l.target; });
    links.forEach(function (l) {
      byId[l.source].nb[l.target] = l.weight;
      byId[l.target].nb[l.source] = l.weight;
    });
    var papersOf = {};
    Object.keys(data.papers || {}).forEach(function (pid) {
      (data.papers[pid] || []).forEach(function (nid) {
        (papersOf[nid] = papersOf[nid] || {})[pid] = true;
      });
    });
    return { center: data.center, nodes: data.nodes, byId: byId, links: links, papersOf: papersOf };
  }

  function fillSelect() {
    var sel = document.getElementById('net-select');
    if (!sel) return;
    net.nodes
      .filter(function (n) { return n.id !== net.center; })
      .sort(function (a, b) { return b.papers - a.papers || a.name.localeCompare(b.name); })
      .forEach(function (n) {
        var o = document.createElement('option');
        o.value = n.id;
        o.textContent = n.name + ' (' + n.papers + ')';
        sel.appendChild(o);
      });
    sel.addEventListener('change', function () {
      state.person = sel.value;
      apply();
    });
  }

  function svgEl(name, attrs, parent) {
    var e = document.createElementNS(SVGNS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function makeGraph(section, net, onPick) {
    var svg = section.querySelector('.net-svg');
    var caption = section.querySelector('.net-caption');
    var allBox = document.getElementById('net-all');
    var nodes = [], nodeEls = {}, labelEls = {}, linkEls = [];
    var W = 0, H = 0, selected = '', hover = '';
    var center = net.byId[net.center];

    function visible(showAll) {
      return net.nodes.filter(function (n) {
        return n.id === net.center || showAll || n.papers >= 2 || n.group === 'current' || n.group === 'former';
      });
    }

    function defaultCaption() {
      var shown = nodes.length - 1;
      caption.innerHTML = '';
      var b = document.createElement('span');
      b.textContent = shown + ' co-authors';
      caption.appendChild(b);
    }

    function describe(id) {
      var n = net.byId[id];
      if (!n) { defaultCaption(); return; }
      caption.innerHTML = '';
      var name = document.createElement('strong');
      name.textContent = n.name;
      caption.appendChild(name);
      var rest = document.createElement('span');
      rest.className = 'n';
      var txt;
      if (id === net.center) {
        txt = ' — ' + (Object.keys(net.papersOf[id] || {}).length || n.papers) + ' papers';
      } else {
        txt = ' — ' + n.papers + (n.papers === 1 ? ' joint paper' : ' joint papers');
        if (n.first_year && n.last_year) txt += ' (' + (n.first_year === n.last_year ? n.first_year : n.first_year + '–' + n.last_year) + ')';
      }
      if (n.role) txt += ' · ' + n.role;
      rest.textContent = txt;
      caption.appendChild(rest);
    }

    function layout() {
      var width = section.querySelector('.net-frame').clientWidth || 800;
      W = Math.round(width);
      var narrow = W < 640;
      H = Math.round(narrow ? W * 1.1 : Math.min(W * 0.6, 640));
      var s = Math.max(0.62, Math.min(1, W / 960));
      var showAll = allBox && allBox.checked;
      var vis = visible(showAll);
      var maxP = 1;
      vis.forEach(function (n) { if (n.id !== net.center && n.papers > maxP) maxP = n.papers; });
      var pad = narrow ? 16 : 30;
      var A = W / 2 - pad, B = H / 2 - pad;

      // Order the ring by year of first joint paper, so collaborators from
      // the same period start out next to each other.
      var ring = vis.filter(function (n) { return n.id !== net.center; })
        .sort(function (a, b) { return (a.first_year - b.first_year) || (b.papers - a.papers) || (a.id < b.id ? -1 : 1); });
      var N = ring.length;
      var dot = (showAll ? 1.9 : 2.4) * s;
      nodes = [{ id: center.id, n: center, x: 0, y: 0, vx: 0, vy: 0, r: 11 * s, rn: 0, fixed: true }];
      ring.forEach(function (n, i) {
        var t = -Math.PI / 2 + 2 * Math.PI * (i + 0.5) / N;
        var rn = Math.max(0.2, Math.min(1, 0.2 + 0.8 * (1 - Math.log(n.papers) / Math.log(Math.max(maxP, 2)))));
        nodes.push({
          id: n.id, n: n, rn: rn,
          x: Math.cos(t) * rn * A, y: Math.sin(t) * rn * B, vx: 0, vy: 0,
          r: dot + 1.55 * s * Math.sqrt(n.papers)
        });
      });
      var idx = {};
      nodes.forEach(function (d, i) { idx[d.id] = i; });
      var L = net.links.filter(function (l) {
        return idx[l.source] !== undefined && idx[l.target] !== undefined && l.source !== net.center && l.target !== net.center;
      }).map(function (l) { return { a: nodes[idx[l.source]], b: nodes[idx[l.target]], w: l.weight }; });
      var deg = {};
      L.forEach(function (l) { deg[l.a.id] = (deg[l.a.id] || 0) + 1; deg[l.b.id] = (deg[l.b.id] || 0) + 1; });

      simulate(nodes, L, deg, A, B, s);
      // spokes: every visible co-author's tie to Aninda, drawn under the other links
      var S = net.links.filter(function (l) {
        return (l.source === net.center || l.target === net.center) && idx[l.source] !== undefined && idx[l.target] !== undefined && l.source !== l.target;
      }).map(function (l) { return { a: nodes[idx[l.source]], b: nodes[idx[l.target]], w: l.weight, spoke: true }; });
      draw(S.concat(L), A, B, maxP, s);
    }

    function ellipseR(x, y, A, B) {
      var t = Math.atan2(y, x), c = Math.cos(t), sn = Math.sin(t);
      return (A * B) / Math.sqrt(B * B * c * c + A * A * sn * sn);
    }

    function simulate(nodes, L, deg, A, B, s) {
      var n = nodes.length, iters = 320, alpha = 1;
      var decay = 1 - Math.pow(0.002, 1 / iters);
      var charge = 140 * s * s;
      var gap = 2.2 * s;
      for (var it = 0; it < iters; it++) {
        var i, j, a, b, dx, dy, d2, d, f;
        // links pull co-authors of the same papers together
        for (i = 0; i < L.length; i++) {
          a = L[i].a; b = L[i].b;
          dx = b.x - a.x; dy = b.y - a.y; d = Math.sqrt(dx * dx + dy * dy) || 1;
          var k = 0.06 * Math.min(L[i].w, 4) / Math.min(deg[a.id], deg[b.id]);
          f = (d - 30 * s) / d * alpha * k;
          a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
        }
        // mild repulsion
        for (i = 1; i < n; i++) {
          a = nodes[i];
          for (j = i + 1; j < n; j++) {
            b = nodes[j];
            dx = b.x - a.x; dy = b.y - a.y; d2 = dx * dx + dy * dy || 0.01;
            if (d2 > 160000 * s * s) continue;
            f = charge * alpha / d2;
            a.vx -= dx * f / Math.sqrt(d2); a.vy -= dy * f / Math.sqrt(d2);
            b.vx += dx * f / Math.sqrt(d2); b.vy += dy * f / Math.sqrt(d2);
          }
        }
        // radial: distance from the centre encodes the number of joint papers
        for (i = 1; i < n; i++) {
          a = nodes[i];
          d = Math.sqrt(a.x * a.x + a.y * a.y) || 0.01;
          var target = a.rn * ellipseR(a.x, a.y, A, B);
          f = (d - target) / d * 0.22 * Math.max(alpha, 0.15);
          a.vx -= a.x * f; a.vy -= a.y * f;
        }
        // integrate
        for (i = 1; i < n; i++) {
          a = nodes[i];
          a.vx *= 0.55; a.vy *= 0.55;
          a.x += a.vx; a.y += a.vy;
        }
        // collisions (position based)
        for (var pass = 0; pass < 2; pass++) {
          for (i = 0; i < n; i++) {
            a = nodes[i];
            for (j = i + 1; j < n; j++) {
              b = nodes[j];
              var min = a.r + b.r + gap;
              dx = b.x - a.x; dy = b.y - a.y;
              if (dx > min || dx < -min || dy > min || dy < -min) continue;
              d2 = dx * dx + dy * dy;
              if (d2 >= min * min) continue;
              d = Math.sqrt(d2) || 0.01;
              f = (min - d) / d * 0.5;
              if (a.fixed) { b.x += dx * f * 2; b.y += dy * f * 2; }
              else { a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; }
            }
          }
        }
        // keep inside the frame
        for (i = 1; i < n; i++) {
          a = nodes[i];
          var lim = ellipseR(a.x, a.y, A, B) - a.r;
          d = Math.sqrt(a.x * a.x + a.y * a.y);
          if (d > lim) { a.x *= lim / d; a.y *= lim / d; }
        }
        alpha -= alpha * decay;
      }
    }

    function draw(L, A, B, maxP, s) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute('viewBox', [-W / 2, -H / 2, W, H].join(' '));
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      nodeEls = {}; labelEls = {}; linkEls = [];

      // orbits: rings of equal number of joint papers
      var gO = svgEl('g', { 'aria-hidden': 'true' }, svg);
      var lm = Math.log(Math.max(maxP, 2));
      [1, 2, 5, 10, 20, 50].forEach(function (p) {
        if (p > maxP) return;
        var rn = 0.2 + 0.8 * (1 - Math.log(p) / lm);
        svgEl('ellipse', { cx: 0, cy: 0, rx: rn * A, ry: rn * B, 'class': 'orbit' }, gO);
        var t = svgEl('text', { x: 0, y: -rn * B - 4, 'text-anchor': 'middle', 'class': 'orbit-l' }, gO);
        t.textContent = p;
      });

      var gL = svgEl('g', { 'aria-hidden': 'true' }, svg);
      L.forEach(function (l) {
        var e = svgEl('line', {
          x1: l.a.x.toFixed(1), y1: l.a.y.toFixed(1), x2: l.b.x.toFixed(1), y2: l.b.y.toFixed(1),
          'class': l.spoke ? 'lk spoke' : 'lk', 'stroke-width': (0.6 + 0.35 * Math.min(l.w, 6)).toFixed(2)
        }, gL);
        e._a = l.a.id; e._b = l.b.id;
        linkEls.push(e);
      });

      var gN = svgEl('g', {}, svg);
      // draw small nodes first so large ones sit on top
      nodes.slice().sort(function (a, b) { return a.r - b.r; }).forEach(function (d) {
        var c = svgEl('circle', {
          cx: d.x.toFixed(1), cy: d.y.toFixed(1), r: d.r.toFixed(1),
          'class': 'nd g-' + (d.id === net.center ? 'pi' : d.n.group)
        }, gN);
        nodeEls[d.id] = c;
      });

      // labels: largest first, skip any that would collide
      var gT = svgEl('g', { 'aria-hidden': 'true' }, svg);
      var placed = [];
      var maxLabels = W < 640 ? 7 : 22;
      var cand = nodes.slice().sort(function (a, b) {
        if (a.id === net.center) return -1;
        if (b.id === net.center) return 1;
        return b.n.papers - a.n.papers;
      });
      var count = 0;
      cand.forEach(function (d) {
        var t = makeLabel(d, gT);
        var bb = labelBox(d, t);
        // Aninda's own label is always shown; the others must find free space
        var ok = d.id === net.center || count < maxLabels && placed.every(function (p) { return !overlap(p, bb); }) &&
          bb.x0 > -W / 2 + 2 && bb.x1 < W / 2 - 2 && bb.y0 > -H / 2 + 2 && bb.y1 < H / 2 - 2;
        // labels may not cover other large nodes
        if (ok && d.id !== net.center) ok = nodes.every(function (o) {
          if (o === d) return true;
          return !(o.x + o.r > bb.x0 && o.x - o.r < bb.x1 && o.y + o.r > bb.y0 && o.y - o.r < bb.y1);
        });
        if (ok) { placed.push(bb); count++; } else { t.style.display = 'none'; t._hidden = true; }
        labelEls[d.id] = t;
      });
      paintFocus();
    }

    function makeLabel(d, parent) {
      var isC = d.id === net.center;
      var right = isC ? true : d.x >= 0;
      var t = svgEl('text', {
        x: isC ? 0 : (d.x + (right ? 1 : -1) * (d.r + 4)).toFixed(1),
        y: isC ? (d.r + 15).toFixed(1) : (d.y + 4).toFixed(1),
        'text-anchor': isC ? 'middle' : (right ? 'start' : 'end'),
        'class': 'lb' + (isC ? ' pi' : '')
      }, parent);
      t.textContent = d.n.name;
      t._right = right;
      return t;
    }

    function labelBox(d, t) {
      var w;
      try { w = t.getComputedTextLength(); } catch (e) { w = 0; }
      if (!w) w = d.n.name.length * 6.4;
      var x = parseFloat(t.getAttribute('x')), y = parseFloat(t.getAttribute('y'));
      var anchor = t.getAttribute('text-anchor');
      var x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
      return { x0: x0 - 3, x1: x0 + w + 3, y0: y - 11, y1: y + 4 };
    }
    function overlap(a, b) { return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1; }

    function paintFocus() {
      var f = hover || selected;
      svg.classList.toggle('has-focus', !!f);
      var nb = f && net.byId[f] ? net.byId[f].nb : {};
      Object.keys(nodeEls).forEach(function (id) {
        var on = !!f && (id === f || !!nb[id] || (f !== net.center && id === net.center));
        nodeEls[id].classList.toggle('hl', on);
        nodeEls[id].classList.toggle('sel', id === selected);
        var t = labelEls[id];
        if (t) {
          t.classList.toggle('hl', on);
          var showTemp = (id === f) && t._hidden;
          t.style.display = (t._hidden && !showTemp) ? 'none' : '';
        }
      });
      linkEls.forEach(function (e) {
        e.classList.toggle('hl', !!f && (e._a === f || e._b === f));
      });
      if (f) describe(f); else defaultCaption();
    }

    function nearest(evt) {
      var rect = svg.getBoundingClientRect();
      var k = W / rect.width;
      var x = (evt.clientX - rect.left) * k - W / 2;
      var y = (evt.clientY - rect.top) * k - H / 2;
      var best = null, bd = Infinity;
      nodes.forEach(function (d) {
        var dx = d.x - x, dy = d.y - y, dd = Math.sqrt(dx * dx + dy * dy) - d.r;
        if (dd < bd) { bd = dd; best = d; }
      });
      var tol = (evt.pointerType === 'touch' ? 18 : 8) * k;
      return bd <= tol ? best : null;
    }

    svg.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var d = nearest(e);
      var id = d ? d.id : '';
      svg.style.cursor = d ? 'pointer' : '';
      if (id !== hover) { hover = id; paintFocus(); }
    });
    svg.addEventListener('pointerleave', function () { if (hover) { hover = ''; paintFocus(); } });
    svg.addEventListener('click', function (e) {
      var d = nearest(e);
      hover = '';
      if (d && d.id !== net.center) onPick(d.id);
      else if (!d && selected) onPick(selected);
    });

    if (allBox) allBox.addEventListener('change', layout);

    var lastW = 0, tm = null;
    function onResize() {
      var w = section.querySelector('.net-frame').clientWidth;
      if (Math.abs(w - lastW) < 40) return;
      lastW = w; layout();
    }
    window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(onResize, 200); });
    lastW = section.querySelector('.net-frame').clientWidth;
    layout();

    return {
      select: function (id) {
        selected = id || '';
        // a selected person hidden by the threshold: show everyone
        if (selected && !nodeEls[selected] && allBox && !allBox.checked) { allBox.checked = true; layout(); }
        paintFocus();
      }
    };
  }
})();
