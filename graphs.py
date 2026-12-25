"""Graph algorithms (Kruskal, Prim, Dijkstra) and hashing (chaining, linear probing).
Stateless: the page sends the graph / table with each request, steps come back."""

import heapq
import random
import re

MAX_VERTICES = 8
PRIMES = (5, 7, 11, 13, 17, 19, 23)
FRUITS = ["apple", "watermelon", "grapes", "banana", "mango", "orange", "peach"]

COMPLEXITY = {
    "graph": [
        {"op": "Kruskal (MST)", "time": "O(E log E)", "note": "Sorting the edges costs the most; Union-Find checks are almost O(1)."},
        {"op": "Prim (MST)", "time": "O(E log V)", "note": "A priority queue always gives the cheapest edge leaving the tree."},
        {"op": "Dijkstra", "time": "O(E log V)", "note": "Each vertex is finished once; edges relax distances."},
        {"op": "Space", "time": "O(V + E)", "note": "Vertices plus edges."},
    ],
    "hashing": [
        {"op": "Insert / Search / Delete (average)", "time": "O(1)", "note": "The hash function jumps straight to the index."},
        {"op": "Insert / Search / Delete (worst)", "time": "O(n)", "note": "Many collisions can pile keys into one chain / cluster."},
        {"op": "Space", "time": "O(T + n)", "note": "T table places plus n keys."},
    ],
}


def _graph(raw):
    vertices = raw.get("vertices")
    edges = raw.get("edges")
    if not isinstance(vertices, list) or not 2 <= len(vertices) <= MAX_VERTICES:
        raise ValueError(f"Add 2 to {MAX_VERTICES} vertices.")
    vertices = [str(v).strip()[:3] for v in vertices]
    if any(not re.fullmatch(r"[A-Za-z0-9]+", v) for v in vertices) or len(set(vertices)) != len(vertices):
        raise ValueError("Vertex names must be different, letters/numbers only, no symbols.")
    if not isinstance(edges, list) or not edges or len(edges) > 28:
        raise ValueError("Add at least one edge.")
    seen, clean = set(), []
    for e in edges:
        if not isinstance(e, dict):
            raise ValueError("Each edge needs u, v and w.")
        u, v, w = str(e.get("u", "")), str(e.get("v", "")), e.get("w")
        if u not in vertices or v not in vertices or u == v:
            raise ValueError("Edge endpoints must be two different vertices.")
        if isinstance(w, bool) or not isinstance(w, (int, float)) or w != w or abs(w) == float("inf") or w < 0:
            raise ValueError("Edge weight must be a number (0 or more), no symbols.")
        key = tuple(sorted((u, v)))
        if key in seen:
            continue
        seen.add(key)
        clean.append({"u": u, "v": v, "w": int(w) if float(w).is_integer() else w})
    return vertices, clean


def _adj(vertices, edges):
    adj = {v: [] for v in vertices}
    for e in edges:
        adj[e["u"]].append((e["v"], e["w"]))
        adj[e["v"]].append((e["u"], e["w"]))
    return adj


def _step(text, accepted, current=None, rejected=None, visited=None, distances=None, parents=None, total=0):
    return {"text": text, "accepted": [list(e) for e in accepted], "current": list(current) if current else None,
            "rejected": [list(e) for e in (rejected or [])], "visited": list(visited or []),
            "distances": distances, "parents": parents, "total": total}


def kruskal(vertices, edges):
    ordered = sorted(edges, key=lambda e: e["w"])
    parent = {v: v for v in vertices}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    accepted, rejected, total, steps = [], [], 0, []
    steps.append(_step("Sort all edges by weight, smallest first: " +
                       ", ".join(f"({e['u']},{e['v']})={e['w']}" for e in ordered) + ".",
                       accepted, parents=dict(parent)))
    for e in ordered:
        if len(accepted) == len(vertices) - 1:
            break
        ru, rv = find(e["u"]), find(e["v"])
        if ru == rv:
            rejected.append((e["u"], e["v"]))
            steps.append(_step(f"Reject ({e['u']},{e['v']}) weight {e['w']}: accepting it would create a cycle "
                               f"(both are already in the set of {ru}).", accepted, (e["u"], e["v"]), rejected,
                               parents=dict(parent), total=total))
        else:
            parent[rv] = ru
            accepted.append((e["u"], e["v"]))
            total += e["w"]
            steps.append(_step(f"Accept ({e['u']},{e['v']}) weight {e['w']}: it joins two different sets. "
                               f"Tree cost so far = {total}.", accepted, (e["u"], e["v"]), rejected,
                               parents=dict(parent), total=total))
    done = len(accepted) == len(vertices) - 1
    steps.append(_step(f"Done: {len(accepted)} edges chosen (V - 1 = {len(vertices)-1}). MST total cost = {total}."
                       if done else "The graph is not connected, so no spanning tree exists.",
                       accepted, rejected=rejected, parents=dict(parent), total=total))
    return {"steps": steps, "sorted_edges": ordered, "total": total, "status": "ok" if done else "disconnected"}


def prim(vertices, edges, start):
    adj = _adj(vertices, edges)
    visited, accepted, total, steps = [start], [], 0, []
    heap = [(w, start, nxt) for nxt, w in adj[start]]
    heapq.heapify(heap)
    steps.append(_step(f"Start the tree at {start}. Candidate edges are those leaving the tree.",
                       accepted, visited=visited))
    while heap and len(visited) < len(vertices):
        w, u, v = heapq.heappop(heap)
        if v in visited:
            steps.append(_step(f"Skip ({u},{v}) weight {w}: {v} is already in the tree (it would make a cycle).",
                               accepted, (u, v), visited=visited, total=total))
            continue
        visited.append(v)
        accepted.append((u, v))
        total += w
        steps.append(_step(f"Pick the cheapest edge leaving the tree: ({u},{v}) weight {w}. Add {v}. Cost so far = {total}.",
                           accepted, (u, v), visited=visited, total=total))
        for nxt, nw in adj[v]:
            if nxt not in visited:
                heapq.heappush(heap, (nw, v, nxt))
    done = len(visited) == len(vertices)
    steps.append(_step(f"Done: all {len(vertices)} vertices are in the tree. MST total cost = {total}."
                       if done else "The graph is not connected, so Prim cannot reach every vertex.",
                       accepted, visited=visited, total=total))
    return {"steps": steps, "sorted_edges": sorted(edges, key=lambda e: e["w"]), "total": total,
            "status": "ok" if done else "disconnected"}


def dijkstra(vertices, edges, source, target):
    if any(e["w"] < 0 for e in edges):
        raise ValueError("Dijkstra needs non-negative weights.")
    adj = _adj(vertices, edges)
    dist = {v: (0 if v == source else None) for v in vertices}  # None = infinity
    prev, visited, steps = {v: None for v in vertices}, [], []

    def show(d):
        return {v: ("∞" if d[v] is None else d[v]) for v in vertices}

    steps.append(_step(f"Start at {source}: distance 0, every other vertex is ∞. No vertex is finished yet.",
                       [], visited=visited, distances=show(dist), parents=dict(prev)))
    while len(visited) < len(vertices):
        open_v = [v for v in vertices if v not in visited and dist[v] is not None]
        if not open_v:
            break
        u = min(open_v, key=lambda v: dist[v])
        visited.append(u)
        steps.append(_step(f"Pick the unfinished vertex with the smallest distance: {u} (d = {dist[u]}). It is finished now.",
                           [(prev[u], u)] if prev[u] else [], (prev[u], u) if prev[u] else None,
                           visited=visited, distances=show(dist), parents=dict(prev), total=dist[u]))
        for v, w in adj[u]:
            if v in visited:
                continue
            if dist[v] is None or dist[v] > dist[u] + w:
                old = "∞" if dist[v] is None else dist[v]
                dist[v], prev[v] = dist[u] + w, u
                steps.append(_step(f"Relax ({u},{v}): d[{v}] = {old} > d[{u}] + {w} = {dist[u]} + {w}, so update d[{v}] = {dist[v]}.",
                                   [], (u, v), visited=visited, distances=show(dist), parents=dict(prev)))
            else:
                steps.append(_step(f"Check ({u},{v}): d[{v}] = {dist[v]} is not bigger than d[{u}] + {w} = {dist[u] + w}, so no update.",
                                   [], (u, v), visited=visited, distances=show(dist), parents=dict(prev)))
    path = []
    if target and dist.get(target) is not None:
        node = target
        while prev[node]:
            path.append((prev[node], node))
            node = prev[node]
        path.reverse()
        steps.append(_step(f"Shortest path {source} → {target}: " +
                           " → ".join([source] + [b for _, b in path]) + f", total distance = {dist[target]}.",
                           path, visited=visited, distances=show(dist), parents=dict(prev), total=dist[target]))
    return {"steps": steps, "sorted_edges": sorted(edges, key=lambda e: e["w"]),
            "distances": show(dist), "path": [list(e) for e in path],
            "total": dist.get(target) if target else None, "status": "ok"}


def run_graph(raw):
    vertices, edges = _graph(raw)
    algo = raw.get("algorithm")
    source = str(raw.get("source") or vertices[0])
    if source not in vertices:
        raise ValueError("Choose a source vertex from the graph.")
    target = str(raw.get("target") or "")
    if target and target not in vertices:
        raise ValueError("Choose a target vertex from the graph.")
    if algo == "kruskal":
        result = kruskal(vertices, edges)
    elif algo == "prim":
        result = prim(vertices, edges, source)
    elif algo == "dijkstra":
        result = dijkstra(vertices, edges, source, target or None)
    else:
        raise ValueError("Unknown graph algorithm.")
    result.update({"vertices": vertices, "edges": edges, "algorithm": algo})
    return result


# ---------------------------------------------------------------- hashing

def _hash_calc(key, size, key_type):
    if key_type == "word":
        key = str(key).strip().lower()
        if not key or not key.isalpha() or len(key) > 20:
            raise ValueError("Word keys must be letters only.")
        total = sum(ord(c) for c in key)
        detail = " + ".join(f"{c}({ord(c)})" for c in key)
        return key, total % size, f"{detail} = {total}, {total} % {size} = {total % size}"
    if isinstance(key, bool) or not isinstance(key, (int, float)) or int(key) != key:
        raise ValueError("Integer keys must be whole numbers.")
    key = int(key)
    return key, key % size, f"{key} % {size} = {key % size}"


def _table(raw):
    size, method, key_type = raw.get("size"), raw.get("method"), raw.get("key_type")
    if size not in PRIMES or method not in ("chaining", "probing") or key_type not in ("integer", "word"):
        raise ValueError("Choose a prime table size, a collision method and a key type.")
    slots = raw.get("slots")
    if slots is None:
        slots = [[] for _ in range(size)] if method == "chaining" else [None] * size
    if not isinstance(slots, list) or len(slots) != size:
        raise ValueError("The saved table does not match its size.")
    return size, method, key_type, slots


def _count(slots, method):
    if method == "chaining":
        return sum(len(s) for s in slots if isinstance(s, list))
    return sum(1 for s in slots if s is not None and s != {"tombstone": True})


def _hstep(text, slots, index=None, kind="check"):
    import copy
    return {"text": text, "slots": copy.deepcopy(slots), "index": index, "kind": kind}


def _hash_op(size, method, key_type, slots, op, raw_key):
    key, home, calc = _hash_calc(raw_key, size, key_type)
    steps = [_hstep(f"Hash {key}: {calc}. Home index = {home}.", slots, home)]
    if method == "chaining":
        chain = slots[home]
        if not isinstance(chain, list):
            raise ValueError("The saved table is not valid.")
        if op == "insert":
            if key in chain:
                steps.append(_hstep(f"{key} is already in the chain at index {home}.", slots, home, "error"))
                return steps, "duplicate", f"{key} is already there."
            chain.append(key)
            steps.append(_hstep(f"Insert {key} at the end of the chain at index {home} (chain length {len(chain)}).",
                                slots, home, "new"))
            return steps, "ok", f"Inserted {key} at index {home}."
        if key in chain:
            pos = chain.index(key) + 1
            if op == "delete":
                chain.remove(key)
                steps.append(_hstep(f"Found {key} in {pos} step(s) in the chain and deleted it.", slots, home, "remove"))
                return steps, "ok", f"Deleted {key}."
            steps.append(_hstep(f"Found {key} in {pos} step(s) in the chain at index {home}.", slots, home, "hit"))
            return steps, "found", f"Found {key} at index {home}."
        steps.append(_hstep(f"{key} is not in the chain at index {home}, so it is not in the table.", slots, home, "error"))
        return steps, "not_found", f"{key} was not found."
    # linear probing
    for probe in range(size):
        idx = (home + probe) % size
        slot = slots[idx]
        if probe:
            steps.append(_hstep(f"Probe {probe}: try index ({home} + {probe}) % {size} = {idx}.", slots, idx))
        if slot == key:
            if op == "insert":
                steps.append(_hstep(f"{key} is already at index {idx}.", slots, idx, "error"))
                return steps, "duplicate", f"{key} is already there."
            if op == "delete":
                slots[idx] = {"tombstone": True}
                steps.append(_hstep(f"Found {key} in {probe + 1} step(s) and deleted it. A tombstone stays so later searches keep probing.",
                                    slots, idx, "remove"))
                return steps, "ok", f"Deleted {key}."
            steps.append(_hstep(f"Found {key} in {probe + 1} step(s) at index {idx}.", slots, idx, "hit"))
            return steps, "found", f"Found {key} at index {idx}."
        if slot is None:
            if op == "insert":
                slots[idx] = key
                steps.append(_hstep(f"Index {idx} is empty, so insert {key} there.", slots, idx, "new"))
                return steps, "ok", f"Inserted {key} at index {idx}."
            steps.append(_hstep(f"Index {idx} is empty, so {key} cannot be further along. Not found.", slots, idx, "error"))
            return steps, "not_found", f"{key} was not found."
        if slot == {"tombstone": True} and op == "insert":
            slots[idx] = key
            steps.append(_hstep(f"Index {idx} is a deleted place (tombstone), so reuse it for {key}.", slots, idx, "new"))
            return steps, "ok", f"Inserted {key} at index {idx}."
        steps.append(_hstep(f"Collision at index {idx}: it holds {slot}.", slots, idx, "warn"))
    steps.append(_hstep("The table is full. No empty place was found.", slots, home, "error"))
    return steps, "full", "The table is full."


def run_hashing(raw):
    size, method, key_type, slots = _table(raw)
    op = raw.get("op")
    if op == "new":
        return {"state": {"size": size, "method": method, "key_type": key_type, "slots": slots},
                "steps": [], "status": "ok", "message": "New empty hash table.", "load_factor": 0}
    if op in ("random", "example"):
        if op == "example":
            keys = FRUITS if key_type == "word" else [10, 22, 31, 4, 15, 28, 17]
        else:
            count = raw.get("count", 5)
            if isinstance(count, bool) or not isinstance(count, int) or not 1 <= count <= 10:
                raise ValueError("Add 1 to 10 random keys.")
            keys = ([random.choice(FRUITS + ["kiwi", "lemon", "melon", "plum"]) for _ in range(count)]
                    if key_type == "word" else [random.randint(1, 99) for _ in range(count)])
        steps, added = [], 0
        for key in keys:
            one, status, _ = _hash_op(size, method, key_type, slots, "insert", key)
            steps.extend(one)
            added += status == "ok"
        message = f"Added {added} of {len(keys)} keys."
        status = "ok"
    elif op in ("insert", "search", "delete"):
        if "key" not in raw:
            raise ValueError("Type a key first.")
        steps, status, message = _hash_op(size, method, key_type, slots, op, raw["key"])
    else:
        raise ValueError("Unknown hashing operation.")
    count = _count(slots, method)
    return {"state": {"size": size, "method": method, "key_type": key_type, "slots": slots},
            "steps": steps, "status": status, "message": message,
            "count": count, "load_factor": round(count / size, 3)}
