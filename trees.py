"""trees.py: binary search tree and AVL tree. Each operation gets the current tree and returns the new tree plus the steps to play."""

import copy
import random

MAX_NODES = 31       # most nodes in one tree (keeps the drawing readable)
MAX_RANDOM = 15      # most random numbers added at once
MAX_LOAD = 31        # most numbers typed in at once

COMPLEXITY = {
    "bst": [
        {"op": "Search", "time": "O(log n) average, O(n) worst", "note": "One comparison per level. A skewed tree (like 1, 2, 3, 4) is as slow as a list."},
        {"op": "Insert", "time": "O(log n) average, O(n) worst", "note": "Walk down to the empty spot, then add the node."},
        {"op": "Delete", "time": "O(log n) average, O(n) worst", "note": "Find the node, then remove it (leaf, one child or two children)."},
        {"op": "Traversal", "time": "O(n)", "note": "Every node is visited once."},
        {"op": "Space", "time": "O(n)", "note": "One node for each number."},
    ],
    "avl": [
        {"op": "Search", "time": "O(log n)", "note": "The height is kept near log n, so the walk is short."},
        {"op": "Insert", "time": "O(log n)", "note": "Walk down, add the node, then at most one rotation (single or double) fixes the balance."},
        {"op": "Delete", "time": "O(log n)", "note": "Remove the node, then rotate on the way up if a balance factor is -2 or 2."},
        {"op": "Traversal", "time": "O(n)", "note": "Every node is visited once."},
        {"op": "Space", "time": "O(n)", "note": "One node for each number."},
    ],
}

ORDERS = {
    "preorder": "Preorder: Node, Left, Right",
    "inorder": "Inorder: Left, Node, Right",
    "postorder": "Postorder: Left, Right, Node",
}


# ---------------------------------------------------------------- basics

def number(value, what):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or value != value or abs(value) == float("inf"):
        raise ValueError(f"The {what} must be a number.")
    return int(value) if float(value).is_integer() else value


def make(v):
    return {"v": v, "l": None, "r": None}


def height(n):
    return -1 if n is None else 1 + max(height(n["l"]), height(n["r"]))


def balance(n):
    return height(n["l"]) - height(n["r"])


def count(n):
    return 0 if n is None else 1 + count(n["l"]) + count(n["r"])


def values_in_order(n):
    return [] if n is None else values_in_order(n["l"]) + [n["v"]] + values_in_order(n["r"])


def step(text, root, avl, focus=None, kind="check", path=None):
    return {"text": text, "state": copy.deepcopy(root), "focus": focus, "kind": kind, "path": list(path or []), "avl": avl}


def check_tree(n, low, high, depth, seen):
    if n is None:
        return
    if not isinstance(n, dict) or depth > MAX_NODES:
        raise ValueError("The saved tree is not valid.")
    v = number(n.get("v"), "tree values")
    if (low is not None and v <= low) or (high is not None and v >= high):
        raise ValueError("The saved tree is not valid.")
    seen.append(v)
    if len(seen) > MAX_NODES:
        raise ValueError("The saved tree is too big.")
    check_tree(n.get("l"), low, v, depth + 1, seen)
    check_tree(n.get("r"), v, high, depth + 1, seen)


def clean(n):
    return None if n is None else {"v": n["v"], "l": clean(n.get("l")), "r": clean(n.get("r"))}


def read_state(raw):
    mode = raw.get("mode")
    if mode not in ("bst", "avl"):
        raise ValueError("Unknown tree type.")
    tree = raw.get("tree")
    check_tree(tree, None, None, 0, [])
    return mode, clean(tree)


def result(mode, root, steps, status, message, cost):
    return {"state": {"mode": mode, "tree": root}, "steps": steps, "status": status, "message": message, "cost": cost}


# ---------------------------------------------------------------- rotations

def rotate_right(a):
    b = a["l"]
    a["l"] = b["r"]
    b["r"] = a
    return b


def rotate_left(a):
    b = a["r"]
    a["r"] = b["l"]
    b["l"] = a
    return b


def swap_child(holder, parent, old, new):
    if parent is None:
        holder["root"] = new
    elif parent["l"] is old:
        parent["l"] = new
    else:
        parent["r"] = new


def rebalance(holder, path, steps, avl):
    rotations = 0
    for i in range(len(path) - 1, -1, -1):
        a = path[i]
        bf = balance(a)
        if -1 <= bf <= 1:
            continue
        parent = path[i - 1] if i > 0 else None
        if bf > 1:
            case = "LL" if balance(a["l"]) >= 0 else "LR"
            where = "left subtree of its left subtree" if case == "LL" else "right subtree of its left subtree"
        else:
            case = "RR" if balance(a["r"]) <= 0 else "RL"
            where = "right subtree of its right subtree" if case == "RR" else "left subtree of its right subtree"
        steps.append(step(f"Node {a['v']} is unbalanced (balance factor {bf}). {case} case.", holder["root"], avl, a["v"], "warn"))
        if case == "LL":
            new = rotate_right(a)
            swap_child(holder, parent, a, new)
            steps.append(step(f"LL rotation (clockwise) on {a['v']}. {new['v']} moves up.", holder["root"], avl, new["v"], "rotate"))
            rotations += 1
        elif case == "RR":
            new = rotate_left(a)
            swap_child(holder, parent, a, new)
            steps.append(step(f"RR rotation (anticlockwise) on {a['v']}. {new['v']} moves up.", holder["root"], avl, new["v"], "rotate"))
            rotations += 1
        elif case == "LR":
            child = a["l"]
            mid = rotate_left(child)
            a["l"] = mid
            steps.append(step(f"LR: first RR rotation on {child['v']}. {mid['v']} moves up.",
                              holder["root"], avl, mid["v"], "rotate"))
            new = rotate_right(a)
            swap_child(holder, parent, a, new)
            steps.append(step(f"Then LL rotation on {a['v']}. {new['v']} moves up.", holder["root"], avl, new["v"], "rotate"))
            rotations += 2
        else:
            child = a["r"]
            mid = rotate_right(child)
            a["r"] = mid
            steps.append(step(f"RL: first LL rotation on {child['v']}. {mid['v']} moves up.",
                              holder["root"], avl, mid["v"], "rotate"))
            new = rotate_left(a)
            swap_child(holder, parent, a, new)
            steps.append(step(f"Then RR rotation on {a['v']}. {new['v']} moves up.", holder["root"], avl, new["v"], "rotate"))
            rotations += 2
        path[i] = new
    if not rotations:
        steps.append(step("Balanced. No rotation needed.",
                          holder["root"], avl, None, "done"))
    return rotations


# ---------------------------------------------------------------- insert

def insert_one(holder, v, avl, verbose):
    steps = []
    root = holder["root"]
    if root is None:
        holder["root"] = make(v)
        steps.append(step(f"{v} becomes the root.", holder["root"], avl, v, "new"))
        return steps, "ok", 0, 0
    path, cur, compares = [], root, 0
    while True:
        compares += 1
        if v == cur["v"]:
            steps.append(step(f"{v} is already in the tree.",
                              holder["root"], avl, cur["v"], "error", [n["v"] for n in path] + [cur["v"]]))
            return steps, "duplicate", compares, 0
        side = "l" if v < cur["v"] else "r"
        word = "smaller, go left" if side == "l" else "bigger, go right"
        path.append(cur)
        if verbose:
            steps.append(step(f"Compare {v} with {cur['v']}: {word}.", holder["root"], avl, cur["v"], "check", [n["v"] for n in path]))
        if cur[side] is None:
            cur[side] = make(v)
            break
        cur = cur[side]
    place = "left" if side == "l" else "right"
    steps.append(step(f"{'Compare ' + str(v) + ' with ' + str(cur['v']) + ': ' + word + '. ' if not verbose else ''}"
                      f"{v} is added on the {place} of {cur['v']}.",
                      holder["root"], avl, v, "new"))
    rotations = rebalance(holder, path, steps, avl) if avl else 0
    return steps, "ok", compares, rotations


# ---------------------------------------------------------------- search

def search(root, v, avl):
    steps, cur, path, compares = [], root, [], 0
    if root is None:
        return [step("The tree is empty, so there is nothing to find.", root, avl, None, "error")], "not_found", "The tree is empty.", 1
    while cur is not None:
        compares += 1
        path.append(cur["v"])
        if v == cur["v"]:
            steps.append(step(f"Compare {v} with {cur['v']}: equal. Found.",
                              root, avl, cur["v"], "hit", path))
            return steps, "found", f"Found {v} after {compares} comparison{'s' if compares > 1 else ''}.", compares
        word = "smaller, go left" if v < cur["v"] else "bigger, go right"
        steps.append(step(f"Compare {v} with {cur['v']}: {word}.", root, avl, cur["v"], "check", path))
        cur = cur["l"] if v < cur["v"] else cur["r"]
    steps.append(step(f"{v} is not in the tree.", root, avl, None, "error", path))
    return steps, "not_found", f"{v} is not in the tree.", compares


# ---------------------------------------------------------------- delete

def delete_one(holder, v, avl):
    steps, cur, anc, compares = [], holder["root"], [], 0
    while cur is not None and cur["v"] != v:
        compares += 1
        word = "smaller, go left" if v < cur["v"] else "bigger, go right"
        anc.append(cur)
        steps.append(step(f"Compare {v} with {cur['v']}: {word}.", holder["root"], avl, cur["v"], "check", [n["v"] for n in anc]))
        cur = cur["l"] if v < cur["v"] else cur["r"]
    if cur is None:
        steps.append(step(f"{v} is not in the tree.", holder["root"], avl, None, "error"))
        return steps, "not_found", compares, 0
    compares += 1
    parent = anc[-1] if anc else None
    steps.append(step(f"Compare {v} with {cur['v']}: equal. Delete this node.", holder["root"], avl, v, "remove", [n["v"] for n in anc] + [v]))
    if cur["l"] is None and cur["r"] is None:
        steps.append(step(f"{v} has no children, so it is simply removed.", holder["root"], avl, v, "remove"))
        swap_child(holder, parent, cur, None)
        steps.append(step(f"{v} is removed.", holder["root"], avl, None, "done"))
        path = anc
    elif cur["l"] is None or cur["r"] is None:
        child = cur["l"] or cur["r"]
        steps.append(step(f"{v} has one child, so {child['v']} takes its place.", holder["root"], avl, v, "remove"))
        swap_child(holder, parent, cur, child)
        steps.append(step(f"{child['v']} moved up.", holder["root"], avl, child["v"], "done"))
        path = anc
    else:
        succ, sanc = cur["r"], [cur]
        while succ["l"] is not None:
            sanc.append(succ)
            succ = succ["l"]
            compares += 1
        steps.append(step(f"{v} has two children. Its inorder successor is {succ['v']} (smallest on the right).", holder["root"], avl, succ["v"], "hit"))
        cur["v"] = succ["v"]
        steps.append(step(f"Copy {succ['v']} into the node of {v}.", holder["root"], avl, cur["v"], "new"))
        holder_parent = sanc[-1]
        if holder_parent is cur:
            cur["r"] = succ["r"]
        else:
            holder_parent["l"] = succ["r"]
        steps.append(step(f"Remove the old {succ['v']} node.", holder["root"], avl, cur["v"], "done"))
        path = anc + sanc
    rotations = rebalance(holder, path, steps, avl) if avl else 0
    return steps, "ok", compares, rotations


# ---------------------------------------------------------------- traversal

def traverse(root, order, avl):
    if root is None:
        return [step("The tree is empty.", root, avl, None, "error")], "empty", "The tree is empty.", 1
    seen = []

    def go(n):
        if n is None:
            return
        if order == "preorder":
            seen.append(n["v"]); go(n["l"]); go(n["r"])
        elif order == "inorder":
            go(n["l"]); seen.append(n["v"]); go(n["r"])
        else:
            go(n["l"]); go(n["r"]); seen.append(n["v"])

    go(root)
    steps = [step(f"{ORDERS[order]}.", root, avl)]
    for i, v in enumerate(seen):
        steps.append(step(f"Visit {v}.", root, avl, v, "visit", seen[:i + 1]))
    final = " ".join(str(x) for x in seen)
    steps.append(step(f"Done: {final}", root, avl, None, "done", seen))
    return steps, "ok", f"{order.capitalize()}: {final}", len(seen)


# ---------------------------------------------------------------- many numbers at once

def add_many(mode, root, values):
    avl = mode == "avl"
    holder = {"root": copy.deepcopy(root)}
    steps, cost, added, rotations, status = [], 0, 0, 0, "ok"
    for v in values:
        if count(holder["root"]) >= MAX_NODES:
            steps.append(step(f"The tree is full ({MAX_NODES} nodes).", holder["root"], avl, None, "error"))
            status = "limit"
            break
        one, one_status, compares, rots = insert_one(holder, v, avl, False)
        steps.extend(one)
        cost += compares + rots
        rotations += rots
        if one_status == "ok":
            added += 1
    message = f"Added {added} of {len(values)} numbers."
    if avl:
        message += f" {rotations} rotation{'s' if rotations != 1 else ''}."
    if status == "limit":
        message += f" The tree is full ({MAX_NODES} nodes)."
    return holder["root"], steps, status, message, cost


# ---------------------------------------------------------------- entry point

def run_tree(data):
    op = data.get("op")
    if op not in ("new", "insert", "search", "delete", "traverse", "random", "load"):
        raise ValueError("Unknown operation.")
    if op == "new":
        mode = data.get("mode")
        if mode not in ("bst", "avl"):
            raise ValueError("Unknown tree type.")
        return result(mode, None, [], "ok", "New empty tree.", 0)
    raw = data.get("state")
    if not isinstance(raw, dict):
        raise ValueError("Send the current tree.")
    mode, root = read_state(raw)
    avl = mode == "avl"
    if op in ("insert", "search", "delete"):
        v = number(data.get("value"), "number")
    if op == "insert":
        if count(root) >= MAX_NODES:
            raise ValueError(f"The tree already has {MAX_NODES} nodes (the page limit).")
        holder = {"root": copy.deepcopy(root)}
        steps, status, compares, rots = insert_one(holder, v, avl, True)
        if status == "ok":
            message = f"Inserted {v}." + (f" {rots} rotation{'s' if rots != 1 else ''}." if rots else "")
        else:
            message = f"{v} is already in the tree."
        return result(mode, holder["root"], steps, status, message, compares + rots)
    if op == "search":
        steps, status, message, cost = search(root, v, avl)
        return result(mode, root, steps, status, message, cost)
    if op == "delete":
        holder = {"root": copy.deepcopy(root)}
        steps, status, compares, rots = delete_one(holder, v, avl)
        if status == "ok":
            message = f"Deleted {v}." + (f" {rots} rotation{'s' if rots != 1 else ''}." if rots else "")
        else:
            message = f"{v} is not in the tree."
        return result(mode, holder["root"], steps, status, message, compares + rots)
    if op == "traverse":
        kind = data.get("order")
        if kind not in ORDERS:
            raise ValueError("Unknown traversal.")
        steps, status, message, cost = traverse(root, kind, avl)
        return result(mode, root, steps, status, message, cost)
    if op == "random":
        n = data.get("count", 10)
        if isinstance(n, bool) or not isinstance(n, int) or not 1 <= n <= MAX_RANDOM:
            raise ValueError(f"The count must be a whole number from 1 to {MAX_RANDOM}.")
        existing = set(values_in_order(root))
        pool = [x for x in range(1, 100) if x not in existing]
        values = random.sample(pool, min(n, len(pool)))
    else:
        values = data.get("values")
        if not isinstance(values, list) or not 1 <= len(values) <= MAX_LOAD:
            raise ValueError(f"Type 1 to {MAX_LOAD} numbers.")
        values = [number(x, "numbers") for x in values]
    root, steps, status, message, cost = add_many(mode, root, values)
    return result(mode, root, steps, status, message, cost)
