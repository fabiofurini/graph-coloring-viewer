# Optimal graph colorings of BPCOL+

**Site: https://fabiofurini.github.io/graph-coloring-viewer/**

Optimal colorings of the DIMACS graph coloring instances solved by BPCOL+, the branch-and-price algorithm of

> M. Zheng, R. Baldacci, F. Furini and Q. Wu. *Advancing Branch-and-Price for Graph Coloring: New Pricing Strategies and Benchmark Results.* [arXiv:2606.08356](https://arxiv.org/abs/2606.08356), 2026.

BPCOL+ solves 96 of the 137 DIMACS instances within one hour. The site contains the optimal colorings of 81 of them, each checked on every edge of the original graph; the other 15 will be added from the final runs of the code.

- [`index.html`](index.html): home page.
- [`bound.html`](bound.html): the generalized Mycielski bound, a new lower bound of the preprocessing (not yet in the arXiv version), with two figures computed in the browser (`assets/gmcore.js`, `assets/gm.js`).
- [`parity.html`](parity.html): the parity clique bound, the second new lower bound of the preprocessing (not yet in the arXiv version), with a figure computed in the browser (`assets/parity.js`).
- [`gallery.html`](gallery.html): one card per instance.
- [`viewer.html`](viewer.html): draws a graph and a coloring, lists the color classes and checks every edge in the browser. It also reads your own files (DIMACS graph; coloring as `v c` lines, one color per line, or one class per line). `viewer.html?instance=NAME` opens a solved instance.
- [`instances/`](instances): the DIMACS instances (`.col`); [`colorings/`](colorings): the optimal colorings (`.sol`, one line `v c` per vertex, both numbered from 1); [`gallery.json`](gallery.json): the 96 solved instances with their chromatic numbers.

![Home page](screenshot.png)

Static site, no build step, served by GitHub Pages from the `main` branch.
