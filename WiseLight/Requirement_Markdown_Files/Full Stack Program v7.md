# Full Stack Developer Program – 7 Phases, 3 Career Tracks

**Tracks:** Java Full Stack · .NET Full Stack · MERN Stack
**Daily effort:** ~4 hours (≈1.5 h concept + ≈2 h lab + ≈0.5 h practice), 5 days a week
**Audience:** Beginners to early-career developers (no prior programming needed)
**Revision note:** Every day table now has a **Visualizer** column that names the tool or technique for seeing that day's topic run (call stack, memory, data structure, query plan, request flow). Appendix J lists the tools. Four **required visualizer builds** (V1–V4, Appendix K) cover the algorithms and runtimes where building one teaches the most. A bug in the capstone section was also fixed: the MERN capstone table had been empty, with its rows appended to the Java and .NET table. Adds an optional Phase 0 on Data Structures and Algorithms (72 days, D1–D72, so core day numbers do not change). Includes every topic from the *Angular Training Plan* and the *.NET Runtime, Memory & Core Concepts* guide, plus a gap audit of every other technology against typical Java, .NET and MERN job syllabi (see Appendix G for exactly what was added and where). Java and .NET are now 147 days and MERN is 127 days. Assignments from the source documents are not included.

---

## 1. Program Overview

Learners who want it can start with the **optional Phase 0 (Data Structures and Algorithms, D1–D72)**. Every learner then does the same **Phase 1 (Common Foundation, Days 1–42)** and picks a track. All tracks use the **same phase numbers** (Phase 0 is optional, Phases 1–7 are the core path), so "Phase 3 = Backend" in every track. Only the content and day ranges differ.

**Numbering convention:** Optional Phase 0 days are labelled `D1–D72` so the core `Day 1–147` numbering never shifts. Otherwise `Phase.Module`, for example *Phase 3 · Module 3.2 · Day 83*. Module numbers restart in each phase. A tag in brackets (**[Java]**, **[.NET]**, **[MERN]**, **[Java · .NET]**) shows which learners take the module.

### Phase Map

| Phase | Name | Java Full Stack | .NET Full Stack | MERN Stack |
|---|---|---|---|---|
| **0** | **Data Structures and Algorithms** *(optional, good to know)* | D1–D72 | D1–D72 | D1–D72 |
| **1** | **Common Foundation** | Days 1–42 | Days 1–42 | Days 1–42 |
| **2** | **Data and Server Foundations** | SQL Server, Days 43–62 | SQL Server, Days 43–62 | Node.js, Express, MongoDB, SQL Essentials, Days 43–65 |
| **3** | **Backend Development** | Java + Advanced Java + JVM Runtime & Memory + Spring Boot, Days 63–103 | C# + Advanced C# + Runtime & Memory + ASP.NET Core, Days 63–103 | Express + MongoDB backend, Days 66–78 |
| **4** | **Frontend Framework** | Angular, Days 104–127 | Angular, Days 104–127 | React, Days 79–102; Next.js (optional), Days 103–107 |
| **5** | **Integration and DevOps** | Days 128–135 | Days 128–135 | Days 108–115 |
| **6** | **Capstone Project** | Job Portal, Days 136–145 | LMS, Days 136–145 | Job Portal / Task Board, Days 116–125 |
| **7** | **Career Preparation** | Days 146–147 | Days 146–147 | Days 126–127 |
| | **Total (core path)** | **147 days (~29 weeks)** | **147 days (~29 weeks)** | **127 days (~25 weeks)**; 122 without Next.js |
| | **Total with optional Phase 0** | 219 days (~44 weeks) | 219 days (~44 weeks) | 199 days (~40 weeks); 194 without Next.js |

> Java and .NET line up day for day, so they can share a classroom for Phase 2 (SQL Server) and Phase 4 (Angular). MERN is shorter because JavaScript is already the main language and MongoDB replaces the full SQL Server and ORM block. It still includes a 3-day SQL Essentials module so graduates are comfortable with relational databases.
> If MERN learners skip the optional Next.js module (Module 4.2), every later day number moves up by 5: Phase 5 = Days 103–110, Phase 6 = Days 111–120, Phase 7 = Days 121–122.

### Module Map

| Phase | Java Full Stack | .NET Full Stack | MERN Stack |
|---|---|---|---|
| **0** *(optional)* | 0.1 Foundations (problem solving, complexity, recursion, math, bits) · 0.2 Arrays and Strings · 0.3 Searching and Sorting · 0.4 Hashing · 0.5 Linked Lists, Stacks and Queues · 0.6 Trees, BSTs, Heaps and Tries · 0.7 Advanced Data Structures · 0.8 Graphs · 0.9 Algorithm Design Paradigms · 0.10 Specialised Topics, Design and Interview Readiness (same for all tracks) | ← same | ← same |
| **1** | 1.1 Orientation · 1.2 HTML · 1.3 CSS + Bootstrap · 1.4 JavaScript · 1.5 Regex · 1.6 TypeScript · 1.7 Foundation Mini Capstone (same for all tracks) | ← same | ← same |
| **2** | 2.1 MS SQL Server | 2.1 MS SQL Server | 2.1 Node.js · 2.2 Express.js · 2.3 MongoDB · 2.4 SQL Essentials |
| **3** | 3.1 Java Fundamentals and JVM Runtime & Memory · 3.2 Spring Boot | 3.1 C# Fundamentals and Runtime & Memory · 3.2 ASP.NET Core | 3.1 Express + MongoDB Backend |
| **4** | 4.1 Angular | 4.1 Angular | 4.1 React · 4.2 Next.js (optional) |
| **5** | 5.1 Integration and DevOps | 5.1 Integration and DevOps | 5.1 Integration and DevOps |
| **6** | 6.1 Capstone: Job Portal | 6.1 Capstone: LMS | 6.1 Capstone: Job Portal / Task Board |
| **7** | 7.1 Career Preparation | 7.1 Career Preparation | 7.1 Career Preparation |

### Capstone Projects

| Track | Capstone | Stack |
|---|---|---|
| Java Full Stack | **Job Portal** | Angular + Spring Boot + MS SQL Server |
| .NET Full Stack | **Learning Management System (LMS)** | Angular + ASP.NET Core + MS SQL Server |
| MERN Stack | **Job Portal / Task Board with real-time updates** (learner's choice) | React + Express + MongoDB + Socket.IO |

### Daily Session Format
1. **Concept (1.5 h):** Instructor-led explanation with live coding, including a 15-minute **Visualize** step: run the topic in the tool named in that day's Visualizer column and predict each step before it happens
2. **Lab (2 h):** Guided exercise
3. **Practice (30 min):** Self-practice task or quiz
4. **Commit:** Push the day's work to GitHub

**Weekly rhythm:** Days 1–4 new topics, Day 5 revision and mini-assessment.

**Visualizer column:** every day names an existing tool or technique for seeing the topic execute. Free tools are used wherever possible (Appendix J). Four stretches also carry a **required build** of your own visualizer: V1 sorting and searching (D19–D22), V2 graph and pathfinding (D48–D54), V3 call stack and event loop (Day 28) and V4 garbage collection and heap (Java Day 79, .NET Day 78). Specifications and grading are in Appendix K. The builds sit inside the existing lab hours and the day counts do not change. As a planning estimate, allow about 30 extra minutes on each V1 and V2 day and about 3 extra hours (a weekend session) for each of V3 and V4.

---

# PHASE 0 – DATA STRUCTURES AND ALGORITHMS (OPTIONAL · GOOD TO KNOW)

**Who takes it:** Any learner, before Phase 1. It is not required to complete a track, but it is the strongest preparation for coding interviews and for writing efficient code later. It is written as a complete DSA syllabus with no topic skipped. Appendix H is a topic-by-topic checklist showing the day on which each topic is taught.
**Length:** 72 days (~14 weeks) at the same ~4 hours a day: ≈1.5 h concept, ≈2 h problem solving, ≈0.5 h review.
**Numbering:** Days are labelled **D1–D72**, so the core Day numbers (Days 1–147 and Days 1–127) do **not** change whether or not a learner takes this phase.
**Language:** Every idea is taught in four steps: intuition with a diagram, pseudocode with a dry run on paper, implementation from scratch in **JavaScript** (common to all three tracks, runs in the browser console or Node.js), then complexity analysis. D2 is a JavaScript quick-start, so no earlier programming is needed. Learners who finish Module 3.1 (Java or C# fundamentals) can re-solve 5–10 problems per module in their track language, and Day D70 maps every structure to the Java, C# and JavaScript built-ins.
**Practice target:** About 4–5 problems a day, roughly 300 by D72, ordered easy → medium with a few hard ones. Every 5th day (D5, D10, ..., D70) ends with a weekly revision quiz on the previous four days. Learners keep a **mistake log** (problem, what went wrong, the pattern) and re-attempt unsolved problems after 3 days.
**Tools:** VisuAlgo and the Python Tutor visualizer for step-by-step views, paper or a whiteboard for dry runs, and LeetCode, HackerRank or GeeksforGeeks for practice problems. Every day has a Visualizer column (Appendix J lists the tools). Two builds are required: **V1** Sorting and Searching Visualizer (D19–D22) and **V2** Graph and Pathfinding Visualizer (D48–D54), both specified in Appendix K. Phase 0 learners who build V1 and V2 can reuse the recorder and player in V3 and V4 later.

> Learners who take Phase 0 can move faster through Module 1.4 (JavaScript, Days 13–28), because loops, functions, arrays, recursion and closures will already be familiar. They should still complete its DOM, browser API and async days.

## Module 0.1 – Foundations: Problem Solving, Complexity, Recursion, Math and Bits (D1–D8)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D1 | **How to solve problems:** understand, examples, edge cases, brute force, optimise, code, test; pseudocode, flowcharts, dry runs and trace tables. **What a data structure is:** data structure vs abstract data type (ADT), classification (primitive vs non-primitive, linear vs non-linear, static vs dynamic), how memory works (RAM, addresses, contiguous vs linked storage, stack vs heap, values vs references) | Write pseudocode and trace tables for 5 everyday problems; draw memory diagrams for an array and a linked structure | Python Tutor (JavaScript mode): step a tiny program and watch frames, variables and references appear; draw the same memory diagram by hand; Mermaid or draw.io for the flowchart. |
| D2 | **JavaScript quick-start for DSA:** variables and types, operators, conditions, loops, functions, arrays, objects, strings, `Map`/`Set`, reading input in Node.js, a reusable test harness with `console.assert`, pattern printing | Star and number patterns (pyramid, Floyd's triangle); reverse a number, palindrome number, Armstrong number, digit sum, FizzBuzz | Python Tutor (JS): loops, arrays and objects line by line; Chrome DevTools Sources: breakpoints with the Scope and Watch panes for the pattern programs. |
| D3 | **Complexity analysis I:** why efficiency matters, counting operations, Big-O, Big-Omega and Big-Theta, best, average and worst case, growth rates (O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ), O(n!)), rules (drop constants, add vs multiply, nested and consecutive loops), loops that halve or double | Analyse 15 code snippets; time O(n), O(n log n) and O(n²) versions of one task with `console.time` | Desmos: plot n, n log n, n^2 and 2^n on one graph to see growth; chart your `console.time` results; Python Tutor step counts for nested loops. |
| D4 | **Complexity II:** space complexity and auxiliary space, input size and constraints → required complexity table, **amortized analysis** (dynamic-array doubling), recurrences and the recursion-tree method, the **Master theorem**, analysing Fibonacci, binary search and merge sort | Solve 6 recurrences; measure amortized `push` cost; build a "constraints → algorithm" cheat sheet | Desmos curves for recurrences; draw the merge-sort recursion tree level by level; VisuAlgo Recursion Tree view; chart the amortized cost of `push`. |
| D5 | **Recursion I:** call stack and frames, base case and recursive case, recursion trees, stack overflow, recursion vs iteration, types (linear, tree, tail, mutual, nested), converting recursion to iteration; factorial, sum of digits, power, Fibonacci, reverse a string/array, palindrome check, recursive GCD, **Tower of Hanoi** | Draw call stacks for 3 functions; Hanoi for n = 4; weekly revision quiz | Python Tutor (JS): watch the call stack grow and unwind for factorial and Hanoi; VisuAlgo Recursion Tree; DevTools Call Stack pane. |
| D6 | **Recursion II:** recursion on arrays and strings, the pick/not-pick pattern, passing state through parameters vs return values, generating subsequences, generate parentheses, count paths in a grid (naive vs memoized), time and space analysis of recursive code | All subsequences; generate parentheses; grid paths with and without memoization | Python Tutor and VisuAlgo Recursion Tree: see the pick/not-pick decision tree and the repeated subproblems in grid paths before and after memoization. |
| D7 | **Math for DSA I:** GCD and LCM (Euclid), primes (trial division to √n), **Sieve of Eratosthenes**, prime factorisation, divisors, perfect squares, modular arithmetic (add, subtract, multiply, modular inverse overview), **fast exponentiation**, integer overflow and `BigInt`, number bases and conversions | Count primes below n; `pow(x, n)` and modular power; convert between bases | Animate the Sieve on a 1-50 grid by hand, then colour cells with `console.table` or a small canvas; Desmos for modular-power growth; base conversion drawn digit by digit. |
| D8 | **Math for DSA II and bit manipulation:** permutations, combinations, nCr, Pascal's triangle, series sums, floor/ceil; bitwise AND, OR, XOR, NOT and shifts, two's complement, check/set/clear/toggle a bit, count set bits (Brian Kernighan), power of two, XOR tricks, **bitmasks** and generating subsets | Single number I/II/III, missing number, count bits, subsets with a bitmask, swap without a temp variable | DevTools Console `toString(2)` to watch bits move; draw every shift, XOR and mask on a bit grid; Pascal's triangle via `console.table`. |

## Module 0.2 – Arrays and Strings (D9–D15)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D9 | **Arrays:** memory layout, static vs dynamic arrays, resizing and amortized append, insert/delete/search costs, traversal, reverse and rotate (three methods), copy vs reference, 2D arrays and row-major storage | Build a dynamic array class; rotate an array three ways; second largest; check if sorted | USFCA Data Structure Visualizations (array insert and delete shifting); Python Tutor for array references vs copies; DevTools Memory Inspector on a typed array. |
| D10 | **Array techniques I:** frequency/counting arrays, **prefix sums** and suffix sums, range-sum queries, **difference arrays** (range updates), **Kadane's algorithm** (maximum subarray and its indices), maximum product subarray, product of array except self | Range-sum queries; range increment updates; max subarray; product except self | Python Tutor: trace prefix-sum build and difference-array updates; spreadsheet mirror with running totals; Algorithm Visualizer trace for Kadane. |
| D11 | **Array techniques II (in-place):** Dutch national flag (sort colors), move zeros, remove duplicates, merge sorted arrays, **Boyer-Moore majority vote**, next permutation, find the duplicate and missing numbers, **cyclic sort** | Sort colors; majority element; next permutation; find all duplicates in O(n) time and O(1) space | Python Tutor: watch indices i, j and k swap values for Dutch flag and move zeros; Algorithm Visualizer for in-place partitioning. |
| D12 | **Two pointers:** opposite-end pointers (two sum II, container with most water, 3Sum, 4Sum, trapping rain water), same-direction pointers (remove duplicates, partition), fast and slow pointers, when two pointers is valid | Two sum II, 3Sum, container with most water, trapping rain water | Algorithm Visualizer or a hand-built console trace that prints the left and right pointers each step; graph-paper drawing for trapping rain water. |
| D13 | **Sliding window:** fixed windows (max sum of size k), variable windows (longest substring without repeats, minimum window substring, longest subarray with sum ≤ k, fruit into baskets, permutation in a string), choosing between fixed and variable, why negatives break the pattern | Longest substring without repeats, minimum window substring, permutation in string | Draw the window as a bracket sliding over the array (paper or spreadsheet); Python Tutor to watch the count map change as the window moves. |
| D14 | **Matrix problems:** traversal patterns (spiral, diagonal, zigzag), transpose, rotate 90°, set matrix zeroes, search a 2D matrix, game of life, Pascal's triangle, **2D prefix sums** | Spiral matrix, rotate image, set matrix zeroes, range sum query 2D | `console.table` of the matrix after each step; paper arrows for spiral and rotation; Algorithm Visualizer 2D array tracer. |
| D15 | **Strings:** representation, immutability, the string-builder pattern, ASCII and Unicode (UTF-16 surrogate pairs), character frequency arrays, reverse words, palindromes, valid anagram, isomorphic strings, string compression, longest common prefix, adding binary strings and big numbers, Roman numerals, `atoi` | Valid anagram, longest common prefix, string compression, add strings, string to integer | Python Tutor for character arrays and string immutability; DevTools Console to inspect char codes and UTF-16 surrogate pairs; frequency bar chart via `console.table`. |

## Module 0.3 – Searching and Sorting (D16–D22)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D16 | **Searching I:** linear search, **binary search** (iterative and recursive, overflow-safe midpoint), lower and upper bound, first and last occurrence, count occurrences, floor and ceil, search insert position, integer square root; jump, interpolation, exponential and ternary search overview | Binary search and its 6 variations; search in an infinite sorted array; `sqrt(x)` | Algorithm Visualizer (Binary Search): watch the range halve; Python Tutor to trace lo, mid and hi; plot comparisons against n. |
| D17 | **Searching II:** rotated sorted array (with and without duplicates), find the minimum in a rotated array, peak element, search a 2D matrix (I and II), **median of two sorted arrays** | Search in rotated array, find peak, search a 2D matrix II, median of two sorted arrays | Draw the rotated array as two sorted halves with the pivot marked; Python Tutor trace of each mid decision; paper grid for the staircase 2D search. |
| D18 | **Binary search on the answer:** recognising a monotonic yes/no predicate; Koko eating bananas, capacity to ship packages, split array largest sum, painter's partition, allocate books, aggressive cows, minimum days to make bouquets, kth smallest in a sorted matrix | Solve 6 problems using one binary-search-on-answer template | Plot the monotonic yes/no predicate on a number line (paper or Desmos step function); log (candidate, feasible) pairs with `console.table`. |
| D19 | **Elementary sorts:** bubble sort (with early exit), selection sort, insertion sort, shell sort; properties: stability, in-place, adaptive, online; when insertion sort wins | Implement all four; count comparisons and swaps on random, sorted, reversed and nearly sorted input | VisuAlgo Sorting for bubble, selection and insertion. **REQUIRED BUILD V1 starts (Sorting and Searching Visualizer, Appendix K):** bars on a canvas, step recorder, play/pause/step, comparison and swap counters; add bubble, selection and insertion. |
| D20 | **Merge sort:** divide and conquer, the merge procedure, top-down and bottom-up versions, time and space, **count inversions**, sorting an array of objects, external sorting overview | Merge sort; count inversions; merge k sorted arrays (basic) | VisuAlgo Sorting (merge sort) and its recursion tree. **V1:** add merge sort with an auxiliary-array lane and split/merge highlighting. |
| D21 | **Quick sort:** partition schemes (Lomuto and Hoare), pivot strategies, randomised pivot, worst case, **quickselect** (kth largest), 3-way partition, introsort and TimSort overview | Quick sort; kth largest with quickselect; sort colors with 3-way partition | VisuAlgo Sorting (quick sort and random quick sort) to compare pivot choices. **V1:** add quick sort with a pivot marker and partition boundaries, plus a quickselect mode. |
| D22 | **Non-comparison sorts and practical sorting:** counting sort, radix sort, bucket sort, the Ω(n log n) lower bound for comparison sorts, stable and multi-key sorting, built-in `sort` and comparator pitfalls (JavaScript's default string sort, Java `Comparator`, C# `IComparer`), custom-sort problems (merge intervals, insert interval, largest number, sort by frequency, k closest points), a comparison table of all sorts | Counting and radix sort; merge intervals; largest number; sort by frequency | VisuAlgo counting sort and radix sort. **V1 due today:** add counting and radix sort, binary search as a second view (D16-D18), a race mode that runs two algorithms on the same data, and a comparison table; present it. |

## Module 0.4 – Hashing (D23–D25)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D23 | **Hashing fundamentals:** hash functions (division, multiplication, polynomial string hashing), collisions, **separate chaining**, **open addressing** (linear and quadratic probing, double hashing), load factor and rehashing, deletion with tombstones, how `Map`/`Set` in JavaScript, `HashMap` in Java and `Dictionary` in C# work internally | Implement a hash map with chaining and another with open addressing; measure collisions | VisuAlgo Hash Table and USFCA open/closed hashing: insert keys and watch collisions, probing and rehashing; compare with your own collision counter. |
| D24 | **Hashing problems I:** frequency counting, two sum, 3Sum with hashing, group anagrams, first unique character, isomorphic strings, word pattern, contains duplicate I/II/III, ransom note, intersection of two arrays | Two sum, group anagrams, first unique character, contains duplicate II | Python Tutor: watch the map fill (counts, last seen) while scanning; `console.table` of the map after each step for two-sum and anagram grouping. |
| D25 | **Hashing problems II:** prefix sum + hash map (subarray sum equals K, longest subarray with sum K, contiguous array, subarrays divisible by K), longest consecutive sequence, top K frequent elements, 4Sum II, **Rabin-Karp rolling hash**, consistent hashing and Bloom filter overview | Subarray sum equals K, longest consecutive sequence, top K frequent, rolling-hash search | Spreadsheet or `console.table` with a running prefix-sum column beside the map of seen sums; draw the rolling-hash window moving across text. |

## Module 0.5 – Linked Lists, Stacks and Queues (D26–D33)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D26 | **Singly linked list:** node, head and tail, traversal, insert at head/tail/position, delete, search, length, the dummy-node technique, arrays vs linked lists, memory and cache trade-offs | Implement a singly linked list class with all operations | VisuAlgo Linked List and USFCA Linked Lists: insert and delete at head, tail and middle; Python Tutor to see nodes and `next` pointers as arrows. |
| D27 | **Linked list problems I:** reverse (iterative and recursive), reverse in k-groups, reverse between positions, find the middle (slow/fast), remove the nth node from the end, delete a node given only a pointer, merge two sorted lists, remove duplicates | Reverse list, reverse in k-groups, merge two sorted lists, remove nth from end | Python Tutor: step iterative reversal to see prev, curr and next arrows flip; VisuAlgo Linked List; draw before/after pointer diagrams. |
| D28 | **Linked list problems II:** **cycle detection (Floyd)**, find the cycle start and length, intersection of two lists, palindrome list, reorder list, add two numbers, odd-even list, partition list, **sort list (merge sort)**, copy list with random pointer, flatten a multilevel list | Linked list cycle I/II, intersection, palindrome list, sort list, copy list with random pointer | Python Tutor: slow and fast pointers meeting inside a cycle (draw tortoise and hare on a circle); VisuAlgo Linked List for merge steps. |
| D29 | **Doubly and circular linked lists:** operations, sentinel nodes, the Josephus problem, browser history, building blocks of an LRU cache, **skip list** and XOR linked list overview | Doubly linked list class; browser back/forward history; Josephus | VisuAlgo Linked List (doubly) and USFCA Skip List; draw prev/next rewiring; trace the LRU building blocks in Python Tutor. |
| D30 | **Stacks:** ADT, array and linked implementations, push/pop/peek, applications (call stack, undo), balanced brackets, min stack, stack using queues, remove adjacent duplicates, decode string, evaluate postfix | Valid parentheses, min stack, decode string, remove adjacent duplicates | VisuAlgo Stack and USFCA Stack push/pop animation; Python Tutor to watch the stack array grow; DevTools Call Stack pane as a real-world stack. |
| D31 | **Expression handling:** infix, prefix and postfix, conversion with the shunting-yard algorithm, evaluation, basic calculator I and II, precedence and associativity, **simulating recursion with an explicit stack** | Infix → postfix converter; basic calculator; iterative factorial and Hanoi with a stack | Python Tutor: trace the operator stack and output queue in shunting-yard; VisuAlgo Stack; table of tokens against stack states. |
| D32 | **Monotonic stack:** next greater and next smaller element (including circular), daily temperatures, stock span, **largest rectangle in a histogram**, maximal rectangle, trapping rain water (stack approach), sum of subarray minimums, remove K digits | Next greater element I/II, daily temperatures, largest rectangle in histogram | Console trace printing the stack after each element; draw next-greater arrows on a bar chart; histogram rectangles on graph paper. |
| D33 | **Queues and deques:** ADT, array, circular and linked implementations, deque, **queue using stacks**, circular tour, **sliding window maximum** (monotonic deque), first non-repeating character in a stream, generating binary numbers, circular buffer | Implement a circular queue and a deque; queue using two stacks; sliding window maximum | VisuAlgo Queue/Deque and USFCA Queue (circular array pointers); animate the monotonic deque for sliding window maximum on paper. |

## Module 0.6 – Trees, BSTs, Heaps and Tries (D34–D43)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D34 | **Trees basics:** terminology (root, leaf, depth, height, level, subtree, degree), types (binary, full, complete, perfect, balanced, skewed, n-ary), node-pointer and array representations (index maths), **DFS traversals** (pre-order, in-order, post-order, recursive), **level-order BFS** | Build a binary tree; implement the four traversals | VisuAlgo Binary Search Tree traversal views and USFCA Binary Search Tree: watch pre/in/post-order visits light up; Python Tutor for the recursion stack. |
| D35 | **Traversals II:** iterative pre/in/post-order with a stack, **Morris traversal**, level-order variants (zigzag, bottom-up, right-side view, level averages), boundary traversal, vertical order, top and bottom view, diagonal traversal | Iterative in-order, zigzag traversal, right-side view, vertical order traversal | VisuAlgo BST traversals; Python Tutor for the iterative stack versions; draw level-order queue contents row by row; thread-pointer sketch for Morris traversal. |
| D36 | **Binary tree problems I:** height and depth, size, count leaves, **diameter**, balanced check, same/symmetric/invert tree, subtree of another tree, path sum I/II/III, root-to-leaf paths, sum of left leaves | Maximum depth, diameter, balanced tree, symmetric tree, path sum III | Python Tutor recursion tree for height and diameter (values returned bottom-up); write each call's return value on the tree. |
| D37 | **Binary tree problems II:** **lowest common ancestor**, maximum path sum, construct a tree from pre+in-order and in+post-order, serialize and deserialize, flatten to a linked list, populate next pointers, nodes at distance K | LCA, construct tree from traversals, serialize/deserialize, binary tree maximum path sum | Draw LCA paths and the construct-from-traversals recursion on paper; Python Tutor to trace index ranges; show the serialized string beside the tree. |
| D38 | **BST I:** the BST property, search, insert, **delete (three cases)**, min and max, in-order successor and predecessor, validate a BST, kth smallest element | Implement a BST with delete; validate BST; kth smallest | VisuAlgo BST and USFCA Binary Search Tree: insert, search and the three delete cases; Python Tutor to watch pointer rewiring. |
| D39 | **BST II:** LCA in a BST, sorted array/list to a balanced BST, BST iterator, two sum in a BST, range sum, trim a BST, recover a BST, floor and ceil, BST from pre-order, why degenerate trees are slow | BST iterator, two sum IV, convert sorted array to BST, recover BST | VisuAlgo BST and AVL; draw the in-order iterator's stack; Python Tutor for trimming and recovering swapped nodes. |
| D40 | **Balanced trees:** rotations, **AVL trees** (balance factor, insert and delete), red-black tree properties, 2-3 trees and B-tree preview, splay tree and treap overview, how `TreeMap` (Java) and `SortedDictionary` (C#) use balanced trees | Implement AVL insert with rotations; visualise red-black inserts | VisuAlgo AVL Tree and USFCA AVL, Red-Black and Splay trees: step each rotation and watch balance factors update; USFCA B-Tree for the preview. |
| D41 | **Heaps I:** complete binary tree in an array, min-heap and max-heap, insert (sift up), extract (sift down), **build-heap in O(n)**, **heap sort**, the priority queue ADT, built-in support in Java, C# and the lack of one in JavaScript | Implement MinHeap and MaxHeap classes; heap sort; kth largest element | VisuAlgo Binary Heap and USFCA Heap: watch sift-up and sift-down with the array and tree views side by side; heap sort in VisuAlgo Sorting. |
| D42 | **Heaps II:** top K elements, K closest points, merge K sorted lists, **median of a data stream (two heaps)**, task scheduler, reorganize string, connect ropes, sliding window median overview, IPO | Top K frequent, merge K sorted lists, find median from data stream, task scheduler | VisuAlgo Binary Heap for top-K behaviour; Python Tutor for the two-heap median balance; `console.table` of heap contents per insert. |
| D43 | **Tries:** insert, search, prefix search, delete, autocomplete, longest common prefix, word search II, replace words, **XOR trie** (maximum XOR pair), compressed (radix) trie overview, suffix array and suffix tree overview | Build a trie with autocomplete; word search II; maximum XOR of two numbers | USFCA Trie: insert, search and delete prefix paths; draw the trie for a word list; print the trie as nested objects in the DevTools Console. |

## Module 0.7 – Advanced Data Structures (D44–D46)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D44 | **Segment tree:** build, point update, range query (sum, min, max), complexity, **lazy propagation** overview, applications | Implement a segment tree for range sum and range minimum; range-sum query mutable | VisuAlgo Segment Tree: build, query and update views (including lazy update); draw which nodes a range query visits. |
| D45 | **Fenwick tree (BIT)** for prefix sums and point updates, **sparse table** for range minimum queries, sqrt decomposition overview, interval tree overview, **B-tree and B+ tree** in depth and how database indexes (Module 2.1 SQL Server indexes and MongoDB indexes) rely on them | Implement a Fenwick tree; count of smaller numbers after self; sparse-table RMQ | VisuAlgo Fenwick Tree; USFCA B-Tree and B+ Tree to see node splits on insert; sparse table drawn as a 2D table in a spreadsheet. |
| D46 | **Disjoint Set Union (Union-Find):** make set, find with **path compression**, union by rank or size, complexity (inverse Ackermann), number of provinces, redundant connection, accounts merge, connected components in a grid | Implement DSU; number of provinces; accounts merge; redundant connection | VisuAlgo Union-Find Disjoint Sets: union by rank and path compression flattening the tree; Python Tutor for the parent array changing. |

## Module 0.8 – Graphs (D47–D54)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D47 | **Graph basics:** vertex, edge, degree, path, cycle, connected, DAG; directed, undirected, weighted and multigraphs; adjacency matrix vs adjacency list vs edge list; building a graph from input and from a grid; modelling real problems as graphs | Build graphs from edge lists and grids; compute degrees; convert between representations | VisuAlgo Graph Data Structures: draw a graph and watch the adjacency matrix, list and edge list update; Python Tutor for adjacency lists; grid-as-graph overlay. |
| D48 | **BFS:** the algorithm, shortest path in an unweighted graph, level tracking, **multi-source BFS**, grid BFS, rotting oranges, 01 matrix, word ladder, open the lock | BFS template; rotting oranges, word ladder, shortest path in a binary matrix | VisuAlgo Graph Traversal (BFS with the queue shown). **REQUIRED BUILD V2 starts (Graph and Pathfinding Visualizer, Appendix K):** grid editor with walls, start and goal, reusing the V1 recorder and player; implement BFS with frontier colouring. |
| D49 | **DFS:** recursive and iterative, discovery and finish times, edge types, connected components, number of islands, flood fill, clone graph, surrounded regions, Pacific Atlantic water flow, all paths from source to target | DFS template; number of islands, clone graph, Pacific Atlantic water flow | VisuAlgo DFS with stack and discovery/finish times. **V2:** add DFS and a connected-components colouring mode. |
| D50 | **Cycle detection and bipartite graphs:** cycle in an undirected graph (DFS, BFS, DSU), cycle in a directed graph (colours and recursion stack), bipartite check, is this graph a tree, possible bipartition | Detect cycles three ways; is graph bipartite; graph valid tree | VisuAlgo Graph Traversal (cycle and bipartite examples); draw the recursion stack and the two-colouring on paper. |
| D51 | **Topological sort:** DFS-based and **Kahn's algorithm**, course schedule I and II, alien dictionary, task ordering, longest path in a DAG; **strongly connected components** (Kosaraju and Tarjan) | Course schedule I/II, alien dictionary, SCC with Kosaraju | VisuAlgo Topological Sort (Kahn and DFS) and strongly connected components views; draw in-degree tables updating each step. |
| D52 | **Shortest paths I:** 0-1 BFS, **Dijkstra** (with a heap, intuition and why negative edges break it), network delay time, path with minimum effort, cheapest flights within K stops, path reconstruction; **Bellman-Ford** (negative weights and negative cycles) | Dijkstra with a heap; network delay time; cheapest flights within K stops | VisuAlgo Single-Source Shortest Paths (BFS, Dijkstra, Bellman-Ford) with relaxations. **V2:** add Dijkstra with weighted cells, a priority-queue panel and distance labels. |
| D53 | **Shortest paths II and spanning trees:** **Floyd-Warshall**, A* overview, minimum spanning tree concept, **Kruskal** (with DSU), **Prim** (with a heap), minimum cost to connect all points | Floyd-Warshall; Kruskal and Prim on the same graph; connect all points | VisuAlgo Minimum Spanning Tree (Kruskal, Prim) and All-Pairs Shortest Paths (Floyd-Warshall). **V2:** add A* with a Manhattan heuristic and compare explored cells against Dijkstra. |
| D54 | **Advanced graphs:** **bridges and articulation points** (Tarjan low-link), Eulerian path and circuit (Hierholzer), bipartite matching and **max-flow** (Ford-Fulkerson, Edmonds-Karp) overview, graph colouring, Hamiltonian path and TSP overview, 2-SAT overview, graph problem pattern recognition | Critical connections in a network; reconstruct itinerary (Eulerian path); graph pattern worksheet | VisuAlgo Graph Traversal (bridges and articulation points) and Network Flow. **V2 due today:** speed slider, maze generator, side-by-side algorithm comparison (visited count, path length) and a README; present it. |

## Module 0.9 – Algorithm Design Paradigms (D55–D65)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D55 | **Divide and conquer:** the pattern, recurrences and the Master theorem applied, recap of merge sort, quick sort and binary search, maximum subarray (divide and conquer), closest pair of points overview, Karatsuba and Strassen overview, count inversions, fast power; when divide and conquer beats brute force | Maximum subarray by divide and conquer; `pow(x, n)`; closest pair (brute force vs D&C) | Draw the divide-and-conquer recursion tree with sizes per level; VisuAlgo merge sort recursion; Algorithm Visualizer divide-and-conquer traces. |
| D56 | **Greedy I:** the greedy-choice property and **exchange argument**, activity selection, interval scheduling, non-overlapping intervals, fractional knapsack, assign cookies, jump game I and II, gas station, candy, lemonade change | Activity selection, non-overlapping intervals, jump game II, gas station, candy | Draw intervals on a timeline and animate the greedy pick (paper or a spreadsheet Gantt); Python Tutor for the sorted-by-end loop. |
| D57 | **Greedy II:** **Huffman coding** (with a heap), job sequencing with deadlines, minimum platforms, meeting rooms II, minimum arrows to burst balloons, partition labels, task scheduler, when greedy fails (coin-change counterexample), greedy vs DP | Huffman coding; meeting rooms II; partition labels; find a counterexample where greedy fails | Draw the Huffman tree being built from a heap (table of merges); Gantt timeline for meeting rooms; counterexample table for greedy vs optimal coin change. |
| D58 | **Backtracking I:** the decision tree and state space, the choose-explore-unchoose template, subsets (with and without duplicates), permutations (with duplicates), combination sum I/II/III, letter combinations of a phone number, generate parentheses, palindrome partitioning | Subsets II, permutations II, combination sum II, palindrome partitioning | Python Tutor and VisuAlgo Recursion Tree: see the choose-explore-unchoose decision tree; Algorithm Visualizer (Backtracking) for subsets and permutations. |
| D59 | **Backtracking II:** **N-Queens**, **Sudoku solver**, word search, rat in a maze, knight's tour overview, graph colouring, restore IP addresses, pruning and ordering heuristics, branch and bound overview | N-Queens, Sudoku solver, word search, rat in a maze | Algorithm Visualizer (N-Queens, Sudoku backtracking): watch the board fill and un-fill; print the board on every backtrack. |
| D60 | **Dynamic programming I:** when DP applies (overlapping subproblems and optimal substructure), recursion → memoization → tabulation → space optimisation, defining states and transitions, 1D DP: Fibonacci, climbing stairs, min-cost climbing stairs, house robber I/II, decode ways, jump game DP | Solve 6 problems with all four stages; write the state and transition for each | VisuAlgo Recursion Tree and DP view: overlapping subproblems highlighted, memoized vs naive call counts; `console.table` of the DP array filling. |
| D61 | **Dynamic programming II – knapsack family:** 0/1 knapsack, subset sum, partition equal subset sum, target sum, count subsets with a given sum, unbounded knapsack, **coin change** (minimum coins and number of ways), rod cutting | 0/1 knapsack, partition equal subset sum, coin change I/II, target sum | Spreadsheet or `console.table` of the knapsack table: highlight each cell and the two cells it came from; Algorithm Visualizer (Knapsack). |
| D62 | **Dynamic programming III – grids and sequences:** unique paths I/II, minimum path sum, triangle, maximal square, dungeon game, cherry pickup overview, **longest increasing subsequence** (O(n²) and O(n log n) with patience sorting), Russian doll envelopes, number of LIS, longest bitonic subsequence | Unique paths II, minimum path sum, maximal square, LIS both ways | `console.table` of the grid DP with arrows to each predecessor cell; patience-sorting piles drawn for LIS on paper. |
| D63 | **Dynamic programming IV – strings:** **longest common subsequence**, longest common substring, longest palindromic subsequence and substring, **edit distance**, shortest common supersequence, distinct subsequences, interleaving string, wildcard and regular-expression matching, minimum insertions to make a palindrome | LCS, edit distance, distinct subsequences, regular expression matching | Colour the LCS and edit-distance tables and trace the path back (spreadsheet or console); Algorithm Visualizer for LCS. |
| D64 | **Dynamic programming V – state machines and intervals:** stock buy/sell I–IV, cooldown and fee (state-machine DP), **interval DP** (matrix chain multiplication, burst balloons, palindrome partitioning II, merge stones), word break, partition DP | Best time to buy and sell stock I–IV, burst balloons, matrix chain multiplication, word break | Mermaid state-machine diagrams (hold, sold, cooldown); interval-DP tables filled by increasing length in a spreadsheet. |
| D65 | **Dynamic programming VI – advanced:** DP on trees (house robber III, tree diameter), **bitmask DP** (travelling salesman, assign tasks), digit DP overview, DP on graphs, probability and expected-value DP overview, optimisation tricks (space optimisation, monotonic queue, convex hull trick overview), a 10-step recipe to find the DP state | House robber III, TSP with bitmask DP, count numbers with unique digits | Mermaid or paper tree with DP values at each node; bitmask state table for TSP on 8 cities; print masks in binary. |

## Module 0.10 – Specialised Topics, Design and Interview Readiness (D66–D72)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| D66 | **String algorithms:** naive matching, **KMP** (prefix function), **Z-algorithm**, Rabin-Karp recap, **Manacher's algorithm**, longest palindromic substring, repeated string match, shortest palindrome, suffix array and LCP overview | Implement KMP and the Z-algorithm; longest palindromic substring; shortest palindrome | Animate the KMP prefix function and the Z-array under the text on paper; Python Tutor to step the pointer fallbacks; compare naive vs KMP comparison counts. |
| D67 | **Randomised algorithms and complexity theory:** reservoir sampling, Fisher-Yates shuffle, randomised quickselect, Monte Carlo vs Las Vegas, **P, NP, NP-complete and NP-hard**, reductions overview, approximation algorithms (vertex cover), amortized and online algorithms | Shuffle an array correctly; random pick with weight; reservoir sampling on a stream | Plot Fisher-Yates swaps as a permutation diagram; estimate pi with Monte Carlo and plot convergence in a spreadsheet; Venn diagram of P, NP and NP-complete. |
| D68 | **Designing data structures:** **LRU cache**, **LFU cache**, min/max stack, time-based key-value store, all-O(1) data structure, hash set and hash map design, circular queue and deque design, iterator design (flatten nested list, BST iterator), snake game, Twitter feed (heap), **rate limiter** (token bucket and sliding window) and a thread-safety note | Implement an LRU cache, an LFU cache, a time-based key-value store and a token-bucket rate limiter | Draw the LRU hash map plus doubly linked list and trace get/put in Python Tutor; token-bucket refill timeline drawn as a graph. |
| D69 | **Probabilistic and specialised structures, and DSA in real systems:** **Bloom filter**, count-min sketch, HyperLogLog overview, skip list (Redis sorted sets), consistent hashing, geohash, quadtree and R-tree overview, inverted index and search; where each structure lives in real systems: B+ trees in database indexes, hash tables in caches, heaps in schedulers and timers, queues in message brokers, Dijkstra in routing, DAGs in Git and build tools, tries in autocomplete, stacks in compilers and undo, LRU in operating systems and Redis | Build a Bloom filter; a small inverted index with ranked search; write a one-page map from each data structure to a real system | Bloom filter bit-array diagram with hash positions lit up; RedisInsight for a sorted set (skip list); draw one real system and map each data structure onto it. |
| D70 | **Language collections and choosing the right structure:** map every structure to JavaScript, Java Collections and .NET collections (see Appendix I), complexities and internals (resize, treeification in Java `HashMap`), thread-safe and immutable collections, when each is the wrong choice, a Big-O cheat sheet; weekly revision quiz | Re-implement 5 earlier problems in Java or C# using the right built-in collection; read the source of one collection | IntelliJ or VS Code debugger stepping into HashMap and Dictionary internals (bucket arrays); Python Tutor for JS Map; read the collection source side by side. |
| D71 | **Interview strategy and pattern cheat sheet:** pattern recognition (constraints → complexity → technique), approaching unseen problems (examples, brute force, find the bottleneck, optimise), thinking aloud, testing edge cases, communicating complexity, handling hints, common mistakes, a 90-day practice plan | Classify 30 mixed problems by pattern without solving them; solve 6 from the list | Mermaid or paper decision flowchart from constraints to complexity to technique; replay solved problems in Python Tutor to practise explaining aloud. |
| D72 | **Mock interviews and wrap-up:** two timed 45-minute mock interviews (easy + medium, medium + hard), feedback review, mistake-log review + **DSA assessment** | Timed set of 4 problems plus a live mock interview | Excalidraw whiteboard while narrating each dry run; replay mistakes from the log in Python Tutor. |

**Suggested practice plan after D72:** 2 problems a day for 90 days, rotating through arrays and strings, hashing, linked lists, stacks and queues, trees, graphs and DP. Re-attempt any problem you could not solve after 3 days, and redo the weekly quiz topics every 2 weeks.

---

# PHASE 1 – COMMON FOUNDATION (All Tracks, Days 1–42)

## Module 1.1 – Orientation (Days 1–2)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 1 | How the web works (client/server, HTTP, DNS, browser); roles in full stack; setup: VS Code, Node.js, browser DevTools; SDLC and Agile/Scrum basics (sprints, backlog, stand-ups), Jira-style boards, how code review works | Install tools; inspect a website's network calls in DevTools | Chrome DevTools Network panel: waterfall for one page load (DNS, connect, TLS, TTFB); `nslookup` or `dig` output; draw the request/response sequence diagram in Mermaid. |
| 2 | Git and GitHub: init, add, commit, branch, merge, pull request, `.gitignore`; merge conflicts and how to resolve them, `stash`, `reset` vs `revert`, `cherry-pick`, tags and releases, `rebase` basics, GitHub Issues and Projects, pull-request reviews | Create a repo, push code, raise a PR; resolve a deliberate merge conflict | Learn Git Branching (interactive commit graph); `git log --graph --oneline --all`; VS Code Git Graph; GitHub network graph; VS Code merge editor for conflicts. |

## Module 1.2 – HTML (Days 3–7)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 3 | HTML document structure, headings, paragraphs, links, images, lists; `<!DOCTYPE>`, character encoding (UTF-8), block vs inline elements, `div` and `span`, comments, validating markup with the W3C validator | Personal bio page | DevTools Elements: live DOM tree vs View Source; W3C Markup Validator. |
| 4 | Tables, forms, input types, labels, built-in validation attributes; `fieldset`/`legend`, `select`, `textarea`, `datalist`, `progress`, `meter`, form `action` and `method` | Registration form | DevTools Elements for form controls and Network, Payload tab after submit; Lighthouse accessibility audit for labels. |
| 5 | Semantic HTML (`header`, `nav`, `main`, `section`, `article`, `footer`), accessibility basics, audio/video, iframe; ARIA roles and labels, `tabindex` and keyboard navigation, WCAG basics (contrast, alt text, focus), `details`/`summary`, `dialog`, `template`, `picture` with `srcset`, SVG and `canvas` basics | Rewrite bio page semantically | DevTools Accessibility tree pane and Lighthouse or axe; keyboard-only Tab-order walkthrough with the focus ring; WAVE overlay. |
| 6 | Meta tags, SEO basics, favicon, entities, `data-*` attributes; script loading (`defer`, `async`), `link rel` (stylesheet, preload), HTML5 API overview (Geolocation, Drag and Drop, Fullscreen, Notifications) | Blog post layout | DevTools Network to watch `defer` and `async` script timing; Lighthouse SEO audit; Elements to inspect the effect of `meta` and `link` tags. |
| 7 | **Mini project:** Multi-page static site (Home, About, Contact) + review | Static site on GitHub Pages | DevTools Device Toolbar and a Lighthouse report for the finished site; GitHub Pages deployment run view. |

## Module 1.3 – CSS + Bootstrap (Days 8–12)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 8 | CSS fundamentals: selectors, specificity, cascade, inheritance, colors, units (px, rem, %, vh/vw), box model, `display`, typography and web fonts; attribute selectors, combinators (child, adjacent and general sibling), `:is()`, `:where()`, `:has()`, `box-sizing`, `overflow`, CSS reset/normalize, `float` and `clear` (legacy), `@font-face` | Style the Day-7 static site | DevTools Elements: Computed pane box-model diagram and Styles cascade (struck-through rules); Specificity Calculator; CSS Diner for selector practice. |
| 9 | `position` (relative/absolute/fixed/sticky), z-index, backgrounds, gradients, shadows, transitions, CSS variables, pseudo-classes/elements; `@keyframes` and `animation`, `transform` (translate, rotate, scale), `calc()`, `clamp()`, `min()`/`max()`, `object-fit`, `filter`, BEM naming | Profile card with hover effects; animated loader and card flip | DevTools Animations panel and Rendering, paint flashing; cubic-bezier.com easing curves; Elements, force state (:hover, :focus). |
| 10 | **Flexbox** (axes, justify/align, wrap, grow/shrink) and **CSS Grid** (template columns/rows, areas, gap, auto-fit/minmax); `order`, `align-content`, `place-items`, subgrid overview | Navbar + card row; dashboard layout | DevTools Flexbox and Grid overlays (badges in Elements); Flexbox Froggy and CSS Grid Garden games; Firefox Grid Inspector. |
| 11 | Responsive design: media queries, mobile-first, viewport meta, responsive images. **Bootstrap** setup, containers, 12-column grid, breakpoints, spacing and utility classes; container queries overview, dark mode with `prefers-color-scheme` | Make the Day-7 site responsive using the Bootstrap grid | DevTools Device Toolbar with media-query breakpoints ruler; grid overlay on the Bootstrap row and columns; test viewport sizes. |
| 12 | **Bootstrap** components and forms: buttons, forms and validation states, tables, navbar, cards, modal, carousel, accordion, toast. **Mini project:** Responsive landing page + admin dashboard; alerts, badges, tabs and pills, dropdowns, offcanvas, collapse, list groups, pagination, breadcrumbs, spinners, progress, tooltips and popovers, Bootstrap Icons, the `data-bs-*` JavaScript API, customizing with Sass variables (overview) | Landing page and dashboard UI | DevTools Elements to see the classes Bootstrap applies; Device Toolbar to watch navbar, offcanvas and carousel respond; CSS Overview panel. |

## Module 1.4 – JavaScript (Days 13–28)

Keep CSS and JavaScript in separate files from the first lab onward. Step each concept through a code-execution visualizer (Python Tutor in JavaScript mode, DevTools Sources, JS Visualizer 9000) before writing it yourself. **Required build V3** (Day 28) is a Call Stack and Event Loop Visualizer.

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 13 | Introduction, basic syntax and comments, console, declarations (`let/const/var`), literals, data types, expressions and operators, type coercion, **popup boxes** (`alert`, `confirm`, `prompt`); `typeof`, `null` vs `undefined`, `BigInt` and `Symbol`, string methods (`slice`, `split`, `replace`, `trim`, `padStart`, `includes`) | Calculator logic in console; simple prompt-driven program | Python Tutor (JavaScript mode): step declarations, types and coercion; DevTools Console for `typeof` and coercion experiments; AST Explorer to see how syntax is parsed. |
| 14 | Control flow (`if`, `switch`), loops and iteration (`for`, `while`, `do...while`, `for...of`, `for...in`), truthy/falsy, `==` vs `===` | FizzBuzz, primes | Python Tutor (JS): watch loop counters and branch decisions line by line; DevTools Sources breakpoints with Watch for FizzBuzz. |
| 15 | Functions: declarations, expressions, arrow functions, parameters, **variable scope** (global, function, block), hoisting, **strict mode** (`"use strict"`); default and rest parameters, `arguments`, pure functions, recursion | Utility function library | Python Tutor (JS): global frame, function frames and hoisted names; DevTools Scope pane (Local, Closure, Global) for block vs function scope; strict-mode error in the Console. |
| 16 | Arrays and methods (`map`, `filter`, `reduce`, `find`, `sort`), spread/rest, destructuring, **JavaScript typed arrays** (`ArrayBuffer`, `Uint8Array`, `Float64Array`); the full array toolkit (`slice`, `splice`, `flat`, `flatMap`, `some`, `every`, `includes`, `Array.from`) | Data transformation exercises; typed-array byte demo | Python Tutor (JS): arrays as objects with references and the map/filter/reduce callbacks; DevTools Memory Inspector on an `ArrayBuffer` and `Uint8Array`. |
| 17 | Objects, JSON, `this`, `Object.keys/entries`, optional chaining, nullish coalescing; **Numbers and Dates** (`Number`, `Math`, `Date`, formatting, date arithmetic) | Student records manager; age and date calculators | Python Tutor (JS): object references and `this`; JSON Crack to see JSON as a graph; Console date and number experiments. |
| 18 | **Prototypes and `this`:** the prototype chain, constructor functions and `new`, `Object.create`, `__proto__` vs `prototype`, `class` as syntactic sugar over prototypes, `this` binding rules (default, implicit, explicit, `new`, arrow), `call`/`apply`/`bind`, property descriptors (`Object.defineProperty`), `Object.freeze`/`seal`, getters and setters on objects, shallow vs deep copy (`structuredClone`), `Intl` formatting, error types and custom errors (`class MyError extends Error`) | Rebuild inheritance with prototypes and again with `class`; implement your own `bind`; deep-clone utility | DevTools Console: expand `[[Prototype]]` chains; Python Tutor (JS) for constructor functions and `new`; draw the chain as a diagram; `Object.getOwnPropertyDescriptor` output. |
| 19 | Closures, higher-order functions, callbacks, IIFE | Counter, memoize, debounce | Python Tutor (JS): closure frames keep the outer variable alive; DevTools Sources, Scope pane, Closure section while paused in the inner function. |
| 20 | DOM: selecting, creating, modifying elements, classList, attributes; browser object model (`window`, `location`, `history`); **popup windows** (`window.open`); `querySelector` vs `getElementById`, DOM traversal, `innerHTML` vs `textContent` (XSS risk), `DocumentFragment`, `dataset`, `requestAnimationFrame` | Dynamic list renderer | DevTools Elements: live DOM mutation highlight and `$0` in the Console; Rendering, paint flashing to see what repaints. |
| 21 | Events: listeners, bubbling/capturing, delegation, form handling; `preventDefault`, `stopPropagation`, keyboard, mouse and touch events, drag-and-drop events, `CustomEvent`, the Constraint Validation API (`checkValidity`) | Form with live validation | DevTools Elements, Event Listeners pane; Console `monitorEvents($0)`; log the order of bubbling and capturing handlers. |
| 22 | **Mini project:** To-do app (DOM + events + localStorage) | To-do app | DevTools Application, Local Storage view; Elements while the app updates; Sources breakpoints inside event handlers. |
| 23 | ES6+: `let/const` and block scope, arrow function variations, default parameters, template literals, modules, classes, inheritance, getters/setters, `Map`/`Set`, other ES6 features (symbols, iterators); generators (`function*`), the iterator protocol, `WeakMap` and `WeakSet`, tagged templates | Refactor to modules and classes | Python Tutor (JS): classes and `this`; `madge --image` for the ES module dependency graph; step generators one `next()` at a time in the Console. |
| 24 | Asynchronous JS: callbacks, Promises, `async/await`, **event loop**; **memory management** (garbage collection, memory leaks, references and closures, heap snapshots in DevTools) | Promise and async exercises; find and fix a leak | JS Visualizer 9000 and Loupe: watch the call stack, microtask queue, task queue and Web APIs move; DevTools Sources async call stacks; Memory panel heap snapshots and Performance flame chart for leaks. |
| 25 | Fetch API, REST basics, HTTP methods and status codes, error handling; request headers, `FormData`, `URL` and `URLSearchParams`, what CORS is and why it exists | Consume a public API | DevTools Network waterfall and Preview for each fetch; Console CORS error and Network, Headers view. |
| 26 | **Advanced async and browser APIs:** Promise combinators (`all`, `allSettled`, `race`, `any`), `AbortController` and fetch timeouts, async iteration (`for await...of`), microtasks vs macrotasks (`queueMicrotask`), Web Workers, `IntersectionObserver`, `MutationObserver`, `ResizeObserver`, WebSocket basics, Server-Sent Events overview, `IndexedDB` overview, Service Workers and PWA overview, the History API (`pushState`), Clipboard and Geolocation APIs | Infinite scroll with `IntersectionObserver`; fetch with timeout, cancel and retry; offload a heavy loop to a Web Worker | DevTools Network, WS tab for WebSocket and SSE frames; Application, IndexedDB and Service Workers; Performance panel showing a Web Worker thread; JS Visualizer 9000 for microtasks vs macrotasks. |
| 27 | Web storage (localStorage, sessionStorage, cookies), `try/catch`, **debugging** with DevTools (breakpoints, watch, call stack) | Persist app state | DevTools Application panel (storage, cookies with flags); Sources debugger (breakpoints, Watch, Call Stack); `console.trace`. |
| 28 | **Mini project:** Movie/Weather search app; ESLint + Prettier | API-driven app | Lighthouse and DevTools Network for the finished app. **REQUIRED BUILD V3 (Call Stack and Event Loop Visualizer, Appendix K):** animate the call stack, Web APIs, microtask queue, task queue and console for preset snippets; compare with JS Visualizer 9000; present it. |

## Module 1.5 – Regular Expressions (Days 29–31)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 29 | Regex basics: literals, character classes, anchors, quantifiers, escaping | Pattern drills on regex101 | regex101 (explanation pane and match information) and RegExr; Regexper railroad diagram of each pattern. |
| 30 | Groups, alternation, backreferences, lookahead/lookbehind, flags, greedy vs lazy; named capture groups, the `u`, `s` and `y` flags, `lastIndex` pitfalls with the `g` flag | Extract data from log text | regex101 Regex Debugger: step through backtracking and read step counts; Regexper for groups and lookarounds; compare greedy vs lazy step counts. |
| 31 | Regex in JS (`test`, `match`, `matchAll`, `replace`, `split`); real validations (email, phone, password, PAN, PIN code); ReDoS awareness; differences in Java, .NET, SQL and MongoDB | Validation library | regex101 step counter to show ReDoS blow-up (for example `(a+)+$`); Regexper for the validators; DevTools Performance for a slow match. |

## Module 1.6 – TypeScript (Days 32–40)

Expanded from 6 to 8 days to cover the full TypeScript syllabus: basics, types, compiler, classes, namespaces and modules, generics and decorators.

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 32 | What is TypeScript? Why TypeScript and how to use it; installing and using `tsc`; setting up the course workspace; type basics: numbers, strings and booleans; assigning types explicitly vs inference; arrays and types; **understanding the created JavaScript code** | Set up a TS project; compile and read the generated JS | TypeScript Playground: TS on the left, emitted JS and `.d.ts` on the right; hover to see inferred types; run the emitted JS in the Console. |
| 33 | Tuples; enums; the `any` and `unknown` types; the `never` type; **nullable types** (`null`/`undefined`, `strictNullChecks`); types in functions (arguments and return values); functions as types; objects and types; custom types with type aliases; union and intersection types; **checking for types at runtime** (`typeof`, `instanceof`, type guards) | Typed utility functions: be as explicit as possible | TS Playground: hover for types, the error list for nullable and union mistakes, and narrowing shown by hover in each branch; TS AST Viewer for a type alias. |
| 34 | **Understanding the TypeScript compiler:** how code gets compiled, `tsconfig.json`, changing compiler behavior on errors (`noEmitOnError`), debugging TypeScript with **source maps**, avoiding implicit `any` (`noImplicitAny`), more compiler options (`strict`, `target`, `module`, `outDir`, `lib`), compiler improvements since TypeScript 2.0; ES6 compatibility and compile targets | Compiler-options experiments; debug `.ts` in the browser via source maps | TS Playground: toggle `strict`, `noImplicitAny` and `target` and see errors and emit change; DevTools Sources with source maps showing the original `.ts` while debugging. |
| 35 | **Classes I:** creating classes and class properties, methods and access modifiers (`public`, `private`, `protected`), constructors, inheritance and constructors, getters and setters, interfaces and `implements` | Typed domain models | TS Playground emit for classes at different targets (constructors, `private`, accessors); VS Code debugger Call Stack through a constructor chain. |
| 36 | **Classes II:** static properties and methods, abstract classes, private constructors and singletons, `readonly` properties | Singleton config service; abstract base class | TS Playground emit: static members and singletons compile to class fields; Python Tutor (TypeScript mode) for static vs instance state. |
| 37 | **Namespaces and modules:** namespaces and multiple files, namespace imports, more on namespaces, limitations of namespaces; modules, loading modules, importing and exporting; **namespaces vs modules** | Same sample built with namespaces and with modules | `tsc --explainFiles` and `--listFiles`; TS Playground emit of namespaces (IIFE pattern) vs ES modules; `madge --image` module graph. |
| 38 | **Generics:** why and what, generic functions, the built-in generic `Array`, generic types and arrays, using generic types, generic classes, constraints, more than one generic type; utility types (`Partial`, `Pick`, `Omit`, `Record`) | Generic key-value Map and repository class | TS Playground: hover generic instantiations at each call site and read constraint errors; TS AST Viewer for generic signatures. |
| 39 | **Advanced types:** `keyof`, the `typeof` type operator, indexed access types, mapped types, conditional types and `infer`, template literal types, index signatures, discriminated unions and exhaustive checks with `never`, type assertions (`as`, `!`), `as const`, `satisfies`, assertion functions, function overloads, declaration files (`.d.ts`), `@types/*` packages, `declare` and module augmentation, `tsconfig` `paths` and project references, TypeScript with ESLint | Typed API client built with mapped and conditional types; write a `.d.ts` for an untyped library | TS Playground: hover and `// ^?` queries on `keyof`, mapped and conditional types to see resolved types; TS AST Viewer. |
| 40 | **Decorators:** class decorators, decorator factories, creating a useful decorator, multiple decorators, method decorators, property decorators, parameter decorators (`experimentalDecorators`) | Logging, validation and `@Component`-style decorators | TS Playground (`experimentalDecorators` on): read the emitted `__decorate` helper; Console log order showing decorator evaluation vs execution. |

## Module 1.7 – Foundation Mini Capstone (Days 41–42)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 41 | Build an **Expense Tracker** (Bootstrap + TypeScript + localStorage), applying classes, generics, modules and strict mode: requirements, UI, core logic | Working prototype | DevTools Performance and Lighthouse for the Expense Tracker; Network waterfall; Elements to inspect the Bootstrap grid. |
| 42 | Add charts, regex validation, responsive polish; code review + **Phase 1 assessment** | Deployed on GitHub Pages | Lighthouse report before and after polish; DevTools Coverage tab for unused CSS and JS; GitHub Pages deployment run view. |

> **Track selection:** Learners choose Java, .NET or MERN at the end of Day 42. Phase 1 assessment: responsive TypeScript page + quiz.

---

# PHASE 2 – DATA AND SERVER FOUNDATIONS

## Module 2.1 – MS SQL Server **[Java · .NET]** (Days 43–62)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 43 | RDBMS concepts, install SQL Server + SSMS, databases, schemas, data types; data types in depth (`INT`/`BIGINT`, `DECIMAL` vs `FLOAT`, `VARCHAR` vs `NVARCHAR`, `DATE`/`DATETIME2`/`DATETIMEOFFSET`, `UNIQUEIDENTIFIER`, `BIT`), collation, system databases and catalog views | Create first database | SSMS Object Explorer and Database Diagrams; `sys.databases` and `sys.tables` catalog queries; Results grid and Messages tab for types and rows affected. |
| 44 | DDL: `CREATE/ALTER/DROP`, constraints (PK, FK, UNIQUE, CHECK, DEFAULT), `IDENTITY`; referential actions (`ON DELETE CASCADE`/`SET NULL`), `ALTER TABLE` patterns, `sp_rename` | Create tables for your capstone (Job Portal or LMS) | SSMS Database Diagrams (PK/FK lines) or dbdiagram.io; Object Explorer, Keys and Constraints; run a violating INSERT to see the error. |
| 45 | DML: `INSERT`, `UPDATE`, `DELETE`, `MERGE`, `TRUNCATE`; transaction intro; `OUTPUT` clause, `SCOPE_IDENTITY()`, `@@ROWCOUNT`, `DELETE` vs `TRUNCATE`, `INSERT...SELECT`, `SELECT INTO` | Seed data | SSMS Messages tab showing `OUTPUT` results; compare row counts before and after; Actual Execution Plan for DML (Insert and Update operators). |
| 46 | `SELECT`: `WHERE`, `ORDER BY`, `TOP`, `DISTINCT`, `LIKE`, `IN`, `BETWEEN`, NULL handling | Query drills | SSMS Actual Execution Plan: Index Scan vs Seek and the Filter operator; Results grid with NULL cells. |
| 47 | Built-in functions: string, date, numeric; `CASE`, `IIF`, `COALESCE`, `CAST/CONVERT`; `STRING_AGG`, `STRING_SPLIT`, `CONCAT_WS`, `TRY_CAST`/`TRY_CONVERT`, `FORMAT`, `EOMONTH`, `DATEADD`/`DATEDIFF`, `ISNULL`, `NULLIF` | Reporting queries | Run each string and date function on sample rows side by side in the Results grid; spreadsheet mirror for `DATEADD` and `DATEDIFF`. |
| 48 | Aggregates, `GROUP BY`, `HAVING`; `GROUPING SETS`, `ROLLUP`, `CUBE`, `COUNT(DISTINCT)`, conditional aggregation | Summary reports | SSMS Results grid before and after GROUP BY (draw the grouping buckets); Actual Execution Plan: Stream Aggregate vs Hash Aggregate. |
| 49 | Joins: INNER, LEFT, RIGHT, FULL, CROSS, SELF; `CROSS APPLY` / `OUTER APPLY`, non-equi joins, join algorithms overview (nested loops, hash, merge) | Multi-table reports | Draw row-matching tokens for INNER, LEFT and FULL joins with a 5-row sample; SSMS Actual Execution Plan: Nested Loops vs Hash Match vs Merge Join. |
| 50 | Subqueries, correlated subqueries, `EXISTS`, `UNION/INTERSECT/EXCEPT`; `ANY`/`ALL`, using `EXCEPT` to diff tables | Complex filters | SSMS Actual Execution Plan: Semi Join and Anti Semi Join for EXISTS and NOT EXISTS; compare subquery and join plans side by side. |
| 51 | CTEs, recursive CTEs, derived tables, temp tables, table variables | Org hierarchy query | Recursive CTE output with a level column to show each recursion step; plan shows spool operators; draw the hierarchy tree. |
| 52 | Window functions: `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG/LEAD`, running totals; `NTILE`, `FIRST_VALUE`/`LAST_VALUE`, window frames (`ROWS BETWEEN`), de-duplication with `ROW_NUMBER`, gaps-and-islands | Top-N per group, trends | Spreadsheet mirror of the window frame (highlight the rows in `ROWS BETWEEN`); SSMS plan operators Segment, Window Spool and Sequence Project. |
| 53 | **Advanced T-SQL objects:** `PIVOT`/`UNPIVOT`, JSON (`FOR JSON`, `OPENJSON`, `JSON_VALUE`) and XML basics (`FOR XML`), `MERGE` strengths and pitfalls, `SEQUENCE` objects vs `IDENTITY`, computed and persisted columns, `hierarchyid`, full-text search, `TABLESAMPLE`, collation pitfalls | Pivot a sales report; shred a JSON payload into tables; full-text search over job postings | `FOR JSON` and `OPENJSON` output in the Results grid; JSON Crack for payload structure; query `FOR SYSTEM_TIME` and draw the temporal history timeline; full-text ranking with `CONTAINSTABLE`. |
| 54 | Normalization (1NF–3NF), ER diagrams, relationships | Design the capstone schema | dbdiagram.io or SSMS Database Diagrams: draw before and after normalization (1NF to 3NF) and watch duplication disappear; ER cardinality sketch. |
| 55 | Views, indexes (clustered/non-clustered), reading execution plans; filtered, covering and `INCLUDE` indexes, columnstore overview, index fragmentation (rebuild vs reorganize), indexed views | Index and compare plans | SSMS Actual Execution Plan: Index Scan becomes Index Seek after creating an index; `DBCC IND` and `DBCC PAGE` (lab only) to see B+ tree pages; `sys.dm_db_index_physical_stats` for fragmentation. |
| 56 | Stored procedures, parameters, output params, `TRY...CATCH`; `sp_executesql` and parameterized dynamic SQL, `THROW` vs `RAISERROR`, `SET NOCOUNT ON`, return codes, table-valued parameters | CRUD stored procedures | `PRINT` or debugger tracing inside procedures; Actual Execution Plan for a procedure call; Messages tab showing TRY...CATCH error numbers. |
| 57 | User-defined functions, triggers, cursors (and why to avoid them); `INSTEAD OF` triggers, the `inserted` and `deleted` tables, temporal (system-versioned) tables, change tracking and CDC overview | Audit trigger | Print the `inserted` and `deleted` pseudo-tables from a trigger; execution plan includes the trigger operator; Object Explorer, Triggers. |
| 58 | Transactions, ACID, isolation levels, locking, deadlocks; `XACT_ABORT`, savepoints, `READ COMMITTED SNAPSHOT` and snapshot isolation, `NOLOCK` risks, reading deadlock graphs | Simulate dirty reads and deadlock | Two SSMS query windows side by side: Activity Monitor and `sys.dm_tran_locks` for the blocked session; Deadlock graph (Extended Events `xml_deadlock_report`) opens as a diagram; draw the session interleaving on paper. |
| 59 | Performance tuning: SARGable queries, statistics, Query Store; pagination with `OFFSET/FETCH`; parameter sniffing, `OPTION (RECOMPILE)`, DMVs (`sys.dm_exec_query_stats`, missing-index views), Query Store regressions, updating statistics, execution-plan operators | Optimize slow queries | SSMS Actual Execution Plan: thick arrows (row counts), warnings and missing-index hints; Query Store reports (Regressed Queries, Top Resource Consumers); Paste The Plan to share plans. |
| 60 | Security: logins, users, roles and schemas, `GRANT`/`DENY`/`REVOKE`, least-privilege design, SQL injection prevention, row-level security, dynamic data masking, TDE and Always Encrypted overview, auditing | Role setup, row-level security and data-masking demo | Switch EXECUTE AS user to watch row-level security hide rows; masked columns in results; Object Explorer Security node (roles and permissions tree). |
| 61 | **DBA basics and operations:** backup types (full, differential, log), recovery models, point-in-time restore, `DBCC CHECKDB`, SQL Server Agent jobs and maintenance plans, `bcp`/`BULK INSERT` and import-export tools, ETL/SSIS overview, partitioned tables, HA/DR overview (Always On availability groups, log shipping, replication), Azure SQL options, monitoring with Extended Events and Profiler | Full + differential + log backup chain and a point-in-time restore; schedule an Agent job; bulk-load a CSV | SSMS Restore dialog timeline (full, differential, log chain) for point-in-time restore; `msdb.dbo.backupset` chain query; SQL Agent job history; draw partition ranges on a number line. |
| 62 | **Project:** Finalize the capstone database (schema, seed, stored procedures) + **SQL assessment** | Database scripts | SSMS Database Diagram of the final schema; dbdiagram.io export; Query Store and Actual Plan screenshots in the project README. |

## Module 2.1 – Node.js **[MERN]** (Days 43–47)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 43 | Node.js runtime, V8, REPL, modules (CommonJS vs ES modules), npm, `package.json`, semantic versioning; the `process` object (`argv`, `env`, `exit`, signals), `util.promisify`, `npx`, npm scripts and `package-lock.json`, `nvm` | First Node scripts and a local package | `node --inspect` with chrome://inspect (Sources: Scope and Call Stack); Node REPL; `npm ls` or `npm explain` dependency tree; print `process.argv` and `process.env` with `console.table`. |
| 44 | Core modules: `fs`, `path`, `os`, `events`, streams, buffers; `child_process`, `worker_threads` and `cluster` (CPU-bound work, multi-core use), `crypto` (hashing, random bytes), `zlib`, `URL` | File-processing CLI | `console.table` of stream chunks with timestamps; Task Manager or `htop` per-core CPU bars while `cluster` and `worker_threads` run; DevTools Memory panel comparing buffer vs stream. |
| 45 | Event loop in depth, async patterns, `http` module, building a raw HTTP server; graceful shutdown, `EventEmitter` patterns, unhandled rejections and `uncaughtException`, the `pm2` process manager | Basic HTTP server with routing | JS Visualizer 9000 for the JavaScript parts; log `process.nextTick` vs Promise vs `setTimeout` vs `setImmediate` and map it onto the libuv phase diagram; clinic.js Bubbleprof; `pm2 monit` dashboard. |
| 46 | Environment variables, `dotenv`, configuration, debugging, `nodemon`, logging | Configurable server | `node --inspect` debugging session; pino-pretty coloured logs; print the effective config table at start-up; nodemon restart log. |
| 47 | Testing with Jest basics. **Mini project:** CLI notes manager with file storage | Tested CLI app | Jest watch mode and the Istanbul HTML coverage report (covered lines highlighted); `node --inspect-brk` on a failing test. |

## Module 2.2 – Express.js **[MERN]** (Days 48–53)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 48 | Express intro, routing, route parameters, query strings; serving static files, `express.Router`, response helpers (`json`, `redirect`, `download`, `sendFile`), template engines overview | Hello REST API | Postman request and response viewer and Collections; DevTools Network for each route; `express-list-endpoints` to print the route table. |
| 49 | Middleware (built-in, custom, third-party), request/response lifecycle; cookies and sessions (`cookie-parser`, `express-session`), `morgan` request logging, `compression` | Logging and auth-check middleware | Log each middleware's enter and exit with timestamps and draw the onion diagram (Mermaid live editor); Postman Visualizer (`pm.visualizer.set`) for the request trace. |
| 50 | REST design, controllers/services/routes structure, status codes, TypeScript with Express | Structured Express + TS project | Mermaid diagram of controller, service and repository; Swagger UI preview of the structured routes; Postman Collection runner results. |
| 51 | Input validation (Zod/Joi, regex rules), centralized error handling, async error handling | Validated endpoints with consistent errors | Postman Tests tab pass/fail results; consistent error JSON viewed in Postman; Mermaid flowchart of the error-handling path. |
| 52 | CORS, config management, API documentation (Swagger/OpenAPI), Postman collections | Documented API | Swagger UI (OpenAPI) as the interactive API visual; DevTools Network showing the CORS preflight `OPTIONS` and `Access-Control-*` headers. |
| 53 | **API design and performance:** API versioning, content negotiation, HTTP caching (`ETag`, `Cache-Control`), compression, cursor vs offset pagination, idempotency and safe retries, standard error formats, rate-limit headers, **GraphQL overview** (schema, resolvers, Apollo Server) and when to choose REST vs GraphQL | Version an API (v1/v2); add ETag caching; build a small GraphQL endpoint beside the REST one | DevTools Network: `304 Not Modified` with ETag and the compression size column; Apollo Sandbox or GraphiQL for the GraphQL endpoint; sequence diagram of cursor pagination. |

## Module 2.3 – MongoDB **[MERN]** (Days 54–62)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 54 | NoSQL concepts, documents vs rows, install MongoDB + Compass + Atlas, `mongosh`, basic CRUD; BSON types (`ObjectId`, `Date`, `Decimal128`), `mongosh` scripting, `$expr` | Create a database and collections | MongoDB Compass: documents as tree, JSON and table views, Schema tab and BSON types; Atlas Data Explorer. |
| 55 | Querying: comparison/logical/array operators, projection, sort, limit/skip | Query drills | Compass query bar with filter, project and sort plus result count; Explain Plan tab; compare with the equivalent SQL result grid. |
| 56 | Updates: `$set`, `$inc`, `$push`, `$pull`, `$addToSet`, upserts, embedded docs and arrays, `bulkWrite` | Update-operator exercises | Compass: edit documents and watch `$set` and `$push` effects; before and after in two tabs; `mongosh` printing modified counts. |
| 57 | Aggregation pipeline I: `$match`, `$group`, `$project`, `$sort`, `$unwind` | Reports | Compass Aggregation Pipeline Builder: output after each stage shown side by side; Atlas Charts for a quick bar chart of `$group` output. |
| 58 | Aggregation II: `$lookup`, `$facet`, `$bucket`, `$addFields`; `$graphLookup`, `$merge`/`$out`, `$setWindowFields`, `$unionWith` | Joined and multi-facet reports | Compass Aggregation Builder previews for `$lookup` and `$facet` stage by stage; export-to-language to compare with code. |
| 59 | Indexes (single, compound, text, TTL), `explain()`, query performance | Index and compare plans | Compass Explain Plan visual tree (COLLSCAN vs IXSCAN, documents examined vs returned); Indexes tab for size and usage; Atlas Performance Advisor. |
| 60 | Data modeling: embedding vs referencing, relationships, schema design patterns, transactions overview | Design the capstone schema | Compass Schema tab (field frequency and types) to check the model; draw embed vs reference diagrams in Mermaid or draw.io; Mongoose `debug` logging of queries. |
| 61 | **MongoDB in production:** replica sets and failover, sharding overview, read and write concerns, multi-document transactions, change streams, schema validation (`$jsonSchema`), geospatial queries (`2dsphere`), GridFS, capped and time-series collections, authentication and role-based access control, backup and restore (`mongodump`/`mongorestore`), Atlas Search overview | Enable schema validation; tail a change stream; run a geospatial 'jobs near me' query; backup and restore a database | Atlas cluster overview (primary and secondary topology) and `rs.status()`; Compass Validation tab; Compass geo query on a map; tail change-stream events in a terminal; list `mongodump` output sizes. |
| 62 | Mongoose intro: connecting, schemas, models, basic CRUD from Node | Mongoose CRUD script + **MongoDB assessment** | `mongoose.set('debug', true)` prints each query; Compass to confirm saved documents; VS Code debugger stepping through a Mongoose save and its hooks. |

## Module 2.4 – SQL Essentials **[MERN]** (Days 63–65)

Three days of relational basics, reusing **SQL Server** (the same instance used by the Java and .NET tracks). Many employers run SQL databases next to MongoDB, so MERN graduates need to read and write basic SQL and explain when to choose SQL versus MongoDB.

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 63 | RDBMS concepts, install SQL Server + SSMS, tables and data types, DDL (`CREATE/ALTER/DROP`), constraints (PK, FK, UNIQUE, CHECK, DEFAULT), DML (`INSERT/UPDATE/DELETE`), `SELECT` with `WHERE`, `ORDER BY`, `TOP`, `LIKE`, `IN`, NULL handling | Create Users, Jobs and Applications tables; seed data; query drills | SSMS Database Diagram and Results grid to see DDL and DML effects; Actual Execution Plan basics. |
| 64 | Aggregates (`GROUP BY`, `HAVING`), joins (INNER, LEFT, RIGHT, FULL), subqueries, CTE basics | Re-create two MongoDB `$lookup` / `$group` reports as SQL joins and aggregates | Compass `$lookup` pipeline output next to the SQL join plan in SSMS for comparison; spreadsheet of joined rows. |
| 65 | Normalization (1NF–3NF), ER diagrams, indexes, transactions (ACID), stored procedure intro; **SQL vs MongoDB:** modeling, consistency, scaling, when to pick each; connecting Node.js to SQL Server with the `mssql` package (parameterized queries) | Small Express endpoint reading and writing SQL Server + **SQL Essentials assessment** (15 queries + design question) | SSMS Database Diagram of the normalized tables; Actual Execution Plan showing an index seek; Postman call to the Express endpoint that hits SQL Server. |

---

# PHASE 3 – BACKEND DEVELOPMENT

## 3A. Java Full Stack **[Java]** (Days 63–103)

**Running project:** *Job Portal API* (Companies, Jobs, Applicants, Applications)

### Module 3.1 – Java Fundamentals, Advanced Java and JVM Runtime & Memory (Days 63–82)

Days 78–80 are the **JVM Runtime and Memory** block. It mirrors the .NET Runtime and Memory block, and the two tracks stay aligned day for day. Days 76–77 are **Advanced Java** (inner classes, immutability, `BigDecimal`, regex, annotations and reflection, concurrency, virtual threads). **Required build V4** (Garbage Collection and Heap Visualizer) is on Day 79.

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 63 | Java intro: JDK/JRE/JVM, IDE setup, first program, variables, data types, operators | Hello World, calculator | Python Tutor (Java mode): step first programs and see frames and variables; `javap -c` for bytecode; IntelliJ debugger Variables pane. |
| 64 | Control flow (`if`, `switch`), loops, `break/continue` | FizzBuzz, patterns, primes | Python Tutor (Java): loop counters and branch decisions line by line; IntelliJ debugger stepping. |
| 65 | Arrays, 2D arrays, methods, overloading, `String` and `StringBuilder` | Text-processing utilities | Python Tutor (Java): arrays as heap objects, 2D arrays, `String` vs `StringBuilder`; IntelliJ debugger memory view. |
| 66 | OOP I: classes, objects, constructors, encapsulation, `static`, `this` | Bank account model | Python Tutor (Java): objects on the heap with instance fields and `this`; PlantUML or IntelliJ UML diagram drawn from your classes. |
| 67 | OOP II: inheritance, `super`, method overriding, polymorphism | Employee/payment hierarchy | Python Tutor (Java): an object with its superclass part and an overridden call; IntelliJ Step Into showing dynamic dispatch; class hierarchy diagram. |
| 68 | Abstract classes, interfaces (default/static methods), packages, access modifiers, `Object` methods (`equals`, `hashCode`, `toString`) | Shape hierarchy with interfaces | PlantUML class diagram with interfaces; Python Tutor (Java) for polymorphic calls; IntelliJ Type Hierarchy view. |
| 69 | Exceptions, custom exceptions, try-with-resources, enums, wrapper classes, autoboxing | Custom exception flow | IntelliJ debugger with exception breakpoints and the stack trace pane; Python Tutor (Java) for stack unwinding; draw the try/catch/finally flow. |
| 70 | Collections I: `List` (`ArrayList`, `LinkedList`), `Set` (`HashSet`, `TreeSet`), iterators | Inventory manager | Python Tutor (Java): ArrayList, LinkedList and HashSet objects and references; IntelliJ debugger on `ArrayList.elementData`; VisuAlgo list and hash views. |
| 71 | Collections II: `Map` (`HashMap`, `TreeMap`), `Comparable/Comparator`, choosing the right collection | Word-frequency and sorting exercises | IntelliJ debugger on `HashMap.table` (buckets and collisions); VisuAlgo Hash Table; draw TreeMap as a red-black tree. |
| 72 | Generics, lambdas, functional interfaces, method references | Generic utility classes + lambda refactor | IntelliJ debugger stepping into lambda bodies; draw type erasure before and after; `javap -c` for the `invokedynamic` call. |
| 73 | Streams API (`filter`, `map`, `collect`, `groupingBy`), `Optional` | Stream-based reports | IntelliJ Trace Current Stream Chain (shows each stage's elements); Python Tutor (Java) for loop vs stream equivalents; marble-style diagram. |
| 74 | File I/O (`Files`, `Path`), Date-Time API, records, modern Java (`var`, text blocks, sealed classes, pattern matching) | File processing tool | IntelliJ debugger for `Path` and `Files`; timeline sketch for `Instant` and `ZonedDateTime`; `javap` on a record to see generated members. |
| 75 | Concurrency basics: threads, `ExecutorService`, `synchronized`, `CompletableFuture` | Parallel task runner | VisualVM or JConsole Threads tab (thread-state timeline); IntelliJ Threads view; jstack thread dump in fastThread.io; draw the thread interleaving. |
| 76 | **Java Core II:** nested, inner, local and anonymous classes; `final` and immutable class design; varargs; `switch` expressions and pattern matching; `Scanner` and console I/O; `Math`, `BigDecimal`/`BigInteger`, `Random`; string internals (string pool, `intern`, `String.format`); regex in Java (`Pattern`/`Matcher`); generic wildcards (`? extends`/`? super`) and type erasure; `Queue`, `Deque`, `PriorityQueue`, `LinkedHashMap`, `EnumMap`; `Collections` and `Arrays` utilities; `Serializable` | Immutable `Money` class with `BigDecimal`; priority-queue task scheduler; log parser with `Pattern` | IntelliJ debugger on `BigDecimal` and string-pool behaviour (`intern`); draw an inner-class object with its outer reference; `PriorityQueue` array and heap tree in the debugger. |
| 77 | **Java Core III – annotations, reflection and concurrency:** built-in and custom annotations, **reflection** (the basis of Spring), `ClassLoader`, SLF4J/Logback logging, `java.net.http.HttpClient`, `Properties` and resource bundles, locales and time zones, thread-safety, `ConcurrentHashMap`, atomics, locks (`ReentrantLock`), `ThreadLocal`, deadlock, `ScheduledExecutorService`, virtual threads (Java 21), JPMS modules overview | Mini dependency-injection container using annotations and reflection; virtual vs platform threads demo | IntelliJ debugger over reflection calls; `javap -v` showing annotations; VisualVM Threads for locks and virtual threads; JFR virtual-thread events in JDK Mission Control. |
| 78 | **JVM Runtime and Memory I – JVM, JIT and value/reference semantics:** source → `javac` → bytecode (`.class`, JAR) → class loading and verification → interpreter + **JIT** (C1/C2 tiered compilation), GraalVM native image overview, `javap`, `ClassNotFoundException` and `UnsupportedClassVersionError`; primitives vs objects, references passed by value, aliasing, identity vs equality, `String` immutability; **stack frames vs heap**, recursion and `StackOverflowError`, escape analysis; **boxing and unboxing** (`Integer` cache, `==` pitfall, `NullPointerException` on unboxing, `List<Integer>`) | Inspect bytecode with `javap`; predict–run–compare aliasing and boxing demos; trace recursion in the debugger | `javap -c` and jclasslib bytecode viewer; JITWatch for JIT decisions; `-XX:+PrintCompilation` log; Python Tutor (Java) for stack vs heap; Integer cache demo in the debugger. |
| 79 | **JVM Runtime and Memory II – Garbage collection and generations:** reachability from GC roots, young generation (Eden, Survivor) and old generation, promotion, G1 and ZGC overview, humongous objects, `WeakReference` and `SoftReference`; leaks through static collections, listeners and `ThreadLocal`; `OutOfMemoryError` types; tools: JFR, `jcmd`, `jstat`, VisualVM, heap dumps (Eclipse MAT), JMH | Capture a heap dump and find a leak; watch GC with `jstat`/JFR; JMH micro-benchmark | VisualVM with the Visual GC plugin (Eden, Survivor, Old graphs); `jstat -gcutil`; GCeasy report on a GC log; Eclipse MAT dominator tree. **REQUIRED BUILD V4 (Garbage Collection and Heap Visualizer, Appendix K):** simulate mark-and-sweep, compaction and generations; compare with the real tools. |
| 80 | **JVM Runtime and Memory III – Memory views and resource cleanup:** `ByteBuffer` (heap vs direct), slicing without copying, `MemorySegment` overview, pooling and ownership; **try-with-resources** and `AutoCloseable`, suppressed exceptions, why `finalize()` is deprecated, `Cleaner` and `PhantomReference`; diagnosing connection-pool and file-handle leaks | Buffer-slicing parser; fix a resource leak; **JVM Runtime and Memory assessment** | VisualVM Monitor; JFR in JDK Mission Control for allocation and file-handle events; MAT leak suspects report; draw `ByteBuffer` slice offsets. |
| 81 | **JDBC with MS SQL Server:** connections, `PreparedStatement`, `ResultSet`, transactions, SQL injection prevention | Console CRUD over a SQL Server table | IntelliJ Database tool window (result tables and diagram); p6spy or driver logging for executed SQL; SSMS Activity Monitor for the same connection. |
| 82 | Maven, project structure, JUnit 5, Mockito basics, logging. **Mini project:** Library Management console app | Tested console app | `mvn dependency:tree`; IntelliJ test runner tree; JaCoCo HTML coverage report (red and green lines). |

### Module 3.2 – Spring Boot (Days 83–103)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 83 | Spring Boot intro: Initializr, IoC/DI, beans, `application.properties` | First Spring Boot app | Startup log showing beans and auto-configuration (`debug=true`); `/actuator/beans`; IntelliJ Run and Services tool window; Spring Initializr dependency preview. |
| 84 | **Spring core internals:** `ApplicationContext` and the bean lifecycle (`@PostConstruct`, `@PreDestroy`), bean scopes (singleton, prototype, request, session), `@Configuration`/`@Bean`, stereotype annotations, constructor vs field injection, `@Qualifier`/`@Primary`, `@Value` and `@ConfigurationProperties`, `application.yml`, auto-configuration and starters (how Boot decides what to create), conditional beans, application events, Lombok, DevTools | Bind typed properties; trace the bean lifecycle; write a small custom auto-configuration | `/actuator/beans` and `/actuator/conditions` plus the Conditions Evaluation Report (`debug=true`); IntelliJ Spring bean diagram (Ultimate) or log-traced bean lifecycle (`@PostConstruct` and `@PreDestroy` prints). |
| 85 | REST controllers: `@RestController`, mappings, path/query params, status codes | Hello REST API | Swagger UI (springdoc) and `/actuator/mappings`; Postman response viewer; Mermaid request-flow diagram (DispatcherServlet to controller). |
| 86 | Layered architecture (controller–service–repository), DTOs, MapStruct | Refactor to layers | Mermaid or PlantUML layered diagram; IntelliJ debugger stepping controller, service, repository; Swagger UI. |
| 87 | Spring Data JPA I: entities, repositories, connecting to **MS SQL Server** | Company and Job entities | `spring.jpa.show-sql=true` with formatted SQL; IntelliJ Database tool window ER diagram; view generated tables in H2 or SSMS. |
| 88 | JPA II: relationships (1-1, 1-N, N-N), fetch types, N+1 problem, JPQL, `@Query` | Related entities | Hibernate SQL log showing the extra N+1 queries; Hibernate statistics (`generate_statistics`); ER diagram of the relationships. |
| 89 | **Advanced JPA/Hibernate and transactions:** `@Transactional` (propagation, isolation, read-only, rollback rules, the self-invocation pitfall), derived query methods, projections, Specifications/Criteria API, `@EntityGraph`, auditing (`@CreatedDate`), optimistic (`@Version`) vs pessimistic locking, `@Embeddable`, inheritance mapping, first- and second-level cache, `LazyInitializationException`, `JdbcTemplate`, stored-procedure calls, batch inserts | Concurrent update conflict with `@Version`; Specification-based dynamic filter; rollback-rule experiments | SQL log with `@Transactional` begin and commit lines; concurrent update with `@Version` shown in two Postman calls; Hibernate cache statistics. |
| 90 | CRUD API end-to-end (Companies, Jobs, Applications) | Complete CRUD API | Swagger UI or Postman runner for the whole flow; SSMS to watch rows change after each call. |
| 91 | Bean Validation, global exception handling (`@ControllerAdvice`) | Consistent error responses | Postman showing the validation error JSON; Swagger UI schema constraints; log of the `@ControllerAdvice` handlers. |
| 92 | Pagination, sorting, filtering, search; Flyway/Liquibase migrations | Searchable jobs API | Postman or Swagger paging metadata (`totalPages`); SQL log showing `OFFSET/FETCH`; SSMS Actual Execution Plan for the generated query. |
| 93 | Spring Security I: authentication concepts, BCrypt password hashing | User registration | Spring Security debug log printing the filter chain per request (`logging.level.org.springframework.security=DEBUG`); BCrypt hash shown in the database. |
| 94 | JWT authentication and role-based authorization (Recruiter, Candidate, Admin) | Secured endpoints | jwt.io or jwt.ms to decode the token; Mermaid sequence of login, token and protected call; Postman 401 and 403 results. |
| 95 | **Advanced Spring Security:** OAuth2 and OpenID Connect (authorization code with PKCE), Spring as a resource server, social login, refresh tokens and revocation, method security (`@PreAuthorize`), custom `UserDetailsService`, CSRF/CORS/security headers, security testing (`@WithMockUser`), Keycloak/Entra ID overview | Protect the API with an external OIDC provider; add `@PreAuthorize` rules | OAuth 2.0 Playground and OpenID Connect playground; DevTools Network redirect chain; jwt.io for ID vs access tokens. |
| 96 | CORS, Swagger/OpenAPI (springdoc), profiles, environment variables, secrets | API docs + config | DevTools Network (preflight `OPTIONS`); Swagger UI; `/actuator/env` for active profile and property sources. |
| 97 | Testing: `@WebMvcTest`, `@DataJpaTest`, MockMvc, Testcontainers intro; `@SpringBootTest`, `@MockitoBean`, `TestRestTemplate`/`WebTestClient`, JaCoCo coverage | Test suite | JaCoCo HTML coverage; IntelliJ test runner tree; Docker Desktop showing the Testcontainers container start. |
| 98 | Logging, Actuator, caching, scheduling, async, AOP basics; Redis caching with `@Cacheable`, `@Async`, `@Scheduled` cron expressions | Cached endpoint + health checks | Actuator `/health`, `/metrics` and `/loggers`; Spring Boot Admin UI (optional); RedisInsight keys and TTL for `@Cacheable`. |
| 99 | File upload (resume), email, calling external APIs (`RestClient`); file download and streaming, `RestTemplate` vs `WebClient` vs `RestClient`, OpenFeign | Resume upload + integration | Postman multipart view; Mailpit or MailHog inbox for sent mail; log output of the Feign or `RestClient` calls. |
| 100 | SOLID, design patterns (Singleton, Factory, Builder, Strategy), clean code | Refactor with patterns | PlantUML or IntelliJ UML diagrams before and after refactoring; draw Strategy and Factory structure as class diagrams. |
| 101 | Architecture overview (monolith vs microservices), Dockerizing Spring Boot | Dockerfile + image | Docker Desktop (containers, layers, logs); `dive` for image layers; Mermaid monolith vs microservices diagram. |
| 102 | **Messaging and microservices:** Kafka and RabbitMQ producers/consumers (`@KafkaListener`), event-driven design, outbox pattern overview, Spring Cloud (API Gateway, service discovery, config server), Resilience4j (circuit breaker, retry, rate limiter), Micrometer with Prometheus/Grafana, distributed tracing (OpenTelemetry), WebSocket/STOMP basics, WebFlux and GraphQL overviews | Order-created event through RabbitMQ/Kafka (Docker) to a notification consumer; circuit breaker on a flaky call | Kafka UI or Offset Explorer (topics, partitions, offsets) and RabbitMQ Management UI (queues, exchanges); Resilience4j Actuator circuit-breaker events; Grafana for Micrometer metrics; Zipkin or Jaeger trace view; Eureka dashboard. |
| 103 | Code review, bug fixes + **Java Backend assessment** | Job Portal API completed | JaCoCo, Swagger UI and Actuator health as review evidence; Postman collection runner report. |

## 3B. .NET Full Stack **[.NET]** (Days 63–103)

**Running project:** *LMS API* (Courses, Lessons, Students, Enrollments)

### Module 3.1 – C# Fundamentals, Advanced C# and Runtime & Memory (Days 63–82)

Includes the full *.NET Runtime, Memory & Core Concepts* syllabus: CLR and JIT (Day 63), value vs reference types (Day 65), stack vs heap (Day 66), structs (Day 68), boxing and `using` (Day 69), and the three-day **Runtime and Memory** block (Days 78–80) for garbage collection, generations and LOH, `Span<T>`/`Memory<T>`, `ref struct`, `stackalloc`, `IDisposable` and finalizers. Days 76–77 are **Advanced C#** (language features, attributes and reflection, concurrency primitives). Every lab follows the guide's *predict → run → compare → explain* routine. **Required build V4** (Garbage Collection and Heap Visualizer) is on Day 78.

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 63 | **.NET overview and CLR/JIT compilation:** C# source → Roslyn compiler → assembly (**CIL + metadata**) → CLR loads and verifies → **JIT** compiles each method to native code on first use; assemblies (`.dll`/`.exe`, `.deps.json`, `.runtimeconfig.json`), tiered compilation, **ReadyToRun** and **Native AOT**, SDK vs runtime, `BadImageFormatException` and architecture mismatches; Visual Studio/VS Code, first program, variables, data types, operators | Hello World; inspect the `bin` output and the CIL with ILSpy; compare first-call vs repeated-call timing | SharpLab.io (C# to lowered C#, IL and JIT assembly); ILSpy opening your compiled `.dll`; Visual Studio debugger Locals and Call Stack; the `bin` folder tree (`.deps.json`, `.runtimeconfig.json`). |
| 64 | Control flow (`if`, `switch`, switch expressions), loops, `break/continue` | FizzBuzz, patterns, primes | Visual Studio or VS Code debugger Step Into and Over with Locals and Watch; SharpLab for switch-expression lowering. |
| 65 | Arrays, multi-dimensional arrays, methods, overloading, `string` and `StringBuilder`, nullable reference types; **value types vs reference types:** copy semantics, identity, mutation, aliasing, `ReferenceEquals`, `string` as an immutable reference type | Text-processing utilities; predict–run–compare demo of value copy vs shared reference | Visual Studio debugger (Locals, Memory window, `ReferenceEquals` in Immediate); Make Object ID in Watch to show aliasing; draw stack and heap boxes. |
| 66 | OOP I: classes, objects, constructors, properties, encapsulation, `static`, `this`; **stack vs heap model:** call stack and frames, managed heap, references, recursion and `StackOverflowException`, and why "structs live on the stack, classes on the heap" is wrong | Bank account model; recursive `SumTo` traced in the debugger Call Stack window | Visual Studio Call Stack window while recursing plus a Diagnostic Tools memory snapshot; SharpLab for auto-property lowering; draw the frames. |
| 67 | OOP II: inheritance, `base`, `virtual/override`, polymorphism | Employee/payment hierarchy | Visual Studio debugger: virtual dispatch with Step Into; Class Diagram or PlantUML class diagram; SharpLab for `virtual` and `override` IL. |
| 68 | Abstract classes, interfaces, access modifiers, namespaces, records, structs (struct vs class: small immutable value types, copy cost, mutable-struct pitfalls), `Object` methods (`Equals`, `GetHashCode`, `ToString`) | Shape hierarchy with interfaces; struct vs class comparison | Visual Studio Class Diagram; SharpLab for struct vs class IL; debugger Memory window to see a struct copy vs a shared reference. |
| 69 | Exceptions, custom exceptions, enums; **boxing and unboxing:** implicit boxing, explicit unboxing, exact-type `InvalidCastException` (a boxed `int` is not a `long`), hidden boxing in non-generic collections, interface calls and `params object[]`, `List<int>` vs `ArrayList`; **`using` statement/declaration** and `IDisposable` basics (full pattern on Day 80) | Custom exception flow; spot `box` / `unbox.any` instructions in the CIL | SharpLab or ILSpy to spot `box` and `unbox.any`; Visual Studio exception settings and Call Stack; Diagnostic Tools showing boxing allocations. |
| 70 | Collections I: `List<T>`, `HashSet<T>`, `Queue/Stack`, `IEnumerable` | Inventory manager | Visual Studio debugger Raw View of `List<T>` and `HashSet<T>`; VisuAlgo list and hash views; draw `List<T>` resizing. |
| 71 | Collections II: `Dictionary<K,V>`, sorting, `IComparable/IComparer`, choosing the right collection | Word-frequency and sorting exercises | Debugger Watch on `Dictionary` buckets and entries (Raw View); VisuAlgo Hash Table; sketch of the sorted collections' trees. |
| 72 | Generics, delegates, lambdas, `Func/Action`, events | Event-driven notification demo | SharpLab for delegate and event lowering; Visual Studio Call Stack for multicast invocation order; draw the publisher and subscriber diagram. |
| 73 | **LINQ** (method + query syntax), extension methods, deferred execution | LINQ report queries | LINQPad (results grid and lambda or IL tabs); Visual Studio debugger showing deferred execution (breakpoint inside the query lambda); marble-style diagram of Where and Select. |
| 74 | File I/O, JSON serialization (`System.Text.Json`), `DateTime`/`DateOnly`, modern C# (pattern matching, `init`, top-level statements) | File processing tool | Visual Studio JSON Visualizer in the debugger; JSON Crack for the document graph; timeline sketch for `DateTimeOffset` and time zones. |
| 75 | `async/await`, `Task`, `Task.WhenAll`, cancellation tokens, threading basics | Parallel task runner | SharpLab (async state-machine lowering); Visual Studio Tasks window and Parallel Stacks; draw the await continuation timeline. |
| 76 | **C# Core II:** `partial`, `sealed` and `static` classes, indexers, operator overloading, generic constraints and variance (`in`/`out`), tuples and deconstruction, local functions, iterators and `yield`, `Console` I/O, `decimal`, `Math` and `Random`, `Regex`, `TimeSpan`, `DateTimeOffset` and time zones, `Lazy<T>`, `Stopwatch`, `Nullable<T>` and null-handling operators | Immutable `Money` struct with `decimal` and operator overloading; custom collection with an indexer and a `yield` iterator; regex log parser | SharpLab for `yield` iterator and local-function lowering; Visual Studio Locals for operator overloads and indexers; regex101 (.NET flavour) for patterns. |
| 77 | **C# Core III – attributes, reflection and concurrency:** custom attributes, reflection (the basis of DI, model binding and EF), `dynamic`, expression trees overview, `IEnumerable` vs `IQueryable`, thread-safety, `lock`, `Interlocked`, `SemaphoreSlim`, `ConcurrentDictionary`, `Parallel.For` and PLINQ, `Channel<T>`, `ValueTask`, `PeriodicTimer`, source generators overview | Mini DI container using attributes and reflection; compare `lock`, `Interlocked` and `ConcurrentDictionary` counters | ILSpy or Visual Studio Object Browser for reflection targets; Parallel Stacks and Parallel Watch; `Stopwatch` result chart for `lock` vs `Interlocked`. |
| 78 | **Runtime and Memory I – Garbage collection and generations:** managed heap, GC roots, reachability, mark and compact, workstation vs server and concurrent GC, pinning; **Gen 0, Gen 1, Gen 2**, promotion, ephemeral generations, **Large Object Heap (LOH)**, allocation pressure, LOH fragmentation; `WeakReference<T>`; why `GC.Collect()` is not a fix; leaks through static fields, event subscriptions and unbounded caches; `GC.GetGeneration` for experiments only | Predict–run–compare `WeakReference` and generation demos; watch `dotnet-counters` (allocation rate, Gen 0/1/2 counts, heap size); capture a `dotnet-gcdump` | `dotnet-counters monitor` (GC heap size, Gen 0/1/2 counts, allocation rate); `dotnet-gcdump` opened in Visual Studio or PerfView; Diagnostic Tools Memory Usage snapshots. **REQUIRED BUILD V4 (Garbage Collection and Heap Visualizer, Appendix K):** simulate mark-and-sweep, compaction and generations; compare with the real tools. |
| 79 | **Runtime and Memory II – `Span<T>`, `Memory<T>`, `ref struct`, `stackalloc`:** views over contiguous memory, slicing without copying, `ReadOnlySpan<T>`, `Memory<T>` across `await`, ownership and lifetime rules; `ref struct` escape restrictions (no class fields, no lambda capture, no crossing `await`); `stackalloc` with validated bounds and stack-overflow risk; `ArrayPool<T>` rent, return and clearing; measuring with **BenchmarkDotNet** (`MemoryDiagnoser`) | Span-based parser vs `Substring`/`ToArray` benchmark; pooled-buffer ownership exercise | BenchmarkDotNet HTML or markdown report with `MemoryDiagnoser` allocation columns; Visual Studio Memory window for `stackalloc`; draw slice offsets over one buffer. |
| 80 | **Runtime and Memory III – Resource cleanup and finalization:** `IDisposable`, deterministic cleanup, ownership, the standard dispose pattern, `Dispose` safe to call twice, `ObjectDisposedException`, `IAsyncDisposable` and `await using`; **finalizers** (`~Type`), finalization queue and F-reachable objects, `GC.SuppressFinalize`, why finalizers add cost and may not run at shutdown, `SafeHandle` instead of raw `IntPtr`; diagnosing handle, connection-pool and socket exhaustion; the measure → change → measure loop | Build a `NativeBuffer` with dispose + finalizer, then a `SafeHandle` version; find and fix a file-handle leak; **Runtime and Memory assessment** (predict–run–compare quiz) | Visual Studio Diagnostic Tools (handles and allocations); `dotnet-counters` finalizer-related counters; trace the order of Dispose and the finalizer; draw the finalization-queue flow. |
| 81 | **ADO.NET with SQL Server:** `SqlConnection`, parameterized `SqlCommand`, transactions, SQL injection prevention; Dapper intro | Console CRUD over a SQL Server table | SSMS Activity Monitor or `sys.dm_exec_sessions` showing the connection; Visual Studio SQL Server Object Explorer; logged SQL text and parameters. |
| 82 | NuGet, solution structure, xUnit, Moq basics, logging. **Mini project:** Library Management console app | Tested console app | Test Explorer tree; Coverlet plus ReportGenerator HTML coverage (red and green lines); `dotnet list package --include-transitive` dependency listing. |

### Module 3.2 – ASP.NET Core (Days 83–103)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 83 | ASP.NET Core intro: hosting, project structure, middleware pipeline, DI, `appsettings.json` | First Web API | Visual Studio Endpoints Explorer; Swagger UI; console start-up log (hosting and URLs); `dotnet-counters` for Kestrel. |
| 84 | Controllers and REST: routing, model binding, status codes; Minimal APIs | Hello REST API | Swagger UI and Postman; Visual Studio Endpoints Explorer; Mermaid request-flow diagram. |
| 85 | **ASP.NET Core internals:** Kestrel and hosting models (in-process, out-of-process, IIS, reverse proxy), custom middleware and ordering, DI lifetimes (singleton, scoped, transient, captive dependencies), configuration providers (JSON, environment, secrets, Key Vault), filters (action, exception, authorization, resource, result), model binding and custom binders, input/output formatters and content negotiation, routing constraints, API versioning, rate-limiting middleware, output caching and response compression, Minimal API endpoint filters and route groups, Worker Services (`IHostedService`) | Custom middleware plus a global filter; API versioning (v1/v2); rate-limit a login endpoint | Custom logging middleware printing order and elapsed time (draw the pipeline onion diagram); DI lifetimes demo logging a Guid per request (singleton vs scoped vs transient); `dotnet-counters`. |
| 86 | Layered/clean architecture, DTOs, AutoMapper/Mapster | Refactor to layers | Visual Studio Code Map or PlantUML layered diagram; debugger stepping across layers; Swagger UI. |
| 87 | EF Core I: `DbContext`, entities, connecting to **MS SQL Server**, code-first migrations | Course and Student entities | `LogTo(Console.WriteLine)` and `ToQueryString()` for generated SQL; EF Core Power Tools model diagram; SSMS Database Diagram after migrations. |
| 88 | EF Core II: relationships, Fluent API, eager vs lazy loading, N+1, raw SQL/stored procedures | Related entities + SP call | SQL log showing N+1 vs `Include`; EF Core Power Tools relationship diagram; SSMS Actual Execution Plan for the loading strategy. |
| 89 | **Advanced EF Core:** change tracking and `AsNoTracking`, where a LINQ query actually runs (`IQueryable` vs `IEnumerable`), concurrency tokens (`rowversion`) and `DbUpdateConcurrencyException`, global query filters and soft delete, interceptors and `SaveChanges` auditing, owned types, TPH/TPT/TPC inheritance, value conversions, shadow properties, split and compiled queries, `ExecuteUpdate`/`ExecuteDelete`, transactions, seeding, database-first scaffolding, migration scripts and deployment, query logging, N+1 and cartesian-explosion pitfalls | Soft delete with a global filter; optimistic-concurrency conflict demo; tracked vs no-tracking memory comparison | `ChangeTracker.DebugView.LongView` printed before and after `SaveChanges`; SQL log for global filters and `ExecuteUpdate`; concurrency conflict shown with two Postman calls. |
| 90 | CRUD API end-to-end (Courses, Lessons, Enrollments) | Complete CRUD API | Swagger UI or Postman runner; SSMS to see rows change; Visual Studio debugger across the request. |
| 91 | Validation (Data Annotations/FluentValidation), global exception middleware, `ProblemDetails` | Consistent error responses | Postman showing the `ProblemDetails` JSON; Swagger UI schema constraints; exception-middleware log. |
| 92 | Pagination, sorting, filtering; repository + unit-of-work patterns; response caching | Searchable course API | Postman paging headers and metadata; SQL log showing `OFFSET/FETCH`; SSMS Actual Execution Plan; response-caching headers in DevTools. |
| 93 | ASP.NET Core Identity, password hashing; claims, roles, two-factor authentication, email confirmation, password reset | User registration | SSMS to browse the Identity tables (users, roles, claims); jwt.ms or jwt.io token decode; Mermaid flow for 2FA and email confirmation. |
| 94 | JWT authentication, role- and policy-based authorization (Instructor, Student, Admin) | Secured endpoints | jwt.ms (Microsoft) or jwt.io; Postman 401 and 403 results; Mermaid sequence of login, token and API call. |
| 95 | **Advanced ASP.NET Core security:** OAuth2 and OpenID Connect (authorization code with PKCE), Microsoft Entra ID with MSAL, social login, refresh tokens and revocation, resource-based and policy-based authorization handlers, Data Protection API, anti-forgery/CSRF, security headers and CSP, HTTPS/HSTS, Azure Key Vault and managed identity | Protect the API with an external OIDC provider; custom authorization handler | OAuth 2.0 Playground and OpenID Connect playground; jwt.ms for Entra ID tokens; DevTools Network redirect chain; Azure portal sign-in logs. |
| 96 | CORS, Swagger/OpenAPI, environments, User Secrets, Options pattern | API docs + config | DevTools Network (preflight); Swagger UI; configuration source order printed from `IConfiguration` (debug view). |
| 97 | Testing: xUnit, Moq, `WebApplicationFactory` integration tests; Testcontainers, code coverage with Coverlet, snapshot testing overview | Test suite | Test Explorer tree; Coverlet plus ReportGenerator HTML coverage; Testcontainers container shown in Docker Desktop. |
| 98 | Serilog logging, health checks, `IMemoryCache`, background services; `IDistributedCache` with Redis, `IOptionsMonitor`, `BackgroundService` | Cached endpoint + health checks | Seq or the Serilog console sink with structured properties; `/health` JSON; `dotnet-counters`; RedisInsight for `IDistributedCache` keys. |
| 99 | File upload (course material), `HttpClientFactory`, email, Polly resilience | Upload + integration | Postman multipart upload view; Mailpit or MailHog inbox; Polly retry logs showing delays. |
| 100 | SOLID, design patterns, CQRS/MediatR intro | Refactor with patterns | Visual Studio Class Diagram or PlantUML before and after refactoring; MediatR pipeline sketched as a flow diagram. |
| 101 | Architecture overview (monolith vs microservices), Dockerizing the API, SignalR/gRPC intro | Dockerfile + real-time demo | Docker Desktop (containers, layers, logs); `dive` for image layers; Mermaid monolith vs microservices diagram; SignalR messages in DevTools WebSocket frames. |
| 102 | **Messaging, microservices and observability:** RabbitMQ/Azure Service Bus with MassTransit, event-driven design and the outbox pattern, YARP API gateway, gRPC services, Polly circuit breaker and retry, OpenTelemetry (logs, metrics, traces), Application Insights, Hangfire/Quartz background jobs, .NET Aspire overview, GraphQL (Hot Chocolate) overview | Order-created event through RabbitMQ/Service Bus to a consumer; trace one request across two services | RabbitMQ Management UI or Azure Service Bus Explorer; .NET Aspire dashboard (logs, metrics, traces) or Jaeger and Zipkin; Application Insights Application Map; Hangfire Dashboard; YARP routing in the logs. |
| 103 | Code review, bug fixes + **.NET Backend assessment** | LMS API completed | Coverage report, Swagger UI and health-check output as review evidence. |

## 3C. MERN Stack **[MERN]** (Days 66–78)

**Running project:** *Job Portal / Task Board API* (Users, Projects/Jobs, Tasks/Applications)

### Module 3.1 – Express + MongoDB Backend (Days 66–78)

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 66 | Mongoose schemas, validation, custom validators, defaults, timestamps; Mongoose transactions with sessions, schema-level indexes, `select` and projections | Typed models | Mongoose debug query logs plus the Compass document view; validation error output in Postman. |
| 67 | Relationships with `populate`, virtuals, middleware hooks, lean queries | Related models | Compass to compare populated and referenced documents; Mermaid ER diagram of the relationships; `debug` shows the extra query per `populate`. |
| 68 | CRUD API with Express + Mongoose (Projects/Jobs, Tasks/Applications) | Complete CRUD API | Postman Collection runner for the CRUD flow; Swagger UI; Compass to see the data change after each call. |
| 69 | Pagination, filtering, sorting, search | Searchable list API | Compass Explain Plan for skip and limit vs range queries; Postman response size and time bars; DevTools Network timing. |
| 70 | Auth I: password hashing (bcrypt), sessions vs tokens, registration | User registration | Console showing bcrypt salt and hash; DevTools Application, Cookies for session inspection; Mermaid sequence diagrams of session vs token flows. |
| 71 | JWT access + refresh tokens, cookies, role-based authorization | Secured endpoints | jwt.io debugger (header, payload, signature); DevTools Application, Cookies (HttpOnly and SameSite flags); Mermaid sequence of access and refresh token rotation. |
| 72 | **Advanced authentication:** OAuth2 and social login (Passport or Auth.js with Google/GitHub), OTP and email verification, password-reset flow, RBAC vs ABAC, session stores, account lockout and brute-force protection | Google login plus a secure password-reset flow | OAuth 2.0 Playground and DevTools Network redirect chain; Mermaid sequence of OAuth with PKCE; jwt.io for the ID token. |
| 73 | Security: `helmet`, rate limiting, input sanitization, NoSQL injection, OWASP basics | Hardened API | OWASP ZAP spider and alert tree against the API; Postman showing 429 and rate-limit headers; DevTools Network for security headers from helmet. |
| 74 | File upload (Multer + cloud storage), email sending, scheduled jobs; cloud storage (S3 or Cloudinary), streaming uploads and downloads | Upload + email integration | Cloud storage console showing the uploaded object; Postman multipart view; Mailpit or MailHog inbox for sent email. |
| 75 | Testing: Jest + Supertest, in-memory MongoDB | API test suite | Jest and Supertest HTML coverage report; VS Code Test Explorer tree; Compass to inspect in-memory data during a paused test. |
| 76 | Real-time basics: WebSockets and Socket.IO; caching with Redis (intro) | Live notification demo | Socket.IO Admin UI (clients, rooms, events); DevTools Network, WS frames; RedisInsight for cache keys and TTL. |
| 77 | **Production Node.js:** structured logging (pino/winston), error monitoring, Redis caching in depth (cache-aside, TTLs, invalidation), background queues with BullMQ, cron jobs, payment integration with Stripe webhooks, NestJS overview, microservice basics | Queue-based email job with BullMQ; Redis-cached endpoint; webhook handler | Bull Board UI for BullMQ queues (waiting, active, completed, failed); RedisInsight; Stripe CLI `listen` plus the Stripe Dashboard event log; pino-pretty logs. |
| 78 | Code review, bug fixes, Dockerize the API + **Backend assessment** | API completed | Docker Desktop containers and images view; `docker stats`; Postman test-run report; coverage report. |

---

# PHASE 4 – FRONTEND FRAMEWORK

## Module 4.1 – Angular **[Java · .NET]** (Days 104–127)

Angular only depends on the API contract, so the same 22 days serve both tracks. Java learners connect to their **Spring Boot Job Portal API**, and .NET learners connect to their **ASP.NET Core LMS API**. This module covers the full Angular Training Plan syllabus.

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 104 | **Angular and version history** (AngularJS → Angular 2+ → standalone and signals era); architecture and structure of Angular apps; setting up and running an app (Angular CLI, `ng new`, `ng serve`); standalone components; **classes, objects, constructors and access modifiers** in components; `NgModule` basics (declarations, imports, providers, bootstrap), feature/shared/core modules and how they differ from standalone, bootstrapping with `bootstrapApplication` | First component | Angular DevTools (component tree, properties, profiler); `ng serve` reload overlay; Mermaid diagram of the app bootstrap sequence; Angular version timeline. |
| 105 | Templates and data binding: interpolation, **property and attribute binding**, **class, style and event binding**, two-way binding | Interactive counter and form | Angular DevTools: edit component properties and watch bindings update; browser Elements for property vs attribute vs class and style binding. |
| 106 | Built-in control flow (`@if`, `@for`, `@switch`), `ngClass/ngStyle`, **built-in pipes and custom pipes** | Dynamic item list with a custom pipe | Angular DevTools component tree; Elements to watch `@for` DOM reuse with `track`; pipe output in the template. |
| 107 | Component communication: **`input`/`output` properties**, parent–child, lifecycle hooks | Reusable card component | Angular DevTools: inspect inputs and outputs of parent and child; Console log of lifecycle hook order; draw the parent and child event flow. |
| 108 | Signals, `computed`, `effect`; change detection basics | Signal-based shortlist | Angular DevTools profiler with change-detection highlighting; Console trace inside `effect()`; draw the signal dependency graph. |
| 109 | Directives (attribute/structural), **creating custom directives**, content projection, `ViewChild`, **view encapsulation** (Emulated, ShadowDom, None) | Custom highlight directive; encapsulation modes demo | Elements to see directive-applied classes and attributes; Elements showing Shadow DOM vs emulated `_ngcontent` attributes for view encapsulation. |
| 110 | **Advanced components and templates:** `ng-template`, `ng-container`, `ngTemplateOutlet`, `@HostListener`/`@HostBinding`, `ElementRef` and `Renderer2`, `ContentChild`/`ContentChildren`/`ViewChildren`, dynamic component creation (`ViewContainerRef`), lifecycle hooks in depth (`ngOnChanges`, `ngAfterViewInit`, `ngOnDestroy`), `ChangeDetectorRef`, `@let`, signal-based `input()`, `output()`, `model()` and `viewChild()` | Reusable tab component with templates; tooltip directive; dynamic modal loader | Angular DevTools component and injector trees; Elements to see projected content and embedded views; draw dynamic component creation. |
| 111 | Services and dependency injection, `inject()`, provider scopes | Shared data service | Angular DevTools Injector Tree; Console logging of provider instances (singleton vs per-component); Mermaid DI hierarchy diagram. |
| 112 | Routing and navigation I: routes, `router-outlet`, `routerLink`, route/query params, wildcard route | Multi-page SPA | Angular DevTools Router Tree; `withDebugTracing()` router event log; browser URL and history; draw the route config tree. |
| 113 | Routing II: lazy loading, **functional guards (Auth Guard)**, resolvers, child routes | Protected, lazy-loaded modules | `withDebugTracing()` logs for guards and resolvers; DevTools Network showing lazy chunk loading; Angular DevTools Router Tree. |
| 114 | Angular forms: **template-driven forms** and their validations | Contact form | Browser DevTools showing the form's validity classes (`ng-valid`, `ng-dirty`); Angular DevTools to inspect `NgModel` state. |
| 115 | Angular forms: **reactive (model-driven) forms** (`FormGroup`, `FormControl`, `FormArray`), validators, **custom regex validators** | Registration form with regex rules | Console or template debug output of `form.value` and `form.status` changing live; draw the FormGroup tree; Elements for validity classes. |
| 116 | **Advanced forms:** `FormBuilder`, typed reactive forms, nested groups and dynamic `FormArray` forms, cross-field and async validators (uniqueness check), `ControlValueAccessor` (custom form controls), `valueChanges`/`statusChanges`, patch and reset, file upload with progress, form-state UX (touched, dirty, pending) | Multi-step wizard form; custom star-rating control; async username-availability validator | Template debug panel showing nested form value and errors; draw the FormArray structure; DevTools Network for async validator calls. |
| 117 | Consuming HTTP services: `HttpClient`, external API calls (GET/POST/PUT/DELETE), interceptors, **error handling** | Connect to **your track's API** | DevTools Network: request, response, status and timing; Swagger UI of the target API; interceptor log lines drawn as a chain. |
| 118 | RxJS I: Observables, `subscribe`, `map/filter/tap`, `async` pipe, error handling (`catchError`, `retry`); `Subject`, `BehaviorSubject`, `ReplaySubject`, cold vs hot observables, `from`/`of`/`interval`/`timer` | Observable data streams | RxMarbles for each operator; `tap` logging of emissions; marble diagram of a Subject and BehaviorSubject; cold vs hot sketch. |
| 119 | RxJS II: `switchMap`, `debounceTime`, `combineLatest`, `forkJoin`, unsubscribe patterns; `mergeMap`, `concatMap`, `exhaustMap` (choosing the right flattening operator), `shareReplay`, `retry` with backoff, `takeUntilDestroyed`, `toSignal`/`toObservable` | Type-ahead search | RxMarbles for `switchMap`, `mergeMap`, `concatMap` and `exhaustMap`; DevTools Network cancelled requests in type-ahead; hand-drawn marble diagrams. |
| 120 | Auth: login, JWT storage, auth interceptor, guards, role-based UI | Login flow end-to-end | DevTools Network (401, refresh, retry); jwt.io decode; Mermaid sequence of login and the interceptor. |
| 121 | UI libraries: Angular Material or ng-bootstrap (tables, dialogs, snackbars); Angular CDK (overlay, drag-drop, virtual scroll), theming, Angular animations (`trigger`, `state`, `transition`, route animations) | Data table + dialog | Elements and the Accessibility tree for Material components; CDK drag-drop and virtual-scroll DOM size; Animations panel for Angular animations. |
| 122 | State management: service + signals/`BehaviorSubject`; NgRx overview | Centralized state | NgRx Store DevTools (action log and time travel) if NgRx is used; Angular DevTools for signal and BehaviorSubject state; state-flow diagram. |
| 123 | Performance: `OnPush`, `track`, `@defer`, lazy loading; SSR overview | Optimize a slow list | Angular DevTools Profiler (change-detection cycles, OnPush vs default); Chrome Performance flame chart; `source-map-explorer` or the esbuild bundle analyzer; Network waterfall for `@defer`. |
| 124 | **Introduction to Angular testing:** **Jasmine** test framework, **Karma** test runner (newer CLI versions also offer other runners such as Vitest), testing components and services, `HttpTestingController`; Testing Library, end-to-end testing with Playwright/Cypress (see Module 5.1), code coverage | Unit tests for a component and a service | Karma and Jasmine browser runner with the Debug view; lcov coverage HTML; Jasmine HTML reporter tree of suites and specs. |
| 125 | Environments, builds, i18n basics, folder architecture, ESLint; PWA and service worker (`@angular/pwa`), `ng build` budgets and bundle analysis, the esbuild builder, schematics, SSR hydration, zoneless change detection overview, upgrading with `ng update` | Production build | esbuild bundle analyzer or `source-map-explorer` treemap; Lighthouse; `ng build` budget warnings. |
| 126 | **Mini project (Day 1):** Admin dashboard – CRUD list, pagination, search against your API | Dashboard on live API | Angular DevTools plus Network waterfall on the live dashboard; Lighthouse. |
| 127 | **Mini project (Day 2):** Forms, validation, error handling, polish + **Angular assessment** | Completed SPA | Lighthouse and Angular DevTools Profiler as evidence; Karma coverage. |

## Module 4.1 – React **[MERN]** (Days 79–102)

All React work uses **TypeScript** and connects to the learner's own Express API from Day 93.

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 79 | React intro, Vite, JSX, components, project structure | First components | React DevTools Components tab (component tree, props); browser Elements to compare JSX with the rendered DOM; Vite dev-server error overlay. |
| 80 | Props, children, component composition | Reusable UI components | React DevTools: inspect props and children of each component; draw the component tree in Mermaid or on paper. |
| 81 | State with `useState`, event handling, controlled inputs | Interactive counter and form | React DevTools: change state live and watch re-renders; Settings, Highlight updates when components render. |
| 82 | Conditional rendering, lists and keys, lifting state up; fragments, children patterns | Filterable list | React DevTools highlight-updates and key warnings in the Console; Profiler to see which list items re-render. |
| 83 | `useEffect`, component lifecycle, data-fetching basics, cleanup | Fetch and display API data | Console logs of render, effect and cleanup order (StrictMode double invoke); DevTools Network for the fetch; React DevTools Profiler commit timeline. |
| 84 | **Mini project:** Movie/Weather app in React + TypeScript | Working app | React DevTools Components and Profiler; DevTools Network waterfall; Lighthouse. |
| 85 | `useRef`, `useMemo`, `useCallback`, custom hooks | Reusable hooks library | React DevTools Profiler (ranked chart before and after memoization); Hooks values in the Components tab; why-did-you-render logs. |
| 86 | **React internals and patterns:** virtual DOM and reconciliation, why keys matter, render and commit phases, refs and `forwardRef`, portals, controlled vs uncontrolled components, higher-order components, render props, compound components, `useReducer` patterns | Build a modal with a portal and a compound `Tabs` component | React DevTools Profiler flamegraph for render and commit phases; highlight-updates to see reconciliation; draw virtual-DOM diff trees; Elements showing portals moved in the DOM. |
| 87 | React Router: routes, params, nested routes, protected routes; `useNavigate`, `useSearchParams`, data-router loaders/actions overview, 404 routes | Multi-page SPA | React DevTools Components (route elements) and the URL bar and history; draw the nested route tree; DevTools Network for lazy chunks. |
| 88 | Context API, `useReducer`, when to use each | Theme and cart context | React DevTools shows context values and consumers; log reducer actions (action and state diff) to the Console. |
| 89 | Forms: React Hook Form + Zod, **regex validation** | Registration form | React Hook Form DevTool (`@hookform/devtools`) panel for field state; React DevTools to see controlled vs uncontrolled re-renders. |
| 90 | Data fetching: Axios/fetch, TanStack Query (caching, mutations); optimistic updates, infinite queries, pagination with TanStack Query | Query-powered list | TanStack Query Devtools (query cache, status, stale or fresh, refetch); DevTools Network for deduplication and background refetch. |
| 91 | Redux Toolkit I: store, slices, actions, selectors | Cart with Redux | Redux DevTools extension: action log, state diff and time travel. |
| 92 | Redux Toolkit II: async thunks, RTK Query; Zustand overview | API-backed store | Redux DevTools for the thunk lifecycle (pending, fulfilled, rejected) and RTK Query cache entries; Zustand with the devtools middleware in the same panel. |
| 93 | Auth flow: login, JWT/refresh handling, interceptors, role-based routes | Login flow end-to-end with your Express API | DevTools Application (cookies and storage) and Network (401, refresh, retry chain); jwt.io; Mermaid sequence of the refresh flow. |
| 94 | Styling: Tailwind CSS or Material UI / React-Bootstrap; CSS Modules, styled-components/Emotion overview, `clsx`, theming and dark mode, animations with Framer Motion | Styled dashboard components | DevTools Elements and Computed for Tailwind classes or hashed CSS Module class names; Device Toolbar for responsive and dark mode; Framer Motion animation in the Animations panel. |
| 95 | Performance: `React.memo`, lazy loading, `Suspense`, code splitting, virtualization | Optimize a slow list | React DevTools Profiler (flamegraph and ranked views); Chrome Performance flame chart; vite-bundle-visualizer or rollup-plugin-visualizer treemap for code splitting. |
| 96 | **React 18/19 features:** concurrent rendering, `useTransition`, `useDeferredValue`, `useId`, `useLayoutEffect`, `useImperativeHandle`, Suspense for data, Actions (`useActionState`, `useFormStatus`, `useOptimistic`), the `use` hook, React Compiler overview, React DevTools Profiler | Make a slow search input responsive with transitions; optimistic like button | React DevTools Profiler showing transitions keep input responsive; React Compiler Playground showing compiled output and memoization. |
| 97 | Testing: Vitest/Jest + React Testing Library | Component test suite | Vitest UI (`vitest --ui`) and coverage HTML; React Testing Library `screen.debug()` and Testing Playground to see queries. |
| 98 | Error boundaries, accessibility, i18n basics; `StrictMode`, error monitoring with Sentry | Accessible, resilient UI | Error boundary fallback UI; DevTools Accessibility tree and a Lighthouse or axe report; React DevTools to see the boundary tree. |
| 99 | TypeScript patterns in React: typing props/hooks/events, generics | Strictly typed components | VS Code hover and Go to Definition showing inferred prop and hook types; TS Playground for generic component types. |
| 100 | **Mini project (Day 1):** Admin dashboard – CRUD list, pagination, search against your API | Dashboard on live API | React DevTools Profiler on list pagination and search; Network waterfall against your API. |
| 101 | **Mini project (Day 2):** Forms, validation, error handling, polish | Completed dashboard | Lighthouse report and React DevTools Profiler after polish; Network tab for error-handling paths. |
| 102 | Code review + **React assessment** | Review feedback applied | Profiler summary and coverage report as review evidence. |

## Module 4.2 – Next.js **[MERN, optional]** (Days 103–107)

Recommended for learners targeting product companies and frontend-heavy roles; safe to skip for backend-leaning learners.

| Day | Topics | Hands-on Lab | Visualizer |
|---|---|---|---|
| 103 | Next.js App Router, file-based routing, layouts, Server vs Client Components; dynamic routes and route groups, `loading.tsx`/`error.tsx`/`not-found.tsx`, `next/link`, `next/font` | Multi-page Next.js app | `next build` route table (static, SSG and dynamic symbols); View Source vs the hydrated DOM; DevTools Network for RSC payloads. |
| 104 | Data fetching: SSR, SSG, ISR, caching and revalidation; `generateStaticParams`, caching layers and `revalidateTag`, streaming with Suspense | Rendering modes comparison | Network waterfall comparing SSR, SSG and ISR responses (headers and timings); `next build` output; host logs. |
| 105 | Route Handlers, Server Actions, forms; parallel and intercepting routes (overview), edge vs Node runtime | Form with server action | DevTools Network for the Server Action POST; React DevTools showing the Server vs Client component boundary; form pending states. |
| 106 | Auth (Auth.js), middleware, environment variables | Protected pages | Auth.js session cookie in DevTools Application; middleware redirect chain in Network; jwt.io for tokens. |
| 107 | SEO, metadata, image optimization, deployment on Vercel + **Next.js assessment**; self-hosting with Docker, `next.config`, bundle analysis | Deployed Next.js app | Lighthouse for SEO and performance; Next.js bundle analyzer; Open Graph or Twitter card preview tool; Docker image layers with `dive`. |

---

# PHASE 5 – INTEGRATION AND DEVOPS

## Module 5.1 – Integration, Testing and DevOps (8 days, all tracks)

Days: **Java/.NET 128–135**, **MERN 108–115** (103–110 if Next.js is skipped). Eight topics for everyone, with track-specific labs. The first (Linux and networking) comes before integration so learners understand servers, ports and TLS before they deploy.

| Phase Day | Topic | Java lab | .NET lab | MERN lab | Visualizer |
|---|---|---|---|---|---|
| 1 | Linux and networking essentials: shell commands, file permissions, processes, `ssh`, environment variables, ports and DNS, HTTP/HTTPS and TLS certificates, reverse proxy and load balancer concepts, `nginx` basics | Ubuntu VM or WSL; reverse-proxy the Spring Boot API with nginx | Reverse-proxy the ASP.NET Core API (Kestrel) with nginx | Express API behind nginx with a self-signed TLS certificate | `htop`, `ss -tulpn` and `tree`; `ssh -v` handshake output; `dig +trace` for the DNS path; Wireshark capture of a TLS handshake; a chmod calculator for permission bits; Mermaid diagram of client, nginx and app. |
| 2 | Full-stack integration: CORS, environment configs, API contracts, client generation | Angular ↔ Spring Boot ↔ SQL | Angular ↔ ASP.NET Core ↔ SQL | React ↔ Express ↔ MongoDB | DevTools Network (CORS and API calls); Swagger UI and OpenAPI client-generation output; Mermaid architecture diagram. |
| 3 | Git workflow (branching strategy), CI with GitHub Actions (build, test, lint); pre-commit hooks, semantic versioning, release tagging | Maven build + JUnit + Angular build | `dotnet test` + Angular build | Jest/Vitest + lint + build | GitHub Actions workflow run graph (jobs, steps, timings); `git log --graph`; branch-protection checks panel. |
| 4 | Testing strategy and quality gates: test pyramid, **end-to-end testing with Playwright/Cypress**, API tests with Postman/Newman, contract testing overview, load testing with k6/JMeter, code coverage, SonarQube/static analysis, test data management | Playwright E2E for the Angular login and Job Portal flow; Newman API suite; k6 load test | Playwright E2E for the Angular login and LMS flow; Newman API suite; k6 load test | Playwright E2E for the React login flow; Supertest API suite; k6 load test | Playwright Trace Viewer and UI Mode (time-travel DOM snapshots); Cypress Test Runner time travel; k6 web dashboard (`K6_WEB_DASHBOARD=true`); SonarQube or SonarCloud dashboard; Newman HTML report; coverage HTML. |
| 5 | Docker and docker-compose; multi-stage builds, image size, `.dockerignore`, health checks, container registries (Docker Hub, ACR/GHCR) | Spring Boot + SQL Server + Angular on nginx | ASP.NET Core + SQL Server + Angular on nginx | Express + MongoDB + React on nginx | Docker Desktop (containers, images, volumes, builds); `dive` layer explorer; `docker compose` service graph via docker-compose-viz; `docker stats`. |
| 6 | Deployment: cloud hosting and static hosting; Kubernetes concepts overview (pods, deployments, services, ingress; `kind`/minikube lab), Infrastructure as Code overview (Terraform/Bicep), environment promotion (dev, test, prod), blue-green and rolling deployments, feature flags | Azure App Service + Azure SQL (or equivalent) | Azure App Service + Azure SQL (or equivalent) | Render/Railway/Azure + MongoDB Atlas + Vercel | `kind` with k9s or Lens for pods, deployments and services; `terraform graph` piped to Graphviz or the VS Code Bicep Visualizer; cloud portal deployment history; blue-green traffic-split diagram. |
| 7 | Monitoring and observability: structured logging, metrics, distributed tracing, dashboards and alerts, Application Insights/Azure Monitor, Prometheus + Grafana, ELK/OpenSearch overview, health probes, SLIs/SLOs, incident basics | Actuator + Micrometer dashboard in Prometheus/Grafana | OpenTelemetry + Application Insights dashboard | `pino` logs + `prom-client` metrics + Sentry alerts | Grafana dashboards, Prometheus graph UI, Jaeger or Zipkin trace waterfall, Application Insights Application Map and Live Metrics, Kibana or OpenSearch Dashboards; draw an SLO error-budget chart. |
| 8 | Security hardening: OWASP Top 10, XSS, CSRF, injection (SQL/NoSQL), HTTPS, secrets management, monitoring; dependency scanning (Dependabot, `npm audit`, OWASP Dependency-Check), container image scanning (Trivy), secrets scanning, SAST/DAST overview | Spring Security checklist | ASP.NET Core security checklist | Helmet/rate-limit checklist + Sentry | OWASP ZAP alert tree; Trivy HTML report; GitHub Dependabot alerts and dependency graph; OWASP Dependency-Check HTML report; DevTools Security and Application panes for cookie flags; XSS demo in Elements. |

---

# PHASE 6 – CAPSTONE PROJECT

## Module 6.1 – Capstone (10 days)

Days: **Java/.NET 136–145**, **MERN 116–125** (111–120 if Next.js is skipped). Capstone Day 1 is the first day of the block.

### Java and .NET tracks

| Capstone Day | Activity | Java: Job Portal | .NET: LMS | Visualizer |
|---|---|---|---|---|
| 1 | Requirements, user stories, wireframes, ERD, API contract | Design document | Design document | Mermaid or draw.io for architecture, sequence and use-case diagrams; dbdiagram.io ERD; Figma or Excalidraw wireframes; Swagger Editor preview of the OpenAPI contract. |
| 2 | Finalize database, seed data, stored procedures | Jobs, Applications schema | Courses, Enrollments schema | SSMS Database Diagram and dbdiagram.io of the final schema; Actual Execution Plan on the seed-data queries. |
| 3 | Backend: authentication and roles (JWT) | Recruiter, Candidate, Admin | Instructor, Student, Admin | jwt.io or jwt.ms; Postman collection runner; Mermaid sequence of the auth flow. |
| 4 | Backend: core module I | Companies and Jobs | Courses and Lessons | Swagger UI and Postman runner; SQL logging (Hibernate show-sql or EF `LogTo`); SSMS to see rows. |
| 5 | Backend: core module II | Application workflow, resume upload | Enrollments, progress, quizzes | Swagger UI; SQL log; draw the application or enrollment state machine in Mermaid. |
| 6 | Angular: shell, layout, routing, auth screens | Login/register | Login/register | Angular DevTools (component and Router trees); DevTools Network; Mermaid route map. |
| 7 | Angular: listing and search | Job search with filters | Course catalog | Angular DevTools Profiler on lists; Network waterfall for search and filter calls; Lighthouse. |
| 8 | Angular: detail and user flows | Apply flow | Lesson player and progress | Angular DevTools; Elements for the lesson player or apply flow; Mermaid user-flow diagram. |
| 9 | Angular: role dashboards, unit and Playwright E2E tests, bug-bash | Recruiter dashboard | Instructor dashboard | Playwright Trace Viewer and UI Mode; Karma coverage; Angular DevTools Profiler. |
| 10 | Dockerize, CI/CD pipeline, deploy, monitoring dashboard, README, demo video, **capstone evaluation** | Live app + docs | Live app + docs | GitHub Actions run graph; Docker Desktop; Grafana or Application Insights dashboard; Lighthouse; demo video. |

### MERN track

| Capstone Day | Activity | Deliverable | Visualizer |
|---|---|---|---|
| 1 | Requirements, user stories, wireframes, schema design, API contract | Design document | Mermaid or draw.io architecture and sequence diagrams; Compass Schema tab or draw.io for the schema; Figma or Excalidraw wireframes; Swagger Editor. |
| 2 | MongoDB models, indexes, seed data | Data layer | Compass Schema and Indexes tabs; Explain Plan for the main queries. |
| 3 | Backend: authentication, refresh tokens, roles | Auth APIs | jwt.io; Postman collection runner; Mermaid sequence of the access and refresh flow. |
| 4 | Backend: core module I (Projects/Jobs) | Module APIs | Postman runner; Mongoose `debug` logs; Compass to see documents. |
| 5 | Backend: core module II (Tasks/Applications) + file upload | Module APIs | Postman multipart; Compass; Mermaid state diagram of task or application states. |
| 6 | Real-time: Socket.IO notifications/updates + API tests | Live updates + tested API | Socket.IO Admin UI and DevTools WebSocket frames; Jest and Supertest coverage report. |
| 7 | React: shell, layout, routing, auth screens | Shell + login | React DevTools Components and Router; DevTools Network; Mermaid route map. |
| 8 | React: feature screens I (listing, search, filters) | Working screens | React DevTools Profiler; Network waterfall; Lighthouse. |
| 9 | React: feature screens II (details, dashboards) + frontend and Playwright E2E tests | Working screens | Playwright Trace Viewer and UI Mode; Vitest coverage; React DevTools Profiler. |
| 10 | Dockerize, CI/CD pipeline, deploy, monitoring dashboard, README, demo video, **capstone evaluation** | Live app + docs | GitHub Actions run graph; Docker Desktop; Grafana or Sentry dashboard; Lighthouse; demo video. |

---

# PHASE 7 – CAREER PREPARATION

## Module 7.1 – Career Preparation (2 days, all tracks)

Days: **Java/.NET 146–147**, **MERN 126–127** (121–122 if Next.js is skipped).

| Phase Day | Topics | Deliverable | Visualizer |
|---|---|---|---|
| 1 | Resume, GitHub portfolio, LinkedIn; interview question bank for your track (Java / C# / MERN, SQL or MongoDB, Angular or React, OOP, REST); DSA revision (for learners who took optional Phase 0) or an intro to DSA (for those who did not), and system design basics | Polished resume + portfolio | Excalidraw or draw.io for practising system-design diagrams; Mermaid for architecture slides; review your GitHub and LinkedIn profile views. |
| 2 | Mock interviews, capstone presentation, retrospective and next-steps roadmap | Final presentation | Excalidraw whiteboard for mock interviews; screen-record dry runs (Python Tutor, debugger) to review explanation quality. |

---

# APPENDIX A – ASSESSMENT PLAN

| Checkpoint | Phase | Java Track | .NET Track | MERN Track |
|---|---|---|---|---|
| DSA (timed problem set + mock interview, optional) | 0 | D72 | D72 | D72 |
| Visualizer builds V1 and V2 (optional) | 0 | D22 and D54 | D22 and D54 | D22 and D54 |
| Foundation (responsive TS page + quiz) | 1 | Day 42 | Day 42 | Day 42 |
| Visualizer build V3 (Call Stack and Event Loop) | 1 | Day 28 | Day 28 | Day 28 |
| Database | 2 | Day 62 (SQL: 25 queries + schema design) | Day 62 (SQL) | Day 62 (MongoDB: queries, aggregation, modeling) + Day 65 (SQL Essentials) |
| Runtime and Memory (predict–run–compare quiz) | 3 | Day 80 (JVM) | Day 80 (.NET) | n/a |
| Visualizer build V4 (Garbage Collection and Heap) | 3 | Day 79 (Java) | Day 78 (.NET) | n/a |
| Backend (build and secure an API) | 3 | Day 103 | Day 103 | Day 78 |
| Frontend (CRUD UI with forms and auth) | 4 | Day 127 (Angular) | Day 127 (Angular) | Day 102 (React) |
| Next.js | 4 | n/a | n/a | Day 107 (optional) |
| Capstone evaluation (code review + demo + docs) | 6 | Day 145 | Day 145 | Day 125 |

**Grading suggestion:** Labs 25% · Assessments 35% · Capstone 40%. The four visualizer builds are graded inside Labs with the rubric in Appendix K.

---

# APPENDIX B – TAKING MORE THAN ONE TRACK

Learners who finish one track can add another without repeating shared content.

| Already completed | Adding | What to take | Approx. days |
|---|---|---|---|
| Java | .NET | C# by comparison to Java (5 days), Advanced C# (2 days), .NET Runtime and Memory (3 days), ASP.NET Core (21 days), Java ↔ .NET interop (3 days: shared JWT, cross-service calls, comparison cheat sheet) | ~34 |
| .NET | Java | Java by comparison to C# (5 days), Advanced Java (2 days), JVM Runtime and Memory (3 days), Spring Boot (21 days), Java ↔ .NET interop (3 days) | ~34 |
| Java or .NET | MERN | Node.js, Express, MongoDB, MERN backend, React, Next.js (Modules 2.1–2.3, 3.1, 4.1, 4.2 of MERN; skip Phase 1 and SQL Essentials) | ~62 |
| MERN | Java or .NET | SQL Server (20 days; the first 3 can be skipped because of SQL Essentials) + language, runtime and backend (41 days) + Angular (24 days) | ~82 |

---

# APPENDIX C – PREREQUISITES AND TOOLS

**All tracks:** Laptop with 8 GB+ RAM (16 GB recommended for Docker), VS Code, Git, Node.js, Chrome/Edge, GitHub account

| Track | Additional tools |
|---|---|
| Visualizer tools (all tracks, Appendix J) | Browser-based tools need no install. Installs by track: React DevTools, Redux DevTools and Angular DevTools browser extensions; RedisInsight, Mailpit, `dive`, k9s and Grafana/Prometheus (Docker); ILSpy, LINQPad (free edition) and PerfView for .NET; VisualVM, JDK Mission Control and Eclipse MAT for Java |
| Optional Phase 0 (all tracks) | Node.js or the browser console, VisuAlgo and Python Tutor, a practice account on LeetCode, HackerRank or GeeksforGeeks, a notebook or whiteboard for dry runs |
| Java | SQL Server Developer/Express + SSMS, JDK 21, Maven, IntelliJ IDEA Community, Docker Desktop, Postman/Newman, Playwright, k6, WSL or an Ubuntu VM |
| .NET | SQL Server Developer/Express + SSMS, .NET SDK 8+, Visual Studio Community, Docker Desktop, Postman/Newman, Playwright, k6, WSL or an Ubuntu VM |
| MERN | MongoDB Community + Compass (or Atlas free tier), SQL Server Express + SSMS (for Module 2.4), Postman/Newman, Docker Desktop, Redis, Playwright, k6, WSL or an Ubuntu VM |

---

# APPENDIX D – SUGGESTED REPOSITORY LAYOUT

```
fullstack-program/
├── README.md
├── curriculum/
├── phase-0-dsa-optional/
│   ├── 0.1-foundations/
│   ├── 0.2-arrays-strings/
│   ├── 0.3-searching-sorting/
│   ├── 0.4-hashing/
│   ├── 0.5-linked-lists-stacks-queues/
│   ├── 0.6-trees-heaps-tries/
│   ├── 0.7-advanced-data-structures/
│   ├── 0.8-graphs/
│   ├── 0.9-paradigms-greedy-backtracking-dp/
│   ├── 0.10-design-and-interview/
│   └── mistake-log.md
├── phase-1-common-foundation/
│   ├── 1.2-html/
│   ├── 1.3-css-bootstrap/
│   ├── 1.4-javascript-regex/
│   └── 1.6-typescript/
├── phase-2-data-server/
│   ├── mssql/                 # Java and .NET
│   ├── nodejs-express/        # MERN
│   ├── mongodb/               # MERN
│   └── sql-essentials/        # MERN
├── phase-3-backend/
│   ├── java-spring-boot/
│   ├── dotnet-aspnet-core/
│   └── mern-express-mongodb/
├── phase-4-frontend/
│   ├── angular/               # Java and .NET
│   ├── react/                 # MERN
│   └── nextjs/                # MERN, optional
├── phase-5-devops/
├── phase-6-capstone/
│   ├── java-job-portal/
│   ├── dotnet-lms/
│   └── mern-task-board/
└── phase-7-career/
```

---

# APPENDIX E – ANGULAR TRAINING PLAN COVERAGE MAP

Where each topic from the *Angular Training Plan* appears in this curriculum (assignments excluded).

| Training plan area | Topics | Where covered |
|---|---|---|
| **HTML, CSS, Bootstrap** (prerequisites) | All | Modules 1.2 and 1.3 (Days 3–12) |
| **JavaScript** | Introduction, basic syntax and comments, declarations, literals, expressions and operators, popup boxes | Day 13 |
| | Loops and iteration | Day 14 |
| | Functions, variable scope, hoisting, strict mode | Day 15 |
| | Data structures and types, typed arrays | Days 13, 16, 23 |
| | Objects, numbers and dates | Day 17 |
| | DOM manipulation, popups (`window.open`) | Day 20 |
| | JavaScript events | Day 21 |
| | Regular expressions | Days 29–31 |
| | Event loop, memory management | Day 24 |
| | Debugging | Day 27 |
| **TypeScript – basics and types** | What/why/installing/workspace, numbers and booleans, explicit types, arrays, understanding the created JS | Day 32 |
| | Tuples, enums, `any`, `never`, nullable types, function types, type aliases, union types, runtime type checks | Day 33 |
| **TypeScript – compiler** | How code gets compiled, behavior on errors, source maps, avoiding implicit `any`, more options, TS 2.0 improvements | Day 34 |
| **TypeScript and ES6** | Compatibility, `let/const`, block scope, arrow functions and variations, default parameters, spread, rest, destructuring, template literals, other ES6 features | Days 15, 16, 23, 34 |
| **TypeScript – classes** | Properties, methods, access modifiers, inheritance and constructors, getters/setters | Day 35 |
| | Static members, abstract classes, private constructors and singletons, `readonly` | Day 36 |
| **TypeScript – namespaces and modules** | Namespaces, multiple files, imports, limitations, modules, loading, import/export, namespaces vs modules | Day 37 |
| **TypeScript – generics** | All generics topics | Day 38 |
| **TypeScript – decorators** | Class, factories, useful decorator, multiple, method, property, parameter | Day 40 |
| **Angular – week 1** | Version history, architecture and structure, setup, running, classes, objects, constructor, components, access modifiers | Day 104 |
| | Templates and directives | Days 105–106, 109 |
| **Angular – week 2** | Template-driven forms, model-driven (reactive) forms, validations | Days 114–115 |
| | Property and attribute binding, class/style/event binding, two-way binding | Day 105 |
| | Pipes and custom pipes | Day 106 |
| | Services, dependency injection | Day 111 |
| | Observables, error handling | Days 117–119 |
| **Angular – week 3** | Input/output properties | Day 107 |
| | View encapsulation, custom directives | Day 109 |
| | Consuming HTTP services, external API calls | Day 117 |
| | Security (Auth Guard), routing and navigation | Days 112–113, 120 |
| **Angular – week 4** | Introduction to Angular testing, Jasmine, Karma, testing components and services | Day 124 |

---

# APPENDIX F – .NET RUNTIME, MEMORY AND CORE CONCEPTS COVERAGE MAP

Where each topic from the *.NET Runtime, Memory & Core Concepts Deep Guide* appears in the .NET track (assignments excluded). The Java track covers the equivalent JVM topics in Days 78–80.

| Guide chapter | Topics | Where covered (.NET track) |
|---|---|---|
| **1. CLR and JIT compilation** | Roslyn, CIL, metadata, assemblies, CLR, JIT, tiered compilation, ReadyToRun, Native AOT, `BadImageFormatException`, ILSpy, `.deps.json`/`.runtimeconfig.json` | Day 63 |
| **2. Garbage collection** | Managed heap, GC roots, reachability, collection, compaction, workstation vs server and concurrent GC, pinning, `WeakReference<T>`, retention leaks, why `GC.Collect()` is not a fix, `dotnet-counters`, `dotnet-gcdump` | Day 78 |
| **3. Generations and LOH** | Gen 0/1/2, promotion, ephemeral generations, LOH, allocation pressure, LOH fragmentation, `GC.GetGeneration` | Day 78 |
| **4. Value vs reference types** | Copy semantics, identity, mutation, aliasing, `ReferenceEquals`, small immutable structs, `string` behaviour | Days 65, 68 |
| **5. Boxing and unboxing** | Implicit boxing, explicit unboxing, `InvalidCastException`, hidden boxing, generics vs object-based collections, `box`/`unbox.any` in CIL | Day 69 |
| **6. Stack vs heap** | Call stack, frames, managed heap, references, recursion, `StackOverflowException`, JIT registers and escape analysis (implementation details) | Day 66 |
| **7. `Span<T>` and `Memory<T>`** | Views, slicing, contiguous memory, `ReadOnlySpan<T>`, `Memory<T>` across `await`, ownership, pooled-buffer corruption, BenchmarkDotNet | Day 79 |
| **8. `ref struct` and `stackalloc`** | Escape rules, lifetime, bounds, safe maximum sizes, `ArrayPool<T>`, clearing sensitive data | Day 79 |
| **9. `IDisposable` and `using`** | `using` statement/declaration (Day 69), dispose pattern, ownership, `ObjectDisposedException`, `IAsyncDisposable`, `await using`, handle/connection exhaustion | Days 69, 80 |
| **10. Finalizers** | `~Type`, finalization queue, F-reachable, `SuppressFinalize`, `SafeHandle`, blocked finalizer thread | Day 80 |
| **Cross-cutting** | Stable rules vs implementation details; measure-before-optimising loop; verification tools (BenchmarkDotNet, `dotnet-counters`, `dotnet-gcdump`, PerfView, ILSpy); predict–run–compare–explain study routine | Days 63, 78–80 (all labs) |

---

# APPENDIX G – GAP ANALYSIS: TOPICS ADDED BEYOND THE SOURCE DOCUMENTS

After the Angular and .NET guides were merged in, every other technology was audited against what Java, .NET and MERN employers typically expect. **New day** means a dedicated day was inserted. **Folded** means the topics were added to an existing day. Days heavily loaded by folded topics are marked **(dense)**: allow extra time or treat the last items as self-practice.

| Technology | Topics added | Where | How |
|---|---|---|---|
| **Orientation and Git** | SDLC, Agile/Scrum, Jira-style boards, code review; merge-conflict resolution, `stash`, `reset` vs `revert`, `cherry-pick`, tags, `rebase` basics, GitHub Issues/Projects | Days 1–2 | Folded |
| **HTML** | `<!DOCTYPE>`, UTF-8, block vs inline, validation; more form elements; ARIA, keyboard navigation, WCAG, `details`/`dialog`/`template`/`picture`, SVG and `canvas`; script loading (`defer`/`async`), HTML5 API overview | Days 3–6 | Folded |
| **CSS** | Attribute selectors, combinators, `:is`/`:where`/`:has`, `box-sizing`, reset, `@font-face`; `@keyframes`, transforms, `calc`/`clamp`, BEM; container queries, dark mode | Days 8–11 | Folded (Day 9 is **dense**) |
| **Bootstrap** | Alerts, badges, tabs, dropdowns, offcanvas, collapse, list groups, pagination, breadcrumbs, spinners, progress, tooltips/popovers, icons, `data-bs-*` JS API, Sass customization overview | Day 12 | Folded (**dense**) |
| **JavaScript** | **Prototypes and `this`**: prototype chain, `new`, `call`/`apply`/`bind`, property descriptors, `freeze`/`seal`, deep copy, `Intl`, custom errors | Day 18 | **New day** |
| | **Advanced async and browser APIs**: Promise combinators, `AbortController`, async iteration, microtasks, Web Workers, `IntersectionObserver`/`MutationObserver`/`ResizeObserver`, WebSocket, SSE, IndexedDB, PWA overview, History API | Day 26 | **New day** |
| | Primitive types (`BigInt`, `Symbol`), string and array method toolkits, recursion, DOM safety (`innerHTML` vs `textContent`), event details, generators, `WeakMap`/`WeakSet`, tagged templates, `FormData`, `URL`, CORS | Days 13, 15, 16, 20, 21, 23, 25 | Folded |
| **Regex** | Named groups, `u`/`s`/`y` flags, `lastIndex` pitfalls | Day 30 | Folded |
| **TypeScript** | **Advanced types**: `keyof`, `typeof`, mapped, conditional and template-literal types, `infer`, discriminated unions, `as const`, `satisfies`, overloads, `.d.ts` and `@types`, `paths`/project references | Day 39 | **New day** |
| **MS SQL Server** | **Advanced T-SQL objects**: `PIVOT`/`UNPIVOT`, JSON and XML, `MERGE` pitfalls, `SEQUENCE`, computed columns, `hierarchyid`, full-text search | Day 53 | **New day** |
| | **DBA basics**: backup types, recovery models, point-in-time restore, `DBCC`, SQL Agent, `bcp`/bulk load, SSIS overview, partitioning, Always On/log shipping/replication, Azure SQL, Extended Events | Day 61 | **New day** |
| | Data types in depth, collation, referential actions, `OUTPUT`/`SCOPE_IDENTITY`, `STRING_AGG`/`STRING_SPLIT`/`TRY_CAST`, `ROLLUP`/`CUBE`/`GROUPING SETS`, `APPLY`, join algorithms, window frames/`NTILE`, filtered/covering indexes, columnstore, `sp_executesql`, `THROW`, TVPs, `INSTEAD OF` triggers, temporal tables, CDC, snapshot isolation, savepoints, parameter sniffing, DMVs, row-level security, masking, TDE/Always Encrypted | Days 43–60 (spread across the module) | Folded |
| **Node.js** | `process`, `util.promisify`, `child_process`, `worker_threads`, `cluster`, `crypto`, `zlib`, graceful shutdown, `EventEmitter` patterns, `pm2` | Days 43–45 | Folded |
| **Express** | **API design and performance**: versioning, content negotiation, HTTP caching/ETag, compression, cursor pagination, idempotency, **GraphQL overview** | Day 53 | **New day** |
| | Static files, `Router`, response helpers, sessions and cookies, `morgan`, `compression` | Days 48–49 | Folded |
| **MongoDB** | **MongoDB in production**: replica sets, sharding, read/write concerns, transactions, change streams, schema validation, geospatial, GridFS, capped/time-series collections, RBAC, `mongodump`/`mongorestore`, Atlas Search | Day 61 | **New day** |
| | BSON types, `$graphLookup`, `$merge`/`$out`, `$setWindowFields`, `$unionWith` | Days 54, 58 | Folded |
| **MERN backend** | **Advanced authentication**: OAuth2/social login, OTP, password reset, RBAC vs ABAC, session stores, brute-force protection | Day 72 | **New day** |
| | **Production Node.js**: structured logging, Redis caching in depth, BullMQ queues, cron, Stripe webhooks, NestJS overview, microservice basics | Day 77 | **New day** |
| **React** | **Internals and patterns**: virtual DOM, reconciliation, keys, refs, `forwardRef`, portals, controlled vs uncontrolled, HOC/render props/compound components | Day 86 | **New day** |
| | **React 18/19**: concurrent rendering, transitions, `useDeferredValue`, `useId`, `useLayoutEffect`, `useImperativeHandle`, Suspense, Actions, `useOptimistic`, `use`, React Compiler, Profiler | Day 96 | **New day** |
| | Router hooks, TanStack Query optimistic/infinite queries, CSS Modules, styled-components, Framer Motion, `StrictMode`, Sentry | Days 87, 90, 94, 98 | Folded |
| **Next.js** | Dynamic routes, route groups, `loading`/`error` files, `next/font`, `generateStaticParams`, `revalidateTag`, streaming, parallel/intercepting routes, edge runtime, Docker self-hosting | Days 103–107 | Folded |
| **Java** | **Java Core II**: inner/anonymous classes, immutability, `BigDecimal`, `Scanner`, `switch` patterns, string internals, regex, wildcards, `PriorityQueue`/`Deque`, `Collections`/`Arrays`, serialization | Day 76 | **New day** |
| | **Java Core III**: annotations, **reflection**, `ClassLoader`, SLF4J, `HttpClient`, locks, atomics, `ConcurrentHashMap`, `ThreadLocal`, virtual threads, JPMS | Day 77 | **New day** |
| **Spring Boot** | **Spring core internals**: bean lifecycle/scopes, `@Configuration`, `@ConfigurationProperties`, auto-configuration and starters, events, Lombok | Day 84 | **New day** |
| | **Advanced JPA/Hibernate and transactions**: `@Transactional` rules, Specifications, projections, `@EntityGraph`, auditing, `@Version`, caching, inheritance mapping | Day 89 | **New day** |
| | **Advanced Spring Security**: OAuth2/OIDC, resource server, social login, refresh tokens, `@PreAuthorize`, security tests | Day 95 | **New day** |
| | **Messaging and microservices**: Kafka/RabbitMQ, outbox, Spring Cloud, Resilience4j, Micrometer/Prometheus, tracing, WebSocket, WebFlux/GraphQL overviews | Day 102 | **New day** |
| | `@SpringBootTest`, `@MockitoBean`, JaCoCo, Redis caching, `@Async`/`@Scheduled`, file streaming, `RestClient`/Feign | Days 97–99 | Folded |
| **C# / .NET** | **C# Core II**: `partial`/`sealed`/`static`, indexers, operator overloading, constraints and variance, tuples, local functions, `yield`, `decimal`, `Regex`, time zones, `Lazy<T>` | Day 76 | **New day** |
| | **C# Core III**: attributes, **reflection**, `dynamic`, expression trees, `IQueryable`, `lock`/`Interlocked`/`SemaphoreSlim`, `Parallel`/PLINQ, `Channel<T>`, `ValueTask`, source generators | Day 77 | **New day** |
| **ASP.NET Core** | **Internals**: Kestrel/hosting, DI lifetimes, filters, binders, formatters, routing constraints, API versioning, rate limiting, output caching, endpoint filters, Worker Services | Day 85 | **New day** |
| | **Advanced EF Core**: change tracking, `IQueryable` vs `IEnumerable`, concurrency tokens, global filters and soft delete, interceptors, inheritance strategies, owned types, compiled/split queries, `ExecuteUpdate` | Day 89 | **New day** |
| | **Advanced security**: OAuth2/OIDC, Entra ID/MSAL, refresh tokens, authorization handlers, Data Protection, CSP, Key Vault | Day 95 | **New day** |
| | **Messaging, microservices and observability**: RabbitMQ/Service Bus, MassTransit, YARP, gRPC, OpenTelemetry, Application Insights, Hangfire, Aspire, GraphQL overview | Day 102 | **New day** |
| | Identity details (2FA, confirmation, reset), Redis `IDistributedCache`, Testcontainers, Coverlet | Days 92, 93, 97, 98 | Folded |
| **Angular** | **Advanced components and templates**: `ng-template`, `ngTemplateOutlet`, host bindings, `Renderer2`, content/view queries, dynamic components, lifecycle depth, signal inputs/`model()` | Day 110 | **New day** |
| | **Advanced forms**: `FormBuilder`, typed forms, dynamic `FormArray`, cross-field and async validators, `ControlValueAccessor` | Day 116 | **New day** |
| | `NgModule`s (legacy apps), RxJS subjects and flattening operators, `toSignal`, CDK, animations, PWA, build budgets, schematics, SSR hydration, zoneless overview | Days 104, 118, 119, 121, 124, 125 | Folded |
| **DevOps** | **Linux and networking essentials**: shell, permissions, `ssh`, ports/DNS, TLS, reverse proxy, load balancers, `nginx` | Phase 5, day 1 | **New day** |
| | **Testing strategy and quality gates**: test pyramid, **E2E with Playwright/Cypress**, Newman, contract tests, k6 load testing, coverage, SonarQube | Phase 5, day 4 | **New day** |
| | **Monitoring and observability**: structured logging, metrics, tracing, dashboards, alerts, App Insights, Prometheus/Grafana, ELK overview, SLIs/SLOs | Phase 5, day 7 | **New day** |
| | Pre-commit hooks, SemVer, multi-stage Docker builds, registries, Kubernetes and IaC overview, blue-green/rolling deploys, feature flags, Dependabot, Trivy, secrets scanning, SAST/DAST | Phase 5, days 3, 5, 6, 8 | Folded |
| **Capstones** | Playwright E2E tests, CI/CD pipeline, monitoring dashboard | Phase 6, days 9–10 | Folded |
| **Data structures and algorithms** | A complete DSA syllabus: complexity and amortized analysis, recursion, math and bit manipulation, arrays and strings, searching and sorting (all classic sorts), hashing, linked lists, stacks and queues, trees, BSTs, AVL, heaps, tries, segment and Fenwick trees, Union-Find, graphs (BFS/DFS, topological sort, shortest paths, MST, SCC, bridges, flow overview), divide and conquer, greedy, backtracking, dynamic programming (all major families), string algorithms, randomised algorithms and complexity theory, designing data structures, real-world uses, language collections, interview strategy | Phase 0, D1–D72 (checklist in Appendix H) | **New optional phase** |
| **Visualizers (all technologies)** | A Visualizer column on every day table naming a code-execution, memory, data-structure, query-plan or request-flow visualizer; four required builds: V1 sorting and searching, V2 graph and pathfinding, V3 call stack and event loop, V4 garbage collection and heap | Every day table; builds at D19–D22, D48–D54, Day 28 and Days 78–79 (Appendix K) | **New column**, folded into existing lab time |

## Deliberately not added

- **Mobile frameworks** (React Native, Flutter, MAUI) and **AI/LLM integration:** outside the three tracks as defined.
- **Cloud certification content** (AZ-900, AWS CLF): Phase 5 gives practical cloud basics, not exam coverage.
- **A custom visualizer for every topic:** only four are built by learners (Appendix K). Every other day uses an existing tool or technique named in its Visualizer column.


---

# APPENDIX H – DSA TOPIC CHECKLIST (PHASE 0)

Use this to confirm that every DSA topic is covered. **D** numbers are Phase 0 days.

| Area | Topics | Day |
|---|---|---|
| **Foundations** | Problem-solving process, pseudocode, dry runs; data structure vs ADT, classification, memory model, stack vs heap | D1 |
| | JavaScript quick-start, input handling, test harness | D2 |
| **Complexity** | Big-O, Omega, Theta, best/average/worst case, growth rates | D3 |
| | Space complexity, constraints → complexity, amortized analysis, recurrences, Master theorem | D4 |
| **Recursion** | Call stack, base case, recursion tree, tail recursion, recursion → iteration, Hanoi | D5 |
| | Pick/not-pick, subsequences, memoization intro | D6 |
| **Math and bits** | GCD, LCM, primes, sieve, factorisation, modular arithmetic, fast power, number bases | D7 |
| | Combinatorics, nCr, Pascal's triangle, bitwise operators, bit tricks, bitmasks | D8 |
| **Arrays** | Static and dynamic arrays, rotate, reverse, 2D arrays | D9 |
| | Prefix sums, difference arrays, Kadane, product except self | D10 |
| | Dutch flag, move zeros, Boyer-Moore, next permutation, cyclic sort | D11 |
| | Two pointers | D12 |
| | Sliding window (fixed and variable) | D13 |
| | Matrix traversal, spiral, rotate, 2D prefix sums | D14 |
| **Strings** | Immutability, string builder, Unicode, anagrams, palindromes, compression, big-number strings | D15 |
| | KMP, Z-algorithm, Manacher, suffix array overview | D66 |
| **Searching** | Linear, binary, lower/upper bound, jump, interpolation, exponential, ternary | D16 |
| | Rotated array, peak element, 2D matrix search, median of two sorted arrays | D17 |
| | Binary search on the answer | D18 |
| **Sorting** | Bubble, selection, insertion, shell | D19 |
| | Merge sort, count inversions | D20 |
| | Quick sort, quickselect, 3-way partition, introsort/TimSort overview | D21 |
| | Counting, radix, bucket, lower bound, comparators, stable sorting, interval sorting | D22 |
| | Heap sort | D41 |
| **Hashing** | Hash functions, collisions, chaining, open addressing, load factor | D23 |
| | Frequency counting, two sum, anagrams, duplicates | D24 |
| | Prefix sum + hash, longest consecutive sequence, rolling hash | D25 |
| | Bloom filter, consistent hashing | D25, D69 |
| **Linked lists** | Singly linked list, dummy node | D26 |
| | Reversal, merge, middle, remove nth | D27 |
| | Floyd cycle detection, intersection, palindrome, sort list, random pointer | D28 |
| | Doubly and circular lists, skip list | D29 |
| **Stacks** | Stack ADT, balanced brackets, min stack | D30 |
| | Infix/postfix, shunting-yard, calculators, recursion with an explicit stack | D31 |
| | Monotonic stack | D32 |
| **Queues** | Queue, circular queue, deque, queue using stacks, monotonic deque | D33 |
| | Priority queue | D41–D42 |
| **Trees** | Terminology, types, DFS and BFS traversals | D34 |
| | Iterative traversal, Morris, views, zigzag, boundary | D35 |
| | Height, diameter, balanced, symmetric, path sum | D36 |
| | LCA, max path sum, construct and serialize, flatten | D37 |
| | BST insert, search, delete, validate, kth smallest | D38 |
| | BST iterator, sorted array → BST, recover BST, trim | D39 |
| | AVL, red-black overview, splay, treap | D40 |
| | Tries, XOR trie, radix trie | D43 |
| **Heaps** | Binary heap, build-heap, heap sort | D41 |
| | Top K, merge K lists, two-heap median, scheduling | D42 |
| **Advanced structures** | Segment tree, lazy propagation | D44 |
| | Fenwick tree, sparse table, sqrt decomposition, interval tree, B-tree/B+ tree | D45 |
| | Disjoint set union | D46 |
| **Graphs** | Representations, terminology, modelling | D47 |
| | BFS, multi-source BFS | D48 |
| | DFS, components, flood fill | D49 |
| | Cycle detection, bipartite graphs | D50 |
| | Topological sort, SCC | D51 |
| | 0-1 BFS, Dijkstra, Bellman-Ford | D52 |
| | Floyd-Warshall, A*, MST (Kruskal, Prim) | D53 |
| | Bridges, articulation points, Eulerian path, max-flow, colouring, TSP, 2-SAT overview | D54 |
| **Paradigms** | Divide and conquer, Master theorem applications | D55 |
| | Greedy (activity selection, Huffman, intervals, jump game) | D56–D57 |
| | Backtracking (subsets, permutations, N-Queens, Sudoku) | D58–D59 |
| | Dynamic programming: 1D, knapsack, grids, LIS, strings, stocks, intervals, trees, bitmask | D60–D65 |
| **Theory** | Randomised algorithms, reservoir sampling, P/NP, approximation, online algorithms | D67 |
| **Design** | LRU, LFU, rate limiter, iterator design, all-O(1) structure | D68 |
| **Real-world use** | Bloom filter, count-min sketch, HyperLogLog, skip list, geohash, quadtree, inverted index, DSA in databases, caches, brokers, routing | D69 |
| **Language collections** | JavaScript, Java and .NET built-ins, complexities and internals | D70, Appendix I |
| **Interview skills** | Pattern recognition, strategy, mock interviews, assessment | D71–D72 |

---

# APPENDIX I – BUILT-IN COLLECTIONS BY LANGUAGE (FOR D70)

Typical costs. "Avg" is average case. Always check the documentation for the exact version you use.

| Structure | JavaScript | Java | C# / .NET | Typical cost |
|---|---|---|---|---|
| Dynamic array | `Array` | `ArrayList` | `List<T>` | Index O(1), append amortized O(1), insert or remove in the middle O(n), search O(n) |
| Linked list | none built in | `LinkedList` | `LinkedList<T>` | Insert or remove at a known node O(1), by index O(n) |
| Hash map | `Map` (also plain objects) | `HashMap` | `Dictionary<K,V>` | Get, put, remove O(1) avg, O(n) worst (Java treeifies long bins) |
| Hash set | `Set` | `HashSet` | `HashSet<T>` | Add, contains, remove O(1) avg |
| Sorted map | none built in | `TreeMap` (red-black tree) | `SortedDictionary<K,V>` (red-black tree), `SortedList<K,V>` (array-based) | O(log n) for tree-based versions |
| Sorted set | none built in | `TreeSet` | `SortedSet<T>` | O(log n) |
| Priority queue (heap) | none built in (write your own) | `PriorityQueue` (binary heap) | `PriorityQueue<TElement,TPriority>` (.NET 6+) | Insert and remove-min O(log n), peek O(1) |
| Stack | array `push`/`pop` | `ArrayDeque` (preferred over legacy `Stack`) | `Stack<T>` | Push, pop, peek O(1) |
| Queue | array with an index pointer or a custom queue (`shift()` can be O(n)) | `ArrayDeque` or `LinkedList` via `Queue` | `Queue<T>` | Enqueue and dequeue O(1) |
| Deque | none built in | `ArrayDeque` | no array-based deque in the base library; `LinkedList<T>` is the usual substitute | Both ends O(1) |
| String builder | array of parts, then `join` | `StringBuilder` | `StringBuilder` | Append amortized O(1) |
| Bit set | typed arrays, `BigInt` | `BitSet` | `BitArray` | Bit access O(1) |
| Thread-safe map | none (single-threaded event loop) | `ConcurrentHashMap` | `ConcurrentDictionary<K,V>` | Same big-O as the hash map, with synchronization overhead |
| Immutable list | `Object.freeze` | `List.of`, unmodifiable wrappers | `ImmutableList<T>` (System.Collections.Immutable) | Updates create new versions |
| Sorting | `Array.prototype.sort` (stable; default compares as strings) | `Arrays.sort`: primitives dual-pivot quicksort, objects TimSort (stable) | `Array.Sort` / `List.Sort` introsort (not stable), LINQ `OrderBy` (stable) | O(n log n) |

---

# APPENDIX J – VISUALIZER CATALOG

Every Visualizer cell in the day tables uses one or more of these tools or techniques. "Used in" lists modules, not days, so the catalog stays correct when days move. Web tools are community-maintained and can change or disappear: if one is unavailable, use the fallback named in the cell (console tracing with `console.table`, a debugger, or a hand-drawn diagram).

| Category | Tool | What it shows | Access | Used in |
|---|---|---|---|---|
| Code execution | **Python Tutor** (pythontutor.com) | Step-by-step frames, variables, heap objects and references for Python, JavaScript, TypeScript, Java, C and C++ (not C#) | Free, browser | Phase 0; 1.4; 1.6; 3.1 Java |
| Code execution | **Chrome or Edge DevTools** | Sources debugger (Scope, Call Stack, Watch, async stacks), Memory (heap snapshots, Memory Inspector), Performance flame chart, Network waterfall, Elements and Computed box model, Application storage, Animations, Accessibility tree, Coverage | Free, built in | Phases 0–7 |
| Code execution | **JS Visualizer 9000** (jsv9000.app) and **Loupe** (latentflip.com/loupe) | Call stack, microtask queue, task queue and Web APIs animating while code runs | Free, browser | 1.4; 2.1 Node.js |
| Code execution | **AST Explorer** (astexplorer.net), **TS AST Viewer** (ts-ast-viewer.com) | How source code is parsed into a syntax tree | Free, browser | 1.4; 1.6 |
| Code execution | **TypeScript Playground** (typescriptlang.org/play) | Emitted JavaScript, `.d.ts` output, inferred types on hover, compiler-option effects | Free, browser | 1.6; 4.1 React |
| Code execution | **Visual Studio and VS Code debuggers** | Locals, Watch, Call Stack, Memory window, Tasks, Parallel Stacks and Parallel Watch (Visual Studio), Diagnostic Tools snapshots | Free (Community editions) | 3.1 and 3.2 .NET |
| Code execution | **IntelliJ IDEA debugger** | Variables, Threads, Type Hierarchy, Trace Current Stream Chain; UML and Spring diagrams need the Ultimate edition | Community free; some features paid | 3.1 and 3.2 Java |
| Code execution | **SharpLab** (sharplab.io) | C# lowered to simpler C#, IL and JIT assembly; async and iterator state machines | Free, browser | 3.1 .NET |
| Code execution | **ILSpy** | Decompile assemblies and read IL | Free | 3.1 .NET |
| Code execution | **javap, jclasslib, JITWatch** | JVM bytecode, constant pool and JIT compilation decisions | Free | 3.1 Java |
| Code execution | **LINQPad** | Query results and the generated code or SQL | Free edition and paid | 3.1 .NET |
| Algorithms | **VisuAlgo** (visualgo.net) | Sorting, linked lists, stacks and queues, hash tables, heaps, BST and AVL, union-find, graph traversal, shortest paths, minimum spanning trees, network flow, segment and Fenwick trees, recursion trees | Free, browser | Phase 0 |
| Algorithms | **USFCA Data Structure Visualizations** (cs.usfca.edu/~galles/visualization/Algorithms.html) | Stacks, queues, lists, BST, AVL, red-black, B and B+ trees, heaps, tries, hashing, graphs, sorting, skip lists, disjoint sets | Free, browser | Phase 0 |
| Algorithms | **Algorithm Visualizer** (algorithm-visualizer.org) | Code-driven animations for sorting, searching, graphs, DP and backtracking | Free, browser | Phase 0 |
| Algorithms | **Desmos** (desmos.com/calculator) | Plots of growth curves and recurrences | Free, browser | Phase 0 |
| Diagrams | **Mermaid Live Editor** (mermaid.live), **draw.io**, **Excalidraw**, **PlantUML**, **dbdiagram.io** | Sequence, flow, class, state, architecture and ER diagrams | Free | Phases 0–7 |
| Browser and UI | **Specificity Calculator** (specificity.keegan.st), **CSS Diner**, **Flexbox Froggy**, **CSS Grid Garden**, **cubic-bezier.com** | Selector weight, selector practice, flexbox and grid practice, easing curves | Free, browser | 1.3 |
| Browser and UI | **Lighthouse, axe DevTools, WAVE** | Performance, SEO and accessibility audits | Free | 1.2; 1.7; 4.1; 4.2; 5.1 |
| Browser and UI | **regex101**, **Regexper**, **RegExr** | Match explanation, step-by-step regex debugger, railroad diagrams | Free, browser | 1.5 |
| Browser and UI | **JSON Crack** (jsoncrack.com) | JSON as a graph | Free, browser | 1.4; 2.1; 3.1 .NET |
| Git | **Learn Git Branching** (learngitbranching.js.org), `git log --graph`, VS Code Git Graph, GitHub network graph | Commit graph, branching, merging, rebasing | Free | 1.1 |
| Auth | **jwt.io**, **jwt.ms**, **OAuth 2.0 Playground** (oauth.com/playground), **OpenID Connect playground** (openidconnect.net) | Token structure and the OAuth and OIDC flows | Free, browser | 3.2; 3.1 MERN |
| Angular | **Angular DevTools** (browser extension) | Component tree, injector tree, router tree and profiler | Free | 4.1 Angular |
| Angular | **RxMarbles** (rxmarbles.com) | Marble diagrams for RxJS operators | Free, browser | 4.1 Angular |
| Angular | `withDebugTracing()`, **source-map-explorer**, **esbuild bundle analyzer** (esbuild.github.io/analyze) | Router events, bundle treemaps | Free | 4.1 Angular |
| React | **React DevTools** (Components and Profiler), **Redux DevTools**, **TanStack Query Devtools**, `@hookform/devtools` | Component tree, render highlighting, flamegraphs, action log and time travel, query cache | Free | 4.1 React |
| React | **React Compiler Playground** (playground.react.dev), **Testing Playground** (testing-playground.com), **vite-bundle-visualizer** | Compiler output, test queries, bundle treemaps | Free | 4.1 React; 4.2 |
| Data | **SSMS** (execution plans, Live Query Statistics, deadlock graph, Query Store reports, Database Diagrams, Restore timeline), **Paste The Plan** (pastetheplan.com) | Query plans, blocking and deadlocks, history of plans, schema diagrams, backup chains | Free (SSMS) | 2.1 SQL; 2.4; 3.x |
| Data | **MongoDB Compass** (Explain Plan, Aggregation Builder, Schema, Indexes, Validation, geo map), **Atlas** | Query plans, pipeline stage output, schema shape, cluster topology | Free tier | 2.3 MongoDB |
| Data | **RedisInsight** | Keys, TTLs, sorted sets and cache contents | Free | 3.1 MERN; 3.2 |
| APIs | **Postman** (Collection Runner, Visualizer), **Swagger UI and Editor**, **Apollo Sandbox or GraphiQL** | Requests and responses, API contracts, GraphQL queries | Free tiers | 2.2; 3.x; 5.1 |
| Java runtime | **VisualVM** (Visual GC plugin), **JFR with JDK Mission Control**, **Eclipse MAT**, **GCeasy** (gceasy.io), **fastThread** (fastthread.io), **JMH** | Heap and GC graphs, allocation and thread events, leak suspects, GC log reports, thread dumps, micro-benchmarks | Free | 3.1 Java |
| Java runtime | **Spring Boot Actuator**, Hibernate `show-sql` and statistics, **p6spy**, Spring Security debug logging | Beans, conditions, mappings, metrics, executed SQL and the filter chain | Free | 3.2 Java |
| .NET runtime | **dotnet-counters**, **dotnet-gcdump**, **PerfView**, Visual Studio Diagnostic Tools, **BenchmarkDotNet** reports | GC counters, heap graphs, allocation and handle diagnostics, benchmark tables | Free | 3.1 .NET |
| .NET runtime | **EF Core Power Tools**, `ToQueryString()` and `LogTo`, `ChangeTracker.DebugView`, **.NET Aspire dashboard**, **Application Insights** | Model diagrams, generated SQL, tracked entities, logs, metrics and traces | Free (Application Insights is a paid Azure service with a free allowance) | 3.2 .NET |
| Node.js | `node --inspect`, **clinic.js** (Doctor, Flame, Bubbleprof), `pm2 monit`, `--trace-gc`, `--cpu-prof` | Debugging, CPU flame graphs, async flow, process dashboards, GC events | Free | 2.1 Node.js |
| Messaging and real time | **Kafka UI** or **Offset Explorer**, **RabbitMQ Management UI**, **Bull Board**, **Socket.IO Admin UI** (admin.socket.io), **Mailpit** | Topics, queues, jobs, connected sockets and captured email | Free | 3.2; 3.1 MERN |
| Infrastructure | **Docker Desktop**, **dive** (github.com/wagoodman/dive), **docker-compose-viz**, **k9s** or **Lens** with **kind**, `terraform graph` with Graphviz, **VS Code Bicep Visualizer** | Containers, image layers, service graphs, cluster objects, infrastructure dependency graphs | Free (Docker Desktop licensing varies by organization size) | 5.1 |
| Quality | **Playwright Trace Viewer and UI Mode**, **Cypress Test Runner**, **k6 web dashboard**, **Newman HTML reporter**, **SonarQube or SonarCloud**, **JaCoCo**, **Coverlet with ReportGenerator**, **Istanbul** | Time-travel DOM snapshots, load-test charts, coverage heat maps, code-quality dashboards | Free tiers | 4.1; 5.1; 6.1 |
| Security | **OWASP ZAP**, **Trivy**, **GitHub Dependabot and dependency graph**, **OWASP Dependency-Check**, **Wireshark**, DevTools Security and Application panes | Alert trees, vulnerability reports, packet captures, cookie flags | Free | 5.1; 3.1 MERN |
| Observability | **Grafana**, **Prometheus**, **Jaeger or Zipkin**, **Kibana or OpenSearch Dashboards**, **Azure Monitor and Application Insights** | Dashboards, metrics graphs, trace waterfalls, log search | Free and paid | 3.2; 5.1 |
| Linux and network | `htop`, `ss`, `dig +trace`, `ssh -v`, `curl -v`, `openssl s_client`, a chmod calculator | Processes, sockets, DNS path, handshake details, permission bits | Free | 5.1 |


---

# APPENDIX K – REQUIRED VISUALIZER BUILDS (V1–V4)

Most days use an existing tool. Four stretches ask the learner to **build** a small visualizer, because writing the step-by-step model forces a precise understanding of the algorithm or runtime.

| Build | Name | Where | Who | Stack |
|---|---|---|---|---|
| V1 | Sorting and Searching Visualizer | Phase 0, D19–D22 (starts D19, due D22) | Optional Phase 0 learners | HTML, CSS and vanilla JavaScript (canvas or SVG) |
| V2 | Graph and Pathfinding Visualizer | Phase 0, D48–D54 (starts D48, due D54) | Optional Phase 0 learners | Same, reusing the V1 recorder and player |
| V3 | Call Stack and Event Loop Visualizer | Phase 1, Day 28 (end of Module 1.4) | All tracks | JavaScript (TypeScript allowed after Day 40) |
| V4 | Garbage Collection and Heap Visualizer | Phase 3: Java Day 79, .NET Day 78 | Java and .NET tracks | JavaScript, or Java or C# with a simple console or UI |

## K.0 Shared design: recorder, player, renderer

All four builds use one pattern, so the cost of V2, V3 and V4 is mostly modelling, not plumbing.

- **Recorder.** Algorithms are pure functions: they take input and return `{ result, steps }`. Each step is a small object that says what happened. Algorithms never touch the DOM.
- **Player.** Replays the steps with play, pause, step forward, step back, speed control and jump to start or end. Step back can replay from the start up to step n minus 1, or store a snapshot every few steps.
- **Renderer.** Draws the state after each step.
- **Panels.** Counters, pseudocode with the current line highlighted, an event log and a complexity badge.
- **Tests.** One unit test per recorder: the final result is correct, step counts are consistent, and no step refers to an invalid index.

```js
// Recorder: the algorithm emits steps and never touches the DOM.
function bubbleSort(input) {
  const a = [...input];
  const steps = [];
  for (let end = a.length - 1; end > 0; end--) {
    for (let j = 0; j < end; j++) {
      steps.push({ type: 'compare', i: j, j: j + 1 });
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        steps.push({ type: 'swap', i: j, j: j + 1 });
      }
    }
    steps.push({ type: 'mark', i: end });   // element is in its final place
  }
  return { result: a, steps };
}

// Player: replays recorded steps; render(state, step) is supplied by the UI.
function createPlayer(initial, steps, render) {
  let index = 0, timer = null, speed = 300;
  const apply = (state, s) => {
    if (s.type === 'swap') [state[s.i], state[s.j]] = [state[s.j], state[s.i]];
    return state;
  };
  const stateAt = n => steps.slice(0, n).reduce(apply, [...initial]);
  const show = () => render(stateAt(index), steps[index - 1]);
  return {
    step() { if (index < steps.length) { index++; show(); } },
    back() { if (index > 0) { index--; show(); } },
    play() { timer = setInterval(() => (index < steps.length ? this.step() : this.pause()), speed); },
    pause() { clearInterval(timer); },
    setSpeed(ms) { speed = ms; },
  };
}
```

## K.1 V1 – Sorting and Searching Visualizer (D19–D22)

**Purpose:** see why the algorithms differ in comparisons and swaps, and why input shape matters.

**Build plan:** D19 creates the recorder, player and renderer with bubble, selection and insertion. D20 adds merge sort. D21 adds quick sort and quickselect. D22 adds counting and radix sort, the binary-search view (D16–D18), race mode and polish.

**Required features**
- Array size slider (5 to 100) and presets: random, sorted, reversed, nearly sorted, many duplicates.
- Algorithms: bubble, selection, insertion, merge, quick (with a pivot marker and partition boundaries), quickselect, counting, radix, plus binary search with `lo`, `mid` and `hi` markers.
- Controls: play, pause, step forward, step back, speed slider, reset.
- Counters for comparisons, swaps or writes, and elapsed steps.
- A pseudocode panel that highlights the current line and a colour legend.
- **Race mode:** run two algorithms on the same data side by side and show a comparison table.

**Acceptance checklist**
- Every algorithm ends with a sorted array on all five presets, and its recorder has a passing unit test.
- Step back and step forward give identical states.
- Insertion and merge sort are shown to be stable on a duplicate-key data set.
- The README includes a table of measured comparisons and swaps against the theoretical complexity.

**Stretch:** per-step explanation text, sound, exporting a run as a GIF.

## K.2 V2 – Graph and Pathfinding Visualizer (D48–D54)

**Purpose:** see frontiers, queues and priority queues behave differently across BFS, DFS, Dijkstra and A*.

**Build plan:** D48 grid editor plus BFS (reusing the V1 recorder and player). D49 adds DFS and component colouring. D52 adds Dijkstra with weighted cells. D53 adds A*. D54 adds maze generation, side-by-side comparison and polish.

**Required features**
- Grid editor: draw walls, move start and goal, paint weighted cells (weights 1 to 9).
- Algorithms: BFS, DFS, Dijkstra and A* (Manhattan heuristic), plus a connected-components colouring mode.
- A panel showing the current frontier (queue, stack or priority queue contents) and per-cell distance labels.
- Counters for visited cells, path length and path cost. Controls: play, pause, step, back, speed.
- A maze generator (randomized DFS) and a **comparison table** that runs all algorithms on the same grid.

**Acceptance checklist**
- BFS and Dijkstra give the same path length on an unweighted grid.
- Dijkstra finds a cheaper path than BFS on a weighted grid where they differ.
- A* never explores more cells than Dijkstra on the same open grid, and the README explains why.
- Unit tests cover each recorder on at least three grids, including one with no path.

**Stretch:** diagonal moves, Bellman-Ford with negative weights shown on a small graph view, Kruskal and Prim on a graph editor.

## K.3 V3 – Call Stack and Event Loop Visualizer (Day 28)

**Purpose:** make the JavaScript execution model concrete: synchronous calls, timers, promises and `async/await`.

**How it works:** a page cannot inspect a real engine from the inside, so V3 runs *instrumented* versions of the snippets. You write small tracing helpers that wrap function calls, `setTimeout`, `Promise.then` and `queueMicrotask`, record events in the recorder format, and replay them. Compare the replayed order with the real output printed by the Console to prove the model is right.

**Required features**
- Panels for the **call stack**, **Web APIs and timers**, **microtask queue**, **task (macrotask) queue** and **console output**, animated per step.
- At least six preset scenarios: nested synchronous calls, `setTimeout(…, 0)` against synchronous logs, `Promise.then` against `setTimeout`, `async/await` with two awaits, a callback chain, and a recursive `queueMicrotask` that starves a timer (capped so the page does not hang).
- Step forward and back, speed control, and a short explanation text for every step ("a microtask runs before the next task").
- A "predict first" mode: the learner types the expected console order, then the visualizer reveals the real order.

**Acceptance checklist**
- For every preset, the replayed console order equals the order produced by the real code.
- The microtask queue empties before the next task starts, and the visualizer shows it.
- The README lists what the model simplifies (for example browser rendering, the timer clamping details, and `await` desugaring).

**Compare:** JS Visualizer 9000 and Loupe. Note one thing each does better than yours.

## K.4 V4 – Garbage Collection and Heap Visualizer (Java Day 79, .NET Day 78)

**Purpose:** build a mental model of reachability, generations and why leaks happen in managed runtimes.

**Required features**
- A heap view with objects of different sizes, references between objects, and **roots** (stack variables and statics).
- Operations: allocate, add a reference, remove a reference, drop a root.
- Collectors: **mark-and-sweep** (animate the mark phase, then the sweep), **mark-compact** (show the compaction and the new addresses), and a **generational** mode (Gen 0, 1 and 2 in .NET terms, Eden, Survivor and Old in JVM terms) with promotion after surviving a collection.
- A large-object threshold (LOH in .NET, humongous objects in G1) that allocates large objects in a separate area.
- Counters: live and dead bytes, collections per generation, objects promoted, and an estimated pause (proportional to live objects marked).
- Preset scenarios: a short-lived temporary object, a **leak through a static field or event subscription**, a **weak reference** that is cleared, and a fragmented heap that compaction fixes.

**Acceptance checklist**
- An object is collected exactly when it is unreachable from every root, and a test proves it for each preset.
- The leak scenario shows the object staying alive, then disappearing once the static reference is removed.
- Generational mode collects Gen 0 far more often than Gen 2 under a typical allocation stream.
- A one-page reflection compares your model with a real tool run on a similar allocation pattern (`dotnet-counters` and `dotnet-gcdump` for .NET; VisualVM Visual GC or `jstat` for Java) and lists what the model hides (for example concurrent GC, card marking and pinning).

**Stretch:** pinning, finalization queue and `SafeHandle` or `Cleaner` behaviour, a replay of a recorded `dotnet-counters` or `jstat` CSV.

## K.5 Grading rubric (applies to each build, 100 points)

| Criterion | Points |
|---|---|
| Correctness (results and step logic verified by tests) | 30 |
| Visual clarity (state is easy to read at every step) | 20 |
| Step control (play, pause, step, back, speed) | 15 |
| Instrumentation (counters, explanations, pseudocode or event log) | 15 |
| Code quality and tests (pure recorders, separate player and renderer) | 10 |
| README and a 3-minute demo or review | 10 |

**Rules:** build it yourself in the stated stack with no animation or algorithm libraries, so the model is yours. If you use an AI assistant for boilerplate, you must be able to explain every recorder function line by line in the review.
