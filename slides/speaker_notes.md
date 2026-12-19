# LWRSA talk: speaker notes (13 slides, about 10:45)

Split: Omer slides 1–4 (2:55) · Umar slides 5–8 (3:35) · Zain slides 9–13 (4:15).

## 01. s01-title

[Omer · 0:30] Good morning. We are Omer, Umar and Zain. Our project asks one question: when you squeeze a reasoning model into very little memory, which parts of it deserve extra bits? The bars on the right are the 28 decoder blocks of DeepSeek-R1-Distill-Qwen-1.5B. Their height is how much damage 3-bit quantization does to that block's reasoning. The four orange blocks are the ones our method keeps at 4-bit. Spoiler: the proxy improved clearly, but accuracy only matched the best equal-memory alternative, and we will show you why.

## 02. s02-problem

[Omer · 0:50] The problem. Full precision needs 3.55 GB, which is over our 2.5 GB budget. 4-bit fits and keeps about 63 percent macro accuracy. But going from 4 to 3 bits saves only 0.165 GB and costs 21 points. So we have four competing constraints: memory, accuracy, very long answers of 1,650 to 2,330 tokens where one early error spreads, and a search space of 3 to the 28 possible bit assignments. Transition: so why not just use the obvious fixes?

## 03. s03-naive

[Omer · 0:50] Two naive fixes fail. First, the same bits everywhere: all three uniform 3-bit methods collapse, from 65 down to 41, 28 and even 13 percent. Second, calibrate on generic text like WikiText. Here generic perplexity says it is 23 percent better, but on the model's own reasoning traces the KL is 2.6 times worse. The generic metric points the wrong way. That is our motivation.

## 04. s04-gap

[Omer · 0:45] So the bounded gap is: uniform methods give every block the same bits, and earlier mixed-precision work such as HAWQ, SpQR, SqueezeLLM and OWQ judges sensitivity on generic text, not on long reasoning. LWRSA spends 1.7 percent more memory to give four blocks 4 bits, chosen on reasoning. We asked three questions: is the sensitivity concentrated, does it lower the proxy damage, and does it raise accuracy? We fixed our rule before testing: a claim counts only if its paired 95 percent interval is above zero. Over to Umar.

## 05. s05-method

[Umar · 0:45] The method has four steps. One, full precision writes its own reasoning traces on training problems. Two, we quantize one block at a time to 3-bit and measure the KL divergence to full precision on those traces. That is the block's damage score. Three, an exact knapsack by dynamic programming picks the promotions that fit the memory budget. Four, we build the real mixed-precision model and test it. The bits-per-weight formula counts the scale and zero-point overhead, so the memory comparison is honest.

## 06. s06-design

[Umar · 0:45] Fair baselines. Every rival gets exactly the same 1.473 GB: four random blocks, the first and last blocks, and GPTQ 3-bit with finer groups of 64. Data hygiene: all choices used only 288 training problems, with 32 held out as a dev split. The 400 test questions, 300 GSM8K and 100 MATH-500, were never touched until the end. Metrics: accuracy checked with Math-Verify, paired bootstrap with 10,000 resamples, exact McNemar tests, and three calibration seeds.

## 07. s07-sensitivity

[Umar · 0:50] Result one answers RQ1: yes. Reasoning damage is uneven and peaks in the middle-to-late blocks, which hold 58 percent of the damage. WikiText says the opposite and peaks at block 0; the rank correlation is negative 0.56. The profile is stable: agreement across three seeds is 0.98, and blocks 19 and 27 are chosen on every seed. Block 27 is 13 times as sensitive as block 1.

## 08. s08-proxy-ablations

[Umar · 1:15] Result two, RQ2: on the proxy, yes. At the same memory, LWRSA cuts KL against uniform 3-bit by 18.3, 18.6 and 19 percent on the three seeds, and it beats all 15 random draws, five per seed. The chart on the left is our ablation at seed 42: we swapped the scoring signal while keeping the same memory. Every score measured on reasoning traces, in orange, beats every uninformed or generic one. Using only a quarter of the profiling traces gives the same ranking, rho 0.965, and adding block scores predicts real configurations with rho 0.993. The 8-bit option was never picked, because one 8-bit block costs as much memory as five 3-to-4 promotions. One honest catch: finer groups everywhere, g64, are lower still, at 0.0415. If we had stopped here, we would claim success. We did not stop here. Over to Zain for the real test.

## 09. s09-test-seeds

[Zain · 1:25] Result three, RQ3, the real test on 400 questions. Panel A: against plain uniform 3-bit, LWRSA was ahead on every seed, by 13.5, 8.0 and 1.3 points, for 1.7 percent more memory. The first two intervals are above zero; seed 73 is inconclusive. The mean is plus 7.6, but with only three seeds the t-interval runs from minus 7.5 to plus 22.7. Panel B: against the equal-memory rivals at seed 42, LWRSA scored 55.0. That ties GPTQ 3-bit with group size 64 at 55.2, and is 2.3 points above first/last and 3.8 above random blocks. But all three intervals cross zero, and no GSM8K difference is significant, p of 0.16 or more. These seed-42 intervals are unpaired, computed from counts. Seed noise is also large: GPTQ 3-bit alone moved 13 GSM8K points between two seeds. So the pre-registered claim is not supported: LWRSA matched the equal-memory controls; it did not beat them.

## 10. s10-failure

[Zain · 0:50] Why did a better proxy not give a clear win? Failure analysis. Quantized models rarely answer wrong: 90 to 96 percent of the answers they give are correct. They fail by not finishing: LWRSA at seed 42 left 39 percent of questions unfinished at the token cap, AWQ 3-bit 83 percent. At equal memory, the unfinished share predicts accuracy with rho of negative 0.81, perplexity negative 0.37, and our KL proxy only negative 0.31. KL measures the next token, but the failure is the whole long answer drifting and never ending.

## 11. s11-helped

[Zain · 0:40] Where it did help. On AWQ, whose 3-bit version is broken, the same four promotions lift accuracy from 13.2 to 35.2, plus 22 points. Caveat: we did not run random controls for AWQ. And our pre-registered P1 variant, 4-bit with four 8-bit blocks, scores 64.0, only 1.3 below full precision at 48 percent of the memory. But against the AWQ 4-bit baseline its gain of 0.8 is inconclusive.

## 12. s12-limits

[Zain · 0:45] Scope of claims. Supported: the sensitivity profile, LWRSA ahead of uniform 3-bit on every seed, and the AWQ rescue. Not supported: beating equal-memory controls, where the differences were minus 0.2 to plus 3.8 with every interval crossing zero; P1 beating B1; and lower KL meaning higher accuracy. Boundaries: greedy decoding with token caps, 300 plus 100 questions so MATH intervals are about plus or minus 10 points, one 1.5B model, controls at one seed, and simulated quantization, so we claim memory, not speed. Our FP16 MATH score is 61 versus 83.9 on the model card, because of these settings, so only within-study comparisons are valid.

## 13. s13-close

[Zain · 0:35] To close: reasoning sensitivity is real, a better proxy did not pick clearly better models, since LWRSA only matched the equal-memory controls, and low-bit reasoning fails by not finishing. Next, we would score allocations by completion rate on short generations, run every control on three or more seeds, and combine LWRSA with finer groups. For deployment today: use g64 or LWRSA at 1.47 GB, or 4-bit at 1.6 to 1.7 GB. Our code, logs and AI-use disclosure are in the report annexures. Thank you; we welcome your questions.
