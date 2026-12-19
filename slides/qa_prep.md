# LWRSA talk: Q&A preparation (Rubric A, criterion 5)

Each answer is tagged with the response type the rubric asks for:
- **Concede & Fix**: admit the weakness and say how to fix it.
- **Clarify with Evidence**: point to a number, slide or annex.
- **Scope the Claim**: say exactly how far the claim goes.

Keep answers under 30 seconds. Name the slide or annex, give one number, then stop.

---

### 1. "LWRSA did not beat the equal-memory controls. So what is your contribution?"
**Scope the Claim.** We claim four things, not "LWRSA wins at equal memory":
1. The reasoning-sensitivity profile is real. It is stable across seeds (ρ ≥ 0.979) and opposite to the WikiText-2 profile (ρ −0.56). *Slide 7.*
2. LWRSA beats uniform 3-bit on every seed: +13.5, +8.0, +1.3. *Slide 9.*
3. It rescues broken AWQ-W3 by +22.0 [16.7, 27.5]. *Slide 11.*
4. Low-bit models fail by not finishing, which a KL proxy cannot see. *Slide 10.*

At equal memory it matched group-64: −0.2 [−8.1, 7.8]. *Slide 9.*

### 2. "Why are the seed-42 LWRSA intervals unpaired?"
**Clarify with Evidence.** The per-question records for that model are not in the archive, so its intervals are computed from counts (Annexure C).
- Unpaired intervals are wider, so the test is more conservative, not less.
- Seeds 17 and 73 use paired bootstrap.
- **Fix:** regenerate that model to get a paired test.

### 3. "Seed 42 was LWRSA's best seed and uniform 3-bit's worst. Isn't +13.5 cherry-picked?"
**Concede & Fix.** Yes, seed 42 flatters LWRSA, which is why we show all three seeds.
- The per-seed gains are +13.5, +8.0 and +1.3, with a mean of +7.6.
- With only three seeds, the t-interval is [−7.5, +22.7], so the mean gain is **not** significant. *Slide 9.*
- **Fix:** run every model on at least 3 seeds.

### 4. "The controls were run on one seed only."
**Concede & Fix.** True. Generating answers for 17 models already took 340 minutes on one T4.
- LWRSA's 3-seed mean (52.4%) lies inside the range of the controls (51.2–55.2%).
- **Fix:** run the controls on 3 seeds. This is listed in Limitations and Future Work.

### 5. "Why greedy decoding? Your FP16 MATH-500 score is 61.0%, but the model card says 83.9%."
**Scope the Claim.** The model card samples 64 times with a 32,768-token cap. We used greedy decoding with 2,048/4,096-token caps to fit the T4 budget and to be deterministic.
- Only comparisons *within* this study are valid.
- Our accuracy is "accuracy within a token budget". *Slide 12.*

### 6. "If KL does not predict accuracy, why use it at all?"
**Clarify with Evidence.**
- KL separates bit-widths well: ρ −0.96 across all 17 models.
- It is cheap: teacher-forced, with 19 minutes of profiling.
- But among the six equal-memory models it gives only ρ −0.31, against −0.81 for the unfinished share. *Slide 10.*
- **Fix:** score allocations by completion rate on short free-running generations. *Slide 13.*

### 7. "300 + 100 questions is small."
**Scope the Claim.**
- GSM8K intervals are about ±5.5 points and MATH-500 intervals about ±10.
- We claim an effect only when its 95% interval is entirely above zero. This rule was pre-registered in Assignment 1.

### 8. "Could test data have leaked into tuning?"
**Clarify with Evidence.** *Slide 6; Methodology A.*
- All calibration, profiling and tuning used **training** splits.
- The 32-problem dev split was never seen by any quantizer.
- We checked MATH-train for MATH-500 duplicates and found none.
- All allocations were frozen before any test generation.

### 9. "Quantization was simulated. Are the memory numbers real?"
**Scope the Claim.** The weight memory is exact for the packed format (Eqs. 1–2: codes plus FP16 scales and zero-points). We make no claim about runtime VRAM or speed, because no low-bit kernels were used.

### 10. "Your AWQ is very weak (13.2%). Is the AWQ result fair?"
**Concede & Fix.**
- Our AWQ does not scale the output projection, so it is not a verdict on AWQ itself.
- The +22.0 rescue has no random-block controls, so part of it may come from any four promoted blocks.
- **Fix:** add AWQ controls and use the full AWQ scaling.

### 11. "Is the additive (knapsack) assumption valid?"
**Clarify with Evidence.** Across 38 measured configurations, the sum of isolated block KLs ranks the true KL with ρ = 0.993. *Slide 8.*

### 12. "Why did uniform group-64 do as well as LWRSA?"
**Clarify with Evidence.**
- Group-64 had the lowest KL of the equal-memory models (0.0415).
- It spends the same memory on finer scales in every block.
- LWRSA was better on GSM8K (60.0 vs 56.3); group-64 was better on MATH-500 (54.0 vs 50.0).
- They fix different errors, so we propose combining them (future work).

### 13. "Why only 3/4/8 bits and whole blocks?"
**Scope the Claim.**
- Block granularity keeps the knapsack exact and profiling cheap (2 passes per block).
- 8-bit was never chosen, because one 8-bit block costs as much as five 3→4-bit promotions.

### 14. "P1 beat FP16 on GSM8K (72.0 vs 69.7). Is quantization helping?"
**Scope the Claim.**
- That difference is within noise: +2.3 [−2.7, 7.3].
- On macro accuracy P1 is 1.3 points below FP16, at 48% of FP16's memory.
- Against the pre-registered baseline B1 it scored +0.8 [−4.2, 5.8], which is **inconclusive** by our own rule. *Slide 11.*

### 15. "Annexure C says the seed-42 LWRSA model scored 42.7% in earlier runs and 55.0% in the reported one. Why?"
**Clarify with Evidence, then Scope.**
- The weights were the same (dev KL 0.0435 in both).
- Elsewhere, regenerating with identical weights moved results by up to 2 points. This difference is larger, so we treat the seed-42 number with caution.
- The equal-memory conclusion holds under both values: in neither case does LWRSA significantly beat the controls.
- The gain over uniform 3-bit does depend on it, which is why we report all three seeds (+8.0 and +1.3 on the others).

### 16. "Why does length matter so much?"
**Clarify with Evidence.**
- When any model gave a final answer, it was right 89.7–96.0% of the time.
- The accuracy gap is the share of answers cut off at the token limit: 27.8% for FP16, 39.0–45.0% for the equal-memory 3-bit models and 83.0% for AWQ-W3.
- "Wait" markers per answer rose from 6.8 (FP16) to 27.8 (AWQ-W3). *Slide 10.*

---

**Table III of the paper** (compact version) has every number. Keep it open for any "what was the exact score of…" question.
