# LWRSA-Research

**Layer-Wise Reasoning-Sensitivity Allocation (LWRSA) for low-bit quantization of DeepSeek-R1-Distill-Qwen-1.5B**

CS 493 Scientific Communication, Complex Computing Problem, Fall 2026, GIKI.
Instructor: Dr. M. Omer Bin Saeed.
Team: Omer Khan (2023578), Muhammad Umar (2023535), Zain Ul Abdeen (2023773).

LWRSA measures how much 3-bit GPTQ in each decoder block distorts the model's own FP16
reasoning traces. It then promotes the four most affected blocks to 4 bits within a fixed memory cap.

## Main findings (from the paper)

| Question | Result |
|---|---|
| RQ1: Is reasoning sensitivity concentrated? | Partly. The top four blocks carry 21.8% of isolated damage (14.3% if uniform). |
| RQ2: Is development KL lower at the shared cap? | Partly. KL is 18.2–18.9% below uniform 3-bit GPTQ at three seeds, and below random and first/last promotion. Group-64 GPTQ was about 6% lower still. |
| RQ3: Is test accuracy higher? | Inconclusive. The three-seed mean gain over uniform 3-bit GPTQ is +3.5 macro points, 95% CI [−6.2, 13.2]. |
| RQ4: Does P1 beat 4-bit AWQ? | Not supported. +0.8 [−4.2, 5.8]. |

- Among shared-cap GPTQ models, the share of answers cut off by the token limit tracked accuracy
  (ρ = −0.94) far more than KL did (ρ = −0.31).
- At this memory cap we recommend group-64 GPTQ.

## Repository layout

| Folder | Contents |
|---|---|
| `paper/` | Final 8-page IEEE paper. `LWRSA_paper.pdf` is the PDF; `main.tex` and `references.bib` are the LaTeX source; `sensitivity.pdf` and `tradeoff.pdf` are the figures. |
| `code/` | The experiment. `LWRSA_CCP_T4_v3.ipynb` is the notebook run on a Kaggle T4. `lwrsa_run.py` is the same pipeline as a single script for a local NVIDIA GPU. |
| `results/kaggle_run2/` | Archive of run 2 (Kaggle T4, 7.47 h). It holds allocations, development-KL proxies, per-question test outputs and correctness (`gen/`), sensitivity arrays (`sens/`), and the environment record (`env.json`). |
| `results/run1_logs/` | Text outputs of run 1, taken from the returned notebook. |
| `analysis/` | `analyze_run2.py` and `analyze_run3.py` compute every statistic (`stats2.json`, `stats3.json`). `figs_v8.py` draws the paper figures. `analysis_output.txt` is the run-2 printout. `run1/` holds the earlier run-1 analysis. |
| `slides/` | Presentation. Remotion source (`src/`, `package.json`), speaker notes, Q&A prep, handout PDF, and the PPTX builder (`build_pptx13.py`, `notes13.py`). |

## Reproduce the numbers and the paper

Requirements: Python 3 with numpy, scipy and matplotlib; a LaTeX install with IEEEtran.

```bash
python3 analysis/analyze_run2.py results/kaggle_run2 out2
```

```bash
python3 analysis/analyze_run3.py results/kaggle_run2 out3
```

```bash
python3 analysis/figs_v8.py
```

```bash
cd paper && pdflatex main && bibtex main && pdflatex main && pdflatex main
```

- `out2/stats2.json` and `out3/stats3.json` match the files in `analysis/`.
- `figs_v8.py` rewrites the figures in `paper/`.

To rerun the experiment itself, open `code/LWRSA_CCP_T4_v3.ipynb` on Kaggle with a T4 GPU and run all
cells. Or run `python code/lwrsa_run.py` on a local NVIDIA GPU.

## Run 3

Run 3 re-evaluated nine seed-42 configurations. The archive holds its per-benchmark correct counts:
LWRSA seed 42 scored GSM8K 180/300 and MATH-500 50/100. Eight of the nine matched run 2. The paper reports
run-3 intervals as exact bounds over all correctness overlaps consistent with these counts
(`macro_bounds` in `analysis/figs_v8.py`).

## Not included

- The final animated deck (`LWRSA_CCP_talk.pptx`, 112 MB) is over GitHub's 100 MB file limit. Rebuild it with
  `slides/build_pptx13.py` from rendered clips.
- These are generated files and are left out: rendered video clips, slide preview images (`public/v2/prev`), and `node_modules`.

## AI disclosure

Claude (Anthropic), via Claude Code, wrote the experiment notebook from our Assignment 1 plan and helped debug it. It
also wrote the analysis and figure scripts, and drafted and revised the paper. ChatGPT (OpenAI) reviewed drafts against
the rubric. The team ran all experiments on Kaggle and Colab GPUs and kept the outputs. Every value was recomputed by
script from those outputs. See Appendix B of the paper.
