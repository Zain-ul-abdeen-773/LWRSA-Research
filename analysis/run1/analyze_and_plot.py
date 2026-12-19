"""Statistics and figures for the LWRSA report, computed only from results_data.py (real run outputs).
Writes figs/*.pdf + *.png and stats.json. Run:  python analyze_and_plot.py <out_dir>"""
import json, math, os, sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from results_data import *

OUT = sys.argv[1] if len(sys.argv) > 1 else "."
FIG = os.path.join(OUT, "figs"); os.makedirs(FIG, exist_ok=True)
Z = 1.959964

# ------------------------------------------------------------------ statistics
def wilson(k, n, z=Z):
    p = k / n; d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d; h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return 100 * (c - h), 100 * (c + h)

def newcombe(k1, n1, k2, n2):
    """95% CI (percentage points) for p1 - p2, Newcombe hybrid score method (independent samples)."""
    p1, p2 = k1 / n1, k2 / n2
    l1, u1 = [x / 100 for x in wilson(k1, n1)]; l2, u2 = [x / 100 for x in wilson(k2, n2)]
    d = p1 - p2
    lo = d - math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2); hi = d + math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2)
    return 100 * d, 100 * lo, 100 * hi

def ztest(k1, n1, k2, n2):
    p = (k1 + k2) / (n1 + n2); se = math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2))
    z = (k1 / n1 - k2 / n2) / se
    return z, math.erfc(abs(z) / math.sqrt(2))

def rankdata(v):
    v = np.asarray(v, float); o = np.argsort(v, kind="mergesort"); r = np.empty(len(v))
    i = 0
    while i < len(v):
        j = i
        while j + 1 < len(v) and v[o[j + 1]] == v[o[i]]:
            j += 1
        r[o[i:j + 1]] = (i + j) / 2 + 1; i = j + 1
    return r

def spearman(a, b):
    ra, rb = rankdata(a), rankdata(b)
    return float(np.corrcoef(ra, rb)[0, 1])

def k_of(pct, n): return int(round(pct * n / 100))

S = {}
rows = {}
for name, (seed, gb, bpw, g, m, avg, ppl, kl, tok) in GEN.items():
    kg, km = k_of(g, N_GSM), k_of(m, N_MATH)
    rows[name] = dict(seed=seed, gb=gb, bpw=bpw, gsm=g, math=m, avg=avg, ppl=ppl, devkl=kl,
                      tokens_per_answer=tok / (N_GSM + N_MATH), k_gsm=kg, k_math=km,
                      ci_gsm=wilson(kg, N_GSM), ci_math=wilson(km, N_MATH))
S["configs"] = rows

def compare(a, b):
    A, B = rows[a], rows[b]
    dg = newcombe(A["k_gsm"], N_GSM, B["k_gsm"], N_GSM); dm = newcombe(A["k_math"], N_MATH, B["k_math"], N_MATH)
    zg, pg = ztest(A["k_gsm"], N_GSM, B["k_gsm"], N_GSM); zm, pm = ztest(A["k_math"], N_MATH, B["k_math"], N_MATH)
    # macro-average difference: normal approximation, independent samples (conservative: items are paired in reality)
    se = 0.5 * math.sqrt(sum(p * (1 - p) / n for p, n in [(A["gsm"] / 100, N_GSM), (B["gsm"] / 100, N_GSM),
                                                           (A["math"] / 100, N_MATH), (B["math"] / 100, N_MATH)]))
    dav = (A["gsm"] + A["math"]) / 2 - (B["gsm"] + B["math"]) / 2
    return dict(a=a, b=b, gsm=dg, gsm_p=pg, math=dm, math_p=pm, avg=(dav, dav - Z * 100 * se, dav + Z * 100 * se))
PAIRS = [("LWRSA-W3@B*", "GPTQ-W3"), ("LWRSA-W3@B*", "Random-W3@B*"), ("LWRSA-W3@B*", "FirstLast-W3@B*"),
         ("LWRSA-W3@B*", "GPTQ-W3-g64"), ("LWRSA-AWQ-W3@B*", "AWQ-W3"), ("LWRSA-P1 (W4+8)", "GPTQ-W4"),
         ("GPTQ-W4", "FP16"), ("LWRSA-P1 (W4+8)", "FP16"), ("GPTQ-W3", "RTN-W3"), ("GPTQ-W3", "AWQ-W3"),
         ("GPTQ-W3 (seed 73)", "GPTQ-W3")]
S["comparisons"] = [compare(a, b) for a, b in PAIRS]

seed_w3 = [rows[n] for n in ["GPTQ-W3", "GPTQ-W3 (seed 17)", "GPTQ-W3 (seed 73)"]]
S["gptq_w3_seeds"] = {k: (float(np.mean([r[k] for r in seed_w3])), float(np.std([r[k] for r in seed_w3], ddof=1)))
                      for k in ["gsm", "math", "avg", "devkl", "ppl", "tokens_per_answer"]}

names_all = list(GEN)
S["spearman_all"] = {x: spearman([rows[n][x] for n in names_all], [rows[n]["avg"] for n in names_all])
                     for x in ["devkl", "ppl", "tokens_per_answer"]}
q = [n for n in names_all if n != "FP16"]
S["spearman_quantized"] = {x: spearman([rows[n][x] for n in q], [rows[n]["avg"] for n in q])
                           for x in ["devkl", "ppl", "tokens_per_answer"]}
eq = ["GPTQ-W3-g64", "LWRSA-W3@B*", "Random-W3@B*", "FirstLast-W3@B*"]
S["spearman_equal_memory_gptq"] = {x: spearman([rows[n][x] for n in eq], [rows[n]["avg"] for n in eq])
                                   for x in ["devkl", "ppl", "tokens_per_answer"]}
S["n_configs_all"] = len(names_all)

sens = np.array(SENS)
cols = ["iso3", "iso4", "loo", "wiki", "outlier", "actvar", "localerr"]
S["sens_spearman_vs_iso3"] = {c: spearman(sens[:, 0], sens[:, i]) for i, c in enumerate(cols) if i}
S["top4"] = {c: [int(x) for x in np.argsort(-sens[:, i])[:4]] for i, c in enumerate(cols) if c in ("iso3", "loo", "wiki")}
S["iso3_share_last_vs_first_half"] = float(sens[14:, 0].sum() / sens[:, 0].sum())

S["stageD"] = {}
for s, d in STAGE_D.items():
    rm = float(np.mean(d["rnd"]))
    S["stageD"][s] = dict(rnd_mean=rm, rnd_sd=float(np.std(d["rnd"], ddof=1)), lwrsa=d["lwrsa"],
                          red_vs_w3=100 * (d["w3"] - d["lwrsa"]) / d["w3"], red_vs_rnd=100 * (rm - d["lwrsa"]) / rm,
                          all_rnd_worse=all(x > d["lwrsa"] for x in d["rnd"]))
for B, idx in [("B*", 0), ("Bg32", 4)]:
    rm = float(np.mean(RANDOM_C[B]))
    S[f"stageC_{B}"] = dict(rnd_mean=rm, lwrsa=STAGE_C["LWRSA iso{4}-N/4"][idx],
                            fl=STAGE_C["First/Last"][idx],
                            red_vs_rnd=100 * (rm - STAGE_C["LWRSA iso{4}-N/4"][idx]) / rm,
                            red_vs_fl=100 * (STAGE_C["First/Last"][idx] - STAGE_C["LWRSA iso{4}-N/4"][idx]) / STAGE_C["First/Last"][idx])
S["mem_saving_vs_fp16_pct"] = {n: 100 * (1 - rows[n]["gb"] / rows["FP16"]["gb"]) for n in names_all}
with open(os.path.join(OUT, "stats.json"), "w") as f:
    json.dump(S, f, indent=1)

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

# Fig 1 - accuracy with 95% Wilson CIs, both benchmarks, seed-42 configurations ordered by memory
order = ["FP16", "LWRSA-P1 (W4+8)", "GPTQ-W4", "GPTQ-W3-g64", "FirstLast-W3@B*", "Random-W3@B*", "LWRSA-W3@B*",
         "LWRSA-AWQ-W3@B*", "GPTQ-W3", "RTN-W3", "AWQ-W3"]
fig, axes = plt.subplots(1, 2, figsize=(7.0, 3.0), sharey=True)
for ax, (key, ci, title) in zip(axes, [("gsm", "ci_gsm", "GSM8K (n = 300)"), ("math", "ci_math", "MATH-500 (n = 100)")]):
    for i, n in enumerate(order):
        r = rows[n]; c, mk = family(n)
        ax.plot([r[ci][0], r[ci][1]], [i, i], color=c, lw=1.6, solid_capstyle="round")
        ax.plot(r[key], i, marker=mk, color=c, ms=6, mec="white", mew=1.0, zorder=3)
        ax.text(r[ci][1] + 1.2, i, f"{r[key]:.1f}", va="center", fontsize=7, color=INK,
                bbox=dict(fc="white", ec="none", pad=0.4), zorder=4)
    ax.axvline(rows["FP16"][key], color=C_REF, lw=0.8, ls="--", zorder=0)
    ax.set_title(title, loc="left"); ax.set_xlabel("Accuracy (%) with 95% Wilson CI")
    ax.set_xlim(0, 92); ax.grid(axis="y", visible=False)
axes[0].set_yticks(range(len(order)))
axes[0].set_yticklabels([f"{n}  [{rows[n]['gb']:.3f} GB]" for n in order])
axes[0].invert_yaxis()
from matplotlib.lines import Line2D
leg = [Line2D([], [], marker="D", color=C_REF, ls="", label="FP16 reference"),
       Line2D([], [], marker="^", color=C_UNI, ls="", label="Uniform PTQ"),
       Line2D([], [], marker="s", color=C_CTL, ls="", label="Equal-memory control"),
       Line2D([], [], marker="o", color=C_LW, ls="", label="LWRSA (ours)")]
fig.legend(handles=leg, loc="lower center", ncol=4, bbox_to_anchor=(0.55, -0.06))
fig.tight_layout(rect=(0, 0.04, 1, 1))
save(fig, "fig_accuracy")

# Fig 2 - per-block sensitivity profile (reasoning KL vs WikiText KL), each normalised to its maximum
blk = np.arange(28)
iso, wk = sens[:, 0] / sens[:, 0].max(), sens[:, 3] / sens[:, 3].max()
fig, ax = plt.subplots(figsize=(3.5, 2.3))
ax.plot(blk, wk, color=C_UNI, lw=1.6, marker="^", ms=3.5, label="WikiText-2 KL (generic text)")
ax.plot(blk, iso, color=C_LW, lw=2, marker="o", ms=3.5, label="Reasoning-trace KL (LWRSA)")
for b in ALLOC_S42["LWRSA"]:
    ax.plot(b, iso[b], marker="o", ms=8, mfc="none", mec=INK, mew=1.1, zorder=4)
ax.text(13.5, 1.13, "circled: promoted to 4 bit (blocks 14, 15, 19, 27)", fontsize=6.3, ha="center", color=INK)
ax.set_xlabel("Decoder block index"); ax.set_ylabel("Sensitivity (fraction of max)")
ax.set_xlim(-0.8, 27.8); ax.set_ylim(0, 1.2); ax.set_yticks([0, 0.2, 0.4, 0.6, 0.8, 1.0])
ax.set_title(f"Spearman(reasoning, WikiText) = {S['sens_spearman_vs_iso3']['wiki']:+.2f}", loc="left")
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.24), ncol=2, fontsize=6.3, handlelength=1.6)
save(fig, "fig_sensitivity")

# Fig 3 - dev-KL at the equal-memory budget B*, three calibration seeds
fig, ax = plt.subplots(figsize=(3.5, 2.4))
methods = [("Uniform GPTQ-W3\n(1.449 GB)", "w3", C_UNI, "^"), ("First/Last", "fl", C_CTL, "s"),
           ("Random (5 draws)", "rnd", C_CTL, "s"), ("LWRSA", "lwrsa", C_LW, "o")]
offs = {42: -0.22, 17: 0.0, 73: 0.22}
for i, (lab, key, c, mk) in enumerate(methods):
    for s, d in STAGE_D.items():
        x = i + offs[s]
        if key == "rnd":
            ax.plot([x] * 5, d["rnd"], ls="", marker=mk, ms=3, color=c, alpha=0.55, mec="none")
            ax.plot(x, np.mean(d["rnd"]), marker="_", ms=10, mew=2, color=INK)
        else:
            ax.plot(x, d[key], ls="", marker=mk, ms=6, color=c, mec="white", mew=0.8)
ax.axhline(STAGE_A["GPTQ-W3-g64"][2], color=INK2, lw=0.9, ls="--")
ax.text(-0.4, STAGE_A["GPTQ-W3-g64"][2] + 0.00015, "uniform GPTQ-W3-g64, 1.474 GB (seed 42)", fontsize=6.3, color=INK2, ha="left", va="bottom")
ax.set_xticks(range(4)); ax.set_xticklabels([m[0] for m in methods], fontsize=6.8)
ax.set_ylabel("Dev-KL (nats/token)"); ax.grid(axis="x", visible=False)
ax.set_title("Budget B* = 3.297 bpw (1.473 GB); left to right: seeds 42, 17, 73", loc="left", fontsize=7.2)
save(fig, "fig_proxy_seeds")

# Fig 4 - does the proxy predict accuracy? dev-KL, PPL and output length vs macro accuracy
fig, axes = plt.subplots(1, 3, figsize=(7.0, 2.35), sharey=True)
for ax, (key, xl, logx) in zip(axes, [("devkl", "Dev-KL (nats/token)", False), ("ppl", "WikiText-2 perplexity", False),
                                     ("tokens_per_answer", "Mean generated tokens per answer", False)]):
    for n in names_all:
        r = rows[n]; c, mk = family(n)
        hollow = "seed" in n
        ax.plot(r[key], r["avg"], marker=mk, ms=5.5, color=c, mfc="white" if hollow else c, mec=c if hollow else "white",
                mew=1.0 if hollow else 0.7, ls="", zorder=3)
    rho = S["spearman_all"][key]; rq = S["spearman_quantized"][key]
    ax.set_title(f"ρ = {rho:+.2f} (all), {rq:+.2f} (quantized)", loc="left", fontsize=7)
    ax.set_xlabel(xl)
axes[0].set_ylabel("Macro accuracy (%)")
for n, dx, dy, ha in [("LWRSA-W3@B*", -0.004, -1.0, "right"), ("GPTQ-W3-g64", -0.004, 0.5, "right"), ("AWQ-W3", 0.004, -1.0, "left"),
                      ("RTN-W3", 0.0, 3, "right"), ("LWRSA-AWQ-W3@B*", 0.004, -1.0, "left")]:
    axes[0].annotate(n.replace("-W3@B*", "").replace(" (W4+8)", ""), (rows[n]["devkl"], rows[n]["avg"]), (rows[n]["devkl"] + dx, rows[n]["avg"] + dy),
                     fontsize=6, ha=ha, color=INK, va="center")
axes[0].set_xlim(-0.006, 0.145)
fig.legend(handles=leg + [Line2D([], [], marker="^", color=C_UNI, mfc="white", ls="", label="GPTQ-W3, seeds 17/73")],
           loc="lower center", ncol=5, bbox_to_anchor=(0.5, -0.08), fontsize=6.8)
fig.tight_layout(rect=(0, 0.05, 1, 1))
save(fig, "fig_proxy_validity")

# Fig 5 - calibration-seed variance of uniform GPTQ-W3 (same method, same memory)
fig, ax = plt.subplots(figsize=(3.5, 2.2))
seeds = [("seed 42", "GPTQ-W3"), ("seed 17", "GPTQ-W3 (seed 17)"), ("seed 73", "GPTQ-W3 (seed 73)")]
for j, (key, ci, lab, c, mk) in enumerate([("gsm", "ci_gsm", "GSM8K", C_UNI, "^"), ("math", "ci_math", "MATH-500", INK2, "v")]):
    for i, (sl, n) in enumerate(seeds):
        r = rows[n]; x = i + (j - 0.5) * 0.28
        ax.plot([x, x], r[ci], color=c, lw=1.5); ax.plot(x, r[key], marker=mk, ms=6, color=c, mec="white", mew=0.8)
        ax.text(x, r[ci][1] + 1.5, f"{r[key]:.1f}", ha="center", fontsize=6.3)
    ax.plot([], [], marker=mk, color=c, ls="", label=lab)
ax.set_xticks(range(3)); ax.set_xticklabels([f"{s}\ndev-KL {rows[n]['devkl']:.4f}" for s, n in seeds], fontsize=6.8)
ax.set_ylabel("Accuracy (%) with 95% CI"); ax.set_ylim(25, 72); ax.grid(axis="x", visible=False)
ax.legend(loc="upper left", fontsize=6.8, ncol=2)
ax.set_title("Uniform GPTQ-W3, calibration seed only differs", loc="left")
save(fig, "fig_seed_variance")
print(json.dumps({k: S[k] for k in ["spearman_all", "spearman_quantized", "spearman_equal_memory_gptq", "gptq_w3_seeds",
                                     "sens_spearman_vs_iso3", "top4", "iso3_share_last_vs_first_half"]}, indent=1))
for c in S["comparisons"]:
    print(f"{c['a']:>18} vs {c['b']:<18} GSM {c['gsm'][0]:+5.1f} [{c['gsm'][1]:+5.1f},{c['gsm'][2]:+5.1f}] p={c['gsm_p']:.3f} | "
          f"MATH {c['math'][0]:+5.1f} [{c['math'][1]:+5.1f},{c['math'][2]:+5.1f}] p={c['math_p']:.3f} | avg {c['avg'][0]:+5.1f} [{c['avg'][1]:+5.1f},{c['avg'][2]:+5.1f}]")
for s, d in S["stageD"].items():
    print(s, {k: (round(v, 4) if isinstance(v, float) else v) for k, v in d.items()})
print(S["stageC_B*"], S["stageC_Bg32"])
