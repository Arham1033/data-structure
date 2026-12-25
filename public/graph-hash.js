// graph-hash.js: Graph (Kruskal, Prim, Dijkstra) and Hashing tabs. Python runs the algorithms.
(function () {
  "use strict";
  var INK = "#2A2A2A", ACCENT = "#FF5A1F", GREEN = "#5E8C61", RED = "#C0392B", MUTED = "#5A5751", LINE = "#BDB9B1";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function api(url, body) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || "Something went wrong."); return d; }); });
  }
  function player(prefix, onStep) {
    var p = { steps: [], at: 0, timer: null };
    p.stop = function () { if (p.timer) { clearInterval(p.timer); p.timer = null; } $(prefix + "-play").textContent = "Replay"; };
    p.go = function (i) {
      if (!p.steps.length) return;
      p.at = Math.max(0, Math.min(p.steps.length - 1, i));
      onStep(p.steps[p.at]);
      $(prefix + "-stepText").textContent = "Step " + (p.at + 1) + " / " + p.steps.length;
      Array.prototype.forEach.call($(prefix + "-steps").children, function (li, k) {
        li.classList.toggle("now", k === p.at); li.classList.toggle("done", k < p.at);
      });
      var box = $(prefix + "-steps"), now = box.children[p.at];
      if (now) box.scrollTop = Math.max(0, now.offsetTop - 40);
    };
    p.play = function () {
      if (!p.steps.length) return;
      p.stop(); if (p.at >= p.steps.length - 1) p.go(0);
      $(prefix + "-play").textContent = "Pause";
      p.timer = setInterval(function () {
        if (p.at >= p.steps.length - 1) { p.stop(); return; }
        p.go(p.at + 1); if (p.at >= p.steps.length - 1) p.stop();
      }, 1500 - Number($(prefix + "-speed").value) * 130);
    };
    p.load = function (steps) {
      p.steps = steps; p.stop();
      $(prefix + "-steps").innerHTML = steps.length ? steps.map(function (s) {
        return '<li class="' + (s.kind === "error" || s.kind === "warn" ? "bad" : "") + '">' + esc(s.text) + "</li>";
      }).join("") : '<li class="ds-steps-empty">No steps yet.</li>';
      if (steps.length) { p.go(0); if (steps.length > 1) p.play(); }
    };
    $(prefix + "-start").onclick = function () { p.stop(); p.go(0); };
    $(prefix + "-end").onclick = function () { p.stop(); p.go(p.steps.length - 1); };
    $(prefix + "-back").onclick = function () { p.stop(); p.go(p.at - 1); };
    $(prefix + "-next").onclick = function () { p.stop(); p.go(p.at + 1); };
    $(prefix + "-play").onclick = function () { if (p.timer) p.stop(); else p.play(); };
    return p;
  }
  function controls(prefix) {
    return '<div class="controls"><button class="btn" id="' + prefix + '-start" type="button">Start</button>' +
      '<button class="btn" id="' + prefix + '-back" type="button">&#9664; Step</button>' +
      '<button class="btn btn-primary" id="' + prefix + '-play" type="button">Play</button>' +
      '<button class="btn" id="' + prefix + '-next" type="button">Step &#9654;</button>' +
      '<button class="btn" id="' + prefix + '-end" type="button">End</button>' +
      '<label class="speed">Speed <input type="range" id="' + prefix + '-speed" min="1" max="10" value="4"></label></div>' +
      '<div class="progress"><span id="' + prefix + '-stepText">Step 0 / 0</span></div>' +
      '<ol class="ds-steps gh-steps" id="' + prefix + '-steps"></ol>';
  }
  function cxTable(rows) {
    return '<table class="cx"><thead><tr><th>Operation</th><th>Time</th><th>Why</th></tr></thead><tbody>' +
      rows.map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="big-o">' + esc(r[1]) + '</td><td class="note">' + esc(r[2]) + "</td></tr>"; }).join("") + "</tbody></table>";
  }

  // ---------------- Graph ----------------
  var EXAMPLES = {
    kruskal: { label: "Kruskal example (6 vertices, MST cost 17)", vertices: ["A","B","C","D","E","F"],
      edges: [["A","B",1],["B","C",2],["C","D",3],["D","E",4],["E","F",7],["B","D",5],["C","E",6],["A","F",10]] },
    mst: { label: "MST example (8 vertices A-H, cost 21)", vertices: ["A","B","C","D","E","F","G","H"],
      edges: [["A","B",1],["B","C",2],["C","D",3],["D","E",4],["E","F",5],["F","G",3],["G","H",3],["A","H",10],["B","D",6],["E","G",7]] },
    dijkstra4: { label: "Dijkstra example (A, B, C, D)", vertices: ["A","B","C","D"],
      edges: [["A","B",1],["A","C",4],["B","C",2],["B","D",5],["C","D",1]] },
    dijkstra8: { label: "Dijkstra example (8 vertices, source 0)", vertices: ["0","1","2","3","4","5","6","7"],
      edges: [["0","1",2],["0","2",4],["1","2",1],["1","3",7],["2","4",3],["3","4",2],["3","5",5],["4","5",1],["4","6",6],["5","6",2],["5","7",4],["6","7",3]] }
  };
  var graph = { vertices: EXAMPLES.kruskal.vertices.slice(), edges: EXAMPLES.kruskal.edges.map(function(e){return {u:e[0],v:e[1],w:e[2]};}), algo: "kruskal", sorted: [] };

  function graphHtml() {
    return '<section><h2 class="step"><span>G</span> Graph: Kruskal, Prim and Dijkstra (undirected)</h2>' +
    '<p class="ds-intro">A graph has <b>vertices</b> and weighted <b>edges</b>. Kruskal and Prim build a <b>minimum spanning tree (MST).</b> Dijkstra finds the <b>shortest path</b> from one source vertex. All edges here are undirected (no direction).</p>' +
    '<div class="layout"><div class="col"><div class="card"><h2>Build the graph</h2>' +
    '<div class="row"><input type="text" id="g-vertex" class="grow" maxlength="3" autocomplete="off" placeholder="Vertex name, e.g. G (letters/numbers only)"><button class="btn" id="g-addVertex" type="button">Add vertex</button></div>' +
    '<div class="row"><select id="g-u" aria-label="Edge start vertex"></select><select id="g-v" aria-label="Edge end vertex"></select>' +
    '<input type="text" id="g-w" inputmode="decimal" autocomplete="off" placeholder="Weight, e.g. 5" style="width:110px" aria-label="Edge weight (numbers only)"><button class="btn" id="g-addEdge" type="button">Add edge</button></div>' +
    '<div class="row"><select id="g-example" class="grow"><option value="" disabled selected>Choose an example, e.g. Kruskal example</option>' + Object.keys(EXAMPLES).map(function(k){return '<option value="'+k+'">'+esc(EXAMPLES[k].label)+"</option>";}).join("") + '</select>' +
    '<button class="btn" id="g-load" type="button">Load example</button><button class="btn btn-quiet" id="g-clear" type="button">Clear</button></div>' +
    '<p class="msg" id="g-msg" role="status"></p>' +
    '<p class="group-label" style="margin-top:14px">Algorithm</p><div class="algo-grid" id="g-algos">' +
    [["kruskal","Kruskal (MST)"],["prim","Prim (MST)"],["dijkstra","Dijkstra"]].map(function(a){
      return '<button class="algo-btn" type="button" data-algo="'+a[0]+'" aria-pressed="'+(a[0]==="kruskal")+'">'+a[1]+"</button>";}).join("") + "</div>" +
    '<p class="hint" id="g-algoHelp" style="margin-top:8px"></p>' +
    '<div class="row" style="margin-top:10px"><label id="g-sourceWrap" hidden>Source (start vertex) <select id="g-source"></select></label>' +
    '<label id="g-targetWrap" hidden>Target (end vertex) <select id="g-target"></select></label></div>' +
    '<div class="row" style="margin-top:14px"><button class="btn btn-primary grow" id="g-run" type="button">Run</button></div>' +
    '</div></div>' +
    '<div class="col"><div class="card"><h2>Visualization</h2><div class="stage-wrap" id="g-stage"></div>' + controls("g") + "</div></div></div>" +
    '<section style="margin-top:16px"><h2 class="step"><span>C</span> Complexity</h2><div class="card"><div class="table-wrap">' +
    cxTable([["Kruskal (MST)","O(E log E)","Sorting edges costs most; Union-Find is almost O(1). E = edges (the lines joining two vertices, each with a weight/cost, like (A,B) = 1)."],
             ["Prim (MST)","O(E log V)","Priority queue gives cheapest edge leaving the tree. V = vertices (the points/nodes, like A, B, C). "],
             ["Dijkstra","O(E log V)","Each vertex finished once; edges relax distances."],
             ["Space","O(V + E)","Vertices plus edges."]]) + "</div></div></section></section>";
  }

  function positions() {
    var pos = {}, n = graph.vertices.length;
    graph.vertices.forEach(function (v, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / Math.max(n, 1);
      pos[v] = [380 + 260 * Math.cos(a), 190 + 140 * Math.sin(a)];
    });
    return pos;
  }
  function sameEdge(a, b) { return a && b && ((a[0]===b[0]&&a[1]===b[1])||(a[0]===b[1]&&a[1]===b[0])); }
  function inList(list, e) { return (list || []).some(function (x) { return sameEdge(x, e); }); }

  function drawGraph(step) {
    step = step || {};
    var pos = positions();
    var svg = '<svg viewBox="0 0 760 380" role="img" aria-label="Graph diagram" style="width:100%">';
    graph.edges.forEach(function (e) {
      var a = pos[e.u], b = pos[e.v], key = [e.u, e.v];
      var color = LINE, width = 2, dash = "";
      if (inList(step.accepted, key)) { color = GREEN; width = 5; }
      if (inList(step.rejected, key)) { color = RED; width = 3; dash = ' stroke-dasharray="6 4"'; }
      if (sameEdge(step.current, key)) { color = ACCENT; width = 6; dash = ""; }
      svg += '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width="'+width+'"'+dash+'/>';
      svg += '<text x="'+((a[0]+b[0])/2)+'" y="'+((a[1]+b[1])/2-6)+'" font-size="15" font-weight="700" fill="'+INK+'" text-anchor="middle">'+esc(e.w)+"</text>";
    });
    graph.vertices.forEach(function (v) {
      var p = pos[v], done = (step.visited || []).indexOf(v) >= 0;
      svg += '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="26" fill="'+(done ? GREEN : "#fff")+'" stroke="'+INK+'" stroke-width="2.5"/>';
      svg += '<text x="'+p[0]+'" y="'+(p[1]+6)+'" font-size="17" font-weight="700" fill="'+(done ? "#fff" : INK)+'" text-anchor="middle">'+esc(v)+"</text>";
      if (step.distances) svg += '<text x="'+p[0]+'" y="'+(p[1]+46)+'" font-size="13" fill="'+MUTED+'" text-anchor="middle">d = '+esc(step.distances[v])+"</text>";
    });
    $("g-stage").innerHTML = svg + "</svg>";
  }
  var ALGO_HELP = {
    kruskal: "Kruskal (MST): sorts all edges by weight and accepts an edge if it does not make a cycle. No source or target is needed.",
    prim: "Prim (MST): grows one tree from the Source vertex, always adding the cheapest edge leaving the tree. Only Source is needed.",
    dijkstra: "Dijkstra: finds the shortest path from Source to Target. Both Source and Target are needed."
  };
  function refreshAlgoControls() {
    $("g-algoHelp").textContent = ALGO_HELP[graph.algo];
    $("g-sourceWrap").hidden = graph.algo === "kruskal";
    $("g-targetWrap").hidden = graph.algo !== "dijkstra";
  }
  function refreshGraphControls() {
    var placeholders = {"g-u":"From vertex, e.g. A", "g-v":"To vertex, e.g. B",
                        "g-source":"Source, e.g. A", "g-target":"Target, e.g. F"};
    ["g-u","g-v","g-source","g-target"].forEach(function(id){
      var old = $(id).value;
      $(id).innerHTML = '<option value="" disabled selected>' + placeholders[id] + "</option>" +
        graph.vertices.map(function(v){return '<option value="'+esc(v)+'">'+esc(v)+"</option>";}).join("");
      if (graph.vertices.indexOf(old) >= 0) $(id).value = old;
    });
    refreshAlgoControls();
  }
  function gMsg(text, bad) { var el=$("g-msg"); el.textContent=text||""; el.className="msg"+(bad?" error":""); }

  function initGraph() {
    $("tab-graph").innerHTML = graphHtml();
    var p = player("g", drawGraph);
    refreshGraphControls(); drawGraph();
    $("g-vertex").addEventListener("input", function(){ this.value = this.value.replace(/[^A-Za-z0-9]/g, ""); });
    $("g-w").addEventListener("input", function(){ this.value = this.value.replace(/[^0-9.]/g, ""); });
    $("g-addVertex").onclick = function () {
      var v = $("g-vertex").value.trim().slice(0,3);
      if (!/^[A-Za-z0-9]+$/.test(v)) return gMsg("Vertex name: letters and numbers only, no symbols. Example: G", true);
      if (graph.vertices.indexOf(v) >= 0) return gMsg(v + " is already there.", true);
      if (graph.vertices.length >= 8) return gMsg("Keep it to 8 vertices so the drawing stays readable.", true);
      graph.vertices.push(v); $("g-vertex").value=""; gMsg(""); refreshGraphControls(); drawGraph();
    };
    $("g-addEdge").onclick = function () {
      var u=$("g-u").value, v=$("g-v").value, wText=$("g-w").value.trim(), w=Number(wText);
      if (!u || !v || u===v) return gMsg("Pick two different vertices, e.g. From A and To B.", true);
      if (!/^\d+(\.\d+)?$/.test(wText)) return gMsg("Weight: numbers only, no symbols. Example: 5", true);
      if (graph.edges.some(function(e){return sameEdge([e.u,e.v],[u,v]);})) return gMsg("That edge already exists.", true);
      graph.edges.push({u:u,v:v,w:w}); $("g-w").value=""; $("g-u").value=""; $("g-v").value="";
      gMsg(""); refreshGraphControls(); drawGraph();
    };
    $("g-load").onclick = function () {
      if (!$("g-example").value) return gMsg("Choose an example first, e.g. Kruskal example.", true);
      var ex = EXAMPLES[$("g-example").value];
      graph.vertices = ex.vertices.slice();
      graph.edges = ex.edges.map(function(e){return {u:e[0],v:e[1],w:e[2]};});
      graph.sorted = []; gMsg("Loaded: " + ex.label); refreshGraphControls(); drawGraph();
    };
    $("g-clear").onclick = function () {
      graph.vertices=[]; graph.edges=[]; graph.sorted=[];
      $("g-vertex").value=""; $("g-w").value=""; $("g-example").value="";
      gMsg("Cleared. Add a vertex, e.g. A, or load an example.");
      refreshGraphControls(); drawGraph();
    };
    Array.prototype.forEach.call($("g-algos").querySelectorAll("[data-algo]"), function(b){
      b.onclick = function(){ graph.algo=b.getAttribute("data-algo");
        Array.prototype.forEach.call($("g-algos").children,function(x){x.setAttribute("aria-pressed",x===b);});
        refreshAlgoControls(); };
    });
    $("g-run").onclick = function () {
      if (graph.algo !== "kruskal" && !$("g-source").value) return gMsg("Choose a Source vertex first, e.g. A.", true);
      if (graph.algo === "dijkstra" && !$("g-target").value) return gMsg("Choose a Target vertex first, e.g. F.", true);
      api("/api/graph", { algorithm: graph.algo, vertices: graph.vertices, edges: graph.edges,
                          source: $("g-source").value, target: $("g-target").value })
        .then(function(r){ graph.sorted=r.sorted_edges||[]; gMsg(r.status==="ok" ? "Done. See the steps under the visualizer." : "Graph is not connected.", r.status!=="ok"); p.load(r.steps); })
        .catch(function(e){ gMsg(e.message, true); });
    };
  }

  // ---------------- Hashing ----------------
  var hashState = null;
  function hashHtml() {
    return '<section><h2 class="step"><span>H</span> Hashing: chaining and linear probing</h2>' +
    '<p class="ds-intro">A hash table stores a key at an index given by a <b>hash function</b>. Integer keys use <b>key % T</b>. Word keys add the ASCII codes, then <b>% T</b>. T is a prime number. A <b>collision</b> is when two keys land on the same index: <b>chaining</b> keeps a list there, <b>linear probing</b> tries the next place.</p>' +
    '<div class="layout"><div class="col"><div class="card"><h2>Table settings</h2>' +
    '<div class="row"><label>Table size T <select id="h-size">' + [7,11,13,17].map(function(n){return '<option value="'+n+'"'+(n===11?" selected":"")+">"+n+"</option>";}).join("") + "</select></label>" +
    '<label>Collision <select id="h-method"><option value="chaining">Chaining</option><option value="probing">Linear probing</option></select></label>' +
    '<label>Keys <select id="h-type"><option value="integer">Integers</option><option value="word">Words</option></select></label></div>' +
    '<div class="row"><input type="text" id="h-key" class="grow" placeholder="Key, e.g. 42 (integers) or apple (words)"></div>' +
    '<div class="row"><button class="btn btn-primary" id="h-insert" type="button">Insert</button>' +
    '<button class="btn" id="h-search" type="button">Search</button><button class="btn" id="h-delete" type="button">Delete</button></div>' +
    '<div class="row"><input type="text" id="h-count" inputmode="numeric" autocomplete="off" placeholder="How many? e.g. 5" style="width:150px">' +
    '<button class="btn" id="h-random" type="button">Add random keys</button>' +
    '<button class="btn" id="h-example" type="button">Load example</button>' +
    '<button class="btn btn-quiet" id="h-clear" type="button">Clear all</button></div>' +
    '<p class="msg" id="h-msg" role="status"></p><p class="hint" id="h-load"></p></div></div>' +
    '<div class="col"><div class="card"><h2>Hash table</h2><div class="stage-wrap" id="h-stage"></div>' + controls("h") + "</div></div></div>" +
    '<section style="margin-top:16px"><h2 class="step"><span>C</span> Complexity</h2><div class="card"><div class="table-wrap">' +
    cxTable([["Insert / Search / Delete (average)","O(1)","Hash jumps straight to the index."],
             ["Insert / Search / Delete (worst)","O(n)","Many collisions pile into one chain / cluster. n = number of keys"],
             ["Space","O(T + n)","T places plus n keys. T = table size"]]) + "</div></div></section></section>";
  }
  function drawHash(step) {
    step = step || {};
    var slots = step.slots || (hashState && hashState.slots) || [];
    var method = hashState ? hashState.method : "chaining";
    var html = '<div class="gh-hash">';
    slots.forEach(function (slot, i) {
      var active = step.index === i;
      var content;
      if (method === "chaining") {
        content = (slot && slot.length) ? slot.map(function(k){return '<span class="gh-key">'+esc(k)+"</span>";}).join('<span class="gh-arrow">→</span>') : '<span class="gh-empty">empty</span>';
      } else if (slot === null || slot === undefined) content = '<span class="gh-empty">empty</span>';
      else if (slot && slot.tombstone) content = '<span class="gh-empty">deleted</span>';
      else content = '<span class="gh-key">'+esc(slot)+"</span>";
      html += '<div class="gh-slot'+(active?" active":"")+'"><span class="gh-index">'+i+'</span><div class="gh-cell">'+content+"</div></div>";
    });
    $("h-stage").innerHTML = html + "</div>";
  }
  function hMsg(text, bad) { var el=$("h-msg"); el.textContent=text||""; el.className="msg"+(bad?" error":""); }
  function hashSettings() {
    return { size: Number($("h-size").value), method: $("h-method").value, key_type: $("h-type").value };
  }
  function initHash() {
    $("tab-hashing").innerHTML = hashHtml();
    var p = player("h", drawHash);
    function reset(message) {
      var s = hashSettings();
      return api("/api/hashing", Object.assign({ op: "new" }, s)).then(function(r){
        hashState = r.state; p.load([]); drawHash(); $("h-load").textContent = "Load factor = n / T = 0 / " + s.size + " = 0 (n = keys stored, T = table size)";
        if (message) hMsg(message);
      }).catch(function(e){ hMsg(e.message, true); });
    }
    function run(op) {
      var body = Object.assign({ op: op, slots: hashState ? hashState.slots : null }, hashSettings());
      if (op === "random") {
        var countText = $("h-count").value.trim();
        if (countText && !/^\d+$/.test(countText)) return hMsg("How many: numbers only, e.g. 5.", true);
        body.count = countText ? Number(countText) : 5;
      }
      if (["insert","search","delete"].indexOf(op) >= 0) {
        var raw = $("h-key").value.trim();
        if (!raw) return hMsg("Type a key first, e.g. 42 or apple.", true);
        if (hashSettings().key_type === "integer" && !/^\d+$/.test(raw)) return hMsg("Integer keys: numbers only, no symbols. Example: 42", true);
        if (hashSettings().key_type === "word" && !/^[A-Za-z]+$/.test(raw)) return hMsg("Word keys: letters only, no symbols. Example: apple", true);
        body.key = hashSettings().key_type === "integer" ? Number(raw) : raw;
        $("h-key").value = "";
      }
      api("/api/hashing", body).then(function(r){
        hashState = r.state;
        hMsg(r.message, ["not_found","duplicate","full"].indexOf(r.status) >= 0);
        $("h-load").textContent = "Load factor = n / T = " + r.count + " / " + r.state.size + " = " + r.load_factor + " (n = keys stored, T = table size)";
        p.load(r.steps);
      }).catch(function(e){ hMsg(e.message, true); });
    }
    ["h-size","h-method","h-type"].forEach(function(id){ $(id).onchange = function(){ reset("New empty table with the new settings."); }; });
    $("h-insert").onclick = function(){ run("insert"); };
    $("h-search").onclick = function(){ run("search"); };
    $("h-delete").onclick = function(){ run("delete"); };
    $("h-random").onclick = function(){ run("random"); };
    $("h-example").onclick = function(){ reset().then(function(){ run("example"); }); };
    $("h-clear").onclick = function(){ $("h-key").value=""; $("h-count").value=""; reset("Cleared."); };
    $("h-count").addEventListener("input", function(){ this.value = this.value.replace(/[^0-9]/g, ""); });
    $("h-key").addEventListener("input", function(){
      this.value = hashSettings().key_type === "integer" ? this.value.replace(/[^0-9]/g, "") : this.value.replace(/[^A-Za-z]/g, "");
    });
    $("h-key").addEventListener("keydown", function(e){ if (e.key === "Enter") run("insert"); });
    reset();
  }

  initGraph();
  initHash();
})();
