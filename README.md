# Algorithm Visualizer (Data Structures project)

Searching and sorting algorithms with step-by-step animation.
**Backend:** Python (Flask). **Frontend:** HTML, CSS, JavaScript. JavaScript talks to Python with `fetch()`.

## Run
```
pip install -r requirements.txt
python app.py
```
Open http://127.0.0.1:5000

## Project overview
**https://lnkd.in/p/dmfvNwDs**

## Files
```
app.py             Flask server: receives the list, calls the algorithms, sends JSON back
algorithms.py      the 7 algorithms (linear, binary, bubble, selection, insertion, merge, quick) + timing
structures.py      stack, queue (array, circular, linked list) and linked list operations (each returns the new state + steps)
trees.py           binary search tree and AVL tree (insert, search, delete, traversals, rotations)
graphs.py          graph algorithms (Kruskal, Prim, Dijkstra) and hashing (chaining, linear probing)
analysis.py        complexity table, best/average/worst sample lists, "which case is my list?"
public/
  index.html       the page
  style.css        colours and layout
  script.js        page logic (list, buttons, results, tables)
  animation.js     plays the recorded steps as bars
  structures.js    the Linked List, Stack, Queue and Tree tabs (diagrams, steps, charts)
  graph-hash.js    the Graph and Hashing tabs (SVG graph, hash table, steps)
  charts.js        bar charts (no libraries)
```

## The page follows the project instructions, top to bottom
1. **Enter your list**: any numbers (positive, negative, zero, decimals, repeats).
2. **Choose an algorithm** and watch it step by step (Play, Pause, Step, Back, Speed). Binary search asks you to sort first.
3. **Result, execution time, comparisons, swaps**, and which case (best / average / worst) your list was.
4. **Time and space complexity** of all 7 algorithms.
5. **Best, average and worst case**: measured comparison counts and charts.
6. **Compare** all algorithms on your list with charts and a table.

## Pages
The links in the top bar open each page: **Searching and Sorting**, **Linked List**, **Stack**, **Queue**, **Tree**, **Graph**, **Hashing**. The address changes (for example `/#stack`), so reloading the page keeps you on the same page.
- **Stack**: Fixed size (1 to 15 places, with overflow and underflow) or Infinite.
- **Queue**: *Array queue* (Rear only moves forward, so it can be full while places at the front are free), *Circular array* (Rear = (Rear + 1) % size with a noElements counter, drawn as a ring), *Linked list (fixed size)* and *Linked list (infinite)*.
- **Linked List**: insert at head, tail or a position, delete head, tail or a value, search. Long lists snake down the diagram so everything fits without scrolling.
- **Tree**: BST or AVL. Insert (one number, or several separated by spaces), search, delete, preorder / inorder / postorder, random numbers. Every node shows its height (h) and, in AVL mode, its balance factor. Every LL, RR, LR and RL rotation is shown step by step. Duplicates are not added.
- **Graph**: build an undirected weighted graph (up to 8 vertices) or load an example, then run **Kruskal** (sorted edge table, Union-Find parent table, accepted edges green, cycle edges red), **Prim** (cheapest edge leaving the tree) or **Dijkstra** (distance table, finished set, relaxation steps, shortest path to a target). Drawn in SVG with the usual step player.
- **Hashing**: prime table size T (7, 11, 13, 17). Integer keys use `key % T`; word keys use the ASCII sum then `% T` (the calculation is shown). Insert, search, delete, add random keys, or load the fruit example. Collisions use **chaining** or **linear probing** (switchable), and the load factor (keys / T) is shown.
- Every page has "Add random numbers", "Clear all" and Start / Step / Play-Pause / Step / End buttons. The number box is only for adding, and it is emptied after every click.
- The server keeps no state. The page sends the current structure with each operation, so it also works on Vercel.

## Notes
- Linear search stops at the first match. Binary search needs a sorted list.
- "Swaps" = swaps (bubble, selection, quick), shifts (insertion), element moves (merge).
- Lists of more than 80 numbers are calculated but not animated. Maximum list size: 1000.
