# Optimal graph colorings of BPCOL+

**Site: https://fabiofurini.github.io/graph-coloring-viewer/**

Optimal colorings of the DIMACS graph coloring instances solved by BPCOL+, the branch-and-price algorithm of

> M. Zheng, R. Baldacci, F. Furini and Q. Wu. *Advancing Branch-and-Price for Graph Coloring: New Pricing Strategies and Benchmark Results.* [arXiv:2606.08356](https://arxiv.org/abs/2606.08356), 2026.

BPCOL+ solves 111 of the 137 DIMACS instances within one hour. The site contains the optimal colorings of all of them, each checked on every edge of the original graph.

- [`index.html`](index.html): home page.
- [`method.html`](method.html): overview of the method (the problem, the set-covering formulation, the five steps of the algorithm), with one page per component, all linked by a method navigation bar:
  - [`preprocessing.html`](preprocessing.html): lower bounds, graph reductions, vertex order and initial colorings;
  - [`pricing.html`](pricing.html): column generation, the pricers, safe bounds and branching;
  - [`zdd.html`](zdd.html): the ZDD and the reduced ZDD, with a figure computed in the browser (`assets/zdd.js`).
- [`bound.html`](bound.html): the generalized Mycielski bound, a new lower bound of the preprocessing (not yet in the arXiv version), with two figures computed in the browser (`assets/gmcore.js`, `assets/gm.js`).
- [`parity.html`](parity.html): the parity bound, the second new lower bound of the preprocessing (not yet in the arXiv version), with a figure computed in the browser (`assets/parity.js`).
- [`gallery.html`](gallery.html): one card per family of instances, opening on its instances (thumbnails in `assets/thumbs.json`).
- [`viewer.html`](viewer.html): draws a graph and a coloring, lists the color classes and checks every edge in the browser. It also reads your own files (DIMACS graph; coloring as `v c` lines, one color per line, or one class per line). `viewer.html?instance=NAME` opens a solved instance.
- [`instances/`](instances): the DIMACS instances (`.col`); [`colorings/`](colorings): the optimal colorings (`.sol`, one line `v c` per vertex, both numbered from 1); [`gallery.json`](gallery.json): the 111 solved instances with their chromatic numbers.

![Home page](screenshot.png)

Static site, no build step, served by GitHub Pages from the `main` branch.
