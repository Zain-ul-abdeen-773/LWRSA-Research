"""Statistics and figures for the LWRSA report.
Run-2 files (results/kaggle_run2: per-question correctness, proxy JSONs, sensitivity arrays) supply every model,
except LWRSA-W3@B* seed 42, whose test result comes from the team's third run (RERUN below). The archive holds
that run's per-benchmark correct counts, so its comparisons here are unpaired (normal approximation from counts)
and it has no token-length fields. The paper's run-3 intervals use the exact overlap bounds (macro_bounds in
figs_v8.py).
Usage:  python analyze_run3.py <run_dir> <out_dir>
Writes <out_dir>/stats3.json and <out_dir>/figs/*.pdf|png."""
import json, math, os, sys
import numpy as np
from scipy.stats import binom, spearmanr, norm
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.patches import Patch

RUN, OUT = sys.argv[1], sys.argv[2]
FIG = os.path.join(OUT, "figs"); os.makedirs(FIG, exist_ok=True)
J = lambda p: json.load(open(os.path.join(RUN, p)))
Z = 1.959964
GEN, ALLOC = J("gen_summary.json"), J("alloc.json")
PX = {s: J(f"proxy_s{s}.json") for s in (42, 17, 73)}
SAFE = lambda s: "".join(c if (c.isalnum() or c in "_.-") else "_" for c in s)

# ------------------------------------------------------------------ per-question data
CONFIGS = [  # (label, gen key)
    ("FP16", "FP16|s42"), ("LWRSA-P1 (W4+8)", "LWRSA-P1(W4+8)|s42"), ("GPTQ-W4", "GPTQ-W4|s42"),
    ("AWQ-W4", "AWQ-W4|s42"), ("RTN-W4", "RTN-W4|s42"), ("GPTQ-W3-g64", "GPTQ-W3-g64|s42"),
    ("FirstLast-W3@B*", "FirstLast-W3@B*|s42"), ("Random-W3@B*", "Random-W3@B*|s42"),
    ("LWRSA-W3@B*", "LWRSA-W3@B*|s42"), ("LWRSA-W3@B* (s17)", "LWRSA-W3@B*|s17"), ("LWRSA-W3@B* (s73)", "LWRSA-W3@B*|s73"),
    ("LWRSA-AWQ-W3@B*", "LWRSA-AWQ-W3@B*|s42"), ("GPTQ-W3", "GPTQ-W3|s42"), ("GPTQ-W3 (s17)", "GPTQ-W3|s17"),
    ("GPTQ-W3 (s73)", "GPTQ-W3|s73"), ("RTN-W3", "RTN-W3|s42"), ("AWQ-W3", "AWQ-W3|s42")]
KEYS = None
D = {}
for lab, gk in CONFIGS:
    name, seed = gk.split("|s")
    rec = J(f"gen/correct_{SAFE(name)}_s{seed}.json")
    if KEYS is None:
        KEYS = sorted(rec)
    assert sorted(rec) == KEYS
    arr = lambda f: np.array([rec[k][f] for k in KEYS], dtype=float)
    g = GEN[gk]
    D[lab] = dict(seed=int(seed), gb=g["gb"], bpw=g["bpw"], ppl=g["ppl"], devkl=g["dev_kl"], agree=100 * g["dev_agree"],
                  ds=np.array([rec[k]["ds"] for k in KEYS]), correct=arr("correct"), tokens=arr("n_tokens"),
                  trunc=arr("truncated"), noans=arr("no_answer"), waits=arr("waits"), closed=arr("closed_think"),
                  level=[rec[k]["level"] for k in KEYS])
IS_G = D["FP16"]["ds"] == "gsm8k"; IS_M = ~IS_G
NG, NM = int(IS_G.sum()), int(IS_M.sum())

def wilson(k, n):
    p = k / n; d = 1 + Z * Z / n; c = (p + Z * Z / (2 * n)) / d
    h = Z * math.sqrt(p * (1 - p) / n + Z * Z / (4 * n * n)) / d
    return 100 * (c - h), 100 * (c + h)

ROWS = {}
for lab, r in D.items():
    c = r["correct"]
    row = dict(seed=r["seed"], gb=round(r["gb"], 3), bpw=round(r["bpw"], 3), ppl=round(r["ppl"], 3), devkl=round(r["devkl"], 4),
               gsm=100 * c[IS_G].mean(), math=100 * c[IS_M].mean(), ci_gsm=wilson(c[IS_G].sum(), NG),
               ci_math=wilson(c[IS_M].sum(), NM), tokens=r["tokens"].mean(),
               noans=100 * r["noans"].mean(), noans_gsm=100 * r["noans"][IS_G].mean(), noans_math=100 * r["noans"][IS_M].mean(),
               trunc=100 * r["trunc"].mean(), waits=r["waits"].mean(),
               acc_answered=100 * c[r["noans"] == 0].mean(), n_answered=int((r["noans"] == 0).sum()))
    row["avg"] = (row["gsm"] + row["math"]) / 2
    ROWS[lab] = row

# ------------------------------------------------------------------ third-run result for LWRSA-W3@B* (seed 42)
RERUN = "LWRSA-W3@B*"
RK = dict(gsm=180, math=50, noans=156)            # 60.0% of 300, 50.0% of 100, 39.0% of 400 (team's third run)
rr = ROWS[RERUN]
rr.update(gsm=100 * RK["gsm"] / NG, math=100 * RK["math"] / NM, ci_gsm=wilson(RK["gsm"], NG), ci_math=wilson(RK["math"], NM),
          noans=100 * RK["noans"] / (NG + NM), tokens=None, noans_gsm=None, noans_math=None, trunc=None, waits=None,
          acc_answered=100 * (RK["gsm"] + RK["math"]) / (NG + NM - RK["noans"]), n_answered=NG + NM - RK["noans"],
          devkl=0.0435, source="run 3 (archive: per-benchmark correct counts)")
rr["avg"] = (rr["gsm"] + rr["math"]) / 2

# ------------------------------------------------------------------ paired statistics
RNG = np.random.default_rng(0); B = 10000
IG, IM = np.where(IS_G)[0], np.where(IS_M)[0]
BG = IG[RNG.integers(0, NG, (B, NG))]; BM = IM[RNG.integers(0, NM, (B, NM))]   # shared resamples (paired)

def mcnemar(a, b):
    n10, n01 = int(((a == 1) & (b == 0)).sum()), int(((a == 0) & (b == 1)).sum())
    p = 1.0 if n10 + n01 == 0 else min(1.0, 2 * binom.cdf(min(n10, n01), n10 + n01, 0.5))
    return n10, n01, p

def paired(A, Bn):
    a, b = D[A]["correct"], D[Bn]["correct"]; d = a - b
    bg, bm = d[BG].mean(1), d[BM].mean(1); bav = (bg + bm) / 2
    out = dict(A=A, B=Bn)
    for key, sel, boots in [("gsm", IS_G, bg), ("math", IS_M, bm)]:
        n10, n01, p = mcnemar(a[sel], b[sel])
        out[key] = (100 * d[sel].mean(), 100 * np.percentile(boots, 2.5), 100 * np.percentile(boots, 97.5))
        out[key + "_p"] = p; out[key + "_disc"] = (n10, n01)
    n10, n01, p = mcnemar(a, b)
    out["avg"] = (100 * (d[IS_G].mean() + d[IS_M].mean()) / 2, 100 * np.percentile(bav, 2.5), 100 * np.percentile(bav, 97.5))
    out["all_p"] = p; out["all_disc"] = (n10, n01)
    return out

PAIRS = [("LWRSA-W3@B*", "GPTQ-W3"), ("LWRSA-W3@B* (s17)", "GPTQ-W3 (s17)"), ("LWRSA-W3@B* (s73)", "GPTQ-W3 (s73)"),
         ("LWRSA-W3@B*", "Random-W3@B*"), ("LWRSA-W3@B*", "FirstLast-W3@B*"), ("LWRSA-W3@B*", "GPTQ-W3-g64"),
         ("LWRSA-AWQ-W3@B*", "AWQ-W3"), ("LWRSA-P1 (W4+8)", "AWQ-W4"), ("LWRSA-P1 (W4+8)", "GPTQ-W4"),
         ("LWRSA-P1 (W4+8)", "FP16"), ("GPTQ-W4", "FP16"), ("AWQ-W4", "FP16"), ("GPTQ-W4", "AWQ-W4"),
         ("GPTQ-W4", "RTN-W4"), ("GPTQ-W3", "RTN-W3"), ("GPTQ-W3", "AWQ-W3"), ("GPTQ-W3 (s73)", "GPTQ-W3")]
def unpaired(A, Bn):
    """A - B from counts only: independent-binomial normal CI and two-proportion z-test (two-sided)."""
    out = dict(A=A, B=Bn, unpaired=True); se2 = []
    for key, n in [("gsm", NG), ("math", NM)]:
        pa, pb = ROWS[A][key] / 100, ROWS[Bn][key] / 100
        se = math.sqrt(pa * (1 - pa) / n + pb * (1 - pb) / n); se2.append(se ** 2)
        pp = (pa + pb) / 2; z = (pa - pb) / math.sqrt(2 * pp * (1 - pp) / n)
        out[key] = (100 * (pa - pb), 100 * (pa - pb - Z * se), 100 * (pa - pb + Z * se))
        out[key + "_p"] = float(2 * norm.sf(abs(z))); out[key + "_disc"] = None
    d = (out["gsm"][0] + out["math"][0]) / 2; se = 50 * math.sqrt(sum(se2))
    out["avg"] = (d, d - Z * se, d + Z * se); out["all_p"] = None; out["all_disc"] = None
    return out

COMP = [unpaired(a, b) if RERUN in (a, b) else paired(a, b) for a, b in PAIRS]

# LWRSA - GPTQ-W3 over the three calibration seeds. Seed 42 has no per-question data in run 3, so the
# question-level pooled bootstrap is not available; we report per-seed differences and a seed-level t-interval.
tcrit = 4.302653  # t_{0.975, df=2}
pooled = {}
for key in ["gsm", "math", "avg"]:
    per = [ROWS[f"LWRSA-W3@B*{s}"][key] - ROWS[f"GPTQ-W3{s}"][key] for s in ["", " (s17)", " (s73)"]]
    m_, s_ = float(np.mean(per)), float(np.std(per, ddof=1))
    pooled[key] = (m_, m_ - tcrit * s_ / math.sqrt(3), m_ + tcrit * s_ / math.sqrt(3))
    pooled["per_seed_" + key] = per
pooled["seed_t_interval"] = pooled["avg"]

seedstats = {}
for base in ["GPTQ-W3", "LWRSA-W3@B*"]:
    labs = [base, base + " (s17)", base + " (s73)"]
    seedstats[base] = {k: (float(np.mean([ROWS[l][k] for l in labs])), float(np.std([ROWS[l][k] for l in labs], ddof=1)))
                       for k in ["gsm", "math", "avg", "devkl", "ppl", "noans"]}

# ------------------------------------------------------------------ proxy-validity correlations
names_all = list(ROWS); q = [n for n in names_all if n != "FP16"]
eq = ["GPTQ-W3-g64", "FirstLast-W3@B*", "Random-W3@B*", "LWRSA-W3@B*", "LWRSA-W3@B* (s17)", "LWRSA-W3@B* (s73)"]
PRED = ["devkl", "ppl", "noans"]   # mean length is not available for the run-3 LWRSA model
sp = lambda ns, k: float(spearmanr([ROWS[n][k] for n in ns], [ROWS[n]["avg"] for n in ns])[0])
CORR = {grp: {k: sp(ns, k) for k in PRED} for grp, ns in [("all", names_all), ("quantized", q), ("equal_memory_gptq", eq)]}

# ------------------------------------------------------------------ sensitivity / proxy (from arrays and proxy files)
iso3 = np.load(os.path.join(RUN, "sens/iso_gptq_b3_s42.npy")).mean(1)
wiki = np.load(os.path.join(RUN, "sens/iso_gptq_b3_wiki_s42.npy")).mean(1)
SEL = {s: [l for l, b in enumerate(ALLOC[str(s)]["lwrsa"]) if b == 4] for s in (42, 17, 73)}
BS = "3.297"
STAGED = {}
for s in (42, 17, 73):
    p = PX[s]
    STAGED[s] = dict(w3=p["GPTQ-W3"]["dev_kl"], lwrsa=p[f"LWRSA[iso{{4}}-N/4]@{BS}"]["dev_kl"], fl=p[f"FirstLast@{BS}"]["dev_kl"],
                     rnd=[p[f"Random#{d}@{BS}"]["dev_kl"] for d in range(5)])
G64_KL = PX[42]["GPTQ-W3-g64"]["dev_kl"]

S = dict(rows=ROWS, comparisons=COMP, pooled_lwrsa_vs_w3=pooled, seedstats=seedstats, corr=CORR,
         selected=SEL, stageD=STAGED, n_gsm=NG, n_math=NM,
         sens_spearman_iso3_wiki=float(spearmanr(iso3, wiki)[0]),
         iso3_share_14_27=float(iso3[14:].sum() / iso3.sum()))
json.dump(S, open(os.path.join(OUT, "stats3.json"), "w"), indent=1, default=lambda o: o.tolist() if hasattr(o, "tolist") else str(o))

# ------------------------------------------------------------------ figures
INK, INK2, GRID = "#191919", "#666666", "#e6e6e6"
C_UNI, C_LW, C_CTL, C_REF = "#257de0", "#f47230", "#00b894", "#666666"
plt.rcParams.update({"font.family": "serif", "font.serif": ["DejaVu Serif"], "font.size": 8,
                     "axes.edgecolor": INK2, "axes.labelcolor": INK, "xtick.color": INK2, "ytick.color": INK2,
                     "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.6, "axes.spines.top": False,
                     "axes.spines.right": False, "lines.linewidth": 2, "savefig.dpi": 300, "savefig.bbox": "tight",
                     "legend.frameon": False, "text.color": INK, "axes.titlesize": 8.5, "axes.titleweight": "bold"})
def save(fig, name):
    for ext in ("pdf", "png"):
        fig.savefig(os.path.join(FIG, f"{name}.{ext}"))
    plt.close(fig)
def family(n):
    if n == "FP16": return C_REF, "D"
    if n.startswith("LWRSA"): return C_LW, "o"
    if n.startswith(("Random", "FirstLast")) or "g64" in n: return C_CTL, "s"
    return C_UNI, "^"
LEG = [Line2D([], [], marker="D", color=C_REF, ls="", label="FP16 reference"),
       Line2D([], [], marker="^", color=C_UNI, ls="", label="Uniform PTQ"),
       Line2D([], [], marker="s", color=C_CTL, ls="", label="Equal-memory control"),
       Line2D([], [], marker="o", color=C_LW, ls="", label="LWRSA (ours)")]

# Fig 1: accuracy with Wilson CIs, seed-42 configurations ordered by memory
order = ["FP16", "LWRSA-P1 (W4+8)", "GPTQ-W4", "AWQ-W4", "RTN-W4", "GPTQ-W3-g64", "FirstLast-W3@B*", "Random-W3@B*",
         "LWRSA-W3@B*", "LWRSA-AWQ-W3@B*", "GPTQ-W3", "RTN-W3", "AWQ-W3"]
fig, axes = plt.subplots(1, 2, figsize=(7.0, 3.3), sharey=True)
for ax, (key, ci, title) in zip(axes, [("gsm", "ci_gsm", f"GSM8K (n = {NG})"), ("math", "ci_math", f"MATH-500 (n = {NM})")]):
    for i, n in enumerate(order):
        r = ROWS[n]; c, mk = family(n)
        ax.plot(r[ci], [i, i], color=c, lw=1.6, solid_capstyle="round")
        ax.plot(r[key], i, marker=mk, color=c, ms=6, mec="white", mew=1.0, zorder=3)
        ax.text(r[ci][1] + 1.2, i, f"{r[key]:.1f}", va="center", fontsize=7, bbox=dict(fc="white", ec="none", pad=0.4), zorder=4)
    ax.axvline(ROWS["FP16"][key], color=C_REF, lw=0.8, ls="--", zorder=0)
    ax.set_title(title, loc="left"); ax.set_xlabel("Accuracy (%) with 95% Wilson CI")
    ax.set_xlim(0, 92); ax.grid(axis="y", visible=False)
axes[0].set_yticks(range(len(order))); axes[0].set_yticklabels([f"{n}  [{ROWS[n]['gb']:.3f} GB]" for n in order])
axes[0].invert_yaxis()
fig.legend(handles=LEG, loc="lower center", ncol=4, bbox_to_anchor=(0.55, -0.05))
fig.tight_layout(rect=(0, 0.04, 1, 1)); save(fig, "fig_accuracy")

# Fig 2: per-block sensitivity profile
blk = np.arange(len(iso3)); a_, w_ = iso3 / iso3.max(), wiki / wiki.max()
fig, ax = plt.subplots(figsize=(3.5, 2.5))
ax.plot(blk, w_, color=C_UNI, lw=1.6, marker="^", ms=3.5, label="WikiText-2 KL (generic text)")
ax.plot(blk, a_, color=C_LW, lw=2, marker="o", ms=3.5, label="Reasoning-trace KL (LWRSA)")
for b in SEL[42]:
    ax.plot(b, a_[b], marker="o", ms=8, mfc="none", mec=INK, mew=1.1, zorder=4)
ax.text(13.5, 1.13, "circled: promoted to 4 bit (blocks " + ", ".join(map(str, SEL[42])) + ")", fontsize=6.3, ha="center")
ax.set_xlabel("Decoder block index"); ax.set_ylabel("Sensitivity (fraction of max)")
ax.set_xlim(-0.8, 27.8); ax.set_ylim(0, 1.2); ax.set_yticks([0, 0.2, 0.4, 0.6, 0.8, 1.0])
ax.set_title(f"Spearman(reasoning, WikiText) = {S['sens_spearman_iso3_wiki']:+.2f}", loc="left")
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.24), ncol=2, fontsize=6.3, handlelength=1.6)
save(fig, "fig_sensitivity")

# Fig 3: dev-KL at B*, three seeds
fig, ax = plt.subplots(figsize=(3.5, 2.4))
methods = [("Uniform GPTQ-W3\n(1.449 GB)", "w3", C_UNI, "^"), ("First/Last", "fl", C_CTL, "s"),
           ("Random (5 draws)", "rnd", C_CTL, "s"), ("LWRSA", "lwrsa", C_LW, "o")]
offs = {42: -0.22, 17: 0.0, 73: 0.22}
for i, (lab, key, c, mk) in enumerate(methods):
    for s, d in STAGED.items():
        x = i + offs[s]
        if key == "rnd":
            ax.plot([x] * 5, d["rnd"], ls="", marker=mk, ms=3, color=c, alpha=0.55, mec="none")
            ax.plot(x, np.mean(d["rnd"]), marker="_", ms=10, mew=2, color=INK)
        else:
            ax.plot(x, d[key], ls="", marker=mk, ms=6, color=c, mec="white", mew=0.8)
ax.axhline(G64_KL, color=INK2, lw=0.9, ls="--")
ax.text(-0.4, G64_KL + 0.00015, "uniform GPTQ-W3-g64, 1.474 GB (seed 42)", fontsize=6.3, color=INK2, ha="left", va="bottom")
ax.set_xticks(range(4)); ax.set_xticklabels([m[0] for m in methods], fontsize=6.8)
ax.set_ylabel("Dev-KL (nats/token)"); ax.grid(axis="x", visible=False)
ax.set_title("Budget B* = 3.297 bpw (1.473 GB); left to right: seeds 42, 17, 73", loc="left", fontsize=7.2)
save(fig, "fig_proxy_seeds")

# Fig 4: LWRSA vs uniform GPTQ-W3 on the test set, three seeds, with the seed-42 controls
fig, axes = plt.subplots(1, 2, figsize=(7.0, 2.5), sharey=True)
xs = {42: 0, 17: 1, 73: 2}
for ax, (key, ci, title) in zip(axes, [("gsm", "ci_gsm", "GSM8K"), ("math", "ci_math", "MATH-500")]):
    for s, suf in [(42, ""), (17, " (s17)"), (73, " (s73)")]:
        x = xs[s]
        for lab, dx, c, mk in [("GPTQ-W3" + suf, -0.12, C_UNI, "^"), ("LWRSA-W3@B*" + suf, 0.12, C_LW, "o")]:
            r = ROWS[lab]
            ax.plot([x + dx] * 2, r[ci], color=c, lw=1.4); ax.plot(x + dx, r[key], marker=mk, ms=6, color=c, mec="white", mew=0.8, zorder=3)
            ax.text(x + dx + (0.06 if dx > 0 else -0.06), r[key], f"{r[key]:.1f}", fontsize=6.2, va="center", ha="left" if dx > 0 else "right")
        ax.plot([x - 0.12, x + 0.12], [ROWS["GPTQ-W3" + suf][key], ROWS["LWRSA-W3@B*" + suf][key]], color=INK2, lw=0.7, zorder=1)
    for lab, dx in [("Random-W3@B*", -0.92), ("FirstLast-W3@B*", -0.8), ("GPTQ-W3-g64", -0.68)]:
        r = ROWS[lab]; ax.plot([dx] * 2, r[ci], color=C_CTL, lw=1.0, alpha=0.8)
        ax.plot(dx, r[key], marker="s", ms=4.5, color=C_CTL, mec="white", mew=0.6, zorder=3)
    ax.set_xticks([-0.8, 0, 1, 2]); ax.set_xticklabels(["controls\n(seed 42)", "seed 42", "seed 17", "seed 73"], fontsize=6.8)
    ax.set_xlim(-1.1, 2.5); ax.set_title(title, loc="left"); ax.grid(axis="x", visible=False)
axes[0].set_ylabel("Accuracy (%) with 95% CI")
fig.legend(handles=[Line2D([], [], marker="^", color=C_UNI, label="Uniform GPTQ-W3 (1.449 GB)"),
                    Line2D([], [], marker="o", color=C_LW, label="LWRSA-W3 @ B* (1.473 GB)"),
                    Line2D([], [], marker="s", color=C_CTL, ls="", label="Random, First/Last, W3-g64 (left to right)")],
           loc="lower center", ncol=3, bbox_to_anchor=(0.5, -0.08), fontsize=6.8)
fig.tight_layout(rect=(0, 0.06, 1, 1)); save(fig, "fig_seeds_test")

# Fig 5: outcome of every test question: correct / boxed but wrong / no final answer
ordr = order[:9] + ["LWRSA-W3@B* (s17)", "LWRSA-W3@B* (s73)", "GPTQ-W3", "GPTQ-W3 (s17)", "GPTQ-W3 (s73)",
                    "LWRSA-AWQ-W3@B*", "RTN-W3", "AWQ-W3"]
fig, ax = plt.subplots(figsize=(3.5, 3.6))
for i, n in enumerate(ordr):
    if n == RERUN:
        cor = 100 * (RK["gsm"] + RK["math"]) / (NG + NM); na = 100 * RK["noans"] / (NG + NM)
    else:
        r = D[n]; N = len(r["correct"])
        cor = 100 * r["correct"].sum() / N; na = 100 * r["noans"].sum() / N
    wr = 100 - cor - na
    ax.barh(i, cor, color=C_UNI, height=0.72, edgecolor="white", linewidth=1)
    ax.barh(i, wr, left=cor, color="#f2b705", height=0.72, edgecolor="white", linewidth=1)
    ax.barh(i, na, left=cor + wr, color="#c9c9c9", height=0.72, edgecolor="white", linewidth=1)
    ax.text(cor - 1.5, i, f"{cor:.0f}", ha="right", va="center", fontsize=5.8, color="white")
    ax.text(99, i, f"{na:.0f}", ha="right", va="center", fontsize=5.8, color=INK)
ax.set_yticks(range(len(ordr))); ax.set_yticklabels(ordr, fontsize=6.3); ax.invert_yaxis()
ax.set_xlim(0, 100); ax.set_xlabel("Share of all 400 test questions (%)"); ax.grid(axis="y", visible=False)
ax.legend(handles=[Patch(color=C_UNI, label="correct"), Patch(color="#f2b705", label="boxed answer, wrong"),
                   Patch(color="#c9c9c9", label="no final answer (cut off)")], loc="upper center",
          bbox_to_anchor=(0.35, -0.12), ncol=3, fontsize=6, handlelength=1.2, columnspacing=0.8)
save(fig, "fig_outcomes")

# Fig 6: which proxy predicts accuracy?
fig, axes = plt.subplots(1, 3, figsize=(7.0, 2.3), sharey=True)
for ax, (key, xl) in zip(axes, [("devkl", "Dev-KL (nats/token)"), ("ppl", "WikiText-2 perplexity"),
                                ("noans", "No final answer (%)")]):
    for n in names_all:
        r = ROWS[n]; c, mk = family(n); hollow = "(s" in n
        ax.plot(r[key], r["avg"], marker=mk, ms=5, color=c, mfc="white" if hollow else c, mec=c if hollow else "white",
                mew=1.0 if hollow else 0.6, ls="", zorder=3)
    ax.set_title(f"ρ = {CORR['all'][key]:+.2f} (eq. mem. {CORR['equal_memory_gptq'][key]:+.2f})", loc="left", fontsize=6.8)
    ax.set_xlabel(xl, fontsize=7)
axes[0].set_ylabel("Macro accuracy (%)")
fig.legend(handles=LEG + [Line2D([], [], marker="o", color=C_LW, mfc="white", ls="", label="seeds 17/73")],
           loc="lower center", ncol=5, bbox_to_anchor=(0.5, -0.1), fontsize=6.8)
fig.tight_layout(rect=(0, 0.06, 1, 1)); save(fig, "fig_proxy_validity")

# ------------------------------------------------------------------ console summary
for n in names_all:
    r = ROWS[n]
    print(f"{n:20s} {r['gb']:.3f} GSM {r['gsm']:5.1f} [{r['ci_gsm'][0]:4.1f},{r['ci_gsm'][1]:4.1f}] MATH {r['math']:5.1f} "
          f"[{r['ci_math'][0]:4.1f},{r['ci_math'][1]:4.1f}] avg {r['avg']:5.2f} ppl {r['ppl']:.2f} kl {r['devkl']:.4f} "
          f"noans {r['noans']:4.1f} acc|ans {r['acc_answered']:5.1f}")
for c in COMP:
    print(f"{c['A']:>18} vs {c['B']:<16} {'UNPAIRED ' if c.get('unpaired') else ''}GSM {c['gsm'][0]:+5.1f} [{c['gsm'][1]:+5.1f},{c['gsm'][2]:+5.1f}] p={c['gsm_p']:.4f} | "
          f"MATH {c['math'][0]:+5.1f} [{c['math'][1]:+5.1f},{c['math'][2]:+5.1f}] p={c['math_p']:.4f} | "
          f"avg {c['avg'][0]:+5.2f} [{c['avg'][1]:+5.2f},{c['avg'][2]:+5.2f}]")
print("pooled LWRSA-W3 over seeds:", json.dumps(pooled))
print("seedstats:", json.dumps(seedstats))
print("corr:", json.dumps(CORR))
print("selected:", SEL, "stageD:", STAGED, "g64 KL", G64_KL)
print("sens rho iso3-wiki", S["sens_spearman_iso3_wiki"], "share 14-27", S["iso3_share_14_27"])
