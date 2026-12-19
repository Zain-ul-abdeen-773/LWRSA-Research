"""Figures for the 8-page paper (paper/). Reads only archived files:
results/kaggle_run2/sens/*.npy, analysis/stats2.json, and the run-3 per-benchmark counts
(GSM8K 180/300, MATH-500 50/100). Usage: python3 analysis/figs_v8.py
Writes paper/sensitivity.pdf (Fig. 1) and paper/tradeoff.pdf (Fig. 2), plus accuracy.pdf
(an interval figure not used in the final paper) and PNG previews."""
import json
import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D

plt.rcParams.update({"font.family": "STIXGeneral", "mathtext.fontset": "stix", "font.size": 9,
                     "axes.labelsize": 9, "xtick.labelsize": 8.5, "ytick.labelsize": 8.5, "legend.fontsize": 8,
                     "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": "#555555",
                     "xtick.color": "#333333", "ytick.color": "#333333", "axes.linewidth": 0.7, "pdf.fonttype": 42})
NAVY, ORANGE, GREY, INK, BLUE = "#174F86", "#C2571A", "#8C8C8C", "#191919", "#3A8FD9"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"
OUT = ROOT + "paper/"
SENS = ROOT + "results/kaggle_run2/sens/"

# ---------------------------------------------------------------- Fig. 1: seed-42 block profiles
i3 = np.load(SENS + "iso_gptq_b3_s42.npy")          # (28 blocks, 24 traces): 12 GSM8K, then 12 MATH
i4 = np.load(SENS + "iso_gptq_b4_s42.npy")
wk = np.load(SENS + "iso_gptq_b3_wiki_s42.npy")
r24 = i3.mean(1)                                    # isolated 3-bit damage, all 24 traces (RQ1 text)
gain6 = (i3 - i4)[:, :6].mean(1)                    # six-trace gain d(3)-d(4) that LWRSA ranked
wiki = wk.mean(1)
top24 = np.sort(np.argsort(-r24)[:4])
prom = np.sort(np.argsort(-gain6)[:4])
assert list(prom) == [14, 15, 19, 27] and list(top24) == [15, 16, 19, 27]
x = np.arange(28)
fig, ax = plt.subplots(figsize=(2.87, 1.38))
ax.plot(x, wiki / wiki.max(), "-", color=BLUE, lw=1.3, marker="^", ms=2.8, label=r"WikiText-2 $d_\ell(3)$")
ax.plot(x, r24 / r24.max(), "-", color=ORANGE, lw=1.5, marker="o", ms=2.8, label=r"Reasoning $d_\ell(3)$")
ax.plot(x, gain6 / gain6.max(), "--", color=INK, lw=1.1, label=r"Six-trace gain")
ax.plot(prom, (gain6 / gain6.max())[prom], "o", ms=7.5, mfc="none", mec=INK, mew=1.0, label="Promoted")
ax.set_xlabel("Decoder block", labelpad=1); ax.set_ylabel("Value / maximum")
ax.set_xlim(-0.8, 27.8); ax.set_ylim(0, 1.08)
ax.set_yticks([0, 0.5, 1.0]); ax.set_xticks([0, 5, 10, 14, 19, 27])
ax.grid(axis="y", color="#e6e6e6", lw=0.6); ax.set_axisbelow(True)
ax.legend(loc="lower center", bbox_to_anchor=(0.46, 1.0), ncol=2, frameon=False, handlelength=1.6,
          columnspacing=0.8, handletextpad=0.4, labelspacing=0.25)
fig.tight_layout(pad=0.2)
fig.savefig(OUT + "sensitivity.pdf", bbox_inches="tight", pad_inches=0.02)
fig.savefig(OUT + "sensitivity.png", dpi=200, bbox_inches="tight", pad_inches=0.02)
plt.close(fig)

# ---------------------------------------------------------------- run-3 count-based bounds
def dist_sum(N, a, b, h):
    pu, pd = (a - h) / N, (b - h) / N
    base = np.array([pd, 1 - pu - pd, pu]); res = np.array([1.0]); cur = base; n = N
    while n:
        if n & 1: res = np.convolve(res, cur)
        cur = np.convolve(cur, cur); n >>= 1
    return res

def macro_bounds(aG, bG, aM, bM, NG=300, NM=100):
    lo, hi = 1e9, -1e9
    for hG in range(max(0, aG + bG - NG), min(aG, bG) + 1):
        pG = dist_sum(NG, aG, bG, hG)
        for hM in range(max(0, aM + bM - NM), min(aM, bM) + 1):
            pM = dist_sum(NM, aM, bM, hM)
            spread = np.zeros(6 * NM + 1); spread[::3] = pM
            tot = np.convolve(pG, spread); vals = (np.arange(len(tot)) - NG - 3 * NM) / 6.0
            c = np.cumsum(tot)
            lo = min(lo, vals[np.searchsorted(c, 0.025)]); hi = max(hi, vals[np.searchsorted(c, 0.975)])
    return lo, hi

s2 = json.load(open(ROOT + "analysis/stats2.json"))
ROWS = s2["rows"]
def cnt(name):
    r = ROWS[name]; return round(r["gsm"] * 3), round(r["math"])
def cmp(a, b):
    for c in s2["comparisons"]:
        if c["A"] == a and c["B"] == b: return c["avg"]
    raise KeyError((a, b))
R3 = (180, 50)                                       # run-3 LWRSA correct counts (GSM8K, MATH-500)
def r3(name):
    bG, bM = cnt(name); est = (R3[0] - bG) / 6 + (R3[1] - bM) / 2
    lo, hi = macro_bounds(R3[0], bG, R3[1], bM); return [est, lo, hi]
L = "LWRSA-W3@B*"
per_seed_r3 = [r3("GPTQ-W3")[0], cmp(L + " (s17)", "GPTQ-W3 (s17)")[0], cmp(L + " (s73)", "GPTQ-W3 (s73)")[0]]
m = np.mean(per_seed_r3); se = np.std(per_seed_r3, ddof=1) / np.sqrt(3); t = 4.302653
rows = [("W3, seed 42", cmp(L, "GPTQ-W3"), r3("GPTQ-W3")),
        ("W3, seed 17", cmp(L + " (s17)", "GPTQ-W3 (s17)"), None),
        ("W3, seed 73", cmp(L + " (s73)", "GPTQ-W3 (s73)"), None),
        ("W3, mean", s2["pooled_lwrsa_vs_w3"]["seed_t_interval"], [m, m - t * se, m + t * se]),
        ("Random", cmp(L, "Random-W3@B*"), r3("Random-W3@B*")),
        ("First/last", cmp(L, "FirstLast-W3@B*"), r3("FirstLast-W3@B*")),
        ("Group-64", cmp(L, "GPTQ-W3-g64"), r3("GPTQ-W3-g64"))]
for r in rows: print(r[0], [round(v, 1) for v in r[1]], None if r[2] is None else [round(v, 1) for v in r[2]])

# ---------------------------------------------------------------- Fig. 2: LWRSA minus comparator
fig, ax = plt.subplots(figsize=(2.59, 1.7))
n = len(rows); yy = np.arange(n)[::-1].astype(float)
for (lab, a, b), y in zip(rows, yy):
    if b is None:
        ax.errorbar(a[0], y, xerr=[[a[0] - a[1]], [a[2] - a[0]]], fmt="s", color=INK, ms=4, lw=1.3, capsize=2)
        continue
    ax.errorbar(a[0], y + 0.16, xerr=[[a[0] - a[1]], [a[2] - a[0]]], fmt="o", color=NAVY, ms=4, lw=1.3, capsize=2,
                mec="white", mew=0.5)
    ax.errorbar(b[0], y - 0.16, xerr=[[b[0] - b[1]], [b[2] - b[0]]], fmt="D", color=ORANGE, ms=3.8, lw=1.3, capsize=2,
                mec="white", mew=0.5)
ax.axvline(0, color=INK, lw=0.9, ls="--")
ax.axhline(yy[3] - 0.5, color="#bcc8d4", lw=0.6)
ax.set_yticks(yy); ax.set_yticklabels([r[0] for r in rows])
ax.set_xlabel("LWRSA gain (macro points)", labelpad=1)
ax.set_xlim(-20, 27); ax.set_ylim(-0.6, n - 0.4)
ax.grid(axis="x", color="#ececec", lw=0.6); ax.set_axisbelow(True)
h = [Line2D([], [], color=NAVY, marker="o", lw=1.3, ms=4, label="Run 2"),
     Line2D([], [], color=ORANGE, marker="D", lw=1.3, ms=4, label="Run 3"),
     Line2D([], [], color=INK, marker="s", lw=1.3, ms=4, label="Other seeds")]
ax.legend(handles=h, loc="lower center", bbox_to_anchor=(0.4, 1.0), ncol=3, frameon=False, handlelength=1.4,
          columnspacing=0.9, handletextpad=0.35)
fig.tight_layout(pad=0.2)
fig.savefig(OUT + "accuracy.pdf", bbox_inches="tight", pad_inches=0.02)
fig.savefig(OUT + "accuracy.png", dpi=200, bbox_inches="tight", pad_inches=0.02)
plt.close(fig)

# ---------------------------------------------------------------- Fig. 3: storage-accuracy trade-off
groups = {
    "Uniform GPTQ": (NAVY, "o", ["GPTQ-W3", "GPTQ-W3 (s17)", "GPTQ-W3 (s73)", "GPTQ-W3-g64", "GPTQ-W4"]),
    "LWRSA and P1": (ORANGE, "D", ["LWRSA-W3@B*", "LWRSA-W3@B* (s17)", "LWRSA-W3@B* (s73)", "LWRSA-P1 (W4+8)"]),
    "Random, first/last": (GREY, "s", ["Random-W3@B*", "FirstLast-W3@B*"]),
    "AWQ or RTN": (INK, "^", ["AWQ-W3", "RTN-W3", "AWQ-W4", "RTN-W4", "LWRSA-AWQ-W3@B*"]),
}
# Markers that share a storage value are offset horizontally (DX, in GB) so none hides another;
# the caption says so. Values plotted are unchanged.
DX = {"GPTQ-W3 (s17)": -0.008, "GPTQ-W3 (s73)": 0.008,
      "GPTQ-W3-g64": -0.012, "Random-W3@B*": -0.012, "FirstLast-W3@B*": 0.024,
      "GPTQ-W4": -0.008, "AWQ-W4": 0.008, "RTN-W4": 0.008}
RUN3_DX = 0.012
fig, ax = plt.subplots(figsize=(3.4, 1.5))
for lab, (col, mk, names) in groups.items():
    xs = [ROWS[k]["gb"] + DX.get(k, 0.0) for k in names]; ys = [ROWS[k]["avg"] for k in names]
    if mk == "^":
        ax.scatter(xs, ys, s=30, marker=mk, facecolors="none", edgecolors=col, linewidths=1.0, label=lab, zorder=4)
    else:
        ax.scatter(xs, ys, s=28, marker=mk, color=col, edgecolors="white", linewidths=0.5, label=lab, zorder=3)
ax.scatter([ROWS[L]["gb"] + RUN3_DX], [55.0], s=32, marker="D", facecolors="none", edgecolors=ORANGE,
           linewidths=1.2, label="LWRSA, run 3", zorder=3)
fp = ROWS["FP16"]["avg"]
ax.axhline(fp, color=INK, lw=0.8, ls="--"); ax.text(1.436, fp + 1.6, "FP16, 3.554 GB", fontsize=9, color=INK)
g64 = ROWS["GPTQ-W3-g64"]
ax.text(g64["gb"] + DX["GPTQ-W3-g64"], g64["avg"] + 3.0, "group-64", fontsize=9, color=INK, ha="center")
ax.text(ROWS["LWRSA-P1 (W4+8)"]["gb"] - 0.024, ROWS["LWRSA-P1 (W4+8)"]["avg"] - 7.0, "P1", fontsize=9, color=INK)
ax.text(ROWS["LWRSA-W3@B*"]["gb"] + 0.009, ROWS["LWRSA-W3@B*"]["avg"] - 4.6, "LWRSA, run 2", fontsize=9, color=INK)
ax.text(ROWS["AWQ-W3"]["gb"] + 0.008, ROWS["AWQ-W3"]["avg"] - 1.6, "AWQ-W3", fontsize=9, color=INK)
ax.set_xlabel("Packed weights (GB)", labelpad=1, fontsize=9.5); ax.set_ylabel("Macro accuracy (%)", fontsize=9.5)
ax.set_xlim(1.43, 1.73); ax.set_ylim(8, 76); ax.set_xticks([1.45, 1.50, 1.55, 1.60, 1.65, 1.70])
ax.tick_params(labelsize=9)
ax.grid(color="#ececec", lw=0.6); ax.set_axisbelow(True)
ax.legend(loc="lower right", frameon=True, framealpha=0.95, edgecolor="none", handletextpad=0.2,
          labelspacing=0.15, borderpad=0.25, fontsize=8.6)
fig.tight_layout(pad=0.2)
fig.savefig(OUT + "tradeoff.pdf", bbox_inches="tight", pad_inches=0.02)
fig.savefig(OUT + "tradeoff.png", dpi=200, bbox_inches="tight", pad_inches=0.02)
plt.close(fig)
for k in ["FP16"] + [n for g in groups.values() for n in g[2]]:
    print(f"{k:<20} {ROWS[k]['gb']:.3f} {ROWS[k]['avg']:.1f}")
