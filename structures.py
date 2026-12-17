"""structures.py: stack, queue and linked list. Each operation gets the current state and returns the new state plus the steps to play."""

import math
import random

MAX_ITEMS = 200      # most items shown in "infinite" mode
MAX_SIZE = 15        # biggest fixed size
MAX_RANDOM = 50      # most random numbers added at once

COMPLEXITY = {
    "stack": [
        {"op": "Push", "time": "O(1)", "note": "The new item goes on top. Nothing else moves."},
        {"op": "Pop", "time": "O(1)", "note": "Only the top item is taken out."},
        {"op": "Peek", "time": "O(1)", "note": "Only the top item is read."},
        {"op": "Space", "time": "O(n)", "note": "One place for each item."},
    ],
    "queue": [
        {"op": "Enqueue", "time": "O(1)", "note": "The new item goes at the rear."},
        {"op": "Dequeue", "time": "O(1)", "note": "The item at the front is taken out."},
        {"op": "Peek", "time": "O(1)", "note": "Only the front item is read."},
        {"op": "Space", "time": "O(n)", "note": "One place for each item."},
    ],
    "list": [
        {"op": "Insert at head", "time": "O(1)", "note": "Only Head and one pointer change."},
        {"op": "Insert at tail", "time": "O(n)", "note": "We walk to the last node first."},
        {"op": "Insert at position", "time": "O(n)", "note": "We walk to the node before the position."},
        {"op": "Delete head", "time": "O(1)", "note": "Head moves to the next node."},
        {"op": "Delete tail", "time": "O(n)", "note": "We walk to the second last node."},
        {"op": "Delete a value / Search", "time": "O(n)", "note": "In the worst case we look at every node."},
        {"op": "Space", "time": "O(n)", "note": "One node for each item."},
    ],
}


def number(value, what):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"The {what} must be a number.")
    return int(value) if isinstance(value, float) and value.is_integer() else value


def whole(value, what, low, high):
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"The {what} must be a whole number from {low} to {high}.")
    return value


def size_of(raw):
    return None if raw is None else whole(raw, "size", 1, MAX_SIZE)


def step(text, state, index=None, kind="check"):
    return {"text": text, "state": state, "index": index, "kind": kind}


def result(state, steps, status, message, cost):
    return {"state": state, "steps": steps, "status": status, "message": message, "cost": cost}


def random_values(count):
    return [random.randint(1, 99) for _ in range(count)]


def get_items(raw):
    items = raw.get("items")
    if not isinstance(items, list) or len(items) > MAX_ITEMS:
        raise ValueError("The saved data is not valid.")
    return [number(v, "items") for v in items]


# ---------------------------------------------------------------- stack

def stack_state(items, size):
    return {"items": list(items), "capacity": size}


def stack_push(items, size, value):
    n = len(items)
    limit = size if size is not None else MAX_ITEMS
    if n >= limit:
        if size is None:
            text = f"Limit reached: this page shows up to {MAX_ITEMS} items."
            return [step(text, stack_state(items, size), None, "error")], items, "limit", text, 1
        text = "Overflow: the stack is full."
        return [step(text, stack_state(items, size), None, "error")], items, "overflow", text, 1
    new = items + [value]
    steps = [
        step("OK, the stack is not full.", stack_state(items, size)),
        step(f"Top moves up to place {n}.", stack_state(items, size), n - 1 if n else None),
        step(f"{value} goes on top.", stack_state(new, size), n, "new"),
    ]
    return steps, new, "ok", f"Pushed {value}.", 3


def stack_pop(items, size):
    n = len(items)
    if n == 0:
        text = "Underflow: the stack is empty."
        return [step(text, stack_state(items, size), None, "error")], items, "underflow", text, 1
    value, new = items[-1], items[:-1]
    steps = [
        step("OK, the stack is not empty.", stack_state(items, size)),
        step(f"Take {value} off the top.", stack_state(items, size), n - 1, "remove"),
        step(f"Top moves down to place {n - 2}." if n > 1 else "The stack is empty now (Top = -1).", stack_state(new, size), None, "done"),
    ]
    return steps, new, "ok", f"Popped {value} (the top item).", 3


def stack_peek(items, size):
    n = len(items)
    if n == 0:
        text = "The stack is empty."
        return [step(text, stack_state(items, size), None, "error")], items, "empty", text, 1
    steps = [
        step("OK, the stack is not empty.", stack_state(items, size)),
        step(f"The top item is {items[-1]}. Nothing is removed.", stack_state(items, size), n - 1, "hit"),
    ]
    return steps, items, "ok", f"Top item is {items[-1]}.", 2


def stack_op(op, raw, value, index, count):
    size = size_of(raw.get("capacity"))
    if op == "new":
        return result(stack_state([], size), [], "ok", "New empty stack.", 0)
    items = get_items(raw)
    if size is not None and len(items) > size:
        raise ValueError("The stack has more items than its size.")
    if op == "push":
        steps, new, status, message, cost = stack_push(items, size, value)
    elif op == "pop":
        steps, new, status, message, cost = stack_pop(items, size)
    elif op == "peek":
        steps, new, status, message, cost = stack_peek(items, size)
    else:
        steps, new, added, cost, status, message = [], items, 0, 0, "ok", ""
        for v in random_values(count):
            one, new, one_status, _, one_cost = stack_push(new, size, v)
            steps.append(one[-1] if one_status == "ok" else one[0])
            cost += one_cost
            if one_status != "ok":
                status = one_status
                break
            added += 1
        message = f"Added {added} of {count} random numbers."
        if status != "ok":
            message += " Overflow: the stack is full." if status == "overflow" else " Limit reached."
    return result(stack_state(new, size), steps, status, message, cost)


# ---------------------------------------------------------------- queue (simple array)

def queue_state(slots, front, rear, size):
    return {"mode": "linear", "slots": list(slots), "front": front, "rear": rear, "capacity": size}


def queue_items(raw, size):
    slots, front, rear = raw.get("slots"), raw.get("front"), raw.get("rear")
    if size is None or not isinstance(slots, list) or len(slots) != size:
        raise ValueError("The queue does not match its size.")
    slots = [None if v is None else number(v, "items") for v in slots]
    front, rear = whole(front, "front", -1, size - 1), whole(rear, "rear", -1, size - 1)
    if (front == -1) != (rear == -1) or front > rear or any(v is None for v in slots[front:rear + 1] if front >= 0):
        raise ValueError("The saved data is not valid.")
    return slots, front, rear


def queue_count(slots, front, rear):
    return 0 if front == -1 else rear - front + 1


def queue_enqueue(slots, front, rear, size, value):
    now = queue_state(slots, front, rear, size)
    if rear == size - 1:
        text = "Overflow: the queue is full."
        if front > 0:
            text += " Rear is at the last place, and free places at the front cannot be reused (a circular queue can)."
        return [step(text, now, None, "error")], slots, front, rear, "overflow", "Overflow: the queue is full.", 1
    new_front = 0 if front == -1 else front
    new_rear = rear + 1
    new = list(slots)
    new[new_rear] = value
    steps = [
        step("OK, the queue is not full.", now),
        step(f"Rear moves to place {new_rear}.", now, new_rear),
        step(f"{value} goes in place {new_rear}.", queue_state(new, new_front, new_rear, size), new_rear, "new"),
    ]
    return steps, new, new_front, new_rear, "ok", f"Enqueued {value}.", 3


def queue_dequeue(slots, front, rear, size):
    now = queue_state(slots, front, rear, size)
    if front == -1:
        text = "Underflow: the queue is empty."
        return [step(text, now, None, "error")], slots, front, rear, "underflow", text, 1
    value = slots[front]
    new = list(slots)
    new[front] = None
    if front == rear:
        new_front = new_rear = -1
        after = "The queue is empty now (Front = Rear = -1)."
    else:
        new_front, new_rear = front + 1, rear
        after = f"Front moves to place {new_front}."
    steps = [
        step("OK, the queue is not empty.", now),
        step(f"Take {value} out from the front.", now, front, "remove"),
        step(after, queue_state(new, new_front, new_rear, size), None, "done"),
    ]
    return steps, new, new_front, new_rear, "ok", f"Dequeued {value} (the front item).", 3


def queue_peek(slots, front, rear, size):
    now = queue_state(slots, front, rear, size)
    if front == -1:
        text = "The queue is empty."
        return [step(text, now, None, "error")], "empty", text, 1
    steps = [step("OK, the queue is not empty.", now),
             step(f"The front item is {slots[front]}. Nothing is removed.", now, front, "hit")]
    return steps, "ok", f"Front item is {slots[front]}.", 2


def fill_random(count, run_one, full_word):
    steps, added, cost, status = [], 0, 0, "ok"
    for v in random_values(count):
        one, one_status, one_cost = run_one(v)
        steps.append(one[-1] if one_status == "ok" else one[0])
        cost += one_cost
        if one_status != "ok":
            status = one_status
            break
        added += 1
    message = f"Added {added} of {count} random numbers."
    if status != "ok":
        message += f" {full_word}"
    return steps, status, message, cost


def linear_queue_op(op, raw, value, index, count):
    size = size_of(raw.get("capacity"))
    if size is None:
        raise ValueError("An array queue needs a size.")
    if op == "new":
        return result(queue_state([None] * size, -1, -1, size), [], "ok", "New empty queue.", 0)
    slots, front, rear = queue_items(raw, size)
    if op == "enqueue":
        steps, slots, front, rear, status, message, cost = queue_enqueue(slots, front, rear, size, value)
    elif op == "dequeue":
        steps, slots, front, rear, status, message, cost = queue_dequeue(slots, front, rear, size)
    elif op == "peek":
        steps, status, message, cost = queue_peek(slots, front, rear, size)
    else:
        box = [slots, front, rear]

        def run_one(v):
            one, box[0], box[1], box[2], one_status, _, one_cost = queue_enqueue(box[0], box[1], box[2], size, v)
            return one, one_status, one_cost

        steps, status, message, cost = fill_random(count, run_one, "Overflow: the queue is full.")
        slots, front, rear = box
    return result(queue_state(slots, front, rear, size), steps, status, message, cost)


# ---------------------------------------------------------------- circular array queue

def circ_state(slots, front, count, size):
    rear = (front + count - 1) % size
    return {"mode": "circular", "slots": list(slots), "front": front, "rear": rear, "count": count, "capacity": size}


def circ_items(raw, size):
    slots = raw.get("slots")
    if size is None or not isinstance(slots, list) or len(slots) != size:
        raise ValueError("The queue does not match its size.")
    front, count = whole(raw.get("front"), "front", 0, size - 1), whole(raw.get("count"), "count", 0, size)
    slots = [None if v is None else number(v, "items") for v in slots]
    filled = {(front + i) % size for i in range(count)}
    if any((slots[i] is not None) != (i in filled) for i in range(size)):
        raise ValueError("The saved data is not valid.")
    return slots, front, count


def circ_enqueue(slots, front, count, size, value):
    now = circ_state(slots, front, count, size)
    if count == size:
        text = "Overflow: the queue is full (noElements = size)."
        return [step(text, now, None, "error")], slots, front, count, "overflow", "Overflow: the queue is full.", 1
    old = (front + count - 1) % size
    rear = (old + 1) % size
    wrap = " (wrapped around)" if count and rear < old else ""
    new = list(slots)
    new[rear] = value
    steps = [
        step("OK, the queue is not full.", now),
        step(f"Rear = ({old} + 1) % {size} = {rear}{wrap}.", now, rear),
        step(f"{value} goes in place {rear}. noElements = {count + 1}.", circ_state(new, front, count + 1, size), rear, "new"),
    ]
    return steps, new, front, count + 1, "ok", f"Enqueued {value}.", 3


def circ_dequeue(slots, front, count, size):
    now = circ_state(slots, front, count, size)
    if count == 0:
        text = "Underflow: the queue is empty (noElements = 0)."
        return [step(text, now, None, "error")], slots, front, count, "underflow", "Underflow: the queue is empty.", 1
    value = slots[front]
    new = list(slots)
    new[front] = None
    nf = (front + 1) % size
    wrap = " (wrapped around)" if nf < front else ""
    steps = [
        step("OK, the queue is not empty.", now),
        step(f"Take {value} out from the front.", now, front, "remove"),
        step(f"Front = ({front} + 1) % {size} = {nf}{wrap}. noElements = {count - 1}.", circ_state(new, nf, count - 1, size), None, "done"),
    ]
    return steps, new, nf, count - 1, "ok", f"Dequeued {value} (the front item).", 3


def circ_peek(slots, front, count, size):
    now = circ_state(slots, front, count, size)
    if count == 0:
        return [step("The queue is empty.", now, None, "error")], "empty", "The queue is empty.", 1
    steps = [step("OK, the queue is not empty.", now),
             step(f"The front item is {slots[front]}. Nothing is removed.", now, front, "hit")]
    return steps, "ok", f"Front item is {slots[front]}.", 2


def circular_queue_op(op, raw, value, index, count):
    size = size_of(raw.get("capacity"))
    if size is None:
        raise ValueError("A circular queue needs a size.")
    if op == "new":
        return result(circ_state([None] * size, 0, 0, size), [], "ok", "New empty circular queue.", 0)
    slots, front, n = circ_items(raw, size)
    if op == "enqueue":
        steps, slots, front, n, status, message, cost = circ_enqueue(slots, front, n, size, value)
    elif op == "dequeue":
        steps, slots, front, n, status, message, cost = circ_dequeue(slots, front, n, size)
    elif op == "peek":
        steps, status, message, cost = circ_peek(slots, front, n, size)
    else:
        box = [slots, front, n]

        def run_one(v):
            one, box[0], box[1], box[2], one_status, _, one_cost = circ_enqueue(box[0], box[1], box[2], size, v)
            return one, one_status, one_cost

        steps, status, message, cost = fill_random(count, run_one, "Overflow: the queue is full.")
        slots, front, n = box
    return result(circ_state(slots, front, n, size), steps, status, message, cost)


# ---------------------------------------------------------------- queue made from a linked list

def link_state(items, size, pending=None):
    n = len(items)
    return {"mode": "linked", "slots": list(items), "front": 0 if n else -1, "rear": n - 1, "capacity": size, "pending": pending}


def link_items(raw, size):
    slots = raw.get("slots")
    if not isinstance(slots, list) or len(slots) > MAX_ITEMS or (size is not None and len(slots) > size):
        raise ValueError("The saved data is not valid.")
    return [number(v, "items") for v in slots]


def link_enqueue(items, size, value):
    n = len(items)
    now = link_state(items, size)
    if size is not None and n >= size:
        text = "Overflow: the queue is full."
        return [step(text, now, None, "error")], items, "overflow", text, 1
    if n >= MAX_ITEMS:
        text = f"Limit reached: this page shows up to {MAX_ITEMS} nodes."
        return [step(text, now, None, "error")], items, "limit", text, 1
    new = items + [value]
    join = "Front and Rear both point to the new node." if n == 0 else "Rear's next pointer points to the new node."
    steps = [
        step(f"New node {value} (next = NULL).", link_state(items, size, value)),
        step(join, link_state(items, size, value), n - 1 if n else None),
        step(f"Rear moves to the new node ({value}).", link_state(new, size), n, "new"),
    ]
    return steps, new, "ok", f"Enqueued {value}.", 3


def link_dequeue(items, size):
    n = len(items)
    now = link_state(items, size)
    if n == 0:
        text = "Underflow: the queue is empty."
        return [step(text, now, None, "error")], items, "underflow", text, 1
    value = items[0]
    steps = [
        step("OK, the queue is not empty.", now),
        step(f"Take {value} from the front node.", now, 0, "remove"),
        step("The queue is empty now (Front = NULL)." if n == 1 else "Front moves to the next node.", link_state(items[1:], size), None, "done"),
    ]
    return steps, items[1:], "ok", f"Dequeued {value} (the front item).", 3


def link_peek(items, size):
    now = link_state(items, size)
    if not items:
        return [step("The queue is empty.", now, None, "error")], "empty", "The queue is empty.", 1
    steps = [step("OK, the queue is not empty.", now),
             step(f"The front item is {items[0]}. Nothing is removed.", now, 0, "hit")]
    return steps, "ok", f"Front item is {items[0]}.", 2


def linked_queue_op(op, raw, value, index, count):
    size = size_of(raw.get("capacity"))
    if op == "new":
        return result(link_state([], size), [], "ok", "New empty queue.", 0)
    items = link_items(raw, size)
    if op == "enqueue":
        steps, items, status, message, cost = link_enqueue(items, size, value)
    elif op == "dequeue":
        steps, items, status, message, cost = link_dequeue(items, size)
    elif op == "peek":
        steps, status, message, cost = link_peek(items, size)
    else:
        box = [items]

        def run_one(v):
            one, box[0], one_status, _, one_cost = link_enqueue(box[0], size, v)
            return one, one_status, one_cost

        steps, status, message, cost = fill_random(count, run_one, "Overflow: the queue is full." if size else "Limit reached.")
        items = box[0]
    return result(link_state(items, size), steps, status, message, cost)


def queue_op(op, raw, value, index, count):
    mode = raw.get("mode", "linear")
    if mode == "circular":
        return circular_queue_op(op, raw, value, index, count)
    if mode == "linked":
        return linked_queue_op(op, raw, value, index, count)
    if mode != "linear":
        raise ValueError("Unknown queue type.")
    return linear_queue_op(op, raw, value, index, count)


# ---------------------------------------------------------------- linked list

def list_state(items, pending=None):
    return {"items": list(items), "pending": pending}


def walk(items, stop, steps, upto):
    for i in range(stop + 1):
        text = f"Start at Head ({items[0]})." if i == 0 else f"Next node: {items[i]}."
        steps.append(step(text, list_state(items, upto), i, "visit"))
    return stop + 1


def list_insert(items, position, value):
    n = len(items)
    created = step(f"New node {value}.", list_state(items, value), None, "new")
    steps = [created]
    if n == 0:
        new = [value]
        steps.append(step("The list is empty, so the new node becomes Head.", list_state(new), 0, "new"))
        return steps, new, "ok", f"Inserted {value}.", 2
    if position == 0:
        steps.append(step(f"New node points to the old Head ({items[0]}).", list_state(items, value), 0, "visit"))
        new = [value] + items
        steps.append(step("Head moves to the new node.", list_state(new), 0, "new"))
        return steps, new, "ok", f"Inserted {value} at the head.", 3
    visited = walk(items, position - 1, steps, value)
    new = items[:position] + [value] + items[position:]
    if position == n:
        text = "The last node points to the new node."
    else:
        text = f"New node points to {items[position]}, and the node before it points to the new node."
    steps.append(step(text, list_state(new), position, "new"))
    return steps, new, "ok", f"Inserted {value} at position {position}.", 1 + visited + 1


def list_delete_at(items, position, steps, visited):
    n = len(items)
    value = items[position]
    new = items[:position] + items[position + 1:]
    if position == 0:
        after = f"the node holding {items[1]}" if n > 1 else "NULL"
        steps.append(step(f"Head moves to {after}.", list_state(items), 0, "remove"))
    else:
        after = f"the node holding {items[position + 1]}" if position + 1 < n else "NULL"
        steps.append(step(f"The node before ({items[position - 1]}) skips {value} and points to {after}.",
                          list_state(items), position, "remove"))
    steps.append(step(f"{value} is removed.", list_state(new), None, "done"))
    return new, f"Deleted {value}.", visited + 1


def list_delete_head(items):
    if not items:
        return [step("The list is empty.", list_state(items), None, "error")], items, "empty", "The list is empty.", 1
    steps = [step(f"Head is at the first node ({items[0]}).", list_state(items), 0, "visit")]
    new, message, cost = list_delete_at(items, 0, steps, 1)
    return steps, new, "ok", message, cost


def list_delete_tail(items):
    if not items:
        return [step("The list is empty.", list_state(items), None, "error")], items, "empty", "The list is empty.", 1
    if len(items) == 1:
        return list_delete_head(items)
    steps = []
    visited = walk(items, len(items) - 2, steps, None)
    n = len(items)
    steps.append(step(f"The next node ({items[-1]}) is the last. This node now points to NULL.", list_state(items), n - 1, "remove"))
    new = items[:-1]
    steps.append(step(f"{items[-1]} is removed.", list_state(new), None, "done"))
    return steps, new, "ok", f"Deleted {items[-1]}.", visited + 1


def list_find(items, value, steps):
    for i, v in enumerate(items):
        hit = v == value
        text = f"Is {v} equal to {value}? " + ("Yes, found it." if hit else "No.")
        steps.append(step(text, list_state(items), i, "hit" if hit else "visit"))
        if hit:
            return i
    steps.append(step(f"NULL reached. {value} is not here.", list_state(items), None, "error"))
    return -1


def list_search(items, value):
    steps = []
    found = list_find(items, value, steps)
    if found == -1:
        return steps, items, "not_found", f"{value} is not in the list.", len(items)
    return steps, items, "found", f"Found {value} at position {found} after {found + 1} checks.", found + 1


def list_delete_value(items, value):
    steps = []
    found = list_find(items, value, steps)
    if found == -1:
        return steps, items, "not_found", f"{value} is not in the list, nothing was deleted.", len(items)
    new, message, cost = list_delete_at(items, found, steps, found + 1)
    return steps, new, "ok", message, cost


def list_op(op, raw, value, index, count):
    if op == "new":
        return result(list_state([]), [], "ok", "New empty list.", 0)
    items = get_items(raw)
    if op in ("insert_head", "insert_tail", "insert_at", "random") and len(items) >= MAX_ITEMS:
        return result(list_state(items), [], "limit", f"Limit reached: the list can show {MAX_ITEMS} nodes.", 0)
    if op == "insert_head":
        steps, new, status, message, cost = list_insert(items, 0, value)
    elif op == "insert_tail":
        steps, new, status, message, cost = list_insert(items, len(items), value)
    elif op == "insert_at":
        if index > len(items):
            return result(list_state(items), [], "error", f"Position {index} is too big. The list has {len(items)} nodes, so use 0 to {len(items)}.", 0)
        steps, new, status, message, cost = list_insert(items, index, value)
    elif op == "delete_head":
        steps, new, status, message, cost = list_delete_head(items)
    elif op == "delete_tail":
        steps, new, status, message, cost = list_delete_tail(items)
    elif op == "delete_value":
        steps, new, status, message, cost = list_delete_value(items, value)
    elif op == "search":
        steps, new, status, message, cost = list_search(items, value)
    else:
        steps, new, status, cost, added = [], items, "ok", 0, 0
        for v in random_values(min(count, MAX_ITEMS - len(items))):
            one, new, _, _, one_cost = list_insert(new, len(new), v)
            steps.append(step(f"{v} added at the tail.", list_state(new), len(new) - 1, "new"))
            cost += one_cost
            added += 1
        message = f"Added {added} random numbers at the tail."
    return result(list_state(new), steps, status, message, cost)


HANDLERS = {
    "stack": (stack_op, {"new", "push", "pop", "peek", "random"}, {"push"}),
    "queue": (queue_op, {"new", "enqueue", "dequeue", "peek", "random"}, {"enqueue"}),
    "list": (list_op, {"new", "insert_head", "insert_tail", "insert_at", "delete_head", "delete_tail",
                       "delete_value", "search", "random"},
             {"insert_head", "insert_tail", "insert_at", "delete_value", "search"}),
}


def run_structure(data):
    kind, op = data.get("type"), data.get("op")
    if kind not in HANDLERS:
        raise ValueError("Unknown data structure.")
    handler, ops, needs_value = HANDLERS[kind]
    if op not in ops:
        raise ValueError("Unknown operation.")
    raw = data.get("state")
    if op != "new" and not isinstance(raw, dict):
        raise ValueError("Send the current state.")
    if op == "new":
        raw = {"capacity": data.get("capacity"), "mode": data.get("mode", "linear")}
    value = number(data.get("value"), "number") if op in needs_value else None
    index = whole(data.get("index"), "position", 0, MAX_ITEMS) if op == "insert_at" else None
    count = whole(data.get("count", 10), "count", 1, MAX_RANDOM) if op == "random" else None
    return handler(op, raw, value, index, count)
