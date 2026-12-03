#!/usr/bin/env python3
"""Genera le figure TikZ della dispensa (file figs/*.tex).

Le figure 3D usano una proiezione ortografica calcolata qui, con ordinamento
degli atomi per profondita' e spigoli nascosti tratteggiati.
"""
import math
import os
import random

import numpy as np
from scipy.spatial import Voronoi

os.makedirs("figs", exist_ok=True)
S3 = math.sqrt(3.0)


# ---------------------------------------------------------------- utilita'
def fmt(v):
    s = f"{v:.3f}"
    if "." in s:
        s = s.rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def pt(p):
    return f"({fmt(p[0])},{fmt(p[1])})"


def add(*ps):
    return tuple(sum(c) for c in zip(*ps))


def mul(k, p):
    return tuple(k * c for c in p)


def sub(p, q):
    return tuple(a - b for a, b in zip(p, q))


def dot(p, q):
    return sum(a * b for a, b in zip(p, q))


def cross(p, q):
    return (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])


def norm(p):
    return math.sqrt(dot(p, p))


def write(name, lines):
    with open(os.path.join("figs", name + ".tex"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")


# ------------------------------------------------------------- vista 3D
class View:
    """Proiezione ortografica: camera ad azimut phi ed elevazione theta."""

    def __init__(self, phi=28, theta=20, scale=1.0, origin=(0.0, 0.0)):
        ph, th = math.radians(phi), math.radians(theta)
        self.ex = (-math.sin(ph), -math.cos(ph) * math.sin(th))
        self.ey = (math.cos(ph), -math.sin(ph) * math.sin(th))
        self.ez = (0.0, math.cos(th))
        self.d = (math.cos(ph) * math.cos(th), math.sin(ph) * math.cos(th), math.sin(th))
        self.s = scale
        self.o = origin

    def P(self, p):
        X, Y, Z = p
        return (
            self.o[0] + self.s * (X * self.ex[0] + Y * self.ey[0] + Z * self.ez[0]),
            self.o[1] + self.s * (X * self.ex[1] + Y * self.ey[1] + Z * self.ez[1]),
        )

    def depth(self, p):
        return dot(p, self.d)


def poly_edges(view, verts, faces):
    """Spigoli di un poliedro convesso con flag 'nascosto'."""
    c = mul(1.0 / len(verts), add(*verts))
    vis = []
    for f in faces:
        a, b, cc = verts[f[0]], verts[f[1]], verts[f[2]]
        n = cross(sub(b, a), sub(cc, a))
        fc = mul(1.0 / len(f), add(*[verts[i] for i in f]))
        if dot(n, sub(fc, c)) < 0:
            n = mul(-1, n)
        vis.append(dot(n, view.d) > 1e-9)
    edges = {}
    for fi, f in enumerate(faces):
        for k in range(len(f)):
            e = tuple(sorted((f[k], f[(k + 1) % len(f)])))
            edges.setdefault(e, []).append(fi)
    res = []
    for e, fl in edges.items():
        hidden = all(not vis[fi] for fi in fl)
        res.append((verts[e[0]], verts[e[1]], hidden))
    return res, vis


def box(o, A, B, C):
    V = [add(o, mul(i, A), mul(j, B), mul(k, C)) for i in (0, 1) for j in (0, 1) for k in (0, 1)]

    def idx(i, j, k):
        return i * 4 + j * 2 + k

    faces = [
        [idx(0, 0, 0), idx(0, 1, 0), idx(0, 1, 1), idx(0, 0, 1)],
        [idx(1, 0, 0), idx(1, 1, 0), idx(1, 1, 1), idx(1, 0, 1)],
        [idx(0, 0, 0), idx(1, 0, 0), idx(1, 0, 1), idx(0, 0, 1)],
        [idx(0, 1, 0), idx(1, 1, 0), idx(1, 1, 1), idx(0, 1, 1)],
        [idx(0, 0, 0), idx(1, 0, 0), idx(1, 1, 0), idx(0, 1, 0)],
        [idx(0, 0, 1), idx(1, 0, 1), idx(1, 1, 1), idx(0, 1, 1)],
    ]
    return V, faces


def hexprism(a, c):
    bot = [(a * math.cos(math.radians(60 * k)), a * math.sin(math.radians(60 * k)), 0.0) for k in range(6)]
    top = [(x, y, c) for (x, y, _) in bot]
    V = bot + top
    faces = [list(range(6)), list(range(6, 12))]
    for k in range(6):
        faces.append([k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k])
    return V, faces


def draw_edges(view, edges, vis_style="edge", hid_style="edgehid"):
    out = []
    for p, q, h in sorted(edges, key=lambda e: not e[2]):  # prima i nascosti
        out.append(f"\\draw[{hid_style if h else vis_style}] {pt(view.P(p))} -- {pt(view.P(q))};")
    return out


def draw_atoms(view, atoms):
    out = []
    for p, col, r in sorted(atoms, key=lambda a: view.depth(a[0])):
        out.append(f"\\shade[ball color={col}] {pt(view.P(p))} circle ({fmt(r)});")
    return out


def fill_faces(view, verts, faces, style):
    out = []
    for f in faces:
        path = " -- ".join(pt(view.P(verts[i])) for i in f)
        out.append(f"\\fill[{style}] {path} -- cycle;")
    return out


def arc3d(view, center, u, w, r, n=24):
    """Arco dal versore di u al versore di w (nel piano u-w), raggio r."""
    u1 = mul(1 / norm(u), u)
    w0 = sub(w, mul(dot(w, u1), u1))
    w1 = mul(1 / norm(w0), w0)
    ang = math.acos(max(-1, min(1, dot(u, w) / (norm(u) * norm(w)))))
    pts = []
    for i in range(n + 1):
        t = ang * i / n
        p = add(center, mul(r * math.cos(t), u1), mul(r * math.sin(t), w1))
        pts.append(view.P(p))
    mid = add(center, mul(r * 1.45 * math.cos(ang / 2), u1), mul(r * 1.45 * math.sin(ang / 2), w1))
    return pts, view.P(mid)


def cube_atoms(kind, r, col_corner="atomB", col_extra="atomA"):
    atoms = [((i, j, k), col_corner, r) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    if kind in ("I", "bcc"):
        atoms.append(((0.5, 0.5, 0.5), col_extra, r))
    if kind in ("F", "fcc"):
        for p in [(0.5, 0.5, 0), (0.5, 0.5, 1), (0.5, 0, 0.5), (0.5, 1, 0.5), (0, 0.5, 0.5), (1, 0.5, 0.5)]:
            atoms.append((p, col_extra, r))
    if kind == "C":
        for p in [(0.5, 0.5, 0), (0.5, 0.5, 1)]:
            atoms.append((p, col_extra, r))
    return atoms


# ===================================================================
# Fig. 1 - solidi cristallini, policristallini, amorfi
# ===================================================================
def fig_solidi():
    L, s = 3.3, 0.3
    out = ["\\begin{tikzpicture}"]

    def frame(x0, label):
        out.append(f"\\draw[black!45, rounded corners=2pt] ({fmt(x0)},0) rectangle ({fmt(x0 + L)},{fmt(L)});")
        out.append(f"\\node[below, font=\\small] at ({fmt(x0 + L / 2)},-0.05) {{{label}}};")

    # (a) cristallo
    x0 = 0.0
    n = int(L / s)
    off = (L - (n - 1) * s) / 2
    P = {}
    for i in range(n):
        for j in range(n):
            P[(i, j)] = (x0 + off + i * s, off + j * s)
    for (i, j), p in P.items():
        for q in [(i + 1, j), (i, j + 1)]:
            if q in P:
                out.append(f"\\draw[bond] {pt(p)} -- {pt(P[q])};")
    for p in P.values():
        out.append(f"\\fill[atomB!80!black] {pt(p)} circle (0.055);")
    frame(x0, "(a) cristallino")

    # (b) policristallo
    x0 = 4.1
    seeds = [(0.75, 0.8), (2.5, 0.65), (1.75, 1.95), (0.55, 2.7), (2.75, 2.7)]
    angs = [0, 27, -18, 38, 12]
    cols = ["atomB!80!black", "atomA!85!black", "atomD!80!black", "atomC!90!black", "atomE!90!black"]
    marg = 0.33 * s

    def owner(p):
        dd = [norm(sub(p, sd)) for sd in seeds]
        k = min(range(len(seeds)), key=lambda i: dd[i])
        # distanza dal bisettore piu' vicino
        dmin = 1e9
        for j in range(len(seeds)):
            if j == k:
                continue
            sj, sk = seeds[j], seeds[k]
            dist = (norm(sub(p, sj)) ** 2 - norm(sub(p, sk)) ** 2) / (2 * norm(sub(sj, sk)))
            dmin = min(dmin, dist)
        return k, dmin

    for k, (sd, a) in enumerate(zip(seeds, angs)):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        G = {}
        for i in range(-16, 17):
            for j in range(-16, 17):
                p = (sd[0] + ca * i * s - sa * j * s, sd[1] + sa * i * s + ca * j * s)
                if not (0.12 < p[0] < L - 0.12 and 0.12 < p[1] < L - 0.12):
                    continue
                kk, dm = owner(p)
                if kk == k and dm > marg:
                    G[(i, j)] = p
        for (i, j), p in G.items():
            for q in [(i + 1, j), (i, j + 1)]:
                if q in G:
                    out.append(f"\\draw[bond] {pt((p[0] + x0, p[1]))} -- {pt((G[q][0] + x0, G[q][1]))};")
        for p in G.values():
            out.append(f"\\fill[{cols[k]}] {pt((p[0] + x0, p[1]))} circle (0.055);")
    # bordi di grano (Voronoi con punti specchiati)
    pts = list(seeds)
    for sd in seeds:
        pts += [(-sd[0], sd[1]), (2 * L - sd[0], sd[1]), (sd[0], -sd[1]), (sd[0], 2 * L - sd[1])]
    vor = Voronoi(np.array(pts))
    out.append("\\begin{scope}")
    out.append(f"\\clip ({fmt(x0)},0) rectangle ({fmt(x0 + L)},{fmt(L)});")
    for (pi, pj), rv in zip(vor.ridge_points, vor.ridge_vertices):
        if pi < len(seeds) and pj < len(seeds) and -1 not in rv:
            v1, v2 = vor.vertices[rv[0]], vor.vertices[rv[1]]
            out.append(
                f"\\draw[black!55, densely dotted, thick] {pt((v1[0] + x0, v1[1]))} -- {pt((v2[0] + x0, v2[1]))};"
            )
    out.append("\\end{scope}")
    frame(x0, "(b) policristallino")

    # (c) amorfo: campionamento di Poisson (distanza minima)
    x0 = 8.2
    rng = random.Random(11)
    rmin = 0.84 * s
    A = []
    for _ in range(60000):
        p = (rng.uniform(0.14, L - 0.14), rng.uniform(0.14, L - 0.14))
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > rmin**2 for q in A):
            A.append(p)
    for i in range(len(A)):
        for j in range(i + 1, len(A)):
            if norm(sub(A[i], A[j])) < 1.18 * s:
                out.append(f"\\draw[bond] {pt((A[i][0] + x0, A[i][1]))} -- {pt((A[j][0] + x0, A[j][1]))};")
    for p in A:
        out.append(f"\\fill[atomB!80!black] {pt((p[0] + x0, p[1]))} circle (0.055);")
    frame(x0, "(c) amorfo")
    out.append("\\end{tikzpicture}")
    write("solidi", out)


# ===================================================================
# Fig. 2 - reticolo + base = struttura cristallina
# ===================================================================
def fig_reticolo_base():
    a1, a2 = (0.9, 0.0), (0.32, 0.78)
    r1, r2 = (0.14, 0.12), (0.43, 0.33)  # atomi della base rispetto al punto reticolare
    N1, N2 = 4, 3
    out = ["\\begin{tikzpicture}"]
    lat = [add(mul(i, a1), mul(j, a2)) for i in range(N1) for j in range(N2)]
    # reticolo
    for i in range(N1):
        for j in range(N2):
            p = add(mul(i, a1), mul(j, a2))
            if i + 1 < N1:
                out.append(f"\\draw[latline] {pt(p)} -- {pt(add(p, a1))};")
            if j + 1 < N2:
                out.append(f"\\draw[latline] {pt(p)} -- {pt(add(p, a2))};")
    for p in lat:
        out.append(f"\\fill[black!80] {pt(p)} circle (0.05);")
    out.append("\\node[font=\\small] at (1.75,-0.45) {reticolo};")
    out.append("\\node[font=\\Large] at (3.95,0.8) {$+$};")
    # base
    b0 = (4.65, 0.55)
    out.append(f"\\draw[black!70, thin] {pt(add(b0, (-0.07, -0.07)))} -- {pt(add(b0, (0.07, 0.07)))};")
    out.append(f"\\draw[black!70, thin] {pt(add(b0, (-0.07, 0.07)))} -- {pt(add(b0, (0.07, -0.07)))};")
    out.append(f"\\shade[ball color=atomB] {pt(add(b0, r1))} circle (0.16);")
    out.append(f"\\shade[ball color=atomA] {pt(add(b0, r2))} circle (0.095);")
    out.append(f"\\node[font=\\small] at {pt((b0[0] + 0.25, -0.45))} {{base}};")
    out.append("\\node[font=\\Large] at (5.75,0.8) {$=$};")
    # struttura
    o = (6.3, 0.0)
    for i in range(N1):
        for j in range(N2):
            p = add(o, mul(i, a1), mul(j, a2))
            if i + 1 < N1:
                out.append(f"\\draw[latline, black!18] {pt(p)} -- {pt(add(p, a1))};")
            if j + 1 < N2:
                out.append(f"\\draw[latline, black!18] {pt(p)} -- {pt(add(p, a2))};")
    for p0 in lat:
        p = add(o, p0)
        out.append(f"\\draw[black!55, thin] {pt(add(p, (-0.06, -0.06)))} -- {pt(add(p, (0.06, 0.06)))};")
        out.append(f"\\draw[black!55, thin] {pt(add(p, (-0.06, 0.06)))} -- {pt(add(p, (0.06, -0.06)))};")
        out.append(f"\\shade[ball color=atomB] {pt(add(p, r1))} circle (0.16);")
        out.append(f"\\shade[ball color=atomA] {pt(add(p, r2))} circle (0.095);")
    out.append(f"\\node[font=\\small] at {pt((o[0] + 1.75, -0.45))} {{struttura cristallina}};")
    out.append("\\end{tikzpicture}")
    write("reticolo_base", out)


# ===================================================================
# Fig. 3 - diverse scelte dei vettori primitivi
# ===================================================================
def fig_vettori_primitivi():
    a1, a2 = (1.0, 0.0), (0.38, 0.82)

    def P(n1, n2):
        return add(mul(n1, a1), mul(n2, a2))

    out = ["\\begin{tikzpicture}"]
    cells = [
        # origine, v1, v2, etichetta, primitiva?, nomi vettori
        ((0, 1), (1, 0), (0, 1), "1", True, ("\\mathbf a_1", "\\mathbf a_2")),
        ((2, 1), (1, 0), (1, 1), "2", True, ("\\mathbf a_1'", "\\mathbf a_2'")),
        ((6, 1), (1, 0), (-1, 1), "3", True, ("\\mathbf a_1''", "\\mathbf a_2''")),
        ((4, -1), (2, 0), (0, 1), "4", False, ("\\mathbf a_1'''", "\\mathbf a_2'''")),
    ]
    for o, v1, v2, lab, prim, names in cells:
        p0 = P(*o)
        p1 = P(o[0] + v1[0], o[1] + v1[1])
        p3 = P(o[0] + v2[0], o[1] + v2[1])
        p2 = add(p1, sub(p3, p0))
        style = "cellprim" if prim else "cellbad"
        out.append(f"\\filldraw[{style}] {pt(p0)} -- {pt(p1)} -- {pt(p2)} -- {pt(p3)} -- cycle;")
        c = mul(0.25, add(p0, p1, p2, p3))
        out.append(f"\\node[font=\\small\\bfseries] at {pt(c)} {{{lab}}};")
        out.append(f"\\draw[vec, vA] {pt(p0)} -- {pt(p1)} node[midway, below=-1pt, font=\\scriptsize] {{${names[0]}$}};")
        side = "left" if v2[0] >= 0 else "below left"
        out.append(f"\\draw[vec, vB] {pt(p0)} -- {pt(p3)} node[midway, {side}=-1pt, font=\\scriptsize] {{${names[1]}$}};")
    for n1 in range(-1, 10):
        for n2 in range(-1, 4):
            p = P(n1, n2)
            if -0.2 < p[0] < 8.0 and -0.9 < p[1] < 2.6:
                out.append(f"\\fill[black!80] {pt(p)} circle (0.05);")
    out.append("\\end{tikzpicture}")
    write("vettori_primitivi", out)


# ===================================================================
# Fig. 4 - nido d'ape
# ===================================================================
def honeycomb_sites(a, W, H, origin=(0.3, 0.3)):
    a1, a2 = (a, 0.0), (a / 2, a * S3 / 2)
    b = (a / 2, a / (2 * S3))
    A, B = {}, {}
    for n1 in range(-12, 14):
        for n2 in range(-4, 10):
            pa = add(origin, mul(n1, a1), mul(n2, a2))
            pb = add(pa, b)
            if 0.12 < pa[0] < W - 0.12 and 0.12 < pa[1] < H - 0.12:
                A[(n1, n2)] = pa
            if 0.12 < pb[0] < W - 0.12 and 0.12 < pb[1] < H - 0.12:
                B[(n1, n2)] = pb
    return A, B, a1, a2, b


def fig_nido_ape():
    a, W, H = 0.9, 5.2, 3.6
    out = ["\\begin{tikzpicture}"]
    for panel, x0 in ((0, 0.0), (1, 5.9)):
        A, B, a1, a2, b = honeycomb_sites(a, W, H, origin=(0.25, 0.28))

        def T(p):
            return (p[0] + x0, p[1])

        bonds = []
        for (n1, n2), pb in B.items():
            for q in [(n1, n2), (n1 + 1, n2), (n1, n2 + 1)]:
                if q in A:
                    bonds.append((pb, A[q], (n1, n2), q))
        col = "black!45" if panel == 0 else "black!22"
        for pb, pa, _, _ in bonds:
            out.append(f"\\draw[{col}, thick] {pt(T(pb))} -- {pt(T(pa))};")
        if panel == 0:
            # evidenzia un sito A e un sito B
            ka = min(A, key=lambda k: norm(sub(A[k], (1.55, 1.75))))
            kb = min(B, key=lambda k: norm(sub(B[k], (3.55, 1.75))))
            pa0 = A[ka]
            for pb, pa, kbb, kaa in bonds:
                if kaa == ka:
                    out.append(f"\\draw[atomA!80!black, line width=1.8pt] {pt(T(pa))} -- {pt(T(pb))};")
            pb0 = B[kb]
            for pb, pa, kbb, kaa in bonds:
                if kbb == kb:
                    out.append(f"\\draw[atomB!80!black, line width=1.8pt] {pt(T(pb))} -- {pt(T(pa))};")
            for p in A.values():
                out.append(f"\\fill[atomA] {pt(T(p))} circle (0.075);")
            for p in B.values():
                out.append(f"\\fill[atomB] {pt(T(p))} circle (0.075);")
            out.append(f"\\draw[atomA!80!black, thick] {pt(T(pa0))} circle (0.16);")
            out.append(f"\\draw[atomB!80!black, thick] {pt(T(pb0))} circle (0.16);")
            out.append(f"\\node[font=\\scriptsize\\bfseries, atomA!70!black, fill=white, inner sep=1pt] at {pt(T(add(pa0, (-0.02, 0.36))))} {{A}};")
            out.append(f"\\node[font=\\scriptsize\\bfseries, atomB!70!black, fill=white, inner sep=1pt] at {pt(T(add(pb0, (-0.02, -0.38))))} {{B}};")
            out.append(f"\\node[font=\\small] at ({fmt(x0 + W / 2)},-0.3) {{(a) siti A e B: intorni ruotati di $180^\\circ$}};")
        else:
            # reticolo triangolare dei siti A + base (A,B)
            for (n1, n2), p in A.items():
                for q in [(n1 + 1, n2), (n1, n2 + 1), (n1 - 1, n2 + 1)]:
                    if q in A:
                        out.append(f"\\draw[black!55, densely dashed, thin] {pt(T(p))} -- {pt(T(A[q]))};")
            k0 = min(A, key=lambda k: norm(sub(A[k], (1.9, 1.1))))
            p0 = A[k0]
            p1, p3 = add(p0, a1), add(p0, a2)
            p2 = add(p1, a2)
            out.append(f"\\filldraw[cellprim] {pt(T(p0))} -- {pt(T(p1))} -- {pt(T(p2))} -- {pt(T(p3))} -- cycle;")
            for p in A.values():
                out.append(f"\\fill[atomA] {pt(T(p))} circle (0.075);")
            for p in B.values():
                out.append(f"\\fill[atomB] {pt(T(p))} circle (0.075);")
            out.append(f"\\draw[vec, vA] {pt(T(p0))} -- {pt(T(p1))} node[below right=-2pt, font=\\scriptsize] {{$\\mathbf a_1$}};")
            out.append(f"\\draw[vec, vB] {pt(T(p0))} -- {pt(T(p3))} node[above left=-2pt, font=\\scriptsize] {{$\\mathbf a_2$}};")
            out.append(f"\\draw[black, thick] {pt(T(p0))} circle (0.14);")
            out.append(f"\\draw[black, thick] {pt(T(add(p0, b)))} circle (0.14);")
            out.append(f"\\node[font=\\small] at ({fmt(x0 + W / 2)},-0.3) {{(b) reticolo triangolare + base (A,B)}};")
    out.append("\\end{tikzpicture}")
    write("nido_ape", out)


# ===================================================================
# Fig. 5 - "NaCl" bidimensionale
# ===================================================================
def fig_nacl():
    s = 0.52
    NI, NJ = 9, 6
    out = ["\\begin{tikzpicture}"]

    def atoms(x0):
        for i in range(NI):
            for j in range(NJ):
                p = (x0 + i * s, j * s)
                if (i + j) % 2 == 0:
                    out.append(f"\\shade[ball color=Na] {pt(p)} circle (0.13);")
                else:
                    out.append(f"\\shade[ball color=Cl] {pt(p)} circle (0.2);")

    # pannello (a): celle valide
    x0 = 0.0
    atoms(x0)

    def Q(i, j, x=x0):
        return (x + i * s, j * s)

    out.append(f"\\filldraw[cellprim, fill opacity=0.3, line width=1.3pt] {pt(Q(2, 2))} -- {pt(Q(3, 3))} -- {pt(Q(2, 4))} -- {pt(Q(1, 3))} -- cycle;")
    out.append(f"\\filldraw[cellconv, fill opacity=0.3, line width=1.3pt] {pt(Q(4, 0))} rectangle {pt(Q(6, 2))};")
    out.append(f"\\draw[cellshift, line width=1.3pt] {pt(Q(5.5, 2.5))} rectangle {pt(Q(7.5, 4.5))};")
    out.append(f"\\node[font=\\small] at {pt(Q(4, -0.95))} {{(a) celle unitarie corrette}};")

    # pannello (b): quadratini di lato d (NON celle)
    x0 = 5.4
    atoms(x0)
    for i in range(1, 7):
        for j in range(1, 4):
            if (i + j) % 2 == 0:
                out.append(f"\\filldraw[cellbad, fill opacity=0.35, line width=1pt] {pt(Q(i, j, x0))} rectangle {pt(Q(i + 1, j + 1, x0))};")
    out.append(f"\\draw[vec, black] {pt(add(Q(0, 5, x0), (0.1, 0.33)))} -- node[above=-1pt, font=\\scriptsize] {{$d$}} {pt(add(Q(1, 5, x0), (-0.1, 0.33)))};")
    out.append(f"\\node[font=\\small] at {pt(Q(4, -0.95, x0))} {{(b) quadratini di lato $d$: \\emph{{non}} sono celle}};")
    out.append("\\end{tikzpicture}")
    write("nacl", out)


# ===================================================================
# Fig. 6 - il triangolo non e' una cella
# ===================================================================
def fig_triangolo():
    a1, a2 = (1.0, 0.0), (0.5, S3 / 2)
    W, H = 7.9, 2.65
    pts = {}
    for n1 in range(-4, 10):
        for n2 in range(0, 4):
            p = add((0.2, 0.15), mul(n1, a1), mul(n2, a2))
            if -0.01 < p[0] < W + 0.01 and -0.01 < p[1] < H + 0.01:
                pts[(n1, n2)] = p
    out = ["\\begin{tikzpicture}"]
    ref = (2, 1)
    for (n1, n2), p in pts.items():
        q1, q2 = (n1 + 1, n2), (n1, n2 + 1)
        if q1 in pts and q2 in pts and pts[q1][0] < 5.4:
            st = "tri0" if (n1, n2) == ref else "tri"
            out.append(f"\\filldraw[{st}] {pt(p)} -- {pt(pts[q1])} -- {pt(pts[q2])} -- cycle;")
    # triangoli capovolti vuoti
    for k in [(1, 0), (3, 1)]:
        p, q1, q2 = pts[k], pts[(k[0], k[1] + 1)], pts[(k[0] - 1, k[1] + 1)]
        c = mul(1 / 3, add(p, q1, q2))
        out.append(f"\\node[font=\\tiny, text=black!60] at {pt(c)} {{vuoto}};")
    # cella primitiva (rombo) a destra
    k = (6, 1)
    p0 = pts[k]
    p1, p3 = add(p0, a1), add(p0, a2)
    p2 = add(p1, a2)
    out.append(f"\\filldraw[cellprim, line width=1.2pt] {pt(p0)} -- {pt(p1)} -- {pt(p2)} -- {pt(p3)} -- cycle;")
    out.append(f"\\draw[cellP!70!black, densely dashed] {pt(p1)} -- {pt(p3)};")
    out.append(f"\\node[font=\\scriptsize, align=center, text=cellP!55!black] at {pt(add(p0, (0.75, -0.42)))} {{cella primitiva\\\\(2 triangoli)}};")
    for p in pts.values():
        out.append(f"\\fill[black!80] {pt(p)} circle (0.05);")
    out.append("\\end{tikzpicture}")
    write("triangolo", out)


# ===================================================================
# Fig. 7 - parametri di cella
# ===================================================================
def fig_parametri():
    v = View(phi=30, theta=20, scale=1.55)
    A, B, C = (1.35, 0.0, 0.0), (0.2, 1.6, 0.0), (0.3, 0.35, 1.3)
    o = (0.0, 0.0, 0.0)
    V, F = box(o, A, B, C)
    edges, _ = poly_edges(v, V, F)
    out = ["\\begin{tikzpicture}"]
    out += fill_faces(v, V, [F[4]], "black!4")
    out += draw_edges(v, edges)
    for vec, col, name, anc in ((A, "vA", "\\mathbf a", "below left"), (B, "vB", "\\mathbf b", "below right"), (C, "vC", "\\mathbf c", "above left")):
        out.append(f"\\draw[vec, {col}] {pt(v.P(o))} -- {pt(v.P(vec))} node[{anc}=-1pt] {{${name}$}};")
    for u, w, lab in ((B, C, "\\alpha"), (A, C, "\\beta"), (A, B, "\\gamma")):
        arc, m = arc3d(v, o, u, w, 0.5)
        out.append("\\draw[black!75, thin] " + " -- ".join(pt(p) for p in arc) + ";")
        out.append(f"\\node[font=\\small] at {pt(m)} {{${lab}$}};")
    out.append("\\end{tikzpicture}")
    write("parametri", out)


# ===================================================================
# Fig. 8 - i 5 reticoli di Bravais in 2D
# ===================================================================
def fig_bravais2d():
    panels = [
        ("Obliquo", (0.95, 0.0), (0.36, 0.78), False, "$|\\mathbf a_1|\\neq|\\mathbf a_2|,\\ \\varphi\\neq 90^\\circ$"),
        ("Rettangolare", (1.1, 0.0), (0.0, 0.72), False, "$|\\mathbf a_1|\\neq|\\mathbf a_2|,\\ \\varphi=90^\\circ$"),
        ("Rettangolare centrato", (1.3, 0.0), (0.0, 0.95), True, "cella conv.: $|\\mathbf a|\\neq|\\mathbf b|,\\ 90^\\circ$ + centro"),
        ("Quadrato", (0.8, 0.0), (0.0, 0.8), False, "$|\\mathbf a_1|=|\\mathbf a_2|,\\ \\varphi=90^\\circ$"),
        ("Esagonale", (0.85, 0.0), (-0.425, 0.85 * S3 / 2), False, "$|\\mathbf a_1|=|\\mathbf a_2|,\\ \\varphi=120^\\circ$"),
    ]
    W, H = 4.0, 2.7
    for idx, (name, a1, a2, centered, cond) in enumerate(panels):
        out = ["\\begin{tikzpicture}"]
        out.append(f"\\draw[black!35, rounded corners=3pt] (0,0) rectangle ({fmt(W)},{fmt(H)});")
        if centered:
            o = (1.2, 0.5)
            conv_a, conv_b = a1, a2
            prim1 = mul(0.5, add(conv_a, conv_b))
            prim2 = mul(0.5, add(mul(-1, conv_a), conv_b))
            basis = [(0, 0), mul(0.5, add(conv_a, conv_b))]
            gen1, gen2 = conv_a, conv_b
        else:
            o = (1.05, 0.55) if idx != 4 else (1.9, 0.55)
            prim1, prim2 = a1, a2
            basis = [(0, 0)]
            gen1, gen2 = a1, a2
        pts = []
        for n1 in range(-8, 9):
            for n2 in range(-6, 7):
                for bb in basis:
                    p = add(o, mul(n1, gen1), mul(n2, gen2), bb)
                    if 0.15 < p[0] < W - 0.15 and 0.15 < p[1] < H - 0.15:
                        pts.append(p)
        p1, p3 = add(o, prim1), add(o, prim2)
        p2 = add(p1, prim2)
        if centered:
            q1, q3 = add(o, conv_a), add(o, conv_b)
            q2 = add(q1, conv_b)
            out.append(f"\\draw[cellconvline] {pt(o)} -- {pt(q1)} -- {pt(q2)} -- {pt(q3)} -- cycle;")
        out.append(f"\\filldraw[cellprim] {pt(o)} -- {pt(p1)} -- {pt(p2)} -- {pt(p3)} -- cycle;")
        for p in pts:
            out.append(f"\\fill[black!80] {pt(p)} circle (0.055);")
        # angolo
        ang1 = math.degrees(math.atan2(prim1[1], prim1[0]))
        ang2 = math.degrees(math.atan2(prim2[1], prim2[0]))
        out.append(f"\\draw[black!70] {pt(add(o, (0.26 * math.cos(math.radians(ang1)), 0.26 * math.sin(math.radians(ang1)))))} arc ({fmt(ang1)}:{fmt(ang2)}:0.26);")
        mid = math.radians((ang1 + ang2) / 2)
        out.append(f"\\node[font=\\scriptsize] at {pt(add(o, (0.45 * math.cos(mid), 0.45 * math.sin(mid))))} {{$\\varphi$}};")
        l1 = "\\mathbf a_1'" if centered else "\\mathbf a_1"
        l2 = "\\mathbf a_2'" if centered else "\\mathbf a_2"
        out.append(f"\\draw[vec, vA] {pt(o)} -- {pt(p1)} node[right=-1pt, font=\\scriptsize] {{${l1}$}};")
        side = "left" if prim2[0] <= 0.05 else "above left"
        out.append(f"\\draw[vec, vB] {pt(o)} -- {pt(p3)} node[{side}=-1pt, font=\\scriptsize] {{${l2}$}};")
        out.append(f"\\node[font=\\small\\bfseries, anchor=north] at ({fmt(W / 2)},-0.08) {{{idx + 1}. {name}}};")
        out.append(f"\\node[font=\\scriptsize, anchor=north] at ({fmt(W / 2)},-0.5) {{{cond}}};")
        out.append("\\end{tikzpicture}")
        write(f"bravais2d_{idx + 1}", out)


# ===================================================================
# Fig. 9 - tipi di centratura P, I, F, C
# ===================================================================
def fig_centrature():
    v = View(phi=30, theta=20, scale=1.25)
    dims = (1.0, 1.35, 0.95)
    out = ["\\begin{tikzpicture}"]
    labels = {"P": "P: primitivo", "I": "I: a corpo centrato", "F": "F: a facce centrate", "C": "C: a basi centrate"}
    for k, kind in enumerate("PIFC"):
        v.o = (k * 3.35, 0.0)
        V, F = box((0, 0, 0), (dims[0], 0, 0), (0, dims[1], 0), (0, 0, dims[2]))
        edges, _ = poly_edges(v, V, F)
        if kind == "C":
            out += fill_faces(v, V, [F[4], F[5]], "atomA!12")
        out += draw_edges(v, edges)
        atoms = [((p[0] * dims[0], p[1] * dims[1], p[2] * dims[2]), c, r) for p, c, r in cube_atoms(kind, 0.1)]
        out += draw_atoms(v, atoms)
        cx = v.P((dims[0] / 2, dims[1] / 2, 0))[0]
        ylab = min(v.P(p)[1] for p in V) - 0.18
        out.append(f"\\node[font=\\small, anchor=north] at ({fmt(cx)},{fmt(ylab)}) {{{labels[kind]}}};")
    out.append("\\end{tikzpicture}")
    write("centrature", out)


# ===================================================================
# Fig. 10 - celle cubiche SC, BCC, FCC
# ===================================================================
def fig_cubici():
    v = View(phi=28, theta=20, scale=2.25)
    out = ["\\begin{tikzpicture}"]
    names = [("sc", "\\textbf{SC}\\\\ cubico semplice", "1 punto per cella"),
             ("bcc", "\\textbf{BCC}\\\\ cubico a corpo centrato", "$8\\cdot\\frac18+1=2$ punti"),
             ("fcc", "\\textbf{FCC}\\\\ cubico a facce centrate", "$8\\cdot\\frac18+6\\cdot\\frac12=4$ punti")]
    for k, (kind, nm, cnt) in enumerate(names):
        v.o = (k * 4.6, 0.0)
        V, F = box((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))
        edges, _ = poly_edges(v, V, F)
        out += draw_edges(v, edges, "edge", "edgehid")
        col_extra = "atomA" if kind == "bcc" else "atomC"
        out += draw_atoms(v, cube_atoms(kind, 0.16, "atomB", col_extra))
        cx = v.P((0.5, 0.5, 0))[0]
        ylab = min(v.P(p)[1] for p in V) - 0.25
        out.append(f"\\node[font=\\small, anchor=north, align=center] at ({fmt(cx)},{fmt(ylab)}) {{{nm}}};")
        out.append(f"\\node[font=\\scriptsize, anchor=north] at ({fmt(cx)},{fmt(ylab - 0.82)}) {{{cnt}}};")
    out.append("\\end{tikzpicture}")
    write("cubici", out)


# ===================================================================
# Fig. 11 - celle primitive FCC e BCC
# ===================================================================
def axes_triad(view, o3, L=0.28, font="\\scriptsize"):
    out = []
    for vec, lab in (((L, 0, 0), "x"), ((0, L, 0), "y"), ((0, 0, L), "z")):
        tip = add(o3, vec)
        out.append(f"\\draw[-{{Stealth[length=1.6mm]}}, black!70] {pt(view.P(o3))} -- {pt(view.P(tip))} node[pos=1.28, font={font}] {{${lab}$}};")
    return out


def fig_primitive_cubiche():
    out = ["\\begin{tikzpicture}"]
    V, F = box((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    lab_style = "font=\\small, fill=white, fill opacity=0.85, text opacity=1, inner sep=1pt"
    # ---- FCC
    v = View(phi=28, theta=20, scale=3.2, origin=(0, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    a1, a2, a3 = (0.5, 0.5, 0), (0, 0.5, 0.5), (0.5, 0, 0.5)
    RV, RF = box((0, 0, 0), a1, a2, a3)
    out += fill_faces(v, RV, RF, "cellP, fill opacity=0.12")
    redges, _ = poly_edges(v, RV, RF)
    out += draw_edges(v, redges, "cellP!70!black, thick", "cellP!70!black, thick, densely dashed")
    out += draw_atoms(v, cube_atoms("fcc", 0.1, "atomB!70!white", "atomC!85!white"))
    for vec, col, lab, anc in ((a1, "vA", "\\mathbf a_1", "below"), (a2, "vB", "\\mathbf a_2", "right"), (a3, "vC", "\\mathbf a_3", "above left")):
        out.append(f"\\draw[vec, {col}, line width=1.4pt, shorten >=2.5pt] {pt(v.P((0, 0, 0)))} -- {pt(v.P(vec))} node[{anc}=1pt, {lab_style}] {{${lab}$}};")
    out += axes_triad(v, (1.0, -0.55, -0.05))
    ylab = min(v.P(p)[1] for p in V) - 0.3
    out.append(f"\\node[font=\\small, anchor=north] at ({fmt(v.P((0.5, 0.5, 0))[0])},{fmt(ylab)}) {{(a) FCC: romboedro, angoli di $60^\\circ$}};")
    # ---- BCC
    v = View(phi=28, theta=20, scale=3.2, origin=(7.2, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    out += draw_atoms(v, cube_atoms("bcc", 0.1, "atomB!70!white", "atomA"))
    c = (0.5, 0.5, 0.5)
    tips = [((1, 1, 0), "vA", "\\mathbf a_1", "below right"), ((0, 1, 1), "vB", "\\mathbf a_2", "above"), ((1, 0, 1), "vC", "\\mathbf a_3", "above left")]
    for tip, col, lab, anc in tips:
        out.append(f"\\draw[vec, {col}, line width=1.4pt, shorten >=3pt] {pt(v.P(c))} -- {pt(v.P(tip))} node[{anc}=2pt, {lab_style}] {{${lab}$}};")
    out += axes_triad(v, (1.0, -0.55, -0.05))
    out.append(f"\\node[font=\\small, anchor=north] at ({fmt(v.P((0.5, 0.5, 0))[0])},{fmt(ylab)}) {{(b) BCC: dal centro a tre vertici}};")
    out.append("\\end{tikzpicture}")
    write("primitive_cubiche", out)


# ===================================================================
# Fig. 12 - reticolo esagonale semplice
# ===================================================================
def fig_esagonale():
    out = ["\\begin{tikzpicture}"]
    # (a) vista dall'alto
    a = 0.95
    a1, a2 = (a, 0.0), (-a / 2, a * S3 / 2)
    o = (2.2, 1.55)
    pts = []
    for n1 in range(-6, 7):
        for n2 in range(-6, 7):
            p = add(o, mul(n1, a1), mul(n2, a2))
            if 0.1 < p[0] < 4.4 and 0.1 < p[1] < 3.2:
                pts.append(p)
    hexv = [add(o, (a * math.cos(math.radians(60 * k)), a * math.sin(math.radians(60 * k)))) for k in range(6)]
    for p in pts:
        for q in pts:
            if p < q and abs(norm(sub(p, q)) - a) < 1e-6:
                out.append(f"\\draw[black!15] {pt(p)} -- {pt(q)};")
    out.append("\\draw[cellconvline, fill=cellC!6] " + " -- ".join(pt(p) for p in hexv) + " -- cycle;")
    p1, p3 = add(o, a1), add(o, a2)
    p2 = add(p1, a2)
    out.append(f"\\filldraw[cellprim] {pt(o)} -- {pt(p1)} -- {pt(p2)} -- {pt(p3)} -- cycle;")
    for p in pts:
        out.append(f"\\fill[black!80] {pt(p)} circle (0.055);")
    out.append(f"\\draw[vec, vA] {pt(o)} -- {pt(p1)} node[below right=-2pt, font=\\scriptsize] {{$\\mathbf a_1$}};")
    out.append(f"\\draw[vec, vB] {pt(o)} -- {pt(p3)} node[left=0pt, font=\\scriptsize] {{$\\mathbf a_2$}};")
    out.append(f"\\draw[black!70] {pt(add(o, (0.25, 0)))} arc (0:120:0.25);")
    out.append(f"\\node[font=\\tiny] at {pt(add(o, (0.12, 0.38)))} {{$120^\\circ$}};")
    out.append("\\node[font=\\small, anchor=north] at (2.25,-0.22) {(a) vista dall'alto};")
    # (b) prisma 3D
    v = View(phi=28, theta=24, scale=1.55, origin=(7.6, 0.65))
    c = 1.35
    V, F = hexprism(1.0, c)
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges)
    b1, b2, b3 = (1.0, 0, 0), (-0.5, S3 / 2, 0), (0, 0, c)
    RV, RF = box((0, 0, 0), b1, b2, b3)
    out += fill_faces(v, RV, RF, "cellP, fill opacity=0.12")
    redges, _ = poly_edges(v, RV, RF)
    out += draw_edges(v, redges, "cellP!70!black, thick", "cellP!70!black, thick, densely dashed")
    atoms = [(p, "atomB", 0.1) for p in V] + [((0, 0, 0), "atomB", 0.1), ((0, 0, c), "atomB", 0.1)]
    out += draw_atoms(v, atoms)
    for vec, col, lab, anc in ((b1, "vA", "\\mathbf a_1", "below"), (b2, "vB", "\\mathbf a_2", "above"), (b3, "vC", "\\mathbf a_3", "left")):
        out.append(f"\\draw[vec, {col}, line width=1.3pt] {pt(v.P((0, 0, 0)))} -- {pt(v.P(vec))} node[{anc}=1pt, font=\\scriptsize, fill=white, fill opacity=0.8, text opacity=1, inner sep=1pt] {{${lab}$}};")
    out.append(f"\\node[font=\\small, anchor=north] at ({fmt(v.P((0, 0, 0))[0])},-0.22) {{(b) prisma esagonale e cella primitiva}};")
    out.append("\\end{tikzpicture}")
    write("esagonale", out)


# ===================================================================
# Fig. 13 - impacchettamento compatto e HCP
# ===================================================================
def fig_hcp():
    out = ["\\begin{tikzpicture}"]
    # (a) strati A, B, C
    r = 0.3
    a1, a2 = (2 * r, 0.0), (r, r * S3)
    o = (0.35, 0.35)
    A = {}
    for n1 in range(-6, 10):
        for n2 in range(0, 6):
            p = add(o, mul(n1, a1), mul(n2, a2))
            if 0.2 < p[0] < 4.4 and 0.2 < p[1] < 3.0:
                A[(n1, n2)] = p
    for p in A.values():
        out.append(f"\\filldraw[fill=black!10, draw=black!45] {pt(p)} circle ({fmt(r)});")
    bshift = mul(1 / 3, add(a1, a2))          # centro dei triangoli "in su"
    cshift = mul(2 / 3, add(a1, a2))          # centro dei triangoli "in giu'"
    patch = [(2, 1), (3, 1), (1, 2), (2, 2), (3, 2), (1, 3), (2, 3)]
    for k in patch:
        if k in A:
            p = add(A[k], bshift)
            out.append(f"\\filldraw[fill=atomA, fill opacity=0.55, draw=atomA!70!black] {pt(p)} circle ({fmt(r)});")
    for k in [(4, 1), (4, 2), (5, 1)]:
        if k in A:
            p = add(A[k], cshift)
            out.append(f"\\fill[cellC] {pt(p)} circle (0.05);")
            out.append(f"\\node[font=\\scriptsize\\bfseries, text=cellC, above=0.5pt] at {pt(p)} {{C}};")
    pa = A[(0, 1)]
    out.append(f"\\node[font=\\scriptsize\\bfseries] at {pt(pa)} {{A}};")
    out.append(f"\\node[font=\\scriptsize\\bfseries, text=white] at {pt(add(A[(2, 2)], bshift))} {{B}};")
    out.append("\\node[font=\\small, anchor=north] at (2.3,-0.22) {(a) strati A (grigio) e B (rosso), siti C};")
    # (b) cella HCP 3D
    c = 1.633
    v = View(phi=28, theta=24, scale=1.45, origin=(7.9, 0.55))
    V, F = hexprism(1.0, c)
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges)
    atoms = [(p, "atomB", 0.13) for p in V] + [((0, 0, 0), "atomB", 0.13), ((0, 0, c), "atomB", 0.13)]
    for k in (0, 2, 4):
        va = V[k]
        vb = V[(k + 1) % 6]
        cen = mul(1 / 3, add(va, vb))
        atoms.append(((cen[0], cen[1], c / 2), "atomA", 0.13))
    out += draw_atoms(v, atoms)
    xr = max(v.P(p)[0] for p in V) + 0.3
    for z, lab in ((0, "A"), (c / 2, "B"), (c, "A")):
        p = v.P((0.0, 0.0, z))
        out.append(f"\\node[font=\\scriptsize\\bfseries, anchor=west] at ({fmt(xr)},{fmt(p[1])}) {{strato {lab}}};")
    out.append(f"\\node[font=\\small, anchor=north] at ({fmt(v.P((0, 0, 0))[0])},-0.22) {{(b) struttura HCP (ABAB\\ldots)}};")
    out.append("\\end{tikzpicture}")
    write("hcp", out)


if __name__ == "__main__":
    fig_solidi()
    fig_reticolo_base()
    fig_vettori_primitivi()
    fig_nido_ape()
    fig_nacl()
    fig_triangolo()
    fig_parametri()
    fig_bravais2d()
    fig_centrature()
    fig_cubici()
    fig_primitive_cubiche()
    fig_esagonale()
    fig_hcp()
    print("ok:", sorted(os.listdir("figs")))


# ===================================================================
# NUOVE FIGURE (lezione 1b-c)
# ===================================================================
def clip_poly(poly, n, d):
    out = []
    N = len(poly)
    for i in range(N):
        P, Q = poly[i], poly[(i + 1) % N]
        fp, fq = dot(n, P) - d, dot(n, Q) - d
        if fp <= 1e-12:
            out.append(P)
        if fp * fq < 0:
            t = fp / (fp - fq)
            out.append(add(P, mul(t, sub(Q, P))))
    return out


def ws2d_cell(a1, a2, rmax=3):
    poly = [(-6.0, -6.0), (6.0, -6.0), (6.0, 6.0), (-6.0, 6.0)]
    neigh = []
    for n1 in range(-rmax, rmax + 1):
        for n2 in range(-rmax, rmax + 1):
            if (n1, n2) == (0, 0):
                continue
            R = add(mul(n1, a1), mul(n2, a2))
            poly = clip_poly(poly, R, dot(R, R) / 2)
            neigh.append(R)
    act = []
    for R in neigh:
        for i in range(len(poly)):
            P, Q = poly[i], poly[(i + 1) % len(poly)]
            M = mul(0.5, add(P, Q))
            if norm(sub(P, Q)) > 1e-9 and abs(dot(R, M) - dot(R, R) / 2) < 1e-7:
                act.append(R)
                break
    return poly, act


def fig_ws2d():
    a1, a2 = (1.0, 0.0), (0.38, 0.92)
    poly, act = ws2d_cell(a1, a2)
    out = ["\\begin{tikzpicture}[x=1.25cm, y=1.25cm]"]
    for panel, x0 in ((0, 0.0), (1, 5.4)):
        pts = []
        for n1 in range(-5, 6):
            for n2 in range(-3, 4):
                p = add(mul(n1, a1), mul(n2, a2))
                if -2.3 < p[0] < 2.3 and -1.7 < p[1] < 1.7:
                    pts.append(p)

        def T(p):
            return (p[0] + x0, p[1])

        out.append(f"\\begin{{scope}}")
        out.append(f"\\clip ({fmt(x0 - 2.35)},-1.75) rectangle ({fmt(x0 + 2.35)},1.75);")
        if panel == 0:
            out.append("\\filldraw[cellprim] " + " -- ".join(pt(T(p)) for p in poly) + " -- cycle;")
            p1, p3 = a1, a2
            p2 = add(a1, a2)
            out.append(f"\\draw[cellconvline] {pt(T((0, 0)))} -- {pt(T(p1))} -- {pt(T(p2))} -- {pt(T(p3))} -- cycle;")
            for R in act:
                out.append(f"\\draw[vB!80, thick] {pt(T((0, 0)))} -- {pt(T(R))};")
                M = mul(0.5, R)
                u = mul(1 / norm(R), (-R[1], R[0]))
                out.append(f"\\draw[black!70] {pt(T(add(M, mul(0.62, u))))} -- {pt(T(add(M, mul(-0.62, u))))};")
                out.append(f"\\fill[black!70] {pt(T(M))} circle (0.03);")
        else:
            for p in pts:
                cell = [add(p, q) for q in poly]
                style = "cellprim" if norm(p) < 1e-9 else "draw=cellP!75!black, thin"
                out.append(f"\\draw[{style}] " + " -- ".join(pt(T(c)) for c in cell) + " -- cycle;")
        for p in pts:
            out.append(f"\\fill[black!85] {pt(T(p))} circle (0.055);")
        out.append("\\end{scope}")
        out.append(f"\\fill[vA] {pt(T((0, 0)))} circle (0.075);")
        lab = "(a) costruzione" if panel == 0 else "(b) le celle riempiono il piano"
        out.append(f"\\node[font=\\small] at ({fmt(x0)},-2.05) {{{lab}}};")
    out.append("\\end{tikzpicture}")
    write("ws2d", out)


def ordered_face(verts, n, d):
    idx = [i for i, vv in enumerate(verts) if abs(dot(n, vv) - d) < 1e-9]
    c = mul(1.0 / len(idx), add(*[verts[i] for i in idx]))
    u = sub(verts[idx[0]], c)
    u = mul(1 / norm(u), u)
    nn = mul(1 / norm(n), n)
    w = cross(nn, u)
    idx.sort(key=lambda i: math.atan2(dot(sub(verts[i], c), w), dot(sub(verts[i], c), u)))
    return idx


def fig_ws3d():
    out = ["\\begin{tikzpicture}"]
    # FCC: dodecaedro rombico
    V = [(s * 0.5, 0, 0) for s in (1, -1)] + [(0, s * 0.5, 0) for s in (1, -1)] + [(0, 0, s * 0.5) for s in (1, -1)]
    V += [(sx * 0.25, sy * 0.25, sz * 0.25) for sx in (1, -1) for sy in (1, -1) for sz in (1, -1)]
    N = []
    for s1 in (1, -1):
        for s2 in (1, -1):
            N += [(s1 * 0.5, s2 * 0.5, 0), (s1 * 0.5, 0, s2 * 0.5), (0, s1 * 0.5, s2 * 0.5)]
    F = [ordered_face(V, n, dot(n, n) / 2) for n in N]
    v = View(phi=28, theta=20, scale=3.0, origin=(0, 0))
    edges, _ = poly_edges(v, V, F)
    out += fill_faces(v, V, F, "cellP, fill opacity=0.10")
    out += draw_edges(v, edges, "cellP!60!black, line width=0.8pt", "cellP!60!black, densely dashed, thin")
    out.append(f"\\fill[vA] {pt(v.P((0, 0, 0)))} circle (0.05);")
    ylab = min(v.P(p)[1] for p in V) - 0.3
    out.append(f"\\node[font=\\small, anchor=north, align=center] at (0,{fmt(ylab)}) {{(a) FCC: dodecaedro rombico\\\\{{\\scriptsize 12 facce rombiche, volume $a^3/4$}}}};")
    # BCC: ottaedro troncato
    V = []
    import itertools
    for perm in itertools.permutations(range(3)):
        i0, i1, i2 = perm
        for s1 in (1, -1):
            for s2 in (1, -1):
                p = [0, 0, 0]
                p[i0] = 0.0
                p[i1] = s1 * 0.25
                p[i2] = s2 * 0.5
                if tuple(p) not in V:
                    V.append(tuple(p))
    Nh = [(sx * 0.5, sy * 0.5, sz * 0.5) for sx in (1, -1) for sy in (1, -1) for sz in (1, -1)]
    Ns = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
    Fh = [ordered_face(V, n, dot(n, n) / 2) for n in Nh]
    Fs = [ordered_face(V, n, dot(n, n) / 2) for n in Ns]
    v = View(phi=28, theta=20, scale=3.0, origin=(6.2, 0))
    edges, _ = poly_edges(v, V, Fh + Fs)
    out += fill_faces(v, V, Fh, "cellP, fill opacity=0.10")
    out += fill_faces(v, V, Fs, "vB, fill opacity=0.14")
    out += draw_edges(v, edges, "black!70, line width=0.8pt", "black!45, densely dashed, thin")
    out.append(f"\\fill[vA] {pt(v.P((0, 0, 0)))} circle (0.05);")
    out.append(f"\\node[font=\\small, anchor=north, align=center] at (6.2,{fmt(ylab)}) {{(b) BCC: ottaedro troncato\\\\{{\\scriptsize 8 esagoni + 6 quadrati, volume $a^3/2$}}}};")
    out.append("\\end{tikzpicture}")
    write("ws3d", out)


def fig_direzioni():
    out = ["\\begin{tikzpicture}"]
    V, F = box((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    # (a) direzioni dall'origine
    v = View(phi=28, theta=20, scale=3.0, origin=(0, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    dirs = [((1, 0, 0), "vA", "[100]", "below left"), ((1, 1, 0), "vB", "[110]", "below right"),
            ((1, 1, 1), "vC", "[111]", "above right"), ((1, 0.5, 0), "boxwarn", "[210]", "below"),
            ((0.5, 0.5, 1), "cellS", "[112]", "above")]
    for tip, col, lab, anc in dirs:
        out.append(f"\\draw[vec, {col}, line width=1.3pt] {pt(v.P((0, 0, 0)))} -- {pt(v.P(tip))} node[{anc}=1pt, font=\\scriptsize, text={col}!85!black, fill=white, fill opacity=0.8, text opacity=1, inner sep=1pt] {{${lab}$}};")
    out.append(f"\\fill[black] {pt(v.P((0, 0, 0)))} circle (0.045) node[above left=-1pt, font=\\scriptsize] {{$O$}};")
    out += axes_triad(v, (1.0, -0.55, -0.05))
    ylab = min(v.P(p)[1] for p in V) - 0.25
    out.append(f"\\node[font=\\small, anchor=north] at ({fmt(v.P((0.5, 0.5, 0))[0])},{fmt(ylab)}) {{(a) direzioni dall'origine $O$}};")
    # (b) direzione negativa con nuova origine
    v = View(phi=28, theta=20, scale=3.0, origin=(6.4, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    out.append(f"\\draw[vec, vA, line width=1.3pt] {pt(v.P((1, 1, 0)))} -- {pt(v.P((0, 0, 0)))} node[above left=1pt, font=\\scriptsize, text=vA!85!black] {{$[\\bar1\\bar10]$}};")
    out.append(f"\\fill[black] {pt(v.P((1, 1, 0)))} circle (0.045) node[below right=-1pt, font=\\scriptsize] {{$O'$ (nuova origine)}};")
    out.append(f"\\node[font=\\small, anchor=north] at ({fmt(v.P((0.5, 0.5, 0))[0])},{fmt(ylab)}) {{(b) una direzione negativa}};")
    out.append("\\end{tikzpicture}")
    write("direzioni", out)


def fig_miller():
    planes = [
        ("(100)", [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)]),
        ("(110)", [(1, 0, 0), (0, 1, 0), (0, 1, 1), (1, 0, 1)]),
        ("(111)", [(1, 0, 0), (0, 1, 0), (0, 0, 1)]),
        ("(200)", [(0.5, 0, 0), (0.5, 1, 0), (0.5, 1, 1), (0.5, 0, 1)]),
        ("(210)", [(0.5, 0, 0), (0, 1, 0), (0, 1, 1), (0.5, 0, 1)]),
        ("(102)", [(1, 0, 0), (1, 1, 0), (0, 1, 0.5), (0, 0, 0.5)]),
    ]
    V, F = box((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    out = ["\\begin{tikzpicture}"]
    for k, (lab, poly) in enumerate(planes):
        col, row = k % 3, k // 3
        v = View(phi=28, theta=20, scale=2.0, origin=(col * 4.4, -row * 3.35))
        edges, _ = poly_edges(v, V, F)
        out += draw_edges(v, edges, "edgelight", "edgelighthid")
        out.append("\\filldraw[fill=atomC!55, fill opacity=0.55, draw=atomC!80!black, thick] " + " -- ".join(pt(v.P(p)) for p in poly) + " -- cycle;")
        out.append(f"\\fill[black] {pt(v.P((0, 0, 0)))} circle (0.035);")
        ylab = min(v.P(p)[1] for p in V) - 0.12
        out.append(f"\\node[font=\\small\\bfseries, anchor=north] at ({fmt(v.P((0.5, 0.5, 0))[0])},{fmt(ylab)}) {{${lab}$}};")
        if k == 0:
            out += axes_triad(v, (1.0, -0.6, -0.05), font="\\tiny")
    out.append("\\end{tikzpicture}")
    write("miller", out)


def fig_miller_extra():
    out = ["\\begin{tikzpicture}"]
    # (a) famiglie di rette in un reticolo 2D
    s = 0.62
    pts = [(i * s, j * s) for i in range(6) for j in range(5)]
    out.append("\\begin{scope}")
    out.append(f"\\clip (-0.15,-0.15) rectangle ({fmt(5 * s + 0.15)},{fmt(4 * s + 0.15)});")
    for i in range(6):
        out.append(f"\\draw[vB, thick] ({fmt(i * s)},-0.2) -- ({fmt(i * s)},{fmt(4 * s + 0.2)});")
    for c in range(-4, 6):
        out.append(f"\\draw[vA, thick, densely dashed] ({fmt(c * s - 0.3)},-0.3) -- ({fmt(c * s + 4 * s + 0.3)},{fmt(4 * s + 0.3)});")
    out.append("\\end{scope}")
    for p in pts:
        out.append(f"\\fill[black!85] {pt(p)} circle (0.05);")
    out.append(f"\\node[font=\\scriptsize, text=vB] at ({fmt(0.5 * s)},{fmt(4 * s + 0.35)}) {{(10)}};")
    out.append(f"\\node[font=\\scriptsize, text=vA] at ({fmt(3.5 * s)},{fmt(4 * s + 0.35)}) {{(11)}};")
    out.append(f"\\node[font=\\small, align=center] at ({fmt(2.5 * s)},-0.9) {{(a) due famiglie di\\\\piani (rette) in 2D}};")
    # (b) piano (233): intercette 3a, 2b, 2c
    v = View(phi=28, theta=20, scale=0.95, origin=(5.5, 0.05))
    for vec, lab in (((3.6, 0, 0), "a"), ((0, 2.7, 0), "b"), ((0, 0, 2.7), "c")):
        out.append(f"\\draw[->, black!70] {pt(v.P((0, 0, 0)))} -- {pt(v.P(vec))} node[pos=1.08, font=\\scriptsize] {{${lab}$}};")
    for i in (1, 2, 3):
        out.append(f"\\fill[black!60] {pt(v.P((i, 0, 0)))} circle (0.03);")
    for i in (1, 2):
        out.append(f"\\fill[black!60] {pt(v.P((0, i, 0)))} circle (0.03);")
        out.append(f"\\fill[black!60] {pt(v.P((0, 0, i)))} circle (0.03);")
    tri = [(3, 0, 0), (0, 2, 0), (0, 0, 2)]
    out.append("\\filldraw[fill=atomC!55, fill opacity=0.55, draw=atomC!80!black, thick] " + " -- ".join(pt(v.P(p)) for p in tri) + " -- cycle;")
    out.append(f"\\node[font=\\scriptsize, anchor=north east] at {pt(v.P((3, 0, 0)))} {{$3a$}};")
    out.append(f"\\node[font=\\scriptsize, anchor=north] at {pt(v.P((0, 2, 0)))} {{$2b$}};")
    out.append(f"\\node[font=\\scriptsize, anchor=east] at {pt(v.P((0, 0, 2)))} {{$2c$}};")
    out.append(f"\\node[font=\\small] at (5.7,-1.75) {{(b) il piano $(233)$}};")
    # (c) assi non ortogonali: piano (221)
    A, B, C = (1.2, 0.0, 0.0), (0.4, 1.2, 0.0), (0.3, 0.3, 1.05)
    v = View(phi=28, theta=20, scale=2.35, origin=(10.4, -0.45))
    V, F = box((0, 0, 0), A, B, C)
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    for vec, lab in ((A, "\\mathbf a_1"), (B, "\\mathbf a_2"), (C, "\\mathbf a_3")):
        out.append(f"\\draw[vec, black!75] {pt(v.P((0, 0, 0)))} -- {pt(v.P(vec))};")
    tri = [mul(0.5, A), mul(0.5, B), C]
    out.append("\\filldraw[fill=atomC!55, fill opacity=0.55, draw=atomC!80!black, thick] " + " -- ".join(pt(v.P(p)) for p in tri) + " -- cycle;")
    out.append(f"\\node[font=\\scriptsize, anchor=north east] at {pt(v.P(mul(0.5, A)))} {{$\\tfrac12\\mathbf a_1$}};")
    out.append(f"\\node[font=\\scriptsize, anchor=north] at {pt(v.P(mul(0.5, B)))} {{$\\tfrac12\\mathbf a_2$}};")
    out.append(f"\\node[font=\\scriptsize, anchor=east] at {pt(v.P(C))} {{$\\mathbf a_3$}};")
    out.append(f"\\node[font=\\small] at (11.0,-1.75) {{(c) il piano $(221)$, assi obliqui}};")
    out.append("\\end{tikzpicture}")
    write("miller_extra", out)


if __name__ == "__main__":
    fig_ws2d()
    fig_ws3d()
    fig_direzioni()
    fig_miller()
    fig_miller_extra()
    print("nuove figure ok")


# ===================================================================
# NUOVE FIGURE (integrazioni dagli appunti di Marsi)
# ===================================================================
def fig_strutture():
    out = ["\\begin{tikzpicture}"]
    V, F = box((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    labels = []
    # (a) NaCl
    v = View(phi=28, theta=20, scale=2.3, origin=(0, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    atoms = []
    for i in range(3):
        for j in range(3):
            for k in range(3):
                p = (i / 2, j / 2, k / 2)
                atoms.append((p, "Na", 0.085) if (i + j + k) % 2 == 0 else (p, "Cl", 0.13))
    out += draw_atoms(v, atoms)
    ylab = min(v.P(p)[1] for p in V) - 0.3
    labels.append((v.P((0.5, 0.5, 0))[0], "(a) NaCl", "FCC + base Na, Cl"))
    # (b) CsCl
    v = View(phi=28, theta=20, scale=2.3, origin=(4.7, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    atoms = [((i, j, k), "atomB", 0.13) for i in (0, 1) for j in (0, 1) for k in (0, 1)] + [((0.5, 0.5, 0.5), "atomD", 0.14)]
    out += draw_atoms(v, atoms)
    labels.append((v.P((0.5, 0.5, 0))[0], "(b) CsCl", "cubico semplice + base Cs, Cl"))
    # (c) diamante / zincoblenda
    v = View(phi=28, theta=20, scale=2.3, origin=(9.4, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    fcc = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)] + [(.5, .5, 0), (.5, .5, 1), (.5, 0, .5), (.5, 1, .5), (0, .5, .5), (1, .5, .5)]
    inner = [(.25, .25, .25), (.75, .75, .25), (.75, .25, .75), (.25, .75, .75)]
    for p in inner:
        for q in fcc:
            if abs(norm(sub(p, q)) - S3 / 4) < 1e-6:
                out.append(f"\\draw[black!55, line width=1.2pt] {pt(v.P(p))} -- {pt(v.P(q))};")
    atoms = [(p, "atomB", 0.075) for p in fcc] + [(p, "atomC", 0.075) for p in inner]
    out += draw_atoms(v, atoms)
    labels.append((v.P((0.5, 0.5, 0))[0], "(c) diamante / zincoblenda", "FCC + base in 000 e $\\frac14\\frac14\\frac14$"))
    for x, t1, t2 in labels:
        out.append(f"\\node[font=\\small, anchor=north, align=center] at ({fmt(x)},{fmt(ylab)}) {{{t1}\\\\{{\\scriptsize {t2}}}}};")
    out.append("\\end{tikzpicture}")
    write("strutture", out)


def fig_spettro_x():
    """Spettro di un tubo con anodo di rame a 50, 25 e 8,5 kV (schematico, come nelle slide).
    Continuo di Kramers (lambda/lambda_min - 1)/lambda^2 con un'attenuazione ~lambda^3;
    in ordinata la radice dell'intensita', per far vedere anche la curva a 8,5 kV."""
    hc = 12.39842
    sx, sy = 2.8, 1.95
    lk_b, lk_a = 1.39222, 1.54060
    curves = [(50, "vB", 2.25, 1.0), (25, "vC", 1.9, 0.75), (8.5, "boxwarn", 0.0, 0.0)]
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append(f"\\draw[->, black!70] (0,0) -- ({fmt(2.68 * sx)},0) node[anchor=west, font=\\scriptsize] {{$\\lambda$ (\\AA)}};")
    out.append("\\draw[->, black!70] (0,0) -- (0,5.3) node[above, font=\\scriptsize] {intensità (u.\\ arb.)};")
    for t in (0.5, 1.0, 1.5, 2.0, 2.5):
        x = t * sx
        out.append(f"\\draw[black!60] ({fmt(x)},0) -- ({fmt(x)},-0.07) node[below, font=\\scriptsize] {{{str(t).replace('.', '{,}')}}};")
    for x0 in (lk_b, lk_a):
        out.append(f"\\draw[black!30, densely dotted] ({fmt(x0 * sx)},0) -- ({fmt(x0 * sx)},5.05);")
    labpos = {50: 0.62, 25: 1.02}
    for V, col, pa, pb in curves:
        lmin = hc / V

        def cont(l):
            return math.sqrt(max(0.0, (l / lmin - 1) / l ** 2) * math.exp(-0.09 * l ** 3)) * sy
        grid = [lmin + k * (2.6 - lmin) / 1000 for k in range(1001)]
        pts = []
        for l in grid:
            y = cont(l) + pa * math.exp(-((l - lk_a) / 0.010) ** 2 / 2) + pb * math.exp(-((l - lk_b) / 0.010) ** 2 / 2)
            pts.append((l * sx, y))
        out.append(f"\\draw[{col}, thick] " + " -- ".join(pt(p) for p in pts) + ";")
        if V == 8.5:
            out.append(f"\\node[font=\\scriptsize\\bfseries, text={col}, align=center] (l85) at ({fmt(2.25 * sx)},2.55) {{8,5 kV:\\\\niente righe}};")
            out.append(f"\\draw[{col}, -{{Stealth[length=1.6mm]}}] (l85.south) -- ({fmt(2.3 * sx)},{fmt(cont(2.3) + 0.05)});")
        else:
            lx = labpos[V]
            out.append(f"\\node[font=\\scriptsize\\bfseries, text={col}, above] at ({fmt(lx * sx)},{fmt(cont(lx) + 0.03)}) {{{V} kV}};")
        out.append(f"\\draw[{col}, thick] ({fmt(lmin * sx)},0) -- ({fmt(lmin * sx)},-0.13);")
    out.append(f"\\node[font=\\scriptsize, text=black!75, anchor=south] at ({fmt(lk_b * sx - 0.12)},5.05) {{$K_\\beta$}};")
    out.append(f"\\node[font=\\scriptsize, text=black!75, anchor=south] at ({fmt(lk_a * sx + 0.12)},5.05) {{$K_\\alpha$}};")
    out.append(f"\\node[font=\\scriptsize, align=left, text=black!70, anchor=west] at ({fmt(1.64 * sx)},4.3) {{le righe non si\\\\spostano cambiando $V$}};")
    out.append(f"\\node[font=\\scriptsize, text=black!60, anchor=north west] at (0.0,-0.45) {{tacche colorate: $\\lambda_{{\\min}}=hc/eV$}};")
    out.append("\\end{tikzpicture}")
    write("spettro_x", out)


def fig_livelli_x():
    """Livelli K, L, M (schematici) e righe caratteristiche."""
    out = ["\\begin{tikzpicture}[font=\\small]"]
    xl, xr = 0.0, 4.2
    lev = {"K": 0.0, "LI": 2.4, "LII": 2.72, "LIII": 2.98, "M": 3.95}
    out.append(f"\\draw[line width=1.1pt] ({xl},{lev['K']}) -- ({xr},{lev['K']});")
    out.append(f"\\node[anchor=east, font=\\scriptsize] at ({xl - 0.05},{lev['K']}) {{$K$ ($n=1$)}};")
    for k, lab in (("LI", "$L_{\\mathrm I}$"), ("LII", "$L_{\\mathrm{II}}$"), ("LIII", "$L_{\\mathrm{III}}$")):
        out.append(f"\\draw[line width=0.8pt] ({xl},{lev[k]}) -- ({xr},{lev[k]});")
        out.append(f"\\node[anchor=west, font=\\tiny] at ({xr + 0.05},{lev[k]}) {{{lab}}};")
    out.append(f"\\node[anchor=east, font=\\scriptsize] at ({xl - 0.05},{lev['LII']}) {{$L$ ($n=2$)}};")
    out.append(f"\\draw[line width=0.8pt] ({xl},{lev['M']}) -- ({xr},{lev['M']});")
    out.append(f"\\node[anchor=east, font=\\scriptsize] at ({xl - 0.05},{lev['M']}) {{$M$ ($n=3$)}};")
    out.append(f"\\draw[black!70, thick] (0.45,{lev['K']}) circle (0.09);")
    out.append(f"\\draw[-{{Stealth}}, black!55, dashed] (0.45,0.12) -- (0.45,1.6) node[above, font=\\tiny, align=center] {{elettrone\\\\espulso}};")
    arrows = [(1.2, "LIII", "K", "vA", "$K_{\\alpha1}$"), (1.9, "LII", "K", "vA", "$K_{\\alpha2}$"),
              (2.75, "M", "K", "vB", "$K_{\\beta}$"), (3.55, "M", "LIII", "vC", "$L_{\\alpha}$")]
    for x, a, b, col, lab in arrows:
        out.append(f"\\draw[-{{Stealth[length=2mm]}}, {col}, thick] ({x},{lev[a]}) -- ({x},{lev[b] + 0.04}) node[pos=0.5, right=-1pt, font=\\scriptsize, fill=white, fill opacity=0.85, text opacity=1, inner sep=1pt] {{{lab}}};")
    out.append("\\draw[->, black!50] (-1.75,0) -- (-1.75,4.3) node[above, font=\\scriptsize] {$E$};")
    out.append("\\end{tikzpicture}")
    write("livelli_x", out)


def fig_bragg():
    """Legge di Bragg con le lettere delle slide: C sul piano superiore, E sotto C,
    D e F piedi delle perpendicolari da C ai due tratti del raggio B."""
    th = math.radians(30)
    d = 1.1
    u = (math.cos(th), -math.sin(th))
    vv = (math.cos(th), math.sin(th))
    C, E = (3.4, 0.0), (3.4, -d)
    D = add(E, mul(-d * math.sin(th), u))
    F = add(E, mul(d * math.sin(th), vv))
    out = ["\\begin{tikzpicture}[font=\\small]"]
    for row in range(2):
        y = -row * d
        out.append(f"\\draw[black!20] (-0.3,{fmt(y)}) -- (7.3,{fmt(y)});")
        for k in range(-4, 5):          # C ed E cadono su un atomo, come nella slide
            out.append(f"\\fill[black!75] ({fmt(C[0] + k * 0.8)},{fmt(y)}) circle (0.07);")
    out.append(f"\\draw[vB!60, densely dashed] {pt(C)} -- {pt(add(C, mul(2.0, u)))};")
    out.append(f"\\draw[black!70] {pt(add(C, mul(1.25, u)))} arc (-30:30:1.25);")
    out.append(f"\\node[font=\\scriptsize, fill=white, inner sep=1pt] at {pt(add(C, (1.48, 0.0)))} {{$2\\theta$}};")
    out.append(f"\\draw[vB, thick] {pt(add(C, mul(-3.0, u)))} -- {pt(C)};")
    out.append(f"\\draw[vB, thick, -{{Stealth}}] {pt(C)} -- {pt(add(C, mul(3.0, vv)))};")
    out.append(f"\\draw[vA, thick] {pt(add(E, mul(-4.3, u)))} -- {pt(E)};")
    out.append(f"\\draw[vA, thick, -{{Stealth}}] {pt(E)} -- {pt(add(E, mul(4.3, vv)))};")
    out.append(f"\\node[text=vB, above left=-1pt] at {pt(add(C, mul(-3.0, u)))} {{$A$}};")
    out.append(f"\\node[text=vA, above left=-1pt] at {pt(add(E, mul(-4.3, u)))} {{$B$}};")
    out.append(f"\\draw[black!75, thick] {pt(D)} -- {pt(C)} -- {pt(F)};")
    out.append(f"\\draw[black!45, densely dotted] {pt(C)} -- {pt(E)};")
    out.append(f"\\draw[boxwarn, line width=2.4pt] {pt(D)} -- {pt(E)} -- {pt(F)};")
    out.append(f"\\draw[black!70] {pt(add(C, (0, -0.5)))} arc (270:240:0.5);")
    out.append(f"\\node[font=\\tiny, fill=white, inner sep=0.5pt] at {pt(add(C, (-0.12, -0.7)))} {{$\\theta$}};")
    out.append(f"\\node[font=\\scriptsize, above=1pt] at {pt(C)} {{$C$}};")
    out.append(f"\\node[font=\\scriptsize, left=1pt] at {pt(D)} {{$D$}};")
    out.append(f"\\node[font=\\scriptsize, below=2pt] at {pt(E)} {{$E$}};")
    out.append(f"\\node[font=\\scriptsize, right=1pt] at {pt(F)} {{$F$}};")
    out.append(f"\\draw[black!70] {pt(add(C, (-0.55, 0)))} arc (180:150:0.55);")
    out.append(f"\\node[font=\\scriptsize] at {pt(add(C, (-0.8, 0.15)))} {{$\\theta$}};")
    out.append(f"\\draw[black!70] {pt(add(C, (0.55, 0)))} arc (0:30:0.55);")
    out.append(f"\\node[font=\\scriptsize] at {pt(add(C, (0.8, 0.15)))} {{$\\theta$}};")
    out.append(f"\\draw[black!70, |<->|] (7.0,0) -- (7.0,{fmt(-d)}) node[midway, right] {{$d$}};")
    out.append("\\end{tikzpicture}")
    write("bragg", out)


def fig_reciproco():
    a1, a2 = (1.0, 0.0), (0.4, 0.9)
    b1, b2 = (1.0, -0.4444), (0.0, 1.1111)
    out = ["\\begin{tikzpicture}[x=1.15cm, y=1.15cm, font=\\small]"]
    for panel, (e1, e2, x0, n1, n2, lab) in enumerate([(a1, a2, 0.0, "\\mathbf a_1", "\\mathbf a_2", "(a) reticolo diretto"),
                                                       (b1, b2, 5.3, "\\mathbf b_1", "\\mathbf b_2", "(b) reticolo reciproco (unità $2\\pi$)")]):
        pts = []
        for i in range(-6, 7):
            for j in range(-6, 7):
                p = add(mul(i, e1), mul(j, e2))
                if -2.4 < p[0] < 2.4 and -1.9 < p[1] < 1.9:
                    pts.append(p)

        def T(p):
            return (p[0] + x0, p[1])
        if panel == 1:
            poly, _ = ws2d_cell(e1, e2)
            out.append("\\filldraw[cellprim] " + " -- ".join(pt(T(p)) for p in poly) + " -- cycle;")
        else:
            o = (0, 0)
            out.append(f"\\filldraw[fill=cellC!8, draw=cellC!60, densely dashed] {pt(T(o))} -- {pt(T(e1))} -- {pt(T(add(e1, e2)))} -- {pt(T(e2))} -- cycle;")
        for p in pts:
            out.append(f"\\fill[black!85] {pt(T(p))} circle (0.05);")
        out.append(f"\\draw[vec, vA] {pt(T((0, 0)))} -- {pt(T(e1))} node[{'below right' if panel == 0 else 'right'}=-1pt, font=\\scriptsize] {{${n1}$}};")
        out.append(f"\\draw[vec, vB] {pt(T((0, 0)))} -- {pt(T(e2))} node[{'above' if panel == 0 else 'left'}=0pt, font=\\scriptsize] {{${n2}$}};")
        out.append(f"\\node at ({fmt(x0)},-2.15) {{{lab}}};")
    out.append("\\end{tikzpicture}")
    write("reciproco", out)


def fig_ewald():
    C = (0.5 - 1.769, 0.5 + 1.769)
    R = norm(C)
    out = ["\\begin{tikzpicture}[x=0.9cm, y=0.9cm, font=\\small]"]
    out.append("\\begin{scope}")
    out.append("\\clip (-4.2,-1.2) rectangle (2.2,5.2);")
    dvec = (-1 / math.sqrt(2), 1 / math.sqrt(2))
    M = (0.5, 0.5)
    out.append(f"\\draw[black!45, densely dashed] {pt(add(M, mul(-1.6, dvec)))} -- {pt(add(C, mul(1.6, dvec)))};")
    out.append(f"\\draw[accent!70, thick] {pt(C)} circle ({fmt(R)});")
    for i in range(-5, 4):
        for j in range(-2, 7):
            out.append(f"\\fill[black!70] ({i},{j}) circle (0.07);")
    out.append("\\end{scope}")
    out.append(f"\\draw[vec, vA] {pt(C)} -- (0,0) node[pos=0.5, below left=-1pt, font=\\scriptsize] {{$\\mathbf k$}};")
    out.append(f"\\draw[vec, vB] {pt(C)} -- (1,1) node[pos=0.55, above right=-1pt, font=\\scriptsize] {{$\\mathbf k'$}};")
    out.append("\\draw[vec, vC, line width=1.3pt] (0,0) -- (1,1) node[pos=0.5, right=1pt, font=\\scriptsize] {$\\mathbf G$};")
    out.append("\\fill[black] (0,0) circle (0.12) node[below right=-1pt, font=\\scriptsize] {$O$};")
    out.append(f"\\fill[accent] {pt(C)} circle (0.1);")
    out.append("\\end{tikzpicture}")
    write("ewald", out)


if __name__ == "__main__":
    fig_strutture()
    fig_spettro_x()
    fig_livelli_x()
    fig_bragg()
    fig_reciproco()
    fig_ewald()
    print("figure diffrazione ok")



# ===================================================================
# NUOVE FIGURE (lezioni 1b-c bis e 2a)
# ===================================================================
def reg_poly(c, r, n, rot):
    return [(c[0] + r * math.cos(math.radians(rot + 360 * k / n)),
             c[1] + r * math.sin(math.radians(rot + 360 * k / n))) for k in range(n)]


def fig_simmetrie():
    """(a) assi di rotazione di ordine 1, 2, 3, 4, 6: il motivo «6» ruotato e il simbolo
    dell'asse; sotto, oggetti con quella simmetria. (b) i pentagoni lasciano un vuoto."""
    out = ["\\begin{tikzpicture}[font=\\small]"]
    R, dx = 0.6, 1.85
    for j, n in enumerate((1, 2, 3, 4, 6)):
        c = (j * dx, 0.0)
        out.append(f"\\draw[black!25, densely dotted] {pt(c)} circle ({R});")
        for k in range(n):
            ang = 360 * k / n
            p = (c[0] + R * math.cos(math.radians(90 + ang)), c[1] + R * math.sin(math.radians(90 + ang)))
            out.append(f"\\node[rotate={fmt(ang)}, font=\\sffamily\\bfseries\\small, text=vB, inner sep=0pt] at {pt(p)} {{6}};")
        if n == 2:
            out.append(f"\\fill[black!80] {pt(c)} ellipse (0.055 and 0.13);")
        elif n in (3, 4, 6):
            rot = {3: 90, 4: 45, 6: 0}[n]
            poly = reg_poly(c, 0.12 if n != 3 else 0.14, n, rot)
            out.append("\\fill[black!80] " + " -- ".join(pt(p) for p in poly) + " -- cycle;")
        else:
            out.append(f"\\fill[black!80] {pt(c)} circle (0.03);")
        ang_lab = {1: "360", 2: "180", 3: "120", 4: "90", 6: "60"}[n]
        out.append(f"\\node[font=\\scriptsize, align=center] at ({fmt(c[0])},-1.02) {{ordine {n}\\\\${ang_lab}^\\circ$}};")
        o = (c[0], -1.95)
        if n == 1:
            out.append(f"\\node[font=\\sffamily\\bfseries\\Large, text=accent] at {pt(o)} {{a}};")
        elif n == 2:
            out.append(f"\\node[font=\\sffamily\\bfseries\\Large, text=accent] at {pt(o)} {{Z}};")
        elif n == 3:
            poly = reg_poly(o, 0.24, 3, 270)
            out.append("\\fill[accent] " + " -- ".join(pt(p) for p in poly) + " -- cycle;")
        elif n == 4:
            out.append(f"\\fill[accent] ({fmt(o[0] - 0.07)},{fmt(o[1] - 0.24)}) rectangle ({fmt(o[0] + 0.07)},{fmt(o[1] + 0.24)});")
            out.append(f"\\fill[accent] ({fmt(o[0] - 0.24)},{fmt(o[1] - 0.07)}) rectangle ({fmt(o[0] + 0.24)},{fmt(o[1] + 0.07)});")
        else:
            for k in range(3):
                a = math.radians(90 + 60 * k)
                p1 = (o[0] + 0.26 * math.cos(a), o[1] + 0.26 * math.sin(a))
                p2 = (o[0] - 0.26 * math.cos(a), o[1] - 0.26 * math.sin(a))
                out.append(f"\\draw[accent, line width=1.3pt] {pt(p1)} -- {pt(p2)};")
            for k in range(6):
                a = math.radians(90 + 60 * k)
                b = (o[0] + 0.17 * math.cos(a), o[1] + 0.17 * math.sin(a))
                for sgn in (-1, 1):
                    a2 = a + sgn * math.radians(40)
                    q = (b[0] + 0.09 * math.cos(a2), b[1] + 0.09 * math.sin(a2))
                    out.append(f"\\draw[accent, line width=0.8pt] {pt(b)} -- {pt(q)};")
    out.append("\\node[font=\\scriptsize, text=black!60, anchor=east] at (-0.55,-1.95) {oggetti:};")
    out.append(f"\\node[font=\\small, anchor=north] at ({fmt(2 * dx)},-2.45) {{(a) assi di rotazione e loro simboli}};")
    O = (11.0, -0.35)
    s = 1.05
    cols = ["vB", "vC", "atomC"]
    for j, phi in enumerate((90 - 162, 90 - 162 + 108, 90 - 162 + 216)):
        verts = [O]
        p, ang = O, phi
        for _ in range(4):
            p = (p[0] + s * math.cos(math.radians(ang)), p[1] + s * math.sin(math.radians(ang)))
            verts.append(p)
            ang += 72
        out.append(f"\\filldraw[fill={cols[j]}!18, draw={cols[j]}!70!black, thick] " + " -- ".join(pt(q) for q in verts) + " -- cycle;")
    g0, g1 = 90 - 162 - 36, 90 - 162
    q0 = (O[0] + 1.25 * math.cos(math.radians(g0)), O[1] + 1.25 * math.sin(math.radians(g0)))
    q1 = (O[0] + 1.25 * math.cos(math.radians(g1)), O[1] + 1.25 * math.sin(math.radians(g1)))
    out.append(f"\\fill[bad!25] {pt(O)} -- {pt(q0)} arc ({g0}:{g1}:1.25) -- cycle;")
    out.append(f"\\draw[bad, thick] {pt(q0)} -- {pt(O)} -- {pt(q1)};")
    lab = (O[0] + 1.55 * math.cos(math.radians((g0 + g1) / 2)), O[1] + 1.55 * math.sin(math.radians((g0 + g1) / 2)))
    out.append(f"\\node[font=\\scriptsize, text=bad, align=center] at {pt(lab)} {{vuoto\\\\di $36^\\circ$}};")
    out.append(f"\\fill[black] {pt(O)} circle (0.04);")
    out.append(f"\\node[font=\\small, anchor=north] at ({fmt(O[0])},-2.45) {{(b) $3\\times108^\\circ=324^\\circ<360^\\circ$}};")
    out.append("\\end{tikzpicture}")
    write("simmetrie", out)


def fig_lunghezze_onda():
    """lambda in funzione dell'energia per fotoni, neutroni ed elettroni (scale log-log)."""
    hc, cn, ce = 12.39842, 0.28601, 12.2643
    W, H = 5.4, 5.0
    X = lambda x: W / 2 * math.log10(x)
    Y = lambda y: H / 2 * (math.log10(y) + 1)
    out = ["\\begin{tikzpicture}[font=\\small]"]
    for dec in (1, 10):
        for m in range(1, 10):
            v = dec * m
            col = "black!30" if m == 1 else "black!10"
            out.append(f"\\draw[{col}] ({fmt(X(v))},0) -- ({fmt(X(v))},{fmt(H)});")
    for dec in (0.1, 1):
        for m in range(1, 10):
            v = dec * m
            col = "black!30" if m == 1 else "black!10"
            out.append(f"\\draw[{col}] (0,{fmt(Y(v))}) -- ({fmt(W)},{fmt(Y(v))});")
    out.append(f"\\draw[black!70] (0,0) rectangle ({fmt(W)},{fmt(H)});")
    for v, lab in ((1, "1"), (10, "10"), (100, "100")):
        out.append(f"\\node[below, font=\\scriptsize] at ({fmt(X(v))},0) {{{lab}}};")
    for v, lab in ((0.1, "0{,}1"), (1, "1"), (10, "10")):
        out.append(f"\\node[left, font=\\scriptsize] at (0,{fmt(Y(v))}) {{{lab}}};")
    out.append(f"\\node[rotate=90, font=\\scriptsize] at (-0.75,{fmt(H / 2)}) {{$\\lambda$ (\\AA)}};")
    out.append(f"\\draw[boxwarn, thick, densely dashed] (0,{fmt(Y(1))}) -- ({fmt(W)},{fmt(Y(1))});")
    series = [("vA", lambda x: hc / x), ("vB", lambda x: cn / math.sqrt(0.01 * x)),
              ("vC", lambda x: ce / math.sqrt(100 * x))]
    for col, f in series:
        pts = []
        for k in range(0, 201):
            x = 10 ** (2 * k / 200)
            y = f(x)
            if 0.1 <= y <= 10:
                pts.append((X(x), Y(y)))
        out.append(f"\\draw[{col}, very thick] " + " -- ".join(pt(p) for p in pts) + ";")
    out.append(f"\\node[text=vA, font=\\scriptsize\\bfseries, anchor=west] at ({fmt(X(1.6) + 0.12)},{fmt(Y(hc / 1.6))}) {{fotoni X}};")
    out.append(f"\\node[text=vB, font=\\scriptsize\\bfseries, anchor=south west] at ({fmt(X(25))},{fmt(Y(cn / math.sqrt(0.25)) + 0.1)}) {{neutroni}};")
    out.append(f"\\node[text=vC, font=\\scriptsize\\bfseries, anchor=north east] at ({fmt(X(9))},{fmt(Y(ce / math.sqrt(900)) - 0.08)}) {{elettroni}};")
    out.append(f"\\node[font=\\scriptsize, align=center, anchor=north] at ({fmt(W / 2)},-0.38) "
               "{energia: fotoni in keV,\\\\neutroni in unità di 0,01\\,eV,\\\\elettroni in unità di 100\\,eV};")
    out.append("\\end{tikzpicture}")
    write("lunghezze_onda", out)


def fig_diffrattometro():
    """(a) schema di un diffrattometro (geometria theta-2theta); (b) emissione di una carica
    accelerata: lenta (lobi) e relativistica (cono di apertura 1/gamma)."""
    th = 22.0
    Cx, Cy, Rg = 5.4, 0.0, 2.1
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append(f"\\draw[black!30, densely dashed] ({Cx},{Cy}) circle ({Rg});")
    out.append("\\filldraw[fill=black!12, draw=black!60] (0,-0.35) rectangle (1.0,0.35);")
    out.append("\\node[font=\\scriptsize, align=center, anchor=north] at (0.5,-0.42) {sorgente\\\\(tubo o\\\\sincrotrone)};")
    out.append("\\filldraw[fill=vB!20, draw=vB!70!black] (1.75,-0.28) rectangle (2.0,0.28);")
    out.append("\\draw[black!80, line width=1.4pt] (2.55,0.38) -- (2.55,0.07) (2.55,-0.07) -- (2.55,-0.38);")
    out.append("\\node[font=\\scriptsize, align=center, anchor=south] at (2.2,0.45) {monocromatore\\\\e collimatore};")
    out.append(f"\\draw[vA, very thick, -{{Stealth}}] (1.0,0) -- ({Cx - 0.2},0);")
    out.append(f"\\draw[vA!50, densely dashed] ({Cx + 0.2},0) -- ({Cx + Rg + 0.2},0) node[right, font=\\scriptsize, text=black!60] {{fascio diretto}};")
    c, s = math.cos(math.radians(th)), math.sin(math.radians(th))
    hw, hh = 0.42, 0.09
    poly = [(Cx + x * c - y * s, Cy + x * s + y * c) for x, y in ((-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh))]
    out.append("\\filldraw[fill=vC!35, draw=vC!60!black] " + " -- ".join(pt(p) for p in poly) + " -- cycle;")
    det = (Cx + Rg * math.cos(math.radians(2 * th)), Cy + Rg * math.sin(math.radians(2 * th)))
    out.append(f"\\draw[vA, very thick, -{{Stealth}}] ({Cx},{Cy}) -- {pt(det)};")
    dc, ds = math.cos(math.radians(2 * th)), math.sin(math.radians(2 * th))
    dpoly = [(det[0] + x * dc - y * ds, det[1] + x * ds + y * dc) for x, y in ((0.0, -0.22), (0.5, -0.22), (0.5, 0.22), (0.0, 0.22))]
    out.append("\\filldraw[fill=black!20, draw=black!65] " + " -- ".join(pt(p) for p in dpoly) + " -- cycle;")
    out.append(f"\\node[font=\\scriptsize, align=left, anchor=west] at ({fmt(det[0] + 0.6)},{fmt(det[1] + 0.35)}) {{rivelatore (lastra,\\\\scintillatore, CCD)}};")
    out.append(f"\\draw[black!70] ({Cx + 0.95},0) arc (0:{2 * th}:0.95);")
    out.append(f"\\node[font=\\scriptsize] at ({fmt(Cx + 1.2 * math.cos(math.radians(th)))},{fmt(1.2 * math.sin(math.radians(th)))}) {{$2\\theta$}};")
    out.append(f"\\draw[black!70] ({Cx - 0.62},0) arc (180:{180 + th}:0.62);")
    out.append(f"\\node[font=\\scriptsize] at ({fmt(Cx - 0.85)},-0.14) {{$\\theta$}};")
    out.append(f"\\node[font=\\scriptsize, align=center, anchor=north] at ({Cx},-0.45) {{cristallo sul\\\\goniometro}};")
    out.append(f"\\node[font=\\small, anchor=north] at ({Cx - 1.2},{-Rg - 0.35}) {{(a) diffrattometro}};")
    for j, (lab, rel) in enumerate((("$v\\ll c$", False), ("$v\\simeq c$", True))):
        ox, oy = 10.9 + j * 2.8, 0.3
        out.append(f"\\draw[black!45, densely dashed] ({fmt(ox - 1.0)},{fmt(oy + 0.55)}) arc (120:60:2.0);")
        e = (ox, oy + 0.55 + 2.0 * (1 - math.sin(math.radians(60))))     # sommita' dell'arco
        out.append(f"\\fill[vA] {pt(e)} circle (0.07);")
        out.append(f"\\draw[-{{Stealth}}, black!70] {pt(e)} -- ({fmt(e[0])},{fmt(e[1] - 0.65)}) node[below, font=\\tiny] {{$\\mathbf a$}};")
        out.append(f"\\draw[-{{Stealth}}, black!70] {pt(e)} -- ({fmt(e[0] + 0.6)},{fmt(e[1])}) node[above, font=\\tiny] {{$\\mathbf v$}};")
        if not rel:
            for sgn in (1, -1):
                pts = []
                for k in range(0, 61):
                    psi = math.radians(k * 3)          # angolo dalla direzione di a
                    r = 1.0 * math.sin(psi) ** 2
                    pts.append((e[0] + sgn * r * math.sin(psi), e[1] - r * math.cos(psi)))
                out.append("\\draw[vB, thick] " + " -- ".join(pt(p) for p in pts) + ";")
        else:
            L, half = 1.75, math.radians(9)
            p1 = (e[0] + L * math.cos(half), e[1] + L * math.sin(half))
            out.append(f"\\filldraw[fill=vB!25, draw=vB, thick] {pt(e)} -- {pt(p1)} arc ({fmt(math.degrees(half))}:{fmt(-math.degrees(half))}:{L}) -- cycle;")
            out.append(f"\\node[font=\\tiny, text=vB] at ({fmt(e[0] + 1.05)},{fmt(e[1] - 0.42)}) {{$\\sim1/\\gamma$}};")
        out.append(f"\\node[font=\\scriptsize] at ({fmt(ox + 0.3)},{fmt(oy - 0.55)}) {{{lab}}};")
    out.append(f"\\node[font=\\small, anchor=north] at (12.3,{-Rg - 0.35}) {{(b) carica accelerata}};")
    out.append("\\end{tikzpicture}")
    write("diffrattometro", out)


def fig_si_polvere():
    """Diffrattogramma del Si in polvere con Cu K-alpha: posizioni calcolate."""
    a, lam, lamb = 5.431, 1.54060, 1.39222
    t0, t1, W = 20.0, 165.0, 14.2
    X = lambda t: (t - t0) / (t1 - t0) * W

    def tt(s, l):
        return 2 * math.degrees(math.asin(l / 2 / (a / math.sqrt(s))))
    allowed = [("111", 3), ("220", 8), ("311", 11), ("400", 16), ("331", 19), ("422", 24),
               ("511/333", 27), ("440", 32), ("531", 35), ("620", 40), ("533", 43), ("444", 48)]
    forb = [("200", 4), ("222", 12), ("420", 20), ("600/442", 36), ("622", 44)]
    ghosts = [("111$\\beta$", 3), ("220$\\beta$", 8)]
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append(f"\\draw[black!70, ->] (0,0) -- ({fmt(W + 0.3)},0) node[below left, font=\\scriptsize] {{$2\\theta$}};")
    for t in range(20, 170, 20):
        out.append(f"\\draw[black!60] ({fmt(X(t))},0) -- ({fmt(X(t))},-0.08) node[below, font=\\tiny] {{${t}^\\circ$}};")
    for lab, s in allowed:
        x = X(tt(s, lam))
        out.append(f"\\draw[vB, line width=1.6pt] ({fmt(x)},0) -- ({fmt(x)},1.35);")
        out.append(f"\\node[rotate=90, anchor=west, font=\\scriptsize, text=vB] at ({fmt(x)},1.4) {{{lab}}};")
    for lab, s in forb:
        x = X(tt(s, lam))
        out.append(f"\\draw[bad, densely dashed] ({fmt(x)},0) -- ({fmt(x)},0.75);")
        out.append(f"\\node[bad, font=\\scriptsize] at ({fmt(x)},0.8) {{$\\times$}};")
        out.append(f"\\node[rotate=90, anchor=east, font=\\scriptsize, text=bad] at ({fmt(x)},-0.5) {{{lab}}};")
    for lab, s in ghosts:
        x = X(tt(s, lamb))
        out.append(f"\\draw[black!45, line width=1pt] ({fmt(x)},0) -- ({fmt(x)},0.4);")
        out.append(f"\\node[rotate=90, anchor=east, font=\\scriptsize, text=black!55] at ({fmt(x)},-0.5) {{{lab}}};")
    out.append(f"\\node[font=\\scriptsize, text=black!60, anchor=north east] at ({fmt(W)},2.9) {{altezze non in scala}};")
    out.append("\\end{tikzpicture}")
    write("si_polvere", out)


if __name__ == "__main__":
    fig_simmetrie()
    fig_lunghezze_onda()
    fig_diffrattometro()
    fig_si_polvere()


# ===================================================================
# NUOVE FIGURE (lezione 2a, parti 2-4: reticolo reciproco, Laue,
# fattore di struttura e fattore di forma)
# ===================================================================
def fig_bragg_punti():
    """Raggi diffusi da due punti adiacenti A e B dello stesso piano:
    AC = DB = AB cos(theta) se l'angolo di uscita e' uguale a quello di ingresso."""
    th = math.radians(28)
    s = 2.4
    u = (math.cos(th), -math.sin(th))      # direzione di incidenza
    v = (math.cos(th), math.sin(th))       # direzione di uscita
    A, B = (0.0, 0.0), (s, 0.0)
    C = mul(s * math.cos(th), v)            # piede della perpendicolare da B sul raggio uscente da A
    D = sub(B, mul(s * math.cos(th), u))    # piede della perpendicolare da A sul raggio entrante in B
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append("\\draw[black!25] (-2.2,0) -- (5.4,0);")
    for k in range(-1, 3):
        out.append(f"\\shade[ball color=atomB] ({fmt(k * s)},0) circle (0.11);")
    L1, L2 = 2.4, 3.0
    out.append(f"\\draw[vB, thick] {pt(sub(A, mul(L1, u)))} -- {pt(A)};")
    out.append(f"\\draw[vB, thick, -{{Stealth}}] {pt(A)} -- {pt(add(A, mul(L2 + 0.6, v)))};")
    out.append(f"\\draw[vA, thick] {pt(sub(B, mul(L1 + s * math.cos(th), u)))} -- {pt(B)};")
    out.append(f"\\draw[vA, thick, -{{Stealth}}] {pt(B)} -- {pt(add(B, mul(L2 - s * math.cos(th) + 0.6, v)))};")
    out.append(f"\\draw[black!60, densely dashed] {pt(A)} -- {pt(D)};")
    out.append(f"\\draw[black!60, densely dashed] {pt(B)} -- {pt(C)};")
    out.append(f"\\draw[boxwarn, line width=2.2pt] {pt(D)} -- {pt(B)};")
    out.append(f"\\draw[boxwarn, line width=2.2pt] {pt(A)} -- {pt(C)};")
    # angoli retti
    for P, d1, d2 in ((D, mul(-1, u), sub(A, D)), (C, mul(-1, v), sub(B, C))):
        e1 = mul(0.16 / norm(d1), d1)
        e2 = mul(0.16 / norm(d2), d2)
        out.append(f"\\draw[black!60] {pt(add(P, e1))} -- {pt(add(P, e1, e2))} -- {pt(add(P, e2))};")
    out.append(f"\\node[font=\\scriptsize, above left=0pt] at {pt(D)} {{$D$}};")
    out.append(f"\\node[font=\\scriptsize, above right=0pt] at {pt(C)} {{$C$}};")
    out.append(f"\\node[font=\\scriptsize, below=3pt] at {pt(A)} {{$A$}};")
    out.append(f"\\node[font=\\scriptsize, below=3pt] at {pt(B)} {{$B$}};")
    out.append(f"\\draw[black!70] ({fmt(A[0] - 0.6)},0) arc (180:{fmt(180 - math.degrees(th))}:0.6);")
    out.append(f"\\node[font=\\scriptsize] at ({fmt(A[0] - 0.85)},0.17) {{$\\theta$}};")
    out.append(f"\\draw[black!70] ({fmt(A[0] + 0.6)},0) arc (0:{fmt(math.degrees(th))}:0.6);")
    out.append(f"\\node[font=\\scriptsize] at ({fmt(A[0] + 0.86)},0.18) {{$\\theta$}};")
    out.append(f"\\node[font=\\scriptsize, text=boxwarn!90!black, fill=white, inner sep=1pt] at ({fmt(1.4)},{fmt(-0.95)}) {{$AC=DB=AB\\cos\\theta$}};")
    out.append("\\end{tikzpicture}")
    write("bragg_punti", out)


def fig_laue_geometria():
    """Geometria della descrizione di von Laue: sorgente R, punto r nel campione, rivelatore R'."""
    R, r, Rp = (-3.6, 0.2), (0.0, 0.0), (3.9, 2.3)
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append("\\draw[black!70, thick, fill=accent!6] plot[smooth cycle, tension=0.8] coordinates "
               "{(-1.5,-0.4) (-1.0,1.05) (0.6,1.3) (1.8,0.6) (1.5,-0.9) (0.2,-1.35) (-1.1,-1.1)};")
    out.append("\\node[font=\\scriptsize, text=accent] at (0.85,-0.85) {$\\rho(\\mathbf r)$};")
    # fronti d'onda piani in arrivo e sferici in uscita
    kd = sub(r, R)
    kh = mul(1 / norm(kd), kd)
    nh = (-kh[1], kh[0])
    for t in (0.9, 1.5, 2.1, 2.7):
        c = add(R, mul(t, kh))
        out.append(f"\\draw[vC!70, densely dotted, line width=0.9pt] {pt(add(c, mul(-0.45, nh)))} -- {pt(add(c, mul(0.45, nh)))};")
    kpd = sub(Rp, r)
    ang = math.degrees(math.atan2(kpd[1], kpd[0]))
    for rr in (0.45, 0.8, 1.15):
        out.append(f"\\draw[boxwarn!80, densely dotted, line width=0.9pt] ([shift=({fmt(ang - 28)}:{rr})]0,0) arc ({fmt(ang - 28)}:{fmt(ang + 28)}:{rr});")
    out.append(f"\\fill[black] {pt(R)} circle (0.07) node[left=2pt, align=center, font=\\scriptsize] {{sorgente\\\\$\\mathbf R$}};")
    out.append(f"\\fill[black] {pt(Rp)} circle (0.07) node[right=2pt, align=center, font=\\scriptsize] {{rivelatore\\\\$\\mathbf R'$}};")
    out.append(f"\\draw[vec, vA] {pt(add(R, mul(0.15, kh)))} -- {pt(add(r, mul(-0.18, kh)))} node[pos=0.42, below=1pt, font=\\scriptsize] {{$\\mathbf k$}};")
    kph = mul(1 / norm(kpd), kpd)
    out.append(f"\\draw[vec, vB] {pt(add(r, mul(0.18, kph)))} -- {pt(add(Rp, mul(-0.15, kph)))} node[pos=0.62, above left=-1pt, font=\\scriptsize] {{$\\mathbf k'$}};")
    out.append("\\draw[black!80, fill=white] (-0.11,-0.11) rectangle (0.11,0.11);")
    out.append("\\node[font=\\scriptsize, below=4pt] at (0,0) {$\\mathbf r$, $\\dd V$};")
    out.append(f"\\node[font=\\scriptsize, text=vA, fill=white, inner sep=1pt] at ({fmt(-2.05)},{fmt(-0.55)}) {{fase $e^{{i\\mathbf k\\cdot(\\mathbf r-\\mathbf R)}}$}};")
    out.append(f"\\node[font=\\scriptsize, text=vB, fill=white, inner sep=1pt, anchor=west] at ({fmt(2.05)},{fmt(1.0)}) {{fase $e^{{i\\mathbf k'\\cdot(\\mathbf R'-\\mathbf r)}}$}};")
    out.append("\\end{tikzpicture}")
    write("laue_geometria", out)


def fig_laue_intuitiva():
    """Contributo delle celle a I(K): onda e^{-iKx} (parte reale) campionata sugli atomi."""
    a = 1.15
    N = 9
    cases = [(1.0, "$K=G=2\\pi/a$", "tutti in fase:\\\\somma $=N$", "boxkey"),
             (2.0, "$K=2G$", "ancora in fase:\\\\somma $=N$", "boxkey"),
             (1.25, "$K=1{,}25\\,G$", "si cancellano:\\\\somma $\\approx0$", "bad")]
    out = ["\\begin{tikzpicture}[font=\\small]"]
    y0 = 0.0
    for q, lab, res, col in cases:
        y = y0
        out.append(f"\\draw[black!25] (-0.3,{fmt(y)}) -- ({fmt((N - 1) * a + 0.3)},{fmt(y)});")
        pts = []
        for i in range(401):
            x = -0.3 + i * ((N - 1) * a + 0.6) / 400
            pts.append((x, y + 0.5 * math.cos(2 * math.pi * q * x / a)))
        out.append("\\draw[black!45] " + " -- ".join(pt(p) for p in pts) + ";")
        for n in range(N):
            x = n * a
            c = math.cos(2 * math.pi * q * n)
            if abs(c) > 1e-6:
                cc = "vA" if c > 0 else "vB"
                out.append(f"\\draw[{cc}, line width=2pt] ({fmt(x)},{fmt(y)}) -- ({fmt(x)},{fmt(y + 0.5 * c)});")
            out.append(f"\\shade[ball color=atomB] ({fmt(x)},{fmt(y)}) circle (0.08);")
        out.append(f"\\node[anchor=east, font=\\scriptsize] at (-0.45,{fmt(y)}) {{{lab}}};")
        out.append(f"\\node[anchor=west, font=\\scriptsize, text={col}!85!black, align=left] at ({fmt((N - 1) * a + 0.5)},{fmt(y)}) {{{res}}};")
        y0 -= 1.45
    out.append(f"\\draw[black!60, |<->|] (0,0.78) -- ({fmt(a)},0.78) node[midway, above, font=\\scriptsize] {{$a$}};")
    out.append("\\end{tikzpicture}")
    write("laue_intuitiva", out)


def fig_bragg_laue():
    """Equivalenza Bragg-Laue: triangolo isoscele k, k', G = k' - k."""
    th = math.radians(24)
    k = 2.6
    O = (0.0, 0.0)
    kv = (k * math.cos(th), -k * math.sin(th))
    kpv = (k * math.cos(th), k * math.sin(th))
    P1, P2 = add(O, kv), add(O, kpv)
    out = ["\\begin{tikzpicture}[font=\\small]"]
    # piani perpendicolari a G (orizzontali)
    for yy in (-1.06, 0.0, 1.06):
        out.append(f"\\draw[black!18, line width=2.5pt] (-0.4,{fmt(yy)}) -- (3.9,{fmt(yy)});")
    out.append(f"\\node[font=\\scriptsize, text=black!50, anchor=west] at (3.95,1.06) {{piani $(hkl)$}};")
    out.append(f"\\draw[black!45, densely dashed] {pt(O)} -- ({fmt(k * math.cos(th) + 0.5)},0);")
    out.append(f"\\draw[vec, vA] {pt(O)} -- {pt(P1)} node[midway, below left=-1pt, font=\\scriptsize] {{$\\mathbf k$}};")
    out.append(f"\\draw[vec, vB] {pt(O)} -- {pt(P2)} node[midway, above left=-1pt, font=\\scriptsize] {{$\\mathbf k'$}};")
    out.append(f"\\draw[vec, vC, line width=1.3pt] {pt(P1)} -- {pt(P2)} node[midway, right=2pt, font=\\scriptsize, align=left] {{$\\mathbf G=\\mathbf k'-\\mathbf k$\\\\$|\\mathbf G|=2k\\sin\\theta$}};")
    out.append(f"\\draw[black!70] (0.75,0) arc (0:{fmt(math.degrees(th))}:0.75);")
    out.append(f"\\node[font=\\scriptsize] at (1.0,0.17) {{$\\theta$}};")
    out.append(f"\\draw[black!70] (0.75,0) arc (0:{fmt(-math.degrees(th))}:0.75);")
    out.append(f"\\node[font=\\scriptsize] at (1.0,-0.17) {{$\\theta$}};")
    out.append(f"\\fill {pt(O)} circle (0.05);")
    out.append("\\end{tikzpicture}")
    write("bragg_laue", out)


def fig_reciproco_rett():
    """Reticolo rettangolare (a > b) e il suo reciproco (lato lungo <-> lato corto)."""
    A, Bv = 1.5, 0.9
    s = 1.35          # scala del reciproco: 2*pi/a -> s/a
    out = ["\\begin{tikzpicture}[font=\\small]"]
    for i in range(-2, 3):
        for j in range(-2, 3):
            out.append(f"\\fill[black!80] ({fmt(i * A)},{fmt(j * Bv)}) circle (0.05);")
    out.append(f"\\filldraw[cellconv] (0,0) rectangle ({fmt(A)},{fmt(Bv)});")
    for i in range(0, 2):
        for j in range(0, 2):
            out.append(f"\\fill[black!80] ({fmt(i * A)},{fmt(j * Bv)}) circle (0.05);")
    out.append(f"\\draw[vec, vA] (0,0) -- ({fmt(A)},0) node[below, font=\\scriptsize] {{$\\mathbf a_1$, $|\\mathbf a_1|=a$}};")
    out.append(f"\\draw[vec, vB] (0,0) -- (0,{fmt(Bv)}) node[left, font=\\scriptsize] {{$\\mathbf a_2$}};")
    out.append(f"\\node[font=\\scriptsize, right] at (0,{fmt(Bv / 2 + 0.05)}) {{$b$}};")
    out.append(f"\\node at (0,{fmt(-2 * Bv - 0.55)}) {{(a) reticolo diretto}};")
    X0 = 6.6
    b1, b2 = s / A, s / Bv
    out.append(f"\\fill[cellP!20] ({fmt(X0 - b1 / 2)},{fmt(-b2 / 2)}) rectangle ({fmt(X0 + b1 / 2)},{fmt(b2 / 2)});")
    for i in range(-3, 4):
        for j in range(-1, 2):
            x, y = X0 + i * b1, j * b2
            if abs(x - X0) < 2.2:
                out.append(f"\\fill[black!80] ({fmt(x)},{fmt(y)}) circle (0.05);")
    out.append(f"\\draw[vec, vA] ({fmt(X0)},0) -- ({fmt(X0 + b1)},0) node[below right=-2pt, font=\\scriptsize] {{$\\mathbf b_1$}};")
    out.append(f"\\draw[vec, vB] ({fmt(X0)},0) -- ({fmt(X0)},{fmt(b2)}) node[left, font=\\scriptsize] {{$\\mathbf b_2$}};")
    out.append(f"\\node[font=\\scriptsize, align=left, anchor=west] at ({fmt(X0 + 2.0)},{fmt(0.35)}) {{$|\\mathbf b_1|=2\\pi/a$\\\\$|\\mathbf b_2|=2\\pi/b$}};")
    out.append(f"\\node[font=\\scriptsize, text=cellP!70!black, anchor=west] at ({fmt(X0 + 2.0)},{fmt(-0.45)}) {{1ª zona di Brillouin}};")
    out.append(f"\\node at ({fmt(X0)},{fmt(-2 * Bv - 0.55)}) {{(b) reticolo reciproco}};")
    out.append("\\end{tikzpicture}")
    write("reciproco_rett", out)


def fig_piani_G():
    """Famiglia di rette (12) in un reticolo obliquo e vettore G_12 = b1 + 2 b2, normale alle rette."""
    a1, a2 = (1.35, 0.0), (0.5, 1.05)
    M = np.array([[a1[0], a2[0]], [a1[1], a2[1]]])
    Minv = np.linalg.inv(M)
    h, k = 1, 2
    # G in coordinate cartesiane: G = h b1 + k b2, con b_i . a_j = 2 pi delta_ij
    Bm = 2 * math.pi * np.linalg.inv(M).T
    G = h * Bm[:, 0] + k * Bm[:, 1]
    Gh = G / np.linalg.norm(G)
    d = 2 * math.pi / np.linalg.norm(G)
    xmin, xmax, ymin, ymax = -0.6, 4.4, -0.6, 2.9
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append(f"\\begin{{scope}}\\clip ({xmin},{ymin}) rectangle ({xmax},{ymax});")
    tdir = np.array([-Gh[1], Gh[0]])
    for n in range(-4, 12):
        p0 = n * d * Gh
        P = p0 - 8 * tdir
        Q = p0 + 8 * tdir
        st = "boxwarn, line width=1.1pt" if n == 2 else "boxwarn!45"
        out.append(f"\\draw[{st}] {pt(P)} -- {pt(Q)};")
    for i in range(-4, 6):
        for j in range(-2, 5):
            p = add(mul(i, a1), mul(j, a2))
            if xmin < p[0] < xmax and ymin < p[1] < ymax:
                out.append(f"\\fill[black!85] {pt(p)} circle (0.05);")
    out.append("\\end{scope}")
    out.append(f"\\draw[vec, vA] (0,0) -- {pt(a1)} node[below=1pt, font=\\scriptsize] {{$\\mathbf a_1$}};")
    out.append(f"\\draw[vec, vB] (0,0) -- {pt(a2)} node[left=1pt, font=\\scriptsize] {{$\\mathbf a_2$}};")
    out.append(f"\\node[font=\\scriptsize, below=2pt, fill=white, inner sep=1pt] at {pt(mul(2, a1))} {{$2\\mathbf a_1$}};")
    out.append(f"\\node[font=\\scriptsize, left=3pt, fill=white, inner sep=1pt] at {pt(a2)} {{}};")
    # vettore G (direzione) dall'origine e misura di d
    Gd = 1.75 * Gh
    out.append(f"\\draw[vec, vC, line width=1.3pt] (0,0) -- {pt(Gd)} node[above=1pt, font=\\scriptsize, fill=white, fill opacity=0.85, text opacity=1, inner sep=1pt] {{$\\mathbf G_{{12}}$}};")
    base = 3 * d * Gh - 3.15 * tdir
    out.append(f"\\draw[black!75, |<->|] {pt(base)} -- {pt(base + d * Gh)} node[midway, right=2pt, font=\\scriptsize, fill=white, inner sep=0.5pt] {{$d_{{12}}$}};")
    out.append(f"\\node[font=\\scriptsize, text=boxwarn!90!black, anchor=west, align=left] at ({xmax + 0.1},2.2) {{rette $(12)$:\\\\intercette $2\\mathbf a_1$, $\\mathbf a_2$}};")
    out.append(f"\\node[font=\\scriptsize, text=vC!85!black, anchor=west, align=left] at ({xmax + 0.1},1.0) {{$\\mathbf G_{{12}}=\\mathbf b_1+2\\mathbf b_2$\\\\è normale alle rette\\\\e $d_{{12}}=2\\pi/|\\mathbf G_{{12}}|$}};")
    out.append("\\end{tikzpicture}")
    write("piani_G", out)
    return G, d


def fig_somma_reticolare():
    """|sum_n e^{i n phi}|^2 / N^2 per N = 4 e N = 16."""
    W, H = 10.0, 2.3
    x0, x1 = -0.45, 2.45
    X = lambda t: (t - x0) / (x1 - x0) * W

    def S2(phi, N):
        sden = math.sin(phi / 2)
        if abs(sden) < 1e-9:
            return 1.0
        return (math.sin(N * phi / 2) / (N * sden)) ** 2
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append(f"\\draw[->, black!70] (0,0) -- ({fmt(W + 0.3)},0) node[below left, font=\\scriptsize] {{$Ka/2\\pi$}};")
    out.append(f"\\draw[->, black!70] ({fmt(X(0))},0) -- ({fmt(X(0))},{fmt(H + 0.45)}) node[above, font=\\scriptsize] {{$I/I_{{\\max}}$}};")
    for t in (0, 1, 2):
        out.append(f"\\draw[black!60] ({fmt(X(t))},0) -- ({fmt(X(t))},-0.08) node[below, font=\\scriptsize] {{${t}$}};")
    out.append(f"\\draw[black!60] ({fmt(X(0))},{fmt(H)}) -- ({fmt(X(0) - 0.08)},{fmt(H)}) node[left, font=\\scriptsize] {{1}};")
    for N, col, w in ((4, "black!45", "0.8pt"), (16, "accent", "1.1pt")):
        pts = []
        for i in range(1601):
            t = x0 + i * (x1 - x0) / 1600
            pts.append((X(t), H * S2(2 * math.pi * t, N)))
        out.append(f"\\draw[{col}, line width={w}] " + " -- ".join(pt(p) for p in pts) + ";")
    out.append(f"\\node[font=\\scriptsize, text=black!55, anchor=west] at ({fmt(X(0.28))},{fmt(1.25)}) {{$N=4$}};")
    out.append(f"\\node[font=\\scriptsize, text=accent, anchor=west] at ({fmt(X(1.06))},{fmt(H - 0.1)}) {{$N=16$}};")
    out.append(f"\\draw[black!65, |<->|] ({fmt(X(2 - 1 / 16))},{fmt(H + 0.25)}) -- ({fmt(X(2 + 1 / 16))},{fmt(H + 0.25)}) node[right, font=\\scriptsize] {{$2/N$}};")
    out.append("\\end{tikzpicture}")
    write("somma_reticolare", out)


def fig_bcc_estinzione():
    """BCC visto di lato: piani (100) e (200)."""
    sp = 1.25   # lato del cubo
    out = ["\\begin{tikzpicture}[font=\\small]"]
    for panel, (x0, title) in enumerate(((0.0, "(a) piani $(100)$"), (5.6, "(b) piani $(200)$"))):
        # piani orizzontali (perpendicolari all'asse x, disegnato verso l'alto)
        ys = [0, 1, 2] if panel == 0 else [0, 0.5, 1, 1.5, 2]
        for yy in ys:
            out.append(f"\\draw[{'vB' if yy == int(yy) else 'vA'}!70, thick] ({fmt(x0 - 0.35)},{fmt(yy * sp)}) -- ({fmt(x0 + 2 * sp + 0.35)},{fmt(yy * sp)});")
        for i in range(3):
            for j in range(3):
                out.append(f"\\shade[ball color=atomB] ({fmt(x0 + i * sp)},{fmt(j * sp)}) circle (0.12);")
        for i in range(2):
            for j in range(2):
                out.append(f"\\shade[ball color=atomA] ({fmt(x0 + (i + 0.5) * sp)},{fmt((j + 0.5) * sp)}) circle (0.12);")
        out.append(f"\\node[anchor=north] at ({fmt(x0 + sp)},-0.45) {{{title}}};")
    # annotazioni
    out.append(f"\\draw[black!70, |<->|] ({fmt(2 * sp + 0.6)},0) -- ({fmt(2 * sp + 0.6)},{fmt(sp)}) node[midway, right, font=\\scriptsize, align=left] {{$d_{{100}}$: sfasamento $\\lambda$\\\\(ovvero $2\\pi$)}};")
    out.append(f"\\node[font=\\scriptsize, text=vA!85!black, anchor=west, align=left] at ({fmt(2 * sp + 0.6)},{fmt(1.5 * sp + 0.05)}) {{atomi centrali:\\\\sfasati di $\\lambda/2$}};")
    x0 = 5.6
    out.append(f"\\draw[black!70, |<->|] ({fmt(x0 + 2 * sp + 0.6)},0) -- ({fmt(x0 + 2 * sp + 0.6)},{fmt(0.5 * sp)}) node[midway, right, font=\\scriptsize] {{$d_{{200}}=d_{{100}}/2$}};")
    out.append(f"\\node[font=\\scriptsize, anchor=west, align=left] at ({fmt(x0 + 2 * sp + 0.6)},{fmt(1.5 * sp)}) {{tutti gli atomi\\\\stanno sui piani:\\\\diffondono in fase}};")
    out.append(f"\\draw[->, black!55] (-0.75,0) -- (-0.75,0.8) node[above, font=\\scriptsize] {{$x$}};")
    out.append("\\end{tikzpicture}")
    write("bcc_estinzione", out)


def fig_diamante_2fcc():
    """Diamante come due FCC compenetrati, spostati di (1/4,1/4,1/4)a."""
    V, F = box((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    fcc = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)] + \
          [(.5, .5, 0), (.5, .5, 1), (.5, 0, .5), (.5, 1, .5), (0, .5, .5), (1, .5, .5)]
    sh = (0.25, 0.25, 0.25)
    out = ["\\begin{tikzpicture}"]
    # (a) due FCC con le loro celle
    v = View(phi=28, theta=20, scale=2.5, origin=(0, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    V2 = [add(p, sh) for p in V]
    edges2, _ = poly_edges(v, V2, F)
    out += draw_edges(v, edges2, "draw=atomD!70!black, line width=0.6pt", "draw=atomD!60!black, line width=0.5pt, densely dashed")
    atoms = [(p, "atomA", 0.075) for p in fcc] + [(add(p, sh), "atomD", 0.075) for p in fcc]
    out += draw_atoms(v, atoms)
    p0, p1 = v.P((0, 0, 0)), v.P(sh)
    out.append(f"\\draw[-{{Stealth[length=1.8mm]}}, black, line width=1.1pt] {pt(p0)} -- {pt(p1)};")
    ylab = min(v.P(p)[1] for p in V) - 0.35
    out.append(f"\\node[font=\\small, anchor=north, align=center] at ({fmt(v.P((0.6, 0.6, 0))[0])},{fmt(ylab)}) {{(a) due FCC compenetrati\\\\{{\\scriptsize spostati di $\\frac a4(1,1,1)$}}}};")
    # (b) cella convenzionale del diamante
    v = View(phi=28, theta=20, scale=2.5, origin=(5.6, 0))
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    inner = [(.25, .25, .25), (.75, .75, .25), (.75, .25, .75), (.25, .75, .75)]
    for p in inner:
        for q in fcc:
            if abs(norm(sub(p, q)) - S3 / 4) < 1e-6:
                out.append(f"\\draw[black!55, line width=1.2pt] {pt(v.P(p))} -- {pt(v.P(q))};")
    atoms = [(p, "atomA", 0.075) for p in fcc] + [(p, "atomD", 0.08) for p in inner]
    out += draw_atoms(v, atoms)
    out.append(f"\\node[font=\\small, anchor=north, align=center] at ({fmt(v.P((0.5, 0.5, 0))[0])},{fmt(ylab)}) {{(b) cella convenzionale\\\\{{\\scriptsize 18 atomi disegnati, 8 appartengono alla cella}}}};")
    out.append("\\end{tikzpicture}")
    write("diamante_2fcc", out)


def fig_fattore_forma_al():
    """Fattore di forma atomico dell'alluminio (coefficienti di Cromer-Mann, atomo isolato)
    e posizioni delle riflessioni FCC permesse (a = 4,0495 A)."""
    ca = [6.4202, 1.9002, 1.5936, 1.9646]
    cb = [3.0387, 0.7426, 31.5472, 85.0886]
    cc = 1.1151

    def f(s):
        return sum(x * math.exp(-y * s * s) for x, y in zip(ca, cb)) + cc
    W, H = 9.0, 4.2
    smax, fmax = 0.8, 14.0
    X = lambda s: s / smax * W
    Y = lambda v: v / fmax * H
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append(f"\\draw[->, black!70] (0,0) -- ({fmt(W + 0.3)},0);")
    out.append(f"\\node[font=\\scriptsize, anchor=north east] at ({fmt(W + 0.3)},-0.38) {{$\\sin\\theta/\\lambda$ (\\AA$^{{-1}}$)}};")
    out.append(f"\\draw[->, black!70] (0,0) -- (0,{fmt(H + 0.35)}) node[above, font=\\scriptsize] {{$f$}};")
    for t in (0.2, 0.4, 0.6, 0.8):
        out.append(f"\\draw[black!60] ({fmt(X(t))},0) -- ({fmt(X(t))},-0.08) node[below, font=\\scriptsize] {{{str(t).replace('.', '{,}')}}};")
    for t in (2, 4, 6, 8, 10, 12):
        out.append(f"\\draw[black!60] (0,{fmt(Y(t))}) -- (-0.08,{fmt(Y(t))}) node[left, font=\\scriptsize] {{{t}}};")
    out.append(f"\\draw[black!35, densely dashed] (0,{fmt(Y(13))}) -- ({fmt(W)},{fmt(Y(13))}) node[right, font=\\scriptsize, text=black!55] {{$Z=13$}};")
    pts = [(X(i * smax / 300), Y(f(i * smax / 300))) for i in range(301)]
    out.append("\\draw[accent, line width=1.1pt] " + " -- ".join(pt(p) for p in pts) + ";")
    a = 4.0495
    refl = [("111", 3), ("200", 4), ("220", 8), ("311", 11), ("222", 12), ("400", 16), ("331", 19), ("420", 20), ("422", 24), ("511", 27)]
    for lab, N in refl:
        s = math.sqrt(N) / (2 * a)
        x, y = X(s), Y(f(s))
        out.append(f"\\fill[boxwarn] ({fmt(x)},{fmt(y)}) circle (0.06);")
        pos = "above right" if lab not in ("222", "420") else "below left"
        out.append(f"\\node[font=\\tiny, {pos}=-1pt] at ({fmt(x)},{fmt(y)}) {{{lab}}};")
    out.append(f"\\node[font=\\scriptsize, text=accent, anchor=west, align=left] at ({fmt(X(0.5))},{fmt(Y(9.6))}) {{atomo isolato\\\\(valori tabulati)}};")
    out.append("\\end{tikzpicture}")
    write("fattore_forma_al", out)


if __name__ == "__main__":
    fig_bragg_punti()
    fig_laue_geometria()
    fig_laue_intuitiva()
    fig_bragg_laue()
    fig_reciproco_rett()
    G, d = fig_piani_G()
    fig_somma_reticolare()
    fig_bcc_estinzione()
    fig_diamante_2fcc()
    fig_fattore_forma_al()
    print("figure lezione 2a (parti 2-4) ok; G12 =", G, " d12 =", d)


# ===================================================================
# NUOVE FIGURE (lezione 1d e lezione 2a, quinta parte)
# ===================================================================
def poly_area(poly):
    s = 0.0
    for i in range(len(poly)):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % len(poly)]
        s += x1 * y2 - x2 * y1
    return s / 2


def poly_centroid(poly):
    A = poly_area(poly)
    cx = cy = 0.0
    for i in range(len(poly)):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % len(poly)]
        cr = x1 * y2 - x2 * y1
        cx += (x1 + x2) * cr
        cy += (y1 + y2) * cr
    return (cx / (6 * A), cy / (6 * A))


def bz_cells(L=1.6, gmax2=8, gidx2=20):
    """Celle dell'arrangiamento delle rette di Bragg (reticolo quadrato, passo 1),
    ciascuna con il numero della zona di Brillouin a cui appartiene."""
    cells = [[(-L, -L), (L, -L), (L, L), (-L, L)]]
    Gs = [(i, j) for i in range(-3, 4) for j in range(-3, 4) if 0 < i * i + j * j <= gmax2]
    for G in Gs:
        d = dot(G, G) / 2
        new = []
        for c in cells:
            p1 = clip_poly(c, G, d)
            p2 = clip_poly(c, mul(-1, G), -d)
            for p in (p1, p2):
                if len(p) >= 3 and abs(poly_area(p)) > 1e-9:
                    new.append(p)
        cells = new
    Gi = [(i, j) for i in range(-5, 6) for j in range(-5, 6) if 0 < i * i + j * j <= gidx2]
    res = []
    for c in cells:
        ce = poly_centroid(c)
        n = 1 + sum(1 for G in Gi if norm(sub(ce, G)) < norm(ce) - 1e-9)
        res.append((c, n, ce))
    return res, Gs


def fig_brillouin():
    s = 1.25
    zcol = {1: "accent!45", 2: "boxkey!45", 3: "boxwarn!45", 4: "boxdeep!40"}
    out = ["\\begin{tikzpicture}[font=\\small]"]
    # (a) piani di Bragg e vettori k
    out.append(f"\\begin{{scope}}[x={s}cm, y={s}cm]")
    out.append("\\clip (-1.55,-1.45) rectangle (1.75,1.6);")
    for i in range(-2, 3):
        for j in range(-2, 3):
            out.append(f"\\fill[black!80] ({i},{j}) circle (0.045);")
    out.append("\\draw[boxwarn, thick] (0.5,-1.6) -- (0.5,1.7);")
    out.append("\\draw[cellS, thick] (-0.6,1.6) -- (1.6,-0.6);")
    out.append("\\draw[vec, vC] (0,0) -- (1,0);")
    out.append("\\draw[vec, cellS] (0,0) -- (1,1);")
    out.append("\\draw[vec, vA] (0,0) -- (0.5,0.8);")
    out.append("\\draw[vec, vB, densely dashed] (0,0) -- (-0.5,0.8);")
    out.append("\\draw[black!50, densely dotted] (0.5,0.8) -- (-0.5,0.8);")
    out.append("\\draw[vec, vA] (0,0) -- (0.05,0.95);")
    out.append("\\end{scope}")
    out.append(f"\\node[font=\\scriptsize, text=vC!85!black, below] at ({0.75 * s},{-0.02 * s}) {{$\\mathbf G_C$}};")
    out.append(f"\\node[font=\\scriptsize, text=cellS, right] at ({1.0 * s},{0.95 * s}) {{$\\mathbf G_D$}};")
    out.append(f"\\node[font=\\scriptsize, text=vA, right] at ({0.5 * s},{0.62 * s}) {{$\\mathbf k_1$}};")
    out.append(f"\\node[font=\\scriptsize, text=vA, right] at ({0.0 * s},{1.2 * s}) {{$\\mathbf k_2$}};")
    out.append(f"\\node[font=\\scriptsize, text=vB, left] at ({-0.42 * s},{0.6 * s}) {{$\\mathbf k_1-\\mathbf G_C$}};")
    out.append(f"\\node[font=\\scriptsize, text=boxwarn!90!black, anchor=north west] at ({0.52 * s},{-1.1 * s}) {{piano 1}};")
    out.append(f"\\node[font=\\scriptsize, text=cellS, anchor=south west] at ({1.15 * s},{-0.45 * s}) {{piano 2}};")
    out.append(f"\\node[font=\\scriptsize, below left=-1pt] at (0,0) {{$O$}};")
    out.append(f"\\node at ({0.1 * s},{-1.85 * s}) {{(a) piani di Bragg}};")
    # (b) prime quattro zone
    X0 = 5.0
    cells, Gs = bz_cells()
    out.append(f"\\begin{{scope}}[shift={{({X0},0)}}, x={s * 0.95}cm, y={s * 0.95}cm]")
    for c, n, ce in cells:
        if n in zcol:
            out.append(f"\\fill[{zcol[n]}] " + " -- ".join(pt(p) for p in c) + " -- cycle;")
    out.append("\\begin{scope}\\clip (-1.6,-1.6) rectangle (1.6,1.6);")
    for G in Gs:
        d = dot(G, G) / 2
        g = mul(1 / norm(G), G)
        t = (-g[1], g[0])
        P = add(mul(d / norm(G), g), mul(-3, t))
        Q = add(mul(d / norm(G), g), mul(3, t))
        out.append(f"\\draw[black!45, line width=0.35pt] {pt(P)} -- {pt(Q)};")
    for i in range(-1, 2):
        for j in range(-1, 2):
            out.append(f"\\fill[black] ({i},{j}) circle (0.045);")
    out.append("\\end{scope}")
    best = {}
    for c, n, ce in cells:
        A = abs(poly_area(c))
        if n in zcol and (n not in best or A > best[n][0]):
            best[n] = (A, ce)
    for n, (A, ce) in best.items():
        cc = (0.0, 0.18) if n == 1 else ce
        out.append(f"\\node[font=\\scriptsize\\bfseries] at {pt(cc)} {{{n}}};")
    out.append("\\end{scope}")
    out.append(f"\\node at ({X0},{-1.85 * s}) {{(b) zone di Brillouin 1--4}};")
    # (c) ripiegamento nella prima zona
    X1 = 9.3
    for k, (zn, yo) in enumerate(((2, 0.75), (3, -0.95))):
        out.append(f"\\begin{{scope}}[shift={{({X1},{yo * s})}}, x={s * 1.3}cm, y={s * 1.3}cm]")
        for c, n, ce in cells:
            if n == zn:
                G = (round(ce[0]), round(ce[1]))
                cs = [sub(p, G) for p in c]
                out.append(f"\\filldraw[fill={zcol[zn]}, draw=black!55, line width=0.4pt] " + " -- ".join(pt(p) for p in cs) + " -- cycle;")
        out.append("\\draw[black!80, thick] (-0.5,-0.5) rectangle (0.5,0.5);")
        out.append(f"\\node[font=\\scriptsize, anchor=west, align=left] at (0.6,0) {{zona {zn}\\\\ripiegata}};")
        out.append("\\end{scope}")
    out.append(f"\\node at ({X1 + 0.5},{-1.85 * s}) {{(c) stessa area della 1ª}};")
    out.append("\\end{tikzpicture}")
    write("brillouin", out)
    areas = {}
    for c, n, ce in cells:
        areas[n] = areas.get(n, 0) + abs(poly_area(c))
    return {n: round(areas[n], 4) for n in sorted(areas) if n <= 4}


def fig_onde_reticolari():
    a, b = 1.0, 0.72
    W, H = 3.0, 2.2
    panels = [((1, 0), "$\\mathbf G_{10}$", "$\\lambda=a$"), ((2, 0), "$\\mathbf G_{20}$", "$\\lambda=a/2$"),
              ((0, 1), "$\\mathbf G_{01}$", "$\\lambda=b$"), ((1, 1), "$\\mathbf G_{11}$", "$\\lambda=2\\pi/|\\mathbf G_{11}|$")]
    out = ["\\begin{tikzpicture}[font=\\small]"]
    for k, ((h, kk), lab, lam) in enumerate(panels):
        x0 = k * 3.85
        G = (h / a, kk / b)              # in unita' di 2 pi
        Gn = norm(G)
        g = mul(1 / Gn, G)
        t = (-g[1], g[0])
        out.append(f"\\begin{{scope}}[shift={{({x0},0)}}]")
        out.append(f"\\clip (-0.15,-0.15) rectangle ({W + 0.15},{H + 0.15});")
        for m in range(-8, 12):
            for frac, st in ((0.0, "vA!80, line width=0.9pt"), (0.5, "vB!60, densely dashed, line width=0.5pt")):
                p0 = mul((m + frac) / Gn, g)
                out.append(f"\\draw[{st}] {pt(add(p0, mul(-6, t)))} -- {pt(add(p0, mul(6, t)))};")
        for i in range(0, 4):
            for j in range(0, 4):
                x, y = i * a, j * b
                if x <= W + 0.01 and y <= H + 0.01:
                    out.append(f"\\shade[ball color=atomB] ({fmt(x)},{fmt(y)}) circle (0.075);")
        out.append("\\end{scope}")
        c0 = (x0 + 0.5 * a, 0.5 * b) if (h, kk) != (1, 1) else (x0 + 0.5, 1.45)
        out.append(f"\\draw[vec, vC, line width=1.2pt] {pt(c0)} -- {pt(add(c0, mul(0.62, g)))};")
        out.append(f"\\node[font=\\scriptsize, text=vC!85!black, fill=white, fill opacity=0.85, text opacity=1, inner sep=1pt, anchor=south west] at {pt(add(c0, mul(0.62, g)))} {{{lab}}};")
        out.append(f"\\node[font=\\scriptsize, anchor=north] at ({fmt(x0 + W / 2)},-0.25) {{{lab}: {lam}}};")
    out.append("\\end{tikzpicture}")
    write("onde_reticolari", out)


def fig_wurtzite():
    a, c = 1.0, math.sqrt(8 / 3)
    u = 3 / 8
    A1 = (a, 0.0, 0.0)
    A2 = (-a / 2, a * S3 / 2, 0.0)
    A3 = (0.0, 0.0, c)

    def C(f):
        return add(mul(f[0], A1), mul(f[1], A2), mul(f[2], A3))
    v = View(phi=24, theta=16, scale=2.1, origin=(0, 0))
    V, F = box((0, 0, 0), A1, A2, A3)
    out = ["\\begin{tikzpicture}"]
    edges, _ = poly_edges(v, V, F)
    out += draw_edges(v, edges, "edgelight", "edgelighthid")
    ga = [C((i, j, k)) for i in (0, 1) for j in (0, 1) for k in (0, 1)] + [C((2 / 3, 1 / 3, 1 / 2))]
    ni = [C((i, j, u)) for i in (0, 1) for j in (0, 1)] + [C((2 / 3, 1 / 3, 1 / 2 + u))]
    for p in ga:
        for q in ni:
            if abs(norm(sub(p, q)) - math.sqrt(3 / 8) * a) < 1e-6:
                out.append(f"\\draw[black!50, line width=1.3pt] {pt(v.P(p))} -- {pt(v.P(q))};")
    atoms = [(p, "atomB", 0.11) for p in ga] + [(p, "atomD", 0.08) for p in ni]
    out += draw_atoms(v, atoms)
    xs = [v.P(p)[0] for p in V]
    ys = [v.P(p)[1] for p in V]
    xr = max(xs) + 0.35
    out.append(f"\\shade[ball color=atomB] ({fmt(xr + 0.1)},{fmt(max(ys) - 0.1)}) circle (0.11);")
    out.append(f"\\node[font=\\scriptsize, anchor=west] at ({fmt(xr + 0.3)},{fmt(max(ys) - 0.1)}) {{Ga (o Zn)}};")
    out.append(f"\\shade[ball color=atomD] ({fmt(xr + 0.1)},{fmt(max(ys) - 0.5)}) circle (0.08);")
    out.append(f"\\node[font=\\scriptsize, anchor=west] at ({fmt(xr + 0.3)},{fmt(max(ys) - 0.5)}) {{N (o S)}};")
    out.append(f"\\node[font=\\scriptsize, anchor=west, align=left] at ({fmt(xr)},{fmt(max(ys) - 1.4)}) {{Ga: $000$, $\\frac23\\frac13\\frac12$\\\\N: $00\\frac38$, $\\frac23\\frac13\\frac78$\\\\$c=\\sqrt{{8/3}}\\,a\\simeq1{{,}}633\\,a$}};")
    p0 = v.P(C((0, 0, 0)))
    for vec, lab in ((A1, "\\mathbf a_1"), (A2, "\\mathbf a_2"), (A3, "\\mathbf c")):
        out.append(f"\\node[font=\\scriptsize, fill=white, fill opacity=0.8, text opacity=1, inner sep=1pt] at {pt(v.P(mul(0.55, vec)))} {{${lab}$}};")
    out.append("\\end{tikzpicture}")
    write("wurtzite", out)


def fig_laue_coni():
    """Equazione di Laue per una fila di atomi: cono di direzioni diffratte."""
    d = 0.95
    phi = math.radians(35)
    psi = math.radians(58)
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append("\\draw[black!35] (-0.6,0) -- (6.4,0);")
    out.append("\\draw[->, black!60] (6.0,0) -- (6.6,0) node[right, font=\\scriptsize] {$\\va$};")
    for i in range(6):
        out.append(f"\\shade[ball color=atomB] ({fmt(i * d)},0) circle (0.09);")
    A = (2 * d, 0.0)
    L = 1.9
    pin = (A[0] - L * math.cos(phi), -L * math.sin(phi))
    out.append(f"\\draw[vec, vA] {pt(pin)} -- {pt((A[0] - 0.1 * math.cos(phi), -0.1 * math.sin(phi)))};")
    out.append(f"\\node[font=\\scriptsize, text=vA, below right=-1pt] at {pt(mul(0.5, add(pin, A)))} {{$\\mathbf k_0$}};")
    out.append(f"\\draw[black!70] ({fmt(A[0] - 0.55)},0) arc (180:{fmt(180 + math.degrees(phi))}:0.55);")
    out.append(f"\\node[font=\\scriptsize] at ({fmt(A[0] - 0.8)},-0.2) {{$\\varphi$}};")
    # cono attorno all'asse della fila
    Lc = 2.3
    xc = A[0] + Lc * math.cos(psi)
    rc = Lc * math.sin(psi)
    out.append(f"\\fill[vB!10] {pt(A)} -- ({fmt(xc)},{fmt(rc)}) arc (90:-90:{fmt(0.32 * rc)} and {fmt(rc)}) -- cycle;")
    out.append(f"\\draw[vB!70, densely dashed] ({fmt(xc)},{fmt(-rc)}) arc (-90:-270:{fmt(0.32 * rc)} and {fmt(rc)});")
    out.append(f"\\draw[vB!80] ({fmt(xc)},{fmt(rc)}) arc (90:-90:{fmt(0.32 * rc)} and {fmt(rc)});")
    out.append(f"\\draw[vec, vB] {pt(A)} -- ({fmt(xc)},{fmt(rc)}) node[above, font=\\scriptsize] {{$\\mathbf k$}};")
    out.append(f"\\draw[vB!80] {pt(A)} -- ({fmt(xc)},{fmt(-rc)});")
    out.append(f"\\draw[vB!60, densely dotted] {pt(A)} -- ({fmt(xc + 0.25 * rc)},{fmt(0.45 * rc)});")
    out.append(f"\\draw[black!70] ({fmt(A[0] + 0.6)},0) arc (0:{fmt(math.degrees(psi))}:0.6);")
    out.append(f"\\node[font=\\scriptsize] at ({fmt(A[0] + 0.62)},0.42) {{$\\psi$}};")
    out.append(f"\\node[font=\\scriptsize, text=vB!85!black, align=left, anchor=west] at ({fmt(xc + 0.45 * rc + 0.2)},{fmt(-0.45)}) {{cono delle direzioni\\\\con $a(\\cos\\psi-\\cos\\varphi)=h\\lambda$}};")
    out.append("\\end{tikzpicture}")
    write("laue_coni", out)


def fig_polveri_ewald():
    """Polveri nello spazio reciproco: sfera di Ewald e sfera di raggio |G| attorno a O."""
    k = 2.3
    G = 1.55
    C = (-k, 0.0)
    out = ["\\begin{tikzpicture}[font=\\small]"]
    out.append(f"\\draw[accent!70, thick] {pt(C)} circle ({fmt(k)});")
    out.append(f"\\draw[boxkey, thick, densely dashed] (0,0) circle ({fmt(G)});")
    # intersezioni: |P|=G, |P-C|=k  ->  x = -G^2/(2k)
    x = -G * G / (2 * k)
    y = math.sqrt(G * G - x * x)
    for sgn in (1, -1):
        P = (x, sgn * y)
        out.append(f"\\draw[vec, vB] {pt(C)} -- {pt(P)};")
        far = add(C, mul(1.45, sub(P, C)))
        out.append(f"\\draw[vB!50, densely dotted] {pt(P)} -- {pt(far)};")
        out.append(f"\\draw[vec, vC] (0,0) -- {pt(P)};")
        out.append(f"\\fill[boxwarn] {pt(P)} circle (0.06);")
    out.append(f"\\draw[vec, vA] {pt(C)} -- (-0.08,0) node[pos=0.55, below, font=\\scriptsize] {{$\\mathbf k$}};")
    out.append(f"\\draw[->, black!50] ({fmt(-2 * k - 0.8)},0) -- ({fmt(-2 * k + 0.1)},0) node[pos=0.3, above, font=\\scriptsize] {{fascio}};")
    out.append(f"\\fill[accent] {pt(C)} circle (0.06);")
    out.append("\\fill[black] (0,0) circle (0.06) node[right=1pt, font=\\scriptsize] {$O$};")
    ang = math.degrees(math.atan2(y, x - C[0]))
    out.append(f"\\draw[black!70] ({fmt(C[0] + 0.9)},0) arc (0:{fmt(ang)}:0.9);")
    out.append(f"\\node[font=\\scriptsize] at ({fmt(C[0] + 1.15)},0.28) {{$2\\theta$}};")
    out.append(f"\\node[font=\\scriptsize, text=vB, above left=-1pt] at {pt(mul(0.5, add(C, (x, y))))} {{$\\mathbf k'$}};")
    out.append(f"\\node[font=\\scriptsize, text=vC!85!black, right=1pt] at {pt(mul(0.55, (x, y)))} {{$\\mathbf G$}};")
    out.append(f"\\node[font=\\scriptsize, text=accent, anchor=south] at ({fmt(C[0])},{fmt(k + 0.05)}) {{sfera di Ewald, raggio $k=2\\pi/\\lambda$}};")
    out.append(f"\\node[font=\\scriptsize, text=boxkey!80!black, anchor=west] at ({fmt(G * 0.72)},{fmt(-G * 0.95)}) {{sfera di raggio $|\\mathbf G|=2\\pi/d_{{hkl}}$}};")
    out.append(f"\\node[font=\\scriptsize, text=boxwarn!90!black, anchor=west, align=left] at ({fmt(0.25)},{fmt(y + 0.45)}) {{intersezione:\\\\un cerchio $\\Rightarrow$ cono $2\\theta$}};")
    out.append("\\end{tikzpicture}")
    write("polveri_ewald", out)


if __name__ == "__main__":
    ar = fig_brillouin()
    fig_onde_reticolari()
    fig_wurtzite()
    fig_laue_coni()
    fig_polveri_ewald()
    print("figure lezioni 1d e 2a-5 ok; aree zone:", ar)
