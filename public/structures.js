// structures.js: the Stack, Queue and Linked List tabs. Python runs each operation and sends back the steps; this file draws them.

const Structures = (function () {
  "use strict";

  var INK = "#2A2A2A", ACCENT = "#FF5A1F", TINT = "#FFE3D6", MUTED = "#5A5751", LINE = "#BDB9B1", DIM = "#B9B5AD";

  var TYPES = {
    stack: {
      title: "Stack",
      intro: "A stack follows last in, first out (LIFO). The last item you push is the first one you pop, like a pile of plates.",
      facts: [
        "<b>Push</b> puts an item on top. <b>Pop</b> takes the top item out. <b>Peek</b> reads the top item without removing it.",
        "<b>Overflow</b> means pushing into a full stack. <b>Underflow</b> means popping from an empty stack. The program checks for both before it acts.",
        "<b>Top</b> is the pointer to the item on top. It is -1 when the stack is empty.",
      ],
      modes: [{ key: "fixed", label: "Fixed size", sized: true }, { key: "infinite", label: "Infinite (200)", sized: false }],
      ops: [["push", "Push", true], ["pop", "Pop"], ["peek", "Peek"]],
      short: { push: "Push", pop: "Pop", peek: "Peek", random: "Random" },
    },
    queue: {
      title: "Queue",
      intro: "A queue follows first in, first out (FIFO). Items enter at the rear and leave from the front, like people in a line.",
      facts: [
        "<b>Enqueue</b> adds an item at the rear. <b>Dequeue</b> removes the item at the front. <b>Peek</b> (Front) reads the front item.",
        "<b>Overflow</b> means adding to a full queue. <b>Underflow</b> means removing from an empty queue (IsEmpty is true).",
        "<b>Front</b> and <b>Rear</b> are pointers to the two ends of the queue.",
      ],
      modes: [{ key: "linear", label: "Array queue", sized: true }, { key: "circular", label: "Circular array", sized: true },
              { key: "linked", label: "Linked list (fixed)", sized: true }, { key: "linkedinf", label: "Linked list (infinite 200)", sized: false }],
      ops: [["enqueue", "Enqueue", true], ["dequeue", "Dequeue"], ["peek", "Peek"]],
      short: { enqueue: "Enqueue", dequeue: "Dequeue", peek: "Peek", random: "Random" },
    },
    list: {
      title: "Linked List",
      intro: "A linked list is a chain of nodes. Each node holds a value and a pointer to the next node. Head points to the first node, and the last node points to NULL.",
      facts: [
        "Nodes are not stored side by side, so inserting or deleting only changes pointers. No item has to shift.",
        "To reach a node in the middle we must start at Head and follow the pointers one by one.",
        "A linked list has no fixed size. It grows and shrinks as nodes are added and removed.",
      ],
      value: "Number",
      ops: [["insert_head", "Insert at head", true], ["insert_tail", "Insert at tail", true], ["insert_at", "Insert at position", true, true],
            ["delete_head", "Delete head"], ["delete_tail", "Delete tail"], ["delete_value", "Delete a value", true], ["search", "Search", true]],
      short: { insert_head: "Ins head", insert_tail: "Ins tail", insert_at: "Ins pos", delete_head: "Del head",
               delete_tail: "Del tail", delete_value: "Del value", search: "Search", random: "Random" },
    },
    tree: {
      title: "Tree (BST and AVL)",
      intro: "A binary search tree (BST) keeps smaller numbers on the left and bigger numbers on the right of every node. An AVL tree is a BST that keeps itself balanced using rotations.",
      facts: [
        "<b>Insert</b>: start at the root. Smaller goes left, bigger goes right, until an empty place is found. A number that is already in the tree is not added again.",
        "<b>Search</b>: the same walk, one comparison per level. <b>Delete</b> removes a number: a leaf is just removed, a node with one child is replaced by that child, and a node with two children takes the value of its inorder successor (the smallest number on its right), and that node is removed instead.",
        "A <b>level</b> is one layer of the tree: the root is level 0, its children are level 1, and so on. The <b>height</b> of a node is the longest way down to a leaf (a leaf has height 0). <b>Balance factor</b> = height of left subtree - height of right subtree: 0 means both sides are equal, +1 means the left side is one taller, -1 means the right side is one taller. In an AVL tree it must stay -1, 0 or 1. At 2 or -2 a rotation is made.",
        "<b>Rotations</b> fix a balance factor of 2 or -2. LL (clockwise) and RR (anticlockwise) are single rotations. LR = RR on the child, then LL. RL = LL on the child, then RR.",
        "<b>Traversals</b>: preorder (Node, Left, Right), inorder (Left, Node, Right), postorder (Left, Right, Node).",
      ],
      modes: [{ key: "bst", label: "BST", sized: false }, { key: "avl", label: "AVL tree", sized: false }],
      endpoint: "/api/tree",
      sizeLabel: "Nodes",
      placeholder: "One number, or several like 10 20 30",
      ops: [["insert", "Insert", true], ["search", "Search", true], ["delete", "Delete", true]],
      short: { insert: "Insert", search: "Search", delete: "Delete", load: "Many", random: "Random",
               preorder: "Preorder", inorder: "Inorder", postorder: "Postorder" },
    },
  };

  var panels = {};
  var info = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return Charts.esc(s); }
  function fmt(v) { return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100); }

  function parseNum(text) {
    var t = String(text).trim();
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
    var v = Number(t);
    return isFinite(v) ? (v === 0 ? 0 : v) : null;
  }

  function api(url, body) {
    var options = body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined;
    return fetch(url, options).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error(data.error || "Something went wrong.");
        return data;
      });
    });
  }

  // ---------- drawing

  function boxStyle(kind) {
    if (kind === "new") return { fill: TINT, stroke: ACCENT, width: 2.5, dash: "" };
    if (kind === "hit") return { fill: ACCENT, stroke: ACCENT, width: 2.5, dash: "" };
    if (kind === "remove") return { fill: DIM, stroke: INK, width: 2, dash: "5 4" };
    if (kind === "visit") return { fill: "#fff", stroke: ACCENT, width: 3, dash: "" };
    return { fill: "#fff", stroke: INK, width: 1.5, dash: "" };
  }

  function text(x, y, s, size, weight, fill, anchor) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" font-weight="' + (weight || 400) + '" fill="' + (fill || INK) +
      '" text-anchor="' + (anchor || "middle") + '">' + esc(s) + "</text>";
  }

  function marker() {
    return '<defs><marker id="dsArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M0 0 L10 5 L0 10 z" fill="' + INK + '"/></marker></defs>';
  }

  function drawStack(state, st) {
    var items = state.items, cap = state.capacity;
    var places = cap !== null ? cap : items.length;
    var bw = 170, bh = 38, gap = 4, top = 46, x = 105;
    var h = top + Math.max(places, 1) * (bh + gap) + 36;
    var svg = '<svg viewBox="0 0 380 ' + h + '" width="380" height="' + h + '" role="img" aria-label="Stack diagram">' + marker();
    svg += text(190, 24, cap !== null ? "Size " + cap + ", " + items.length + " used" + (items.length === cap ? " (FULL)" : "") : items.length + " items (infinite)", 13, 600, MUTED);
    if (!items.length && cap === null) {
      svg += text(190, top + 30, "The stack is empty", 15, 400, MUTED);
      svg += text(60, top + 30, "Top = -1", 13, 600, ACCENT, "middle");
    }
    var baseY = top + places * (bh + gap) - gap;
    for (var i = 0; i < places; i++) {
      var y = top + (places - 1 - i) * (bh + gap);
      if (i < items.length) {
        var s = boxStyle(st && st.index === i ? st.kind : "");
        svg += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="6" fill="' + s.fill + '" stroke="' + s.stroke +
          '" stroke-width="' + s.width + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : "") + "/>";
        svg += text(x + bw / 2, y + 25, fmt(items[i]), 18, 650, st && st.index === i && st.kind === "hit" ? "#fff" : INK);
      } else {
        svg += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="6" fill="none" stroke="' + LINE + '" stroke-dasharray="4 4"/>';
      }
      svg += text(x + bw + 14, y + 24, "place " + i, 12, 400, MUTED, "start");
    }
    if (places) svg += '<line x1="' + (x - 12) + '" x2="' + (x + bw + 12) + '" y1="' + (baseY + 5) + '" y2="' + (baseY + 5) + '" stroke="' + INK + '" stroke-width="3"/>';
    if (items.length) {
      var ty = top + (places - items.length) * (bh + gap) + bh / 2;
      svg += text(46, ty + 5, "Top", 15, 700, ACCENT);
      svg += '<line x1="68" x2="' + (x - 6) + '" y1="' + ty + '" y2="' + ty + '" stroke="' + ACCENT + '" stroke-width="2.5" marker-end="url(#dsArrow)"/>';
    } else if (cap !== null) {
      svg += text(46, baseY - 12, "Top = -1", 13, 700, ACCENT);
    }
    return { svg: svg + "</svg>", width: 380, height: h };
  }

  function drawQueue(state, st, width) {
    var slots = state.slots, front = state.front, rear = state.rear, cap = state.capacity;
    var bw = 70, bh = 60, gap = 8, x0 = 40, y = 84;
    var W = Math.max(width, x0 * 2 + slots.length * (bw + gap));
    var H = 240;
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Queue diagram">' + marker();
    var used = front === -1 ? 0 : rear - front + 1;
    svg += text(x0, 24, cap !== null ? "Size " + cap + ", " + used + " used" + (rear === cap - 1 ? " (Rear is at the last place)" : "") : used + " items (infinite)", 13, 600, MUTED, "start");
    if (!slots.length) {
      svg += text(W / 2, y + 32, "The queue is empty", 15, 400, MUTED);
    }
    slots.forEach(function (v, i) {
      var x = x0 + i * (bw + gap);
      if (v !== null) {
        var s = boxStyle(st && st.index === i ? st.kind : "");
        svg += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="6" fill="' + s.fill + '" stroke="' + s.stroke +
          '" stroke-width="' + s.width + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : "") + "/>";
        svg += text(x + bw / 2, y + 37, fmt(v), 20, 650, st && st.index === i && st.kind === "hit" ? "#fff" : INK);
      } else {
        svg += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="6" fill="none" stroke="' + LINE + '" stroke-dasharray="4 4"/>';
      }
      svg += text(x + bw / 2, y + bh + 17, String(i), 12, 400, MUTED);
    });
    if (front >= 0 && slots.length) {
      var fx = x0 + front * (bw + gap) + bw / 2;
      svg += '<line x1="' + fx + '" x2="' + fx + '" y1="' + (y + bh + 52) + '" y2="' + (y + bh + 24) + '" stroke="' + ACCENT + '" stroke-width="2.5" marker-end="url(#dsArrow)"/>';
      svg += text(fx, y + bh + 66, "Front", 14, 700, ACCENT);
      var rx = x0 + rear * (bw + gap) + bw / 2;
      svg += text(rx, y - 30, "Rear", 14, 700, ACCENT);
      svg += '<line x1="' + rx + '" x2="' + rx + '" y1="' + (y - 24) + '" y2="' + (y - 4) + '" stroke="' + ACCENT + '" stroke-width="2.5" marker-end="url(#dsArrow)"/>';
    } else if (cap !== null) {
      svg += text(x0, y + bh + 66, "Front = -1, Rear = -1", 13, 700, ACCENT, "start");
    }
    return { svg: svg + "</svg>", width: W, height: H, fixed: true };
  }

  function drawChain(items, o, st, width) {
    var vw = 50, pw = 26, bh = 44, gapX = 40, rowH = 112, side = 62, top = 84;
    var nw = vw + pw, stepX = nw + gapX;
    var W = Math.max(width, 380);
    var perRow = Math.max(1, Math.floor((W - 2 * side + gapX) / stepX));
    var rows = Math.max(1, Math.ceil(items.length / perRow));
    var H = top + rows * rowH - 20;
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + o.label + '">' + marker();
    svg += text(16, 22, o.title, 13, 600, MUTED, "start");
    if (o.pending !== null && o.pending !== undefined) {
      var bx = W - 24 - nw;
      svg += '<rect x="' + bx + '" y="34" width="' + vw + '" height="32" rx="5" fill="' + TINT + '" stroke="' + ACCENT + '" stroke-width="2"/>';
      svg += '<rect x="' + (bx + vw) + '" y="34" width="' + pw + '" height="32" rx="5" fill="' + TINT + '" stroke="' + ACCENT + '" stroke-width="2"/>';
      svg += text(bx + vw / 2, 56, fmt(o.pending), 16, 650);
      svg += text(bx - 8, 55, "new node", 12, 600, ACCENT, "end");
    }
    if (!items.length) {
      svg += text(W / 2, top + 20, o.empty, 15, 400, MUTED);
      return { svg: svg + "</svg>", width: W, height: H };
    }
    function pos(i) {
      var r = Math.floor(i / perRow), k = i % perRow, dir = r % 2 === 0 ? 1 : -1;
      var x = dir > 0 ? side + k * stepX : W - side - nw - k * stepX;
      return { x: x, y: top + r * rowH, dir: dir, r: r };
    }
    items.forEach(function (v, i) {
      var p = pos(i), x = p.x, y = p.y, dir = p.dir;
      var kind = st && st.index === i ? st.kind : "";
      var s = boxStyle(kind);
      var dash = s.dash ? ' stroke-dasharray="' + s.dash + '"' : "";
      var valueX = dir > 0 ? x : x + pw, pointX = dir > 0 ? x + vw : x;
      var ink = kind === "hit" ? "#fff" : INK;
      svg += '<rect x="' + valueX + '" y="' + y + '" width="' + vw + '" height="' + bh + '" rx="5" fill="' + s.fill + '" stroke="' + s.stroke + '" stroke-width="' + s.width + '"' + dash + "/>";
      svg += '<rect x="' + pointX + '" y="' + y + '" width="' + pw + '" height="' + bh + '" rx="5" fill="' + s.fill + '" stroke="' + s.stroke + '" stroke-width="' + s.width + '"' + dash + "/>";
      svg += text(valueX + vw / 2, y + 29, fmt(v), 17, 650, ink);
      var dotX = pointX + pw / 2, dotY = y + bh / 2;
      svg += '<circle cx="' + dotX + '" cy="' + dotY + '" r="3.5" fill="' + ink + '"/>';
      svg += text(x + nw / 2, y + bh + 17, o.nodeWord + " " + i, 12, 400, MUTED);
      var last = i === items.length - 1;
      var line = ' fill="none" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round" marker-end="url(#dsArrow)"';
      if (last) {
        var endX = dotX + dir * (pw / 2 + 4 + 20);
        svg += '<path d="M' + dotX + " " + dotY + " H" + endX + '"' + line + "/>";
        svg += text(endX + dir * 6, dotY + 5, "NULL", 14, 650, MUTED, dir > 0 ? "start" : "end");
      } else if ((i + 1) % perRow !== 0) {
        var nx = pos(i + 1);
        var tx = dir > 0 ? nx.x - 4 : nx.x + nw + 4;
        svg += '<path d="M' + dotX + " " + dotY + " H" + tx + '"' + line + "/>";
      } else {
        var nxt = pos(i + 1);
        var bend = dir > 0 ? W - 24 : 24;
        var tx2 = nxt.dir > 0 ? nxt.x - 4 : nxt.x + nw + 4;
        svg += '<path d="M' + dotX + " " + dotY + " H" + bend + " V" + (nxt.y + bh / 2) + " H" + tx2 + '"' + line + "/>";
      }
      var tags = o.tags(i, items.length);
      if (kind === "visit" || kind === "hit") tags.push("current");
      if (tags.length) {
        svg += text(valueX + vw / 2, y - 34, tags.join(" / "), 13, 700, ACCENT);
        svg += '<line x1="' + (valueX + vw / 2) + '" x2="' + (valueX + vw / 2) + '" y1="' + (y - 28) + '" y2="' + (y - 4) + '" stroke="' + ACCENT + '" stroke-width="2.5" marker-end="url(#dsArrow)"/>';
      }
    });
    return { svg: svg + "</svg>", width: W, height: H };
  }

  function drawList(state, st, width) {
    var n = state.items.length;
    return drawChain(state.items, {
      label: "Linked list diagram", title: n + (n === 1 ? " node" : " nodes"), empty: "The list is empty. Head = NULL.",
      nodeWord: "node", pending: state.pending,
      tags: function (i) { return i === 0 ? ["Head"] : []; },
    }, st, width);
  }

  function drawLinkedQueue(state, st, width) {
    var n = state.slots.length, cap = state.capacity;
    return drawChain(state.slots, {
      label: "Queue made of a linked list",
      title: cap !== null ? "Size " + cap + ", " + n + " used" + (n === cap ? " (FULL)" : "") : n + (n === 1 ? " node" : " nodes") + " (infinite)",
      empty: "The queue is empty. Front = Rear = NULL.", nodeWord: "node", pending: state.pending,
      tags: function (i, len) { var t = []; if (i === 0) t.push("Front"); if (i === len - 1) t.push("Rear"); return t; },
    }, st, width);
  }

  function drawRing(state, st, width) {
    var slots = state.slots, n = slots.length, count = state.count;
    var R = Math.max(120, n * 20), r = 28;
    var stripW = n * 70 + 60;
    var W = Math.max(width, stripW, 2 * (R + r + 90));
    var cx = W / 2, cy = R + r + 50;
    var stripY = cy + R + r + 84;
    var H = stripY + 76;
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Circular queue diagram">' + marker();
    svg += text(20, 24, "Size " + n + ", noElements = " + count + (count === n ? " (FULL)" : count === 0 ? " (EMPTY)" : "") + ", Front = " + state.front + ", Rear = " + state.rear, 13, 600, MUTED, "start");
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + LINE + '" stroke-dasharray="3 5"/>';
    function at(i, rad) {
      var a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
    }
    slots.forEach(function (v, i) {
      var p = at(i, R);
      var kind = st && st.index === i ? st.kind : "";
      if (v !== null) {
        var s = boxStyle(kind);
        svg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + s.fill + '" stroke="' + s.stroke + '" stroke-width="' + s.width + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : "") + "/>";
        svg += text(p.x, p.y + 6, fmt(v), 17, 650, kind === "hit" ? "#fff" : INK);
      } else {
        svg += '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="#fff" stroke="' + LINE + '" stroke-dasharray="4 4"/>';
      }
      var q = at(i, R + r + 14);
      svg += text(q.x, q.y + 4, String(i), 12, 400, MUTED);
    });
    if (count) {
      var f = at(state.front, R - r - 34), fe = at(state.front, R - r - 4);
      svg += '<line x1="' + f.x + '" y1="' + f.y + '" x2="' + fe.x + '" y2="' + fe.y + '" stroke="' + ACCENT + '" stroke-width="2.5" marker-end="url(#dsArrow)"/>';
      var ft = at(state.front, R - r - 48);
      svg += text(ft.x, ft.y + 4, "Front", 13, 700, ACCENT);
      var rr = at(state.rear, R + r + 40);
      svg += text(rr.x, rr.y + 4, "Rear", 13, 700, ACCENT);
    }
    var x0 = (W - n * 70) / 2;
    svg += text(x0, stripY - 18, "The same array, in a straight line (after place " + (n - 1) + " it wraps back to place 0)", 12, 400, MUTED, "start");
    slots.forEach(function (v, i) {
      var x = x0 + i * 70;
      var kind = st && st.index === i ? st.kind : "";
      if (v !== null) {
        var s = boxStyle(kind);
        svg += '<rect x="' + x + '" y="' + stripY + '" width="64" height="42" rx="6" fill="' + s.fill + '" stroke="' + s.stroke + '" stroke-width="' + s.width + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : "") + "/>";
        svg += text(x + 32, stripY + 27, fmt(v), 17, 650, kind === "hit" ? "#fff" : INK);
      } else {
        svg += '<rect x="' + x + '" y="' + stripY + '" width="64" height="42" rx="6" fill="none" stroke="' + LINE + '" stroke-dasharray="4 4"/>';
      }
      svg += text(x + 32, stripY + 58, String(i), 12, 400, MUTED);
    });
    return { svg: svg + "</svg>", width: W, height: H, fixed: true };
  }

  function queueDraw(state, st, width) {
    if (state.mode === "circular") return drawRing(state, st, width);
    if (state.mode === "linked") return drawLinkedQueue(state, st, width);
    return drawQueue(state, st, width);
  }

  // tree
  function drawTree(root, st, width) {
    var avl = !!(st && st.avl);
    root = root ? JSON.parse(JSON.stringify(root)) : null;
    var W0 = 44, H0 = 76, R = 19, left = 40, top = 40, GUT = 56;
    var nodes = [], idx = 0, maxDepth = 0;
    function height(n) { return n ? 1 + Math.max(height(n.l), height(n.r)) : -1; }
    function lay(n, depth) {
      if (!n) return;
      lay(n.l, depth + 1);
      n.x = left + idx * W0; idx++;
      n.y = top + depth * H0;
      maxDepth = Math.max(maxDepth, depth);
      lay(n.r, depth + 1);
      nodes.push(n);
    }
    if (root) lay(root, 0);
    var seen = (st && (st.kind === "visit" || st.kind === "done") && st.path) ? st.path : [];
    var W = Math.max(width, 460, GUT + left * 2 + Math.max(idx - 1, 0) * W0, seen.length ? 90 + seen.length * 32 : 0);
    var treeH = top + maxDepth * H0 + 50;
    var H = Math.max(360, treeH + (seen.length ? 56 : 0) + 30);
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Tree diagram">';
    if (!root) {
      svg += text(W / 2, 110, "The tree is empty", 15, 400, MUTED);
      return { svg: svg + "</svg>", width: W, height: H };
    }
    var shift = GUT + Math.max(0, (W - GUT - (left * 2 + (idx - 1) * W0)) / 2);
    nodes.forEach(function (n) { n.x += shift; });
    var path = {};
    ((st && st.path) || []).forEach(function (v) { path[v] = true; });
    function edges(n) {
      var out = "";
      [n.l, n.r].forEach(function (c) {
        if (!c) return;
        var on = path[n.v] && path[c.v];
        out += '<line x1="' + n.x + '" y1="' + n.y + '" x2="' + c.x + '" y2="' + c.y + '" stroke="' + (on ? ACCENT : INK) + '" stroke-width="' + (on ? 3 : 1.5) + '"/>';
        out += edges(c);
      });
      return out;
    }
    for (var d = 0; d <= maxDepth; d++) {
      var ly = top + d * H0;
      svg += '<line x1="' + (GUT - 8) + '" y1="' + ly + '" x2="' + (W - 6) + '" y2="' + ly + '" stroke="' + LINE + '" stroke-dasharray="3 5"/>';
      svg += text(8, ly + 4, "Level " + d, 11, 600, MUTED, "start");
    }
    svg += edges(root);
    nodes.forEach(function (n) {
      var focus = st && st.focus !== null && st.focus !== undefined && n.v === st.focus;
      var kind = focus ? st.kind : "";
      var fill = "#fff", stroke = INK, width = 1.5, dash = "", txt = INK;
      if (path[n.v]) { stroke = ACCENT; width = 2.5; }
      if (focus) {
        if (kind === "new" || kind === "rotate" || kind === "done") { fill = TINT; stroke = ACCENT; width = 3; }
        else if (kind === "hit") { fill = ACCENT; stroke = ACCENT; width = 3; txt = "#fff"; }
        else if (kind === "remove") { fill = DIM; stroke = INK; width = 2.5; dash = "5 4"; }
        else if (kind === "warn" || kind === "error") { fill = "#FBE0D8"; stroke = "#A3260A"; width = 3; }
        else { stroke = ACCENT; width = 3.5; }
      }
      svg += '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + R + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
      svg += text(n.x, n.y + 5, fmt(n.v), String(fmt(n.v)).length > 3 ? 12 : 15, 650, txt);
      if (avl) {
        var bf = height(n.l) - height(n.r);
        var bad = Math.abs(bf) > 1;
        svg += text(n.x + R + 4, n.y + 4, (bf > 0 ? "+" : "") + bf, 12, bad ? 700 : 600, bad ? "#A3260A" : ACCENT, "start");
      }
    });
    var noteY = treeH + 6;
    svg += text(14, noteY, "Level = layer of the tree (the root is level 0)." + (avl ? "  +/- number = balance factor (left height - right height)." : ""), 11, 400, MUTED, "start");
    if (seen.length) {
      var oy = noteY + 14;
      svg += text(14, oy + 19, "Order:", 13, 700, INK, "start");
      seen.forEach(function (v, i) {
        var bx = 70 + i * 32;
        svg += '<rect x="' + bx + '" y="' + oy + '" width="28" height="26" rx="5" fill="' + (i === seen.length - 1 && st.kind === "visit" ? TINT : "#fff") + '" stroke="' + (i === seen.length - 1 && st.kind === "visit" ? ACCENT : INK) + '"/>';
        svg += text(bx + 14, oy + 18, fmt(v), String(fmt(v)).length > 2 ? 10 : 12, 650);
      });
    }
    return { svg: svg + "</svg>", width: W, height: H, fixed: true };
  }

  var DRAW = { stack: drawStack, queue: queueDraw, list: drawList, tree: drawTree };

  // ---------- one panel per structure

  function modeOf(t, key) {
    return (t.modes || []).filter(function (m) { return m.key === key; })[0];
  }

  function panelHtml(type) {
    var t = TYPES[type];
    var id = function (name) { return type + "-" + name; };
    var html = '<h2 class="step"><span>' + t.title.charAt(0) + "</span> " + t.title + "</h2>";
    html += '<p class="hint ds-intro">' + t.intro + "</p>";
    html += '<div class="layout"><div class="col">';
    html += '<div class="card"><h2>Controls</h2>';
    if (t.modes) {
      html += '<p class="group-label">Type</p><div class="row">';
      t.modes.forEach(function (m, i) {
        html += '<button class="algo-btn ds-mode" type="button" data-mode="' + m.key + '" aria-pressed="' + (i === 0 ? "true" : "false") + '">' + m.label + "</button>";
      });
      html += '<label class="ds-size" id="' + id("sizeWrap") + '">Size <input type="number" id="' + id("size") + '" value="5" min="1" max="15" aria-label="Size"></label></div>';
    }
    html += '<p class="group-label">Operations</p>';
    html += '<div class="row"><label class="ds-field grow">Number<input type="text" id="' + id("value") + '" inputmode="decimal" autocomplete="off" placeholder="' + (t.placeholder || "Type a number, like 12") + '"></label>';
    if (type === "list") html += '<label class="ds-field ds-pos">Position<input type="number" id="' + id("pos") + '" value="1" min="0"></label>';
    html += "</div>";
    html += '<div class="algo-grid" style="margin-top:10px">';
    t.ops.forEach(function (o) {
      html += '<button class="btn' + (o[2] ? " btn-primary" : "") + ' btn-small" type="button" data-op="' + o[0] + '">' + o[1] + "</button>";
    });
    html += "</div>";
    if (type === "tree") {
      html += '<p class="group-label">Show the order of the numbers</p><div class="algo-grid">' +
        '<button class="btn btn-small" type="button" data-op="traverse" data-order="preorder">Preorder</button>' +
        '<button class="btn btn-small" type="button" data-op="traverse" data-order="inorder">Inorder</button>' +
        '<button class="btn btn-small" type="button" data-op="traverse" data-order="postorder">Postorder</button></div>';
    }
    html += '<p class="group-label">Quick fill</p><div class="row">' +
      '<input type="number" id="' + id("count") + '" value="10" min="1" max="50" style="width:80px" aria-label="How many random numbers">' +
      '<button class="btn btn-small" type="button" data-op="random">Add random numbers</button>' +
      '<button class="btn btn-quiet btn-small" type="button" id="' + id("clear") + '">Clear all</button></div>';
    html += '<p class="msg" id="' + id("msg") + '" role="status"></p></div>';
    html += '<div class="card"><h2>How it works</h2><ul class="facts">' + t.facts.map(function (f) { return "<li>" + f + "</li>"; }).join("") + "</ul></div>";
    html += "</div><div class=\"col\"><div class=\"card\"><h2>Diagram</h2>";
    html += '<div class="ds-stage' + (type === "tree" ? " ds-stage-tall" : "") + '" id="' + id("stage") + '"></div>';
    html += '<div class="controls"><button class="btn" id="' + id("start") + '" type="button">Start</button>' +
      '<button class="btn" id="' + id("back") + '" type="button">&#9664; Step</button>' +
      '<button class="btn btn-primary" id="' + id("play") + '" type="button">Replay</button>' +
      '<button class="btn" id="' + id("next") + '" type="button">Step &#9654;</button>' +
      '<button class="btn" id="' + id("end") + '" type="button">End</button>' +
      '<label class="speed">Speed <input type="range" id="' + id("speed") + '" min="1" max="10" value="4" step="1" aria-label="Animation speed"></label></div>';
    html += '<div class="progress"><span id="' + id("stepText") + '">Step 0 / 0</span></div>';
    html += '<ol class="ds-steps" id="' + id("steps") + '" aria-live="polite"><li class="ds-steps-empty">Run an operation to see what happens, step by step.</li></ol>';
    html += "</div></div></div>";
    html += '<div class="stats" style="margin-top:16px">' +
      '<div class="stat"><span>Last operation</span><strong class="small" id="' + id("sOp") + '">–</strong></div>' +
      '<div class="stat"><span>Status</span><strong class="small" id="' + id("sStatus") + '">–</strong></div>' +
      '<div class="stat"><span>' + (t.sizeLabel || "Items now") + '</span><strong id="' + id("sSize") + '">0</strong></div>' +
      (type === "tree" ? '<div class="stat"><span>Tree height</span><strong id="' + id("sHeight") + '">-1</strong></div>' : "") + "</div>";
    html += '<div class="card" style="margin-top:16px"><h2>Time complexity</h2><div class="table-wrap cx" id="' + id("cx") + '"></div></div>';
    return html;
  }

  function sizeNow(p) {
    var n = parseNum($(p.type + "-size").value);
    return n === null ? 5 : Math.min(info.max_size, Math.max(1, Math.round(n)));
  }

  function newPanel(type) {
    var t = TYPES[type];
    var p = { type: type, state: null, steps: [], at: 0, timer: null, busy: false, cur: null,
              mode: t.modes ? t.modes[0].key : null, capacity: null };
    if (t.modes && t.modes[0].sized) p.capacity = 5;
    panels[type] = p;
    var root = $("tab-" + type);
    root.innerHTML = panelHtml(type);
    var id = function (name) { return $(type + "-" + name); };

    Array.prototype.forEach.call(root.querySelectorAll("[data-op]"), function (b) {
      b.addEventListener("click", function () { runOp(p, b.getAttribute("data-op"), b); });
    });
    id("clear").addEventListener("click", function () { id("value").value = ""; resetPanel(p, "Cleared."); });
    id("start").addEventListener("click", function () { stop(p); go(p, 0); });
    id("end").addEventListener("click", function () { stop(p); go(p, p.steps.length - 1); });
    id("back").addEventListener("click", function () { stop(p); go(p, p.at - 1); });
    id("next").addEventListener("click", function () { stop(p); go(p, p.at + 1); });
    id("play").addEventListener("click", function () { if (p.timer) stop(p); else play(p); });
    id("value").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var first = root.querySelector("[data-op].btn-primary"); if (first) first.click(); }
    });
    if (t.modes) {
      Array.prototype.forEach.call(root.querySelectorAll("[data-mode]"), function (b) {
        b.addEventListener("click", function () { setMode(p, b.getAttribute("data-mode")); });
      });
      id("size").addEventListener("change", function () {
        id("size").value = sizeNow(p);
        if (p.capacity !== null) { p.capacity = sizeNow(p); refreshMode(p); resetPanel(p, "New empty " + t.title.toLowerCase() + " with " + p.capacity + " places."); }
      });
      refreshMode(p);
    }
    renderCx(p);
    resetPanel(p, "");
    return p;
  }

  function refreshMode(p) {
    var t = TYPES[p.type];
    Array.prototype.forEach.call($("tab-" + p.type).querySelectorAll("[data-mode]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === p.mode ? "true" : "false");
    });
    var m = modeOf(t, p.mode);
    $(p.type + "-sizeWrap").hidden = !m.sized;
  }

  function setMode(p, key) {
    var t = TYPES[p.type];
    if (key === p.mode) return;
    p.mode = key;
    p.capacity = modeOf(t, key).sized ? sizeNow(p) : null;
    refreshMode(p);
    renderCx(p);
    $(p.type + "-value").value = "";
    resetPanel(p, "New empty " + (p.type === "tree" ? "tree" : t.title.toLowerCase()) + ".");
  }

  function newBody(p) {
    var body = { type: p.type, op: "new" };
    if (p.mode) body.mode = p.mode === "linkedinf" ? "linked" : p.mode;
    if (p.capacity !== null) body.capacity = p.capacity;
    return body;
  }

  function endpoint(p) { return TYPES[p.type].endpoint || "/api/structure"; }

  function view(p) { return p.type === "tree" ? p.state.tree : p.state; }

  function plain(p) { return p.type === "tree" ? { avl: p.mode === "avl" } : null; }

  function resetPanel(p, message) {
    stop(p);
    return api(endpoint(p), newBody(p)).then(function (r) {
      p.state = r.state;
      p.steps = [];
      p.at = 0;
      draw(p, view(p), plain(p));
      var id = function (name) { return $(p.type + "-" + name); };
      id("steps").innerHTML = '<li class="ds-steps-empty">Run an operation to see what happens, step by step.</li>';
      id("stepText").textContent = "Step 0 / 0";
      id("sOp").textContent = "–"; id("sStatus").textContent = "–"; id("sSize").textContent = "0";
      if (id("sHeight")) id("sHeight").textContent = "-1";
      setMsg(p, message || "", false);
    }).catch(function (e) { setMsg(p, e.message, true); });
  }

  function setMsg(p, message, bad) {
    var el = $(p.type + "-msg");
    el.textContent = message || "";
    el.className = "msg" + (bad ? " error" : "");
  }

  function draw(p, state, st) {
    p.cur = [state, st];
    var stage = $(p.type + "-stage");
    var width = stage.clientWidth ? stage.clientWidth - 20 : 700;
    var out = DRAW[p.type](state, st, width);
    stage.innerHTML = out.svg.replace(/dsArrow/g, "dsArrow-" + p.type);
    stage.setAttribute("data-kind", p.type === "queue" ? (state.mode === "circular" ? "ring" : state.mode === "linked" ? "chain" : "row")
      : p.type === "list" ? "chain" : p.type);
    var svg = stage.firstChild;
    if (out.fixed) { svg.style.width = out.width + "px"; svg.style.maxWidth = "none"; }
    else { svg.style.width = ""; svg.style.maxWidth = out.width + "px"; }
    svg.style.aspectRatio = out.width + " / " + out.height;
  }

  function redraw(p) { if (p && p.cur) draw(p, p.cur[0], p.cur[1]); }

  function heightOf(n) { return n ? 1 + Math.max(heightOf(n.l), heightOf(n.r)) : -1; }
  function countNodes(n) { return n ? 1 + countNodes(n.l) + countNodes(n.r) : 0; }

  function countItems(p, state) {
    if (p.type === "tree") return countNodes(state.tree);
    if (state.mode === "circular") return state.count;
    if (state.slots) return state.front === -1 ? 0 : state.rear - state.front + 1;
    return state.items.length;
  }

  // ---------- step player

  function stop(p) {
    if (p.timer) { clearInterval(p.timer); p.timer = null; }
    var b = $(p.type + "-play");
    if (b) b.textContent = "Replay";
  }

  function delay(p) { return 1300 - Number($(p.type + "-speed").value) * 125; }

  function go(p, i) {
    if (!p.steps.length) return;
    p.at = Math.max(0, Math.min(p.steps.length - 1, i));
    var s = p.steps[p.at];
    draw(p, s.state, s);
    $(p.type + "-stepText").textContent = "Step " + (p.at + 1) + " / " + p.steps.length;
    Array.prototype.forEach.call($(p.type + "-steps").children, function (li, k) {
      li.classList.toggle("now", k === p.at);
      li.classList.toggle("done", k < p.at);
    });
    var box = $(p.type + "-steps"), now = box.children[p.at];
    if (now) {
      if (now.offsetTop < box.scrollTop) box.scrollTop = now.offsetTop - 4;
      else if (now.offsetTop + now.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = now.offsetTop + now.offsetHeight - box.clientHeight + 4;
    }
  }

  function play(p) {
    if (!p.steps.length) return;
    stop(p);
    if (p.at >= p.steps.length - 1) go(p, 0);
    $(p.type + "-play").textContent = "Pause";
    p.timer = setInterval(function () {
      if (p.at >= p.steps.length - 1) { stop(p); return; }
      go(p, p.at + 1);
      if (p.at >= p.steps.length - 1) stop(p);
    }, delay(p));
  }

  // ---------- running an operation

  var STATUS = { ok: "Done", overflow: "Overflow", underflow: "Underflow", empty: "Empty", found: "Found", not_found: "Not found",
                 limit: "Limit reached", error: "Not allowed", duplicate: "Already there" };

  function parseList(text, max) {
    var parts = String(text).split(/[\s,;]+/).filter(function (x) { return x !== ""; });
    if (!parts.length) return { error: "Type a number first." };
    if (parts.length > max) return { error: "Type at most " + max + " numbers at once." };
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var v = parseNum(parts[i]);
      if (v === null) return { error: "\"" + parts[i] + "\" is not a number." };
      out.push(v);
    }
    return { values: out };
  }

  function runOp(p, op, button) {
    if (p.busy) return;
    var type = p.type, t = TYPES[type];
    var box = $(type + "-value");
    var body = { type: type, op: op, state: p.state };
    var needsValue = t.ops.some(function (o) { return o[0] === op && o[2]; });
    if (needsValue && type === "tree" && op === "insert") {
      var many = parseList(box.value, info.tree_max_load);
      if (many.error) { setMsg(p, many.error, true); box.focus(); return; }
      if (many.values.length > 1) { body.op = "load"; body.values = many.values; } else { body.value = many.values[0]; }
    } else if (needsValue) {
      var v = parseNum(box.value);
      if (v === null) { setMsg(p, "Type a number first (like 12 or -5).", true); box.focus(); return; }
      body.value = v;
    }
    if (op === "insert_at") {
      var pos = parseNum($(type + "-pos").value);
      if (pos === null || pos < 0 || !Number.isInteger(pos)) { setMsg(p, "The position must be a whole number, 0 or more.", true); return; }
      body.index = pos;
    }
    if (op === "random") {
      var limit = type === "tree" ? info.tree_max_random : info.max_random;
      var c = parseNum($(type + "-count").value);
      if (c === null || !Number.isInteger(c) || c < 1 || c > limit) { setMsg(p, "Choose how many random numbers: 1 to " + limit + ".", true); return; }
      body.count = c;
    }
    var label = t.short[op] || op;
    if (body.op === "load") label = t.short.load;
    if (op === "traverse") { body.order = button.getAttribute("data-order"); label = t.short[body.order]; }
    box.value = "";   // the number box is only for adding, so it is emptied after every click
    p.busy = true;
    stop(p);
    api(endpoint(p), body).then(function (r) {
      p.busy = false;
      p.state = r.state;
      p.steps = r.steps;
      var bad = r.status !== "ok" && r.status !== "found";
      setMsg(p, r.message, bad);
      $(type + "-sOp").textContent = label + (body.value !== undefined && op !== "random" ? " " + fmt(body.value) : "");
      $(type + "-sStatus").textContent = STATUS[r.status] || r.status;
      $(type + "-sSize").textContent = String(countItems(p, r.state));
      if ($(type + "-sHeight")) $(type + "-sHeight").textContent = String(heightOf(r.state.tree));
      if (!r.steps.length) {
        draw(p, view(p), plain(p));
        $(type + "-steps").innerHTML = '<li class="ds-steps-empty">No steps for this operation.</li>';
        return;
      }
      $(type + "-steps").innerHTML = r.steps.map(function (s) {
        var cls = s.kind === "error" || s.kind === "warn" ? "bad" : s.kind === "rotate" ? "rot" : "";
        return '<li class="' + cls + '">' + esc(s.text) + "</li>";
      }).join("");
      $(type + "-steps").scrollTop = 0;
      p.at = 0;
      go(p, 0);
      if (r.steps.length > 1) play(p);
    }).catch(function (e) { p.busy = false; setMsg(p, e.message, true); });
  }

  // ---------- complexity table

  function renderCx(p) {
    var rows = info.complexity[p.type === "tree" ? p.mode : p.type];
    $(p.type + "-cx").innerHTML = '<table class="cx"><thead><tr><th>Operation</th><th>Time</th><th>Why</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return "<tr><td>" + esc(r.op) + '</td><td class="big-o">' + esc(r.time) + '</td><td class="note">' + esc(r.note) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }

  // ---------- pages (the links in the top bar)

  var PAGES = { sorting: "algos", "linked-list": "list", stack: "stack", queue: "queue", tree: "tree", graph: "graph", hashing: "hashing" };
  var current = "algos";

  function pageFromHash() {
    var key = String(location.hash || "").replace("#", "");
    return PAGES[key] || null;
  }

  function showTab(name) {
    current = name;
    ["algos", "stack", "queue", "list", "tree", "graph", "hashing"].forEach(function (key) {
      var el = $("tab-" + key);
      if (el) el.hidden = key !== name;
    });
    Array.prototype.forEach.call(document.querySelectorAll(".nav a"), function (a) {
      if (PAGES[a.getAttribute("href").replace("#", "")] === name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    Object.keys(panels).forEach(function (k) { stop(panels[k]); });
    window.scrollTo(0, 0);
    setTimeout(function () { redraw(panels[name]); Charts.redrawAll(); }, 0);
  }

  function init() {
    showTab(pageFromHash() || "algos");
    window.addEventListener("hashchange", function () {
      var name = pageFromHash();
      if (name && name !== current) showTab(name);
    });
    var timer = null;
    window.addEventListener("resize", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { redraw(panels[current]); }, 120);
    });
    api("/api/structures").then(function (data) {
      info = data;
      Object.keys(TYPES).forEach(newPanel);
      redraw(panels[current]);
    }).catch(function () {
      Object.keys(TYPES).forEach(function (key) {
        $("tab-" + key).innerHTML = '<p class="msg error">Cannot reach the Python server. Start it with: python app.py</p>';
      });
    });
  }

  init();
  return { showTab: showTab };
})();
