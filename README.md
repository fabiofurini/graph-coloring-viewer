# Graph coloring viewer

**Open it: https://fabiofurini.github.io/graph-coloring-viewer/**

A single web page that draws a graph and a coloring of its vertices, lists the color classes and checks that no edge joins two vertices of the same color. Everything runs in the browser: the files are not uploaded anywhere.

![Screenshot](screenshot.png)

## Use

1. Click **Graph (.col)** and choose a graph in DIMACS format.
2. Click **Coloring** and choose the coloring of that graph, or drop both files on the drawing.

The verdict above the drawing says whether the coloring is proper and how many colors it uses. Conflicting edges are drawn in red. The **Matrix by color class** view shows the adjacency matrix with the vertices ordered by color: each color class is a square on the diagonal, and a dot inside a square is a conflict.

Graphs with more than 500 vertices are drawn with one disc per color class.

## Formats

Graph (DIMACS):

```
c comment lines
p edge n m
e u v        (one line per edge, vertices from 1)
```

Coloring, any of:

- one line `v c` per vertex (lines starting with `c` are comments);
- one color per line, in vertex order;
- one color class per line, as `[v1, v2, ...]`.

Colors can be any integers. The menu *Vertex numbers in the coloring* selects whether the vertices are numbered from 1 or from 0 (detected by default).

When the page is served by a web server, `index.html?graph=PATH&coloring=PATH` opens a graph and its coloring directly.

## Offline use

Download `index.html` and open it in a browser. The page needs no installation; without a connection it uses a system font.

## License

[MIT](LICENSE).
