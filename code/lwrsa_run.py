#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
LWRSA - Layer-Wise Reasoning Sensitivity Allocation for quantized DeepSeek-R1-Distill-Qwen-1.5B
CS 493 Scientific Communication - CCP experiment runner (single file, local NVIDIA GPU, Windows or Linux)
Team: Omer Khan (2023578), Muhammad Umar (2023535), Zain Ul Abdeen (2023773)

HOW TO RUN (one command):
    python lwrsa_run.py
  Optional:  --profile quick|standard|full|smoke   (default: standard)
             --out <folder>                          (default: LWRSA_results next to this file)
             --no-venv                               (use the current Python environment as it is)
             --no-extras / --no-replicates           (skip the lowest-priority stages)

What happens:
  1. First run only: creates a private Python environment (.lwrsa_venv next to this file) and installs
     PyTorch with CUDA + the other libraries into it (about 4 GB download). Nothing else on the PC is changed.
  2. Downloads the model (Hugging Face) and the datasets (GSM8K from GitHub; MATH-500, MATH-train and
     WikiText-2 from Hugging Face).
  3. Runs every stage of the study. Every finished step is saved in the output folder, so if the PC restarts
     or the run is stopped, just run the same command again: it resumes where it stopped.
  4. At the end it writes  <out>/LWRSA_results_<profile>.zip  (all results, figures and the full log).
     Send that zip back.

Requirements: an NVIDIA GPU with >= 6 GB memory (12 GB recommended), a recent NVIDIA driver,
Python 3.10-3.12 (from python.org on Windows), internet access, and about 30 GB of free disk space.
"""
import os, sys, subprocess, platform, argparse, json, time, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
VENV_DIR = os.path.join(HERE, ".lwrsa_venv")
TORCH_CUDA_INDEXES = ["cu128", "cu126", "cu124"]       # tried in order until CUDA works on this PC's driver
REQUIREMENTS = ["transformers>=4.56", "accelerate", "datasets>=2.19", "huggingface_hub", "safetensors", "tokenizers",
                "numpy", "scipy", "pandas", "matplotlib", "packaging", "math-verify[antlr4_13_2]"]
CUDA_CHECK = ("import sys, torch; ok = torch.cuda.is_available(); "
              "v = (torch.ones(256, 256, device='cuda') @ torch.ones(256, 256, device='cuda')).sum().item() if ok else 0; "
              "print('torch', torch.__version__, 'cuda', torch.version.cuda, 'gpu', torch.cuda.get_device_name(0) if ok else None); "
              "sys.exit(0 if ok and v == 256 ** 3 else 1)")

def parse_args():
    ap = argparse.ArgumentParser(description="LWRSA CCP experiment runner")
    ap.add_argument("--profile", default="standard", choices=["smoke", "quick", "standard", "full"])
    ap.add_argument("--out", default=os.path.join(HERE, "LWRSA_results"))
    ap.add_argument("--no-venv", action="store_true", help="use the current Python environment (needs CUDA PyTorch)")
    ap.add_argument("--no-replicates", action="store_true", help="skip the seed-17/73 replicate generations")
    ap.add_argument("--no-extras", action="store_true", help="skip AWQ/RTN/P1 generations and extra ablations")
    ap.add_argument("--slots", type=int, default=0, help="max parallel sequences during generation (0 = automatic)")
    return ap.parse_args()

def _venv_python(v):
    return os.path.join(v, "Scripts", "python.exe") if os.name == "nt" else os.path.join(v, "bin", "python")

def _run(cmd, check=True):
    print("  $", " ".join(cmd), flush=True)
    r = subprocess.run(cmd)
    if check and r.returncode:
        raise SystemExit(f"\nCommand failed ({r.returncode}): {' '.join(cmd)}")
    return r.returncode

def _setup_venv():
    py = _venv_python(VENV_DIR)
    marker = os.path.join(VENV_DIR, "lwrsa_ready.json")
    if os.path.exists(marker) and os.path.exists(py):
        return py
    print("=" * 78 + "\nFirst run: creating a private Python environment in", VENV_DIR)
    print("(PyTorch with CUDA and the other libraries are downloaded once; this can take 5-15 minutes.)\n" + "=" * 78)
    if sys.version_info < (3, 9):
        raise SystemExit("Python 3.10-3.12 is required (this is %s)." % platform.python_version())
    if sys.version_info >= (3, 14):
        print("WARNING: Python %s is very new; if PyTorch fails to install, use Python 3.12." % platform.python_version())
    if shutil.which("nvidia-smi"):
        subprocess.run(["nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv"])
    else:
        print("WARNING: nvidia-smi not found - is the NVIDIA driver installed?")
    if not os.path.exists(py):
        _run([sys.executable, "-m", "venv", VENV_DIR])
    _run([py, "-m", "pip", "install", "--upgrade", "pip", "--disable-pip-version-check", "-q"])
    ok = False
    for idx in TORCH_CUDA_INDEXES:
        print(f"\nInstalling PyTorch ({idx}) ...")
        if _run([py, "-m", "pip", "install", "torch", "--index-url", f"https://download.pytorch.org/whl/{idx}",
                 "--disable-pip-version-check"], check=False) == 0 and _run([py, "-c", CUDA_CHECK], check=False) == 0:
            ok = True
            break
        print(f"PyTorch {idx} cannot use the GPU on this PC; trying the next build.")
        _run([py, "-m", "pip", "uninstall", "-y", "torch"], check=False)
    if not ok:
        raise SystemExit("\nCould not get a CUDA-enabled PyTorch working. Update the NVIDIA driver "
                         "(https://www.nvidia.com/Download/index.aspx) and run this script again.")
    print("\nInstalling the other libraries ...")
    _run([py, "-m", "pip", "install", "--disable-pip-version-check", "-q"] + REQUIREMENTS)
    with open(marker, "w") as f:
        json.dump(dict(created=time.strftime("%Y-%m-%d %H:%M:%S"), python=platform.python_version()), f)
    return py

def _bootstrap():
    """Re-launch this script inside the private environment (and in UTF-8 mode, needed on Windows)."""
    if os.environ.get("LWRSA_CHILD") == "1":
        return
    args = parse_args()
    target = sys.executable if args.no_venv else _setup_venv()
    if args.no_venv:
        missing = []
        for mod in ["torch", "transformers", "datasets", "scipy", "pandas", "matplotlib", "math_verify", "packaging"]:
            try:
                __import__(mod)
            except Exception:
                missing.append(mod)
        if "torch" in missing:
            raise SystemExit("--no-venv needs a CUDA PyTorch already installed (see pytorch.org/get-started).")
        if missing:
            _run([sys.executable, "-m", "pip", "install", "-q"] + REQUIREMENTS)
    env = dict(os.environ, LWRSA_CHILD="1", PYTHONUTF8="1", PYTHONIOENCODING="utf-8",
               HF_HUB_DISABLE_SYMLINKS_WARNING="1", TOKENIZERS_PARALLELISM="false",
               PYTORCH_CUDA_ALLOC_CONF=os.environ.get("PYTORCH_CUDA_ALLOC_CONF", "expandable_segments:True")
               if os.name != "nt" else os.environ.get("PYTORCH_CUDA_ALLOC_CONF", ""))
    if not env["PYTORCH_CUDA_ALLOC_CONF"]:
        env.pop("PYTORCH_CUDA_ALLOC_CONF")
    env.pop("PYTHONPATH", None); env.pop("PYTHONHOME", None)
    rc = subprocess.call([target, os.path.abspath(__file__)] + sys.argv[1:], env=env)
    sys.exit(rc)

if __name__ == "__main__":
    _bootstrap()
    ARGS = parse_args()
    # ===================================================================================== settings
    # Profiles control the size of the study. Approximate times on an RTX 4070 Super (12 GB); an RTX 4050 laptop
    # GPU (6 GB) is roughly 2x slower.
    #   "smoke"    ~30 min : tiny end-to-end pipeline test (numbers are NOT meaningful)
    #   "quick"    ~2-3 h  : GSM8K 200 + MATH-500 60
    #   "standard" ~4-7 h  : GSM8K 300 + MATH-500 100      <-- default
    #   "full"     ~12 h+  : GSM8K 1319 + MATH-500 500
    import os, sys, subprocess, time, json, shutil, glob
    T_NOTEBOOK_START = time.time()
    PROFILE = ARGS.profile
    RUN_REPLICATE_SEEDS = not ARGS.no_replicates
    RUN_EXTRAS = not ARGS.no_extras
    MODEL_ID = "deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B"
    PROFILES = {
        "smoke":    dict(n_gsm=16,   n_math=8,   max_tokens_gsm=768,  max_tokens_math=1024, trace_tokens=768,  pool=24,  n_dev=4,
                         calib_n=32,  calib_len=256, prof_n=8,  prof_len=384, dev_len=512,
                         ppl_chunks=8,    sweep_ppl_chunks=4,  seeds=[42, 17],     replicate_configs=1),
        "quick":    dict(n_gsm=200,  n_math=60,  max_tokens_gsm=2048, max_tokens_math=3072, trace_tokens=2048, pool=96,  n_dev=12,
                         calib_n=128, calib_len=512, prof_n=16, prof_len=768, dev_len=1024,
                         ppl_chunks=40,   sweep_ppl_chunks=12, seeds=[42, 17],     replicate_configs=2),
        "standard": dict(n_gsm=300,  n_math=100, max_tokens_gsm=2048, max_tokens_math=4096, trace_tokens=2048, pool=128, n_dev=16,
                         calib_n=128, calib_len=512, prof_n=24, prof_len=768, dev_len=1024,
                         ppl_chunks=None, sweep_ppl_chunks=20, seeds=[42, 17, 73], replicate_configs=2),
        "full":     dict(n_gsm=1319, n_math=500, max_tokens_gsm=2048, max_tokens_math=4096, trace_tokens=2048, pool=192, n_dev=24,
                         calib_n=128, calib_len=512, prof_n=32, prof_len=1024, dev_len=1536,
                         ppl_chunks=None, sweep_ppl_chunks=30, seeds=[42, 17, 73], replicate_configs=3),
    }


    # ===================================================================================== setup
    import math, random, gc, copy, re, hashlib, platform, collections, traceback, urllib.request
    BASE = os.path.abspath(ARGS.out)
    RES = os.path.join(BASE, f"results_{PROFILE}")
    LOCAL = os.path.join(BASE, f"_work_{PROFILE}")                  # large intermediate files (quantized sets); safe to delete at the end
    QDIR = os.path.join(LOCAL, "qsets")
    for d in [RES, f"{RES}/gen", f"{RES}/sens", f"{RES}/figs", LOCAL, QDIR]:
        os.makedirs(d, exist_ok=True)

    class _Tee:
        """Copy everything printed to the console into results/run_log.txt (it is included in the final zip)."""
        def __init__(self, a, b): self.a, self.b = a, b
        def write(self, x):
            self.a.write(x); self.b.write(x); self.b.flush()
        def flush(self):
            self.a.flush(); self.b.flush()
        def isatty(self): return False
    _LOGF = open(os.path.join(RES, "run_log.txt"), "a", encoding="utf-8")
    sys.stdout, sys.stderr = _Tee(sys.__stdout__, _LOGF), _Tee(sys.__stderr__, _LOGF)
    os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")
    print("\n" + "=" * 100 + f"\nLWRSA run started {time.strftime('%Y-%m-%d %H:%M:%S')} | profile {PROFILE} | output {BASE}")
    print("Settings:", PROFILES[PROFILE])

    if os.name == "nt":       # keep Windows from sleeping during the run (released automatically when the script exits)
        try:
            import ctypes
            ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)
            print("Windows sleep is blocked while the run is active (the screen may still turn off).")
        except Exception as e:
            print("could not block sleep:", e)

    import numpy as np
    import torch, torch.nn.functional as F
    import transformers
    from transformers import AutoTokenizer, AutoModelForCausalLM, AutoConfig
    transformers.logging.set_verbosity_error()
    try:
        import datasets as _ds; _ds.disable_progress_bars(); _ds.logging.set_verbosity_error()
    except Exception:
        pass

    P = dict(PROFILES[PROFILE])
    if not torch.cuda.is_available():
        raise SystemExit("No CUDA GPU visible to PyTorch. Check the NVIDIA driver (run nvidia-smi).")
    DEV = "cuda"
    torch.manual_seed(0); np.random.seed(0); random.seed(0)
    torch.backends.cuda.matmul.allow_tf32 = False
    torch.backends.cudnn.allow_tf32 = False
    GPU_TOTAL_GB = torch.cuda.get_device_properties(0).total_memory / 1e9
    EVAL_CHUNK = 512 if GPU_TOTAL_GB >= 10 else 192        # logits chunk for KL / PPL (smaller on 6-8 GB GPUs)

    def jpath(name): return f"{RES}/{name}"
    def jsave(name, obj):
        tmp = jpath(name) + ".tmp"
        with open(tmp, "w") as f:
            json.dump(obj, f)
        os.replace(tmp, jpath(name))
    def jload(name, default=None):
        try:
            with open(jpath(name)) as f:
                return json.load(f)
        except Exception:
            return default

    TIMELINE = jload("timeline.json", [])
    class stage:
        """Context manager that times a stage and appends it to results/timeline.json."""
        def __init__(self, name): self.name = name
        def __enter__(self):
            self.t = time.time()
            print(f"\n▶ {self.name}  [{time.strftime('%H:%M:%S')}, {(time.time()-T_NOTEBOOK_START)/3600:.2f} h into this run]")
            return self
        def __exit__(self, et, ev, tb):
            dt = time.time() - self.t
            TIMELINE.append(dict(stage=self.name, seconds=round(dt, 1), ok=et is None, at=time.strftime("%Y-%m-%d %H:%M:%S")))
            jsave("timeline.json", TIMELINE)
            print(f"{'✔' if et is None else '✖'} {self.name}: {dt/60:.1f} min")
            return False

    def optional(fn, *a, **k):
        """Run a non-critical stage; on failure print the traceback and continue."""
        try:
            return fn(*a, **k)
        except Exception:
            print("⚠ optional stage failed — continuing. Traceback:")
            traceback.print_exc()
            torch.cuda.empty_cache()
            return None

    def _nvsmi():
        try:
            return subprocess.run(["nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv,noheader"],
                                  capture_output=True, text=True, timeout=20).stdout.strip()
        except Exception:
            return None

    gpu = torch.cuda.get_device_properties(0)
    ENV = dict(gpu=gpu.name, gpu_mem_gb=round(gpu.total_memory / 1e9, 2), nvidia_smi=_nvsmi(), torch=torch.__version__,
               transformers=transformers.__version__, cuda=torch.version.cuda, python=platform.python_version(),
               os=platform.platform(), cpu=platform.processor(), profile=PROFILE, settings=P,
               started=time.strftime("%Y-%m-%d %H:%M:%S"))
    ENV = {**jload("env.json", {}), **ENV}   # keep earlier-session info on resume
    ENV.setdefault("sessions", []); ENV["sessions"].append(time.strftime("%Y-%m-%d %H:%M:%S"))
    jsave("env.json", ENV)
    print(json.dumps({k: v for k, v in ENV.items() if k != "settings"}, indent=1))
    print("Results folder:", RES)


    # ===================================================================================== 3 · Download model and datasets; build prompts and leakage-free splits
    with stage("download_model_data"):
        from huggingface_hub import snapshot_download
        MODEL_DIR = snapshot_download(MODEL_ID, allow_patterns=["*.json", "*.safetensors", "*.txt", "*.model"])
        MODEL_REV = os.path.basename(os.path.normpath(MODEL_DIR))
        CFG = AutoConfig.from_pretrained(MODEL_DIR)
        tok = AutoTokenizer.from_pretrained(MODEL_DIR)
        EOS = tok.eos_token_id
        PAD = tok.pad_token_id if tok.pad_token_id is not None else EOS
        NL = CFG.num_hidden_layers

        def fetch_jsonl(url, tries=4):
            for i in range(tries):
                try:
                    with urllib.request.urlopen(url, timeout=60) as r:
                        return [json.loads(l) for l in r.read().decode("utf-8").splitlines() if l.strip()]
                except Exception as e:
                    print("retry", url, e); time.sleep(5 * (i + 1))
            raise RuntimeError("download failed: " + url)

        GH = "https://raw.githubusercontent.com/openai/grade-school-math/master/grade_school_math/data/"
        gsm_train, gsm_test = fetch_jsonl(GH + "train.jsonl"), fetch_jsonl(GH + "test.jsonl")
        from datasets import load_dataset
        math500 = [dict(r) for r in load_dataset("HuggingFaceH4/MATH-500", split="test")]
        SUBJECTS = ["algebra", "counting_and_probability", "geometry", "intermediate_algebra",
                    "number_theory", "prealgebra", "precalculus"]
        math_train = []
        for s_ in SUBJECTS:
            math_train += [dict(r) for r in load_dataset("EleutherAI/hendrycks_math", s_, split="train")]
        m500_problems = {r["problem"].strip() for r in math500}
        n_before = len(math_train)
        math_train = [r for r in math_train if r["problem"].strip() not in m500_problems]  # leakage guard
        try:
            wiki = load_dataset("Salesforce/wikitext", "wikitext-2-raw-v1")
        except Exception:
            wiki = load_dataset("wikitext", "wikitext-2-raw-v1")
        WIKI_TEST_IDS = torch.tensor(tok("\n\n".join(wiki["test"]["text"]), add_special_tokens=False)["input_ids"])
        WIKI_TRAIN_IDS = tok("\n\n".join(wiki["train"]["text"]), add_special_tokens=False)["input_ids"]

    SUFFIX = "\nPlease reason step by step, and put your final answer within \\boxed{}."
    def chat_ids(question):
        text = tok.apply_chat_template([{"role": "user", "content": question.strip() + SUFFIX}],
                                       tokenize=False, add_generation_prompt=True)
        return tok(text, add_special_tokens=False)["input_ids"]   # template already contains BOS and "<think>\n"

    def gsm_gold(ans): return ans.split("####")[-1].strip().replace(",", "")
    def pick(n_total, n, seed):
        idx = np.random.default_rng(seed).permutation(n_total)
        return sorted(idx[:min(n, n_total)].tolist())

    TEST = []
    for i in pick(len(gsm_test), P["n_gsm"], 0):
        TEST.append(dict(key=f"gsm{i}", ds="gsm8k", gold=gsm_gold(gsm_test[i]["answer"]), q=gsm_test[i]["question"]))
    for i in pick(len(math500), P["n_math"], 1):
        r = math500[i]
        TEST.append(dict(key=f"m500_{i}", ds="math500", gold=r["answer"], q=r["problem"],
                         level=r.get("level"), subject=r.get("subject")))
    for t_ in TEST:
        t_["ids"] = chat_ids(t_["q"])
        t_["mt"] = P["max_tokens_gsm"] if t_["ds"] == "gsm8k" else P["max_tokens_math"]
    CAP_LABEL = f"GSM8K {P['max_tokens_gsm']} / MATH {P['max_tokens_math']}"

    gp = np.random.default_rng(2).permutation(len(gsm_train))[:P["pool"] + P["n_dev"]].tolist()
    mp = np.random.default_rng(3).permutation(len(math_train))[:P["pool"] + P["n_dev"]].tolist()
    POOL_G, DEV_G = [f"gtr{i}" for i in gp[:P["pool"]]], [f"gtr{i}" for i in gp[P["pool"]:]]
    POOL_M, DEV_M = [f"mtr{i}" for i in mp[:P["pool"]]], [f"mtr{i}" for i in mp[P["pool"]:]]
    TRACE_ITEMS = ([dict(key=f"gtr{i}", ids=chat_ids(gsm_train[i]["question"])) for i in gp] +
                   [dict(key=f"mtr{i}", ids=chat_ids(math_train[i]["problem"])) for i in mp])

    jsave("splits.json", dict(model_revision=MODEL_REV, test=[t_["key"] for t_ in TEST], pool_gsm_train=POOL_G,
                              pool_math_train=POOL_M, dev_gsm_train=DEV_G, dev_math_train=DEV_M,
                              math_train_removed_overlap=n_before - len(math_train)))
    print(f"model revision {MODEL_REV} | layers {NL} | tie_word_embeddings {CFG.tie_word_embeddings}")
    print(f"GSM8K train/test {len(gsm_train)}/{len(gsm_test)} | MATH-500 {len(math500)} | MATH-train {len(math_train)} "
          f"(removed {n_before-len(math_train)} overlapping with MATH-500)")
    print(f"TEST: {sum(t_['ds']=='gsm8k' for t_ in TEST)} GSM8K + {sum(t_['ds']=='math500' for t_ in TEST)} MATH-500 "
          f"| trace prompts {len(TRACE_ITEMS)} | WikiText-2 test tokens {len(WIKI_TEST_IDS)}")
    print("Example prompt:\n" + tok.decode(TEST[0]["ids"]))


    # ===================================================================================== 5 · Quantization library: RTN, GPTQ, AWQ (from scratch, per-block bit-widths) + memory accounting
    # Simulated ("fake") quantization: weights are quantized to integer codes with fp16 group scales and
    # integer zero-points, then de-quantized back to fp16 for evaluation. The integer codes/scales are stored,
    # so every number below corresponds to an exactly specified low-bit model. Embeddings, lm_head,
    # norms and biases stay fp16 (standard practice for weight-only PTQ).
    LIN = ["self_attn.q_proj", "self_attn.k_proj", "self_attn.v_proj", "self_attn.o_proj",
           "mlp.gate_proj", "mlp.up_proj", "mlp.down_proj"]
    H_, I_, V_ = CFG.hidden_size, CFG.intermediate_size, CFG.vocab_size
    KV_ = CFG.num_key_value_heads * (H_ // CFG.num_attention_heads)
    SHAPES = {"self_attn.q_proj": (H_, H_), "self_attn.k_proj": (KV_, H_), "self_attn.v_proj": (KV_, H_),
              "self_attn.o_proj": (H_, H_), "mlp.gate_proj": (I_, H_), "mlp.up_proj": (I_, H_), "mlp.down_proj": (H_, I_)}
    LIN_PER_BLOCK = sum(o * i for o, i in SHAPES.values())
    OTHER_PARAMS = V_ * H_ * (1 if CFG.tie_word_embeddings else 2) + NL * (3 * H_ + 2 * KV_) + H_

    def bpw(b, gs=128):
        """Effective bits/weight: b-bit code + (fp16 scale + b-bit zero-point) per group of gs weights."""
        return 16.0 if b >= 16 else b + (16 + b) / gs
    def weight_gb(bits, gss):
        return (OTHER_PARAMS * 16 + sum(LIN_PER_BLOCK * bpw(b, g) for b, g in zip(bits, gss))) / 8 / 1e9
    print(f"params: linear {NL*LIN_PER_BLOCK/1e9:.3f}B + other {OTHER_PARAMS/1e9:.3f}B | "
          f"FP16 {weight_gb([16]*NL,[128]*NL):.2f} GB, W4g128 {weight_gb([4]*NL,[128]*NL):.2f} GB, "
          f"W3g128 {weight_gb([3]*NL,[128]*NL):.2f} GB")

    # ---------------------------------------------------------------- models
    REF = WORK = None
    STATE = None
    SETCACHE = collections.OrderedDict()
    def blocks(m): return m.model.layers
    def free_models():
        global REF, WORK, STATE
        REF = WORK = None; STATE = None
        SETCACHE.clear(); gc.collect(); torch.cuda.empty_cache()
    def ensure_models():
        """WORK = the FP16 model on the GPU whose block weights are swapped in place;
        REF = CPU copy of the original FP16 linear weights of every block (so only one model occupies GPU memory)."""
        global REF, WORK, STATE
        if WORK is not None:
            return
        WORK = load_hf(MODEL_DIR)
        for p_ in WORK.parameters():
            p_.requires_grad_(False)
        REF = [{nm: blocks(WORK)[l].get_submodule(nm).weight.data.to("cpu", copy=True) for nm in LIN} for l in range(NL)]
        STATE = [None] * NL

    # ---------------------------------------------------------------- quantizer primitives
    def find_params(x, bits):
        """Asymmetric min-max over the last dim (zero always representable, as in GPTQ)."""
        maxq = 2 ** bits - 1
        xmin = x.amin(-1).clamp(max=0); xmax = x.amax(-1).clamp(min=0)
        both0 = (xmin == 0) & (xmax == 0)
        xmin = torch.where(both0, -torch.ones_like(xmin), xmin); xmax = torch.where(both0, torch.ones_like(xmax), xmax)
        scale = ((xmax - xmin) / maxq).clamp(min=1e-6).half().float()      # stored as fp16
        zero = torch.round(-xmin / scale).clamp(0, maxq)
        return scale, zero

    def rtn_lastdim(x, bits):
        scale, zero = find_params(x, bits)
        q = torch.clamp(torch.round(x / scale[..., None]) + zero[..., None], 0, 2 ** bits - 1)
        return q, scale, zero, (q - zero[..., None]) * scale[..., None]

    def pack_codes(q, bits):
        """uint8 codes; two 4-bit (or 3-bit) codes per byte when bits <= 4 (halves RAM/disk of stored sets)."""
        q = q.to(torch.uint8)
        if bits <= 4:
            q = q[:, 0::2] | (q[:, 1::2] << 4)
        return q.contiguous().cpu()
    def unpack_codes(e):
        p = e["q"].to(DEV)
        if e.get("packed"):
            p = torch.stack([p & 15, p >> 4], -1).reshape(p.shape[0], -1)
        return p.float()

    def rtn_entry(W, bits, gs, clip_max=None):
        out_, in_ = W.shape
        Wg = W.reshape(out_, in_ // gs, gs)
        if clip_max is not None:
            Wg = torch.maximum(torch.minimum(Wg, clip_max), -clip_max)
        q, scale, zero, deq = rtn_lastdim(Wg, bits)
        e = dict(q=pack_codes(q.reshape(out_, in_), bits), scale=scale.half().cpu(), zero=zero.to(torch.uint8).cpu(),
                 g_idx=None, gs=gs, bits=bits, in_scale=None, out_scale=None, packed=bits <= 4)
        return e, deq.reshape(out_, in_)

    def dequant(e):
        q = unpack_codes(e)
        gi = e["g_idx"].to(DEV).long() if e["g_idx"] is not None else torch.arange(q.shape[1], device=DEV) // e["gs"]
        s, z = e["scale"].to(DEV).float(), e["zero"].to(DEV).float()
        W = (q - z[:, gi]) * s[:, gi]
        if e.get("out_scale") is not None:
            W = W * e["out_scale"].to(DEV).float()[:, None]
        if e.get("in_scale") is not None:
            W = W / e["in_scale"].to(DEV).float()[None, :]
        return W.half()

    # ---------------------------------------------------------------- calibration plumbing
    class _Stop(Exception): pass
    @torch.no_grad()
    def capture_inputs(model, chunks, bs=8):
        """Capture hidden states entering block 0 (and the kwargs the model passes to every block)."""
        hs, kw = [], {}
        def pre(mod, args, kwargs):
            h = args[0] if len(args) else kwargs["hidden_states"]
            hs.append(h.detach().clone())
            if not kw:
                kw.update({k: v for k, v in kwargs.items() if k != "hidden_states"})
            raise _Stop
        hd = blocks(model)[0].register_forward_pre_hook(pre, with_kwargs=True)
        try:
            for i in range(0, len(chunks), bs):
                try:
                    model(input_ids=chunks[i:i + bs].to(DEV), use_cache=False)
                except _Stop:
                    pass
        finally:
            hd.remove()
        return hs, kw
    def run_layer(layer, h, kw):
        o = layer(h, **kw)
        return o[0] if isinstance(o, (tuple, list)) else o

    GPTQ_GROUPS = {"self_attn.q_proj": ["self_attn.q_proj", "self_attn.k_proj", "self_attn.v_proj"],
                   "self_attn.o_proj": ["self_attn.o_proj"],
                   "mlp.gate_proj": ["mlp.gate_proj", "mlp.up_proj"], "mlp.down_proj": ["mlp.down_proj"]}

    # ---------------------------------------------------------------- GPTQ
    # Run 1 showed GPTQ was limited by Python/kernel-launch overhead in the column loop (≈9 min per model on a T4).
    # v2: (i) linears sharing an input (q/k/v, gate/up) are quantized as one row-concatenated matrix (GPTQ treats rows
    # independently given the shared Hessian, so this is mathematically identical); (ii) a leaner in-place column loop;
    # (iii) each 128-column block is replayed as a CUDA graph. The graph path is verified against the eager path on the
    # GPU before use and disabled automatically if they differ.
    USE_CUDA_GRAPHS = True
    _GRAPHS = {}
    def _sync():
        if str(DEV).startswith("cuda"):
            torch.cuda.synchronize()

    def _gptq_block(W1, H1, Err, S, Z, bits, gs):
        """Quantize the columns of one lazy-batch block in place: W1 <- dequantized weights, Err <- scaled errors."""
        maxq = 2 ** bits - 1
        s_ = z_ = None
        B = W1.shape[1]
        for i in range(B):
            if i % gs == 0:
                s_, z_ = find_params(W1[:, i:i + gs], bits)      # grid from current, error-updated weights
                S[:, i // gs].copy_(s_); Z[:, i // gs].copy_(z_)
            w = W1[:, i]
            wq = (torch.round(w / s_).add_(z_).clamp_(0, maxq) - z_).mul_(s_)
            err = (w - wq).div_(H1[i, i])
            if i + 1 < B:
                W1[:, i + 1:].addr_(err, H1[i, i + 1:], alpha=-1)
            W1[:, i].copy_(wq)
            Err[:, i].copy_(err)

    class _GraphBlock:
        def __init__(self, rows, bits, gs, B=128):
            self.W1 = torch.randn(rows, B, device=DEV); self.H1 = torch.eye(B, device=DEV)
            self.Err = torch.zeros(rows, B, device=DEV)
            self.S = torch.zeros(rows, B // gs, device=DEV); self.Z = torch.zeros_like(self.S)
            self.bits, self.gs = bits, gs
            st = torch.cuda.Stream(); st.wait_stream(torch.cuda.current_stream())
            with torch.cuda.stream(st):
                for _ in range(2):
                    _gptq_block(self.W1, self.H1, self.Err, self.S, self.Z, bits, gs)
            torch.cuda.current_stream().wait_stream(st)
            self.g = torch.cuda.CUDAGraph()
            with torch.cuda.graph(self.g):
                _gptq_block(self.W1, self.H1, self.Err, self.S, self.Z, bits, gs)
        def run(self, W1, H1):
            self.W1.copy_(W1); self.H1.copy_(H1); self.g.replay()
            return self.W1.clone(), self.Err.clone(), self.S.clone(), self.Z.clone()

    def _random_case(rows, B=128):
        A = torch.randn(B, 4 * B, device=DEV)
        H = A @ A.T / (4 * B) + 0.01 * torch.eye(B, device=DEV)
        return torch.randn(rows, B, device=DEV) * 0.02, torch.linalg.cholesky(torch.cholesky_inverse(torch.linalg.cholesky(H)), upper=True)

    def _block_runner(rows, bits, gs, B=128):
        """Return a function (W1, H1) -> (Wq1, Err1, S1, Z1); CUDA-graph backed when verified."""
        global USE_CUDA_GRAPHS
        def eager(W1, H1):
            W1 = W1.clone(); Err = torch.zeros_like(W1)
            S = torch.zeros(W1.shape[0], B // gs, device=W1.device); Z = torch.zeros_like(S)
            _gptq_block(W1, H1, Err, S, Z, bits, gs)
            return W1, Err, S, Z
        if not (USE_CUDA_GRAPHS and str(DEV).startswith("cuda")):
            return eager
        key = (rows, bits, gs)
        if key not in _GRAPHS:
            try:
                gb = _GraphBlock(rows, bits, gs, B)
                W1, H1 = _random_case(rows, B)
                a, b = gb.run(W1, H1), eager(W1, H1)
                ok = all(torch.allclose(x, y, rtol=1e-4, atol=1e-6) for x, y in zip(a, b))
                if not ok:
                    raise RuntimeError("graph/eager mismatch")
                _GRAPHS[key] = gb
            except Exception as ex:
                print(f"  CUDA-graph GPTQ disabled ({ex}); using the eager loop")
                USE_CUDA_GRAPHS = False
                return eager
        return _GRAPHS[key].run

    def gptq_weight(W16, H, bits, gs, act_order=True, damp=0.01, blocksize=128):
        """GPTQ (Frantar et al., ICLR 2023): column-wise OBS quantization with lazy batch updates,
        Cholesky inverse Hessian, activation ordering and grouped asymmetric min-max grids."""
        W = W16.float().clone(); W0 = W.clone(); H0 = H; H = H.clone()
        out_, n = W.shape; maxq = 2 ** bits - 1
        dead = torch.diag(H) == 0
        H[dead, dead] = 1; W[:, dead] = 0
        perm = None
        if act_order:
            perm = torch.argsort(torch.diag(H), descending=True)
            W, H = W[:, perm], H[perm][:, perm]
        idx = torch.arange(n, device=W.device)
        dmp = damp * torch.mean(torch.diag(H))
        Hinv = None
        for attempt in range(6):
            try:
                Hd = H.clone(); Hd[idx, idx] += dmp * (10 ** attempt)
                Hinv = torch.linalg.cholesky(torch.cholesky_inverse(torch.linalg.cholesky(Hd)), upper=True)
                break
            except Exception:
                continue
        if Hinv is None:
            raise RuntimeError("GPTQ: Hessian not positive definite")
        Wq = torch.zeros_like(W)
        S = torch.zeros(out_, n // gs, device=W.device); Z = torch.zeros_like(S)
        run = _block_runner(out_, bits, gs, blocksize)
        for i1 in range(0, n, blocksize):
            i2 = min(i1 + blocksize, n)
            Wq1, Err1, S1, Z1 = run(W[:, i1:i2], Hinv[i1:i2, i1:i2].contiguous())
            Wq[:, i1:i2] = Wq1
            S[:, i1 // gs:i2 // gs] = S1; Z[:, i1 // gs:i2 // gs] = Z1
            if i2 < n:
                W[:, i2:] -= Err1 @ Hinv[i1:i2, i2:]
        gp = torch.arange(n, device=W.device) // gs                       # group of each (permuted) column
        Q = torch.clamp(torch.round(Wq / S[:, gp]) + Z[:, gp], 0, maxq)   # exact integer codes of Wq
        g_idx = None
        if perm is not None:
            inv = torch.argsort(perm)
            Q, Wq = Q[:, inv], Wq[:, inv]
            g_idx = gp[inv]
        D = W0 - Wq
        num = ((D @ H0) * D).sum().item(); den = ((W0 @ H0) * W0).sum().item()
        return Q, Wq, S, Z, g_idx, num, den

    def _split_entries(names, shapes_out, Q, S, Z, g_idx, bits, gs):
        ent, r0 = {}, 0
        for nm, o in zip(names, shapes_out):
            ent[nm] = dict(q=pack_codes(Q[r0:r0 + o], bits), scale=S[r0:r0 + o].half().cpu(),
                           zero=Z[r0:r0 + o].to(torch.uint8).cpu(),
                           g_idx=None if g_idx is None else g_idx.to(torch.int16).cpu(),
                           gs=gs, bits=bits, in_scale=None, out_scale=None, packed=bits <= 4)
            r0 += o
        return ent

    @torch.no_grad()
    def quant_gptq(bits_list, gs, chunks, bs=8):
        """Sequential block-wise GPTQ: block l is calibrated on outputs of the already-quantized blocks < l."""
        hs, kw = capture_inputs(WORK, chunks, bs)
        res = {"blocks": [], "wrecon": []}
        t_h = t_q = 0.0
        for l, layer in enumerate(blocks(WORK)):
            b = bits_list[l]
            if b >= 16:
                res["blocks"].append(None); res["wrecon"].append(0.0)
                hs = [run_layer(layer, h, kw) for h in hs]; continue
            t0 = time.time()
            Hs, cnt = {}, {}
            def mk(key):
                def hook(mod, inp, out):
                    x = inp[0].reshape(-1, inp[0].shape[-1]).float()
                    if key not in Hs:
                        Hs[key] = torch.zeros(x.shape[1], x.shape[1], device=DEV); cnt[key] = 0
                    Hs[key].addmm_(x.T, x); cnt[key] += x.shape[0]
                return hook
            hds = [layer.get_submodule(k).register_forward_hook(mk(k)) for k in GPTQ_GROUPS]
            for h in hs:
                run_layer(layer, h, kw)
            for hd in hds:
                hd.remove()
            _sync(); t1 = time.time(); t_h += t1 - t0
            ent, num, den = {}, 0.0, 0.0
            for key, names in GPTQ_GROUPS.items():
                lins = [layer.get_submodule(nm) for nm in names]
                Wcat = torch.cat([ln.weight.data for ln in lins], 0)
                Q, Wq, S, Z, g_idx, n_, d_ = gptq_weight(Wcat, Hs[key] / cnt[key], b, gs)
                r0 = 0
                for ln in lins:
                    o = ln.weight.shape[0]; ln.weight.data.copy_(Wq[r0:r0 + o].half()); r0 += o
                ent.update(_split_entries(names, [ln.weight.shape[0] for ln in lins], Q, S, Z, g_idx, b, gs))
                num += n_; den += d_
            Hs.clear()
            _sync(); t_q += time.time() - t1
            res["blocks"].append(ent); res["wrecon"].append(num / max(den, 1e-12))
            hs = [run_layer(layer, h, kw) for h in hs]
        _GRAPHS.clear()
        res["timing"] = dict(hessian_s=round(t_h, 1), quant_s=round(t_q, 1), cuda_graphs=bool(USE_CUDA_GRAPHS and str(DEV).startswith("cuda")))
        return res

    # ---------------------------------------------------------------- AWQ
    def awq_clip(W, X, bits, gs, n_grid=20, max_shrink=0.5, ob=512):
        """AWQ weight-clipping search: per (row, group) max-abs shrink minimizing output MSE on sampled tokens."""
        out_, in_ = W.shape; G = in_ // gs
        x = X.reshape(-1, G, gs)
        best_all = []
        for o0 in range(0, out_, ob):
            w = W[o0:o0 + ob].reshape(-1, G, gs)
            org_max = w.abs().amax(-1, keepdim=True)
            best = org_max.clone(); min_err = torch.full_like(org_max, float("inf"))
            org_out = torch.einsum("ngk,bgk->bng", x, w)
            for i in range(int(max_shrink * n_grid)):
                mx = org_max * (1 - i / n_grid)
                wc = torch.maximum(torch.minimum(w, mx), -mx)
                deq = rtn_lastdim(wc, bits)[3]
                err = (torch.einsum("ngk,bgk->bng", x, deq) - org_out).pow(2).mean(1)[..., None]
                m = err < min_err
                min_err[m] = err[m]; best[m] = mx[m]
            best_all.append(best)
        return torch.cat(best_all, 0)

    MMDT = torch.float16 if str(DEV).startswith("cuda") else torch.float32   # fp16 tensor cores on GPU
    AWQ_SCALE_GROUPS = [("self_attn.q_proj", ["self_attn.q_proj", "self_attn.k_proj", "self_attn.v_proj"]),  # folds into input_layernorm
                        ("mlp.gate_proj", ["mlp.gate_proj", "mlp.up_proj"]),                                # folds into post_attention_layernorm
                        ("mlp.down_proj", ["mlp.down_proj"])]                                                # folds into up_proj rows
    INPUT_KEY = {"self_attn.q_proj": "self_attn.q_proj", "self_attn.k_proj": "self_attn.q_proj", "self_attn.v_proj": "self_attn.q_proj",
                 "self_attn.o_proj": "self_attn.o_proj", "mlp.gate_proj": "mlp.gate_proj", "mlp.up_proj": "mlp.gate_proj",
                 "mlp.down_proj": "mlp.down_proj"}

    @torch.no_grad()
    def quant_awq(bits_list, gs, chunks, n_grid=20, n_tok=2048, n_clip_tok=512, bs=8, seed=0):
        """AWQ (Lin et al., MLSys 2024): activation-aware per-channel scale search (s = mean|x|^alpha) followed by
        clipping search. Scales are only applied where they can be folded into a preceding op, as in AutoAWQ
        (v->o is skipped because of grouped-query attention). Inputs of each block are FP16 (AutoAWQ convention)."""
        hs, kw = capture_inputs(WORK, chunks, bs)
        gen = torch.Generator(device="cpu").manual_seed(seed)
        res = {"blocks": [], "wrecon": [], "alpha": []}
        keys = sorted(set(INPUT_KEY.values()))
        for l, layer in enumerate(blocks(WORK)):
            b = bits_list[l]
            absum, cnt, samp = {}, {}, {k: [] for k in keys}
            per_batch = max(1, n_tok // len(hs))
            def mk(key):
                def hook(mod, inp, out):
                    x = inp[0].reshape(-1, inp[0].shape[-1]).float()
                    absum[key] = absum.get(key, 0) + x.abs().sum(0); cnt[key] = cnt.get(key, 0) + x.shape[0]
                    idx = torch.randint(0, x.shape[0], (per_batch,), generator=gen).to(x.device)
                    samp[key].append(x[idx].half())
                return hook
            hds = [layer.get_submodule(k).register_forward_hook(mk(k)) for k in keys]
            outs = [run_layer(layer, h, kw) for h in hs]
            for hd in hds:
                hd.remove()
            if b >= 16:
                res["blocks"].append(None); res["wrecon"].append(0.0); res["alpha"].append(None); hs = outs; continue
            X = {k: torch.cat(samp[k]).float() for k in keys}
            xmean = {k: absum[k] / cnt[k] for k in keys}
            Wd = {nm: layer.get_submodule(nm).weight.data.float() for nm in LIN}
            s, alphas = {}, {}
            for key, names in AWQ_SCALE_GROUPS:
                Wc = torch.cat([Wd[nm] for nm in names], 0)
                x = X[key]; xh = x.to(MMDT); yref = (xh @ Wc.to(MMDT).T).float()
                best = (float("inf"), None, None)
                for r in range(n_grid):
                    a = r / n_grid
                    sc = xmean[key].pow(a).clamp(min=1e-4)
                    sc = (sc / (sc.max() * sc.min()).sqrt()).half().float()
                    Wq = rtn_entry(Wc * sc[None, :], b, gs)[1] / sc[None, :]
                    err = (((xh @ Wq.to(MMDT).T).float() - yref) ** 2).mean().item()
                    if err < best[0]:
                        best = (err, a, sc)
                for nm in names:
                    s[nm] = best[2]
                alphas[key] = best[1]
                del yref
            s_down = s["mlp.down_proj"]
            ent, num, den = {}, 0.0, 0.0
            for nm in LIN:
                Wm = Wd[nm] * s[nm][None, :] if nm in s else Wd[nm]
                if nm == "mlp.up_proj":
                    Wm = Wm / s_down[:, None]
                xin = X[INPUT_KEY[nm]] / s[nm][None, :] if nm in s else X[INPUT_KEY[nm]]
                clip = None if nm in ("self_attn.q_proj", "self_attn.k_proj") else awq_clip(Wm, xin[:n_clip_tok], b, gs)
                e, _ = rtn_entry(Wm, b, gs, clip_max=clip)
                if nm in s:
                    e["in_scale"] = s[nm].half().cpu()
                if nm == "mlp.up_proj":
                    e["out_scale"] = s_down.half().cpu()
                Weff = dequant(e)
                x0 = X[INPUT_KEY[nm]]
                num += ((x0 @ (Weff.float() - Wd[nm]).T) ** 2).sum().item(); den += ((x0 @ Wd[nm].T) ** 2).sum().item()
                layer.get_submodule(nm).weight.data.copy_(Weff); ent[nm] = e
            res["blocks"].append(ent); res["wrecon"].append(num / max(den, 1e-12)); res["alpha"].append(alphas)
            hs = outs
            del X, Wd
        return res

    @torch.no_grad()
    def quant_rtn(bits_list, gs):
        res = {"blocks": [], "wrecon": []}
        for l, layer in enumerate(blocks(WORK)):
            if bits_list[l] >= 16:
                res["blocks"].append(None); res["wrecon"].append(0.0); continue
            ent = {}
            for nm in LIN:
                lin = layer.get_submodule(nm)
                e, Wq = rtn_entry(lin.weight.data.float(), bits_list[l], gs)
                lin.weight.data.copy_(Wq.half()); ent[nm] = e
            res["blocks"].append(ent); res["wrecon"].append(float("nan"))
        return res

    # ---------------------------------------------------------------- quantized-set registry (lazy, cached on local disk)
    QRECIPES, QCACHE, QCACHE_MAX = {}, collections.OrderedDict(), 3
    def register(tag, method, bits, gs, calib=None, seed=None):
        QRECIPES[tag] = dict(method=method, bits=list(bits), gs=gs, calib=calib, seed=seed)
        return tag
    def utag(method, b, gs=128, seed=42, calib="reason"):
        """Tag of a uniform b-bit set (registers the recipe on first use)."""
        if method == "rtn":
            return register(f"rtn_w{b}g{gs}", "rtn", [b] * NL, gs)
        tag = f"{method}_w{b}g{gs}_s{seed}" + ("" if calib == "reason" else f"_{calib}")
        return register(tag, method, [b] * NL, gs, calib, seed)
    def mtag(method, bits, seed=42, gs=128):
        """Tag of a true mixed-precision set: re-quantized sequentially with this per-block bit map."""
        h = hashlib.md5(json.dumps(list(map(int, bits))).encode()).hexdigest()[:8]
        return register(f"{method}_mix{h}_s{seed}", method, bits, gs, "reason", seed)

    import threading
    _SAVERS = []
    def _bg_save(obj, path):
        """Write a quantized set to local disk in a background thread (run 1 lost ~1 min per set to blocking saves)."""
        def job():
            torch.save(obj, path + ".tmp"); os.replace(path + ".tmp", path)
        t_ = threading.Thread(target=job, daemon=True); t_.start(); _SAVERS.append(t_)
    def _join_saves():
        for t_ in _SAVERS:
            t_.join()
        _SAVERS.clear()

    def build_qset(tag):
        r = QRECIPES[tag]
        ensure_models(); apply_assign([None] * NL)
        t0 = time.time()
        if r["method"] == "rtn":
            res = quant_rtn(r["bits"], r["gs"])
        else:
            chunks = calib_chunks(r["calib"], r["seed"])
            res = (quant_gptq if r["method"] == "gptq" else quant_awq)(r["bits"], r["gs"], chunks)
        res["meta"] = dict(r, tag=tag, seconds=time.time() - t0)
        _bg_save(res, f"{QDIR}/{tag}.pt")
        for l in range(NL):
            STATE[l] = tag
        QCACHE[tag] = res; QCACHE.move_to_end(tag)
        while len(QCACHE) > QCACHE_MAX:
            QCACHE.popitem(last=False)
        qm = jload("qsets_meta.json", {}); qm[tag] = dict(r, seconds=round(time.time() - t0, 1), timing=res.get("timing"),
                                                           wrecon=[float(x) for x in res["wrecon"]])
        jsave("qsets_meta.json", qm)
        print(f"  built {tag} in {(time.time()-t0)/60:.1f} min  {res.get('timing', '')}")
        return res

    def qset_get(tag):
        if tag in QCACHE:
            QCACHE.move_to_end(tag); return QCACHE[tag]
        _join_saves()
        if not os.path.exists(f"{QDIR}/{tag}.pt"):
            return build_qset(tag)
        res = torch.load(f"{QDIR}/{tag}.pt", weights_only=False)
        QCACHE[tag] = res
        while len(QCACHE) > QCACHE_MAX:
            QCACHE.popitem(last=False)
        return res

    @torch.no_grad()
    def apply_assign(assign):
        """Set every block of WORK to the weights of the given set tag (None = FP16). Only changed blocks are copied."""
        ensure_models()
        for t_ in sorted({a for a in assign if a is not None}):
            if t_ not in QCACHE:
                _join_saves()
            if t_ not in QCACHE and not os.path.exists(f"{QDIR}/{t_}.pt"):
                build_qset(t_)
        for l, t_ in enumerate(assign):
            if STATE[l] == t_:
                continue
            bw = blocks(WORK)[l]
            entry = None if t_ is None else qset_get(t_)["blocks"][l]
            for nm in LIN:
                dst = bw.get_submodule(nm).weight.data
                dst.copy_(REF[l][nm] if entry is None else dequant(entry[nm]))
            STATE[l] = t_


    # ===================================================================================== 6 · Calibration data, evaluation sets, teacher-forced KL, WikiText-2 perplexity
    def calib_problem_keys(seed):
        rng = np.random.default_rng(seed); k = min(64, P["pool"])
        return ([POOL_G[i] for i in rng.permutation(len(POOL_G))[:k]],
                [POOL_M[i] for i in rng.permutation(len(POOL_M))[:k]])

    _CALIB = {}
    def calib_chunks(kind, seed):
        """128 x 512-token chunks. kind='reason': packed FP16 reasoning traces of the seed's 64 GSM8K-train +
        64 MATH-train problems (self-generated calibration). kind='wiki': WikiText-2 train (generic-text ablation)."""
        key = (kind, seed)
        if key in _CALIB:
            return _CALIB[key]
        L, n = P["calib_len"], P["calib_n"]
        if kind == "reason":
            g, m = calib_problem_keys(seed); stream = []
            for k_ in g + m:
                stream += TRACES[k_]["prompt"] + TRACES[k_]["resp"] + [EOS]
        else:
            stream = WIKI_TRAIN_IDS
        rng = np.random.default_rng(seed + 1000)
        nfull = len(stream) // L
        starts = (rng.permutation(nfull)[:n] * L) if nfull >= n else rng.integers(0, len(stream) - L, n)
        _CALIB[key] = torch.tensor([stream[s:s + L] for s in starts], dtype=torch.long)
        return _CALIB[key]

    def seqset(name):
        """Teacher-forced sequences (ids, start). KL/NLL are measured on positions >= start (the reasoning trace)."""
        if name == "wiki_prof":
            rng = np.random.default_rng(7); L = P["prof_len"]
            st = rng.integers(0, len(WIKI_TRAIN_IDS) - L, P["prof_n"])
            return [(WIKI_TRAIN_IDS[s:s + L], 1) for s in st]
        if name.startswith("prof_s"):
            g, m = calib_problem_keys(int(name[6:])); h = P["prof_n"] // 2
            keys, L = g[:h] + m[:h], P["prof_len"]
        elif name == "dev":
            keys, L = DEV_G + DEV_M, P["dev_len"]
        else:
            raise KeyError(name)
        out = []
        for k_ in keys:
            pr = TRACES[k_]["prompt"]; ids = (pr + TRACES[k_]["resp"])[:L]
            if len(ids) - len(pr) >= 8:
                out.append((ids, len(pr)))
        return out

    @torch.no_grad()
    def get_set(name):
        """Cache reference (FP16) final hidden states so each evaluation needs only one forward of WORK."""
        if name in SETCACHE:
            SETCACHE.move_to_end(name); return SETCACHE[name]
        ensure_models(); data = []
        prev = list(STATE); apply_assign([None] * NL)
        for ids, start in seqset(name):
            x = torch.tensor(ids, device=DEV)
            h = WORK.model(input_ids=x[None], use_cache=False).last_hidden_state[0, start - 1:-1].contiguous()
            data.append((x, start, h, x[start:]))
        apply_assign(prev)
        SETCACHE[name] = data
        while len(SETCACHE) > 4:
            SETCACHE.popitem(last=False)
        return data

    @torch.no_grad()
    def kl_eval(name, chunk=None):
        chunk = chunk or EVAL_CHUNK
        """Per sequence: mean token KL(P_FP16 || P_quant), top-1 agreement, and NLL of the FP16 trace tokens."""
        data = get_set(name)
        kl, ag, nll = [], [], []
        for x, start, href, tgt in data:
            h = WORK.model(input_ids=x[None], use_cache=False).last_hidden_state[0, start - 1:-1]
            k_ = a_ = n_ = 0.0
            for c in range(0, h.shape[0], chunk):
                lr = torch.log_softmax(WORK.lm_head(href[c:c + chunk]).float(), -1)
                lw = torch.log_softmax(WORK.lm_head(h[c:c + chunk]).float(), -1)
                k_ += (lr.exp() * (lr - lw)).sum().item()
                a_ += (lr.argmax(-1) == lw.argmax(-1)).sum().item()
                n_ += -lw.gather(-1, tgt[c:c + chunk, None]).sum().item()
            T = h.shape[0]
            kl.append(k_ / T); ag.append(a_ / T); nll.append(n_ / T)
        return dict(kl=np.array(kl), agree=np.array(ag), nll=np.array(nll))

    @torch.no_grad()
    def wiki_ppl(n_chunks=None, L=2048, chunk=None):
        chunk = chunk or EVAL_CHUNK
        nch = len(WIKI_TEST_IDS) // L
        if n_chunks:
            nch = min(nch, n_chunks)
        tot, cnt = 0.0, 0
        for i in range(nch):
            x = WIKI_TEST_IDS[i * L:(i + 1) * L][None].to(DEV)
            h = WORK.model(input_ids=x, use_cache=False).last_hidden_state[0, :-1]
            for c in range(0, L - 1, chunk):
                tot += F.cross_entropy(WORK.lm_head(h[c:c + chunk]).float(), x[0, 1 + c:1 + c + chunk], reduction="sum").item()
            cnt += L - 1
        return math.exp(tot / cnt)

    def proxy_row(name, assign, bits, gss, method, ppl_chunks=0):
        """Dev-split proxy metrics for one configuration. ppl_chunks: 0 = skip PPL, None = full test set."""
        apply_assign(assign)
        k = kl_eval("dev")
        r = dict(name=name, method=method, bits=[int(b) for b in bits], gs=[int(g) for g in gss],
                 bpw=float(np.mean([bpw(b, g) for b, g in zip(bits, gss)])), gb=weight_gb(bits, gss),
                 dev_kl=float(k["kl"].mean()), dev_kl_se=float(k["kl"].std(ddof=1) / math.sqrt(len(k["kl"]))),
                 dev_agree=float(k["agree"].mean()), dev_nll=float(k["nll"].mean()), dev_kl_per_seq=k["kl"].tolist())
        if ppl_chunks != 0:
            r["ppl"] = wiki_ppl(ppl_chunks); r["ppl_chunks"] = ppl_chunks or "all"
        if not np.isfinite(r["dev_kl"]):
            print(f"⚠ non-finite KL for {name} (fp16 overflow?)")
        return r

    PROXY = {}
    def proxy(seed, name, assign, bits, gss, method, ppl_chunks=0, show=True):
        """Cached proxy evaluation (results/proxy_s<seed>.json)."""
        fn = f"proxy_s{seed}.json"
        if seed not in PROXY:
            PROXY[seed] = jload(fn, {})
        if name not in PROXY[seed]:
            PROXY[seed][name] = proxy_row(name, assign, bits, gss, method, ppl_chunks)
            jsave(fn, PROXY[seed])
        r = PROXY[seed][name]
        if show:
            print(f"  {name:<34} bpw {r['bpw']:.3f}  {r['gb']:.3f} GB  devKL {r['dev_kl']:.4f}±{r['dev_kl_se']:.4f}  "
                  f"agree {100*r['dev_agree']:.1f}%" + (f"  PPL {r['ppl']:.3f}" if "ppl" in r else ""))
        return r


    # ===================================================================================== generation engine
    # vLLM does not run on native Windows, so generation uses a small continuous-batching greedy decoder written in
    # plain PyTorch for the Qwen2 architecture. It reads the weights of the in-memory model directly (no checkpoint
    # export) and keeps a fixed number of sequence "slots" busy: when one answer finishes, the next prompt is
    # prefilled into its slot. Its outputs are checked against Hugging Face `generate` before first use; if the check
    # fails, the script falls back to (much slower) batched Hugging Face generation.
    def load_hf(path):
        from packaging import version
        kw = dict(attn_implementation="sdpa", low_cpu_mem_usage=True)
        if version.parse(transformers.__version__) >= version.parse("4.56"):
            kw["dtype"] = torch.float16
        else:
            kw["torch_dtype"] = torch.float16
        m = AutoModelForCausalLM.from_pretrained(path, **kw)
        return m.to(DEV).half().eval()

    def _rms(x, w, eps):
        xf = x.float()
        xf = xf * torch.rsqrt(xf.pow(2).mean(-1, keepdim=True) + eps)
        return w * xf.to(x.dtype)

    def _rope(x, cos, sin):
        h = x.shape[-1] // 2
        return x * cos + torch.cat((-x[..., h:], x[..., :h]), -1) * sin

    class Engine:
        """Greedy continuous-batching decoder for a Hugging Face Qwen2ForCausalLM held in memory."""
        def __init__(self, model, max_len, slots):
            c = model.config
            self.m, self.S, self.Lmax = model, slots, max_len
            self.nh, self.kvh = c.num_attention_heads, c.num_key_value_heads
            self.d = getattr(c, "head_dim", None) or c.hidden_size // c.num_attention_heads
            self.g, self.eps = self.nh // self.kvh, c.rms_norm_eps
            dev = model.lm_head.weight.device; dt = model.lm_head.weight.dtype
            re_ = getattr(model.model, "rotary_emb", None)
            inv = getattr(re_, "inv_freq", None)
            if inv is None:
                inv = 1.0 / (c.rope_theta ** (torch.arange(0, self.d, 2, dtype=torch.float32, device=dev) / self.d))
            sc = float(getattr(re_, "attention_scaling", 1.0) or 1.0)
            fr = torch.arange(max_len, dtype=torch.float32, device=dev)[:, None] * inv.float().to(dev)[None, :]
            emb = torch.cat((fr, fr), -1)
            self.cos, self.sin = (emb.cos() * sc).to(dt), (emb.sin() * sc).to(dt)
            NLk = len(model.model.layers)
            self.K = [torch.zeros(slots, self.kvh, max_len, self.d, device=dev, dtype=dt) for _ in range(NLk)]
            self.V = [torch.zeros_like(k) for k in self.K]
            self.ar = torch.arange(slots, device=dev)
            self.dev = dev

        def _attn_in(self, lay, x):
            a = lay.self_attn
            h = _rms(x, lay.input_layernorm.weight, self.eps)
            return (F.linear(h, a.q_proj.weight, a.q_proj.bias), F.linear(h, a.k_proj.weight, a.k_proj.bias),
                    F.linear(h, a.v_proj.weight, a.v_proj.bias))

        def _mlp(self, lay, x):
            mm = lay.mlp
            h = _rms(x, lay.post_attention_layernorm.weight, self.eps)
            return x + F.linear(F.silu(F.linear(h, mm.gate_proj.weight)) * F.linear(h, mm.up_proj.weight), mm.down_proj.weight)

        def _logits(self, x):
            return F.linear(_rms(x, self.m.model.norm.weight, self.eps), self.m.lm_head.weight)

        @torch.no_grad()
        def prefill(self, s, ids):
            T = len(ids)
            x = self.m.model.embed_tokens.weight[torch.tensor(ids, device=self.dev)]
            cos, sin = self.cos[:T], self.sin[:T]
            for l, lay in enumerate(self.m.model.layers):
                q, k, v = self._attn_in(lay, x)
                q = _rope(q.view(T, self.nh, self.d).transpose(0, 1), cos, sin)
                k = _rope(k.view(T, self.kvh, self.d).transpose(0, 1), cos, sin)
                v = v.view(T, self.kvh, self.d).transpose(0, 1)
                self.K[l][s, :, :T] = k; self.V[l][s, :, :T] = v
                o = F.scaled_dot_product_attention(q[None], k.repeat_interleave(self.g, 0)[None],
                                                   v.repeat_interleave(self.g, 0)[None], is_causal=True)[0]
                x = x + F.linear(o.transpose(0, 1).reshape(T, -1), lay.self_attn.o_proj.weight)
                x = self._mlp(lay, x)
            return int(self._logits(x[-1:]).argmax(-1).item())

        @torch.no_grad()
        def decode(self, tokens, pos, Lb):
            """One step for all slots: tokens [S] are written at positions pos [S]; returns the next tokens [S]."""
            S = self.S
            x = self.m.model.embed_tokens.weight[tokens]
            cos, sin = self.cos[pos][:, None, :], self.sin[pos][:, None, :]
            mask = (torch.arange(Lb, device=self.dev)[None, :] <= pos[:, None])[:, None, None, :]
            for l, lay in enumerate(self.m.model.layers):
                q, k, v = self._attn_in(lay, x)
                q = _rope(q.view(S, self.nh, self.d), cos, sin)
                k = _rope(k.view(S, self.kvh, self.d), cos, sin)
                self.K[l][self.ar, :, pos] = k; self.V[l][self.ar, :, pos] = v.view(S, self.kvh, self.d)
                # grouped-query attention without copying K/V: the g query heads of each KV head form the "query length"
                o = F.scaled_dot_product_attention(q.view(S, self.kvh, self.g, self.d), self.K[l][:, :, :Lb],
                                                   self.V[l][:, :, :Lb], attn_mask=mask)
                x = x + F.linear(o.reshape(S, -1), lay.self_attn.o_proj.weight)
                x = self._mlp(lay, x)
            return self._logits(x).argmax(-1)

        def run(self, items, on_done, progress_every=60.0):
            """items: dicts with ids, mt, key. on_done(item, token_list, finish_reason) is called as each one finishes."""
            queue = sorted(items, key=lambda it: -len(it["ids"]))[::-1]   # pop() from the end = longest prompt first
            slot = [None] * self.S; outs = [None] * self.S; pos = [0] * self.S; cur = [PAD] * self.S
            t0 = tl = time.time(); ntok = 0; ndone = 0; nall = len(items)

            def finish(s, reason):
                nonlocal ndone
                on_done(slot[s], outs[s], reason); ndone += 1
                slot[s] = None; pos[s] = 0; cur[s] = PAD

            def fill():
                for s in range(self.S):
                    while slot[s] is None and queue:
                        it = queue.pop()
                        first = self.prefill(s, it["ids"])
                        slot[s], outs[s], pos[s], cur[s] = it, [first], len(it["ids"]), first
                        if first == EOS:
                            finish(s, "stop")
                        elif len(outs[s]) >= it["mt"]:
                            finish(s, "length")
            fill()
            while any(x is not None for x in slot):
                Lb = min(self.Lmax, (max(pos) // 256 + 1) * 256)
                nxt = self.decode(torch.tensor(cur, device=self.dev), torch.tensor(pos, device=self.dev), Lb).tolist()
                for s in range(self.S):
                    if slot[s] is None:
                        continue
                    pos[s] += 1; t_ = nxt[s]; outs[s].append(t_); cur[s] = t_; ntok += 1
                    if t_ == EOS:
                        finish(s, "stop")
                    elif len(outs[s]) >= slot[s]["mt"]:
                        finish(s, "length")
                if queue and any(x is None for x in slot):
                    fill()
                if time.time() - tl > progress_every:
                    tl = time.time()
                    print(f"    {ndone}/{nall} done | {ntok/(tl-t0):.0f} tok/s | {(tl-t0)/60:.1f} min", flush=True)
            return ntok

    def _slots_for(max_len):
        per_slot = 2 * NL * CFG.num_key_value_heads * (CFG.hidden_size // CFG.num_attention_heads) * 2 * max_len
        torch.cuda.empty_cache()
        free = torch.cuda.mem_get_info()[0] if str(DEV).startswith("cuda") else 2e9
        s = int((free * 0.85 - 0.7e9) // per_slot)
        if ARGS.slots:
            s = min(s, ARGS.slots) if s > 0 else ARGS.slots
        return max(2, min(s, 192))

    @torch.no_grad()
    def hf_generate_work(items, on_done, bs=16):
        """Fallback: left-padded batched HF generate with the in-memory WORK model (slower)."""
        order = sorted(items, key=lambda it: -len(it["ids"]))
        ntok = 0
        for b in range(0, len(order), bs):
            batch = order[b:b + bs]
            L = max(len(x["ids"]) for x in batch)
            ids = torch.tensor([[PAD] * (L - len(x["ids"])) + x["ids"] for x in batch], device=DEV)
            att = torch.tensor([[0] * (L - len(x["ids"])) + [1] * len(x["ids"]) for x in batch], device=DEV)
            out = WORK.generate(input_ids=ids, attention_mask=att, max_new_tokens=max(x["mt"] for x in batch),
                                do_sample=False, temperature=None, top_p=None, top_k=None, pad_token_id=PAD, eos_token_id=EOS)
            for x, row in zip(batch, out[:, L:].tolist()):
                row = row[:x["mt"]]
                if EOS in row:
                    row, fr = row[:row.index(EOS) + 1], "stop"
                else:
                    fr = "length"
                ntok += len(row); on_done(x, row, fr)
            print(f"    HF generate {min(b + bs, len(order))}/{len(order)}", flush=True)
        return ntok

    ENGINE_OK = None
    def engine_check():
        """Compare the engine with Hugging Face generate on 3 prompts (FP16 weights, 24 greedy tokens)."""
        global ENGINE_OK
        if ENGINE_OK is not None:
            return ENGINE_OK
        prev = list(STATE); apply_assign([None] * NL)
        its = [dict(key=f"chk{i}", ids=chat_ids(q), mt=24) for i, q in
               enumerate(["What is 2+3?", "Compute 17*23.", "Solve for x: 2x + 6 = 14."])]
        ref, got = {}, {}
        hf_generate_work(its, lambda it, row, fr: ref.__setitem__(it["key"], row), bs=3)
        Engine(WORK, max(len(i["ids"]) for i in its) + 32, 2).run(its, lambda it, row, fr: got.__setitem__(it["key"], row))
        n_ok = sum(ref[k][:16] == got[k][:16] for k in ref)
        ENGINE_OK = n_ok >= 2
        print(f"generation engine self-check: {n_ok}/3 prompts identical to HF generate (first 16 tokens) -> "
              f"{'using the fast engine' if ENGINE_OK else 'FALLING BACK to HF generate (slow)'}")
        print("  sample:", tok.decode(got["chk0"]).replace("\n", " ")[:160])
        ENV["generation_engine"] = "continuous-batching PyTorch engine" if ENGINE_OK else "HF generate (fallback)"
        jsave("env.json", ENV)
        apply_assign(prev)
        return ENGINE_OK

    def generate(items, tag, max_tokens, save_ids=False):
        """Greedy generation for `items` with the current WORK weights; cached as gen/<tag>.jsonl (resumable)."""
        out_path, part_path = jpath(f"gen/{tag}.jsonl"), jpath(f"gen/{tag}.partial.jsonl")
        if os.path.exists(out_path):
            rows = [json.loads(l) for l in open(out_path)]
            if {r["key"] for r in rows} == {it["key"] for it in items}:
                print(f"  [cached] {tag}")
                return {r["key"]: r for r in rows}
        for it in items:
            it.setdefault("mt", max_tokens)
        ensure_models()
        use_engine = engine_check()
        recs = {}
        if os.path.exists(part_path):
            for l in open(part_path):
                try:
                    r = json.loads(l); recs[r["key"]] = r
                except Exception:
                    pass
            print(f"  resuming {tag}: {len(recs)} already generated")
        todo = [it for it in items if it["key"] not in recs]
        if os.path.exists(part_path) and os.path.getsize(part_path):
            with open(part_path, "rb") as f_:
                f_.seek(-1, 2); torn = f_.read(1) != b"\n"
            if torn:
                with open(part_path, "a") as f_:
                    f_.write("\n")                      # a crash mid-write left a torn last line
        pf = open(part_path, "a")
        def on_done(it, row, fr):
            rec = dict(key=it["key"], text=tok.decode(row, skip_special_tokens=True), n_tokens=len(row), finish_reason=fr)
            if save_ids:
                rec["token_ids"] = row
            recs[it["key"]] = rec; pf.write(json.dumps(rec) + "\n"); pf.flush()
        t0 = time.time(); ntok = 0
        try:
            for mt in sorted({it["mt"] for it in todo}):           # one pass per token cap: short-cap items get more slots
                grp = [it for it in todo if it["mt"] == mt]
                Lmax = max(len(it["ids"]) for it in grp) + mt + 2
                if use_engine:
                    S = min(_slots_for(Lmax), len(grp))
                    print(f"  {tag}: {len(grp)} prompts, cap {mt} tokens, {S} parallel slots")
                    eng = Engine(WORK, Lmax, S)
                    ntok += eng.run(grp, on_done)
                    del eng; gc.collect(); torch.cuda.empty_cache()
                else:
                    ntok += hf_generate_work(grp, on_done)
        finally:
            pf.close()
        dt = time.time() - t0
        with open(out_path + ".tmp", "w") as f:
            for it in items:
                f.write(json.dumps(recs[it["key"]]) + "\n")
        os.replace(out_path + ".tmp", out_path)
        os.remove(part_path)
        info = dict(engine="engine" if use_engine else "hf", seconds=dt, gen_tokens=ntok, tok_per_s=ntok / max(dt, 1e-9),
                    n=len(items), n_resumed=len(items) - len(todo), wall_s=dt)
        meta = jload("gen_meta.json", {}); meta[tag] = info; jsave("gen_meta.json", meta)
        print(f"  generated {tag}: {ntok} tokens in {dt/60:.1f} min ({info['tok_per_s']:.0f} tok/s)")
        return recs


    # ===================================================================================== FP16 reasoning traces on training problems (calibration / profiling / dev)
    with stage("fp16_reasoning_traces"):
        ensure_models(); apply_assign([None] * NL)
        TR = generate(TRACE_ITEMS, "fp16_traces", P["trace_tokens"], save_ids=True)
        TRACES = {it["key"]: dict(prompt=it["ids"], resp=TR[it["key"]]["token_ids"]) for it in TRACE_ITEMS}
        lens = np.array([len(v["resp"]) for v in TRACES.values()])
        trunc = np.mean([TR[k]["finish_reason"] == "length" for k in TR])
        print(f"FP16 traces: {len(TRACES)} | response tokens mean {lens.mean():.0f}, median {np.median(lens):.0f} "
              f"| hit cap {100*trunc:.1f}%")


    # ===================================================================================== Stage A · Uniform baselines on the dev proxy (seed 42): RTN W8/W4/W3, GPTQ W4/W3, equal-memory GPTQ-W3-g64
    S0 = P["seeds"][0]
    def tagmap(method, seed):
        """Bit-width -> set tag used for *stitched* (block-swapped) configurations."""
        return {3: utag(method, 3, 128, seed), 4: utag(method, 4, 128, seed), 8: utag("rtn", 8), 16: None}
    def assign_of(bits, tm): return [tm[b] for b in bits]

    UNIFORM = [  # name, method, bits, group size, calibration
        ("RTN-W8",            "rtn",  8, 128, None),
        ("RTN-W4",            "rtn",  4, 128, None),
        ("RTN-W3",            "rtn",  3, 128, None),
        ("GPTQ-W4",           "gptq", 4, 128, "reason"),
        ("GPTQ-W3",           "gptq", 3, 128, "reason"),
        ("GPTQ-W3-g64",       "gptq", 3, 64,  "reason"),
        ("GPTQ-W3-g32",       "gptq", 3, 32,  "reason"),
        ("GPTQ-W3-wikicalib", "gptq", 3, 128, "wiki"),
        ("AWQ-W4",            "awq",  4, 128, "reason"),
        ("AWQ-W3",            "awq",  3, 128, "reason"),
    ]
    STAGE_A_CORE = ["RTN-W8", "RTN-W4", "RTN-W3", "GPTQ-W4", "GPTQ-W3", "GPTQ-W3-g64"]   # AWQ & ablations run later
    with stage("A_uniform_baselines"):
        ensure_models()
        proxy(S0, "FP16", [None] * NL, [16] * NL, [128] * NL, "fp16", ppl_chunks=P["sweep_ppl_chunks"])
        for name, method, b, gs, calib in [u for u in UNIFORM if u[0] in STAGE_A_CORE]:
            tag = utag(method, b, gs, S0, calib or "reason")
            proxy(S0, name, [tag] * NL, [b] * NL, [gs] * NL, method, ppl_chunks=P["sweep_ppl_chunks"])


    # ===================================================================================== Stage B · Layer-wise sensitivity profiling (the "S" in LWRSA), seed 42
    # Isolated sensitivity  d_l(b)  = KL(FP16 || model with ONLY block l at b bits), on FP16 reasoning traces.
    # Leave-one-out gain    g_l(b→h) = KL(all blocks at b) − KL(all at b except block l at h)  (in-context benefit).
    # Baseline signals: WikiText KL (generic text, tests the perplexity–reasoning gap), activation outlier ratio,
    # activation variance, and GPTQ's local relative reconstruction error. All are gradient-free.
    def sens_get(name, fn):
        path = jpath(f"sens/{name}.npy")
        if os.path.exists(path):
            return np.load(path)
        M = np.asarray(fn(), dtype=np.float64); np.save(path, M)
        return M

    def iso_profile(tag, setname):
        M = []
        for l in range(NL):
            a = [None] * NL; a[l] = tag
            apply_assign(a); M.append(kl_eval(setname)["kl"])
        apply_assign([None] * NL)
        return np.stack(M)

    def loo_profile(base_tag, up_tag, setname):
        apply_assign([base_tag] * NL)
        k0 = kl_eval(setname)["kl"]; G = []
        for l in range(NL):
            a = [base_tag] * NL; a[l] = up_tag
            apply_assign(a); G.append(k0 - kl_eval(setname)["kl"])
        return np.stack(G)

    @torch.no_grad()
    def act_stats(setname):
        """Per block: mean over its 4 linear inputs of max/median channel |activation| (outlier ratio),
        and the variance of the residual-stream input to the block."""
        ensure_models(); prev = list(STATE); apply_assign([None] * NL)      # FP16 activations
        keys = ["self_attn.q_proj", "self_attn.o_proj", "mlp.gate_proj", "mlp.down_proj"]
        acc = {}; var = np.zeros((NL, 3)); hds = []
        for l, layer in enumerate(blocks(WORK)):
            for k_ in keys:
                def hk(mod, inp, out, l=l, k_=k_):
                    x = inp[0].reshape(-1, inp[0].shape[-1]).float()
                    s_, n_ = acc.get((l, k_), (0, 0)); acc[(l, k_)] = (s_ + x.abs().sum(0), n_ + x.shape[0])
                hds.append(layer.get_submodule(k_).register_forward_hook(hk))
            def pre(mod, args, kwargs, l=l):
                h = (args[0] if len(args) else kwargs["hidden_states"]).float()
                var[l] += [h.sum().item(), (h * h).sum().item(), h.numel()]
            hds.append(layer.register_forward_pre_hook(pre, with_kwargs=True))
        try:
            for ids, _ in seqset(setname):
                WORK.model(input_ids=torch.tensor(ids, device=DEV)[None], use_cache=False)
        finally:
            for hd in hds:
                hd.remove()
            apply_assign(prev)
        outl = np.array([np.mean([(lambda m: (m.max() / m.median()).item())(acc[(l, k_)][0] / acc[(l, k_)][1]) for k_ in keys])
                         for l in range(NL)])
        v = var[:, 1] / var[:, 2] - (var[:, 0] / var[:, 2]) ** 2
        return np.stack([outl, v])

    def profile_seed(seed, method="gptq", full=True):
        tm = tagmap(method, seed); ps = f"prof_s{seed}"
        out = dict(iso3=sens_get(f"iso_{method}_b3_s{seed}", lambda: iso_profile(tm[3], ps)),
                   iso4=sens_get(f"iso_{method}_b4_s{seed}", lambda: iso_profile(tm[4], ps)),
                   loo4=sens_get(f"loo_{method}_3to4_s{seed}", lambda: loo_profile(tm[3], tm[4], ps)))
        if full:
            out["iso8"] = sens_get(f"iso_rtn_b8_s{seed}", lambda: iso_profile(tm[8], ps))
            out["loo8"] = sens_get(f"loo_{method}_3to8_s{seed}", lambda: loo_profile(tm[3], tm[8], ps))
        return out

    with stage("B_sensitivity_profiling_s42"):
        PROF = {S0: profile_seed(S0, "gptq", full=True)}
        WIKI_ISO3 = sens_get(f"iso_gptq_b3_wiki_s{S0}", lambda: iso_profile(tagmap("gptq", S0)[3], "wiki_prof"))
        ACT = sens_get(f"act_stats_s{S0}", lambda: act_stats(f"prof_s{S0}"))
        LOCAL_ERR = np.array(qset_get(tagmap("gptq", S0)[3])["wrecon"])
        pr = PROF[S0]
        rank = lambda v: (np.argsort(np.argsort(-np.asarray(v))) + 1)
        print(f"\nPer-block sensitivity (seed {S0}; KL in nats/token on {len(seqset(f'prof_s{S0}'))} calibration traces)")
        print(f"{'blk':>3} {'iso3':>9} {'r':>3} {'iso4':>9} {'loo3→4':>9} {'r':>3} {'wikiKL3':>9} {'r':>3} {'outlier':>8} {'act_var':>9} {'localErr':>9}")
        r_iso, r_loo, r_wk = rank(pr["iso3"].mean(1)), rank(pr["loo4"].mean(1)), rank(WIKI_ISO3.mean(1))
        for l in range(NL):
            print(f"{l:>3} {pr['iso3'][l].mean():9.5f} {r_iso[l]:>3} {pr['iso4'][l].mean():9.5f} {pr['loo4'][l].mean():9.5f} "
                  f"{r_loo[l]:>3} {WIKI_ISO3[l].mean():9.5f} {r_wk[l]:>3} {ACT[0][l]:8.1f} {ACT[1][l]:9.3f} {LOCAL_ERR[l]:9.5f}")


    # ===================================================================================== Stage C · Allocation (exact knapsack DP), budget sweep, ablations, and tuning on the dev split
    # Budget = average effective bits/weight over all decoder-block linear weights (scales and zero-points included).
    # B* = bits of uniform GPTQ-W3 with group size 64  -> LWRSA and controls are compared at EQUAL weight memory.
    B_STAR, B_G32 = bpw(3, 64), bpw(3, 32)
    BUDGETS = [B_STAR, B_G32]
    U = 256   # cost resolution (all bpw values used here are exact multiples of 1/256)

    def dp_alloc(damage, budget):
        """Exact multiple-choice knapsack: choose bits_l in damage.keys() minimizing sum_l damage[b][l]
        subject to mean_l bpw(bits_l) <= budget."""
        opts = sorted(damage)
        cost = {b: int(round(bpw(b) * U)) for b in opts}
        cap = int(math.floor(budget * NL * U + 1e-6))
        INF = 1e30
        dp = np.full(cap + 1, INF); dp[0] = 0.0; back = []
        for l in range(NL):
            new = np.full(cap + 1, INF); arg = np.full(cap + 1, -1)
            for oi, b in enumerate(opts):
                c = cost[b]
                if c > cap:
                    continue
                cand = np.full(cap + 1, INF); cand[c:] = dp[:cap + 1 - c] + float(damage[b][l])
                m = cand < new; new[m] = cand[m]; arg[m] = oi
            dp = new; back.append(arg)
        j = int(np.argmin(dp)); bits = [0] * NL
        for l in reversed(range(NL)):
            b = opts[back[l][j]]; bits[l] = b; j -= cost[b]
        return bits

    def k_for(budget, base=3, high=4):
        return int(max(0, min(NL, math.floor((budget - bpw(base)) * NL / (bpw(high) - bpw(base)) + 1e-9))))
    def topk_bits(score, budget, base=3, high=4, k=None):
        k = k_for(budget, base, high) if k is None else k
        sel = np.argsort(-np.asarray(score, dtype=float), kind="stable")[:k]
        bits = [base] * NL
        for i in sel:
            bits[int(i)] = high
        return bits
    FL_ORDER = [x for pair in zip(range(NL), range(NL - 1, -1, -1)) for x in pair]
    FL_ORDER = list(dict.fromkeys(FL_ORDER))[:NL]                      # 0, 27, 1, 26, ...
    FL_SCORE = -np.array([FL_ORDER.index(l) for l in range(NL)], dtype=float)
    def random_bits(budget, seed, draw, base=3, high=4):
        k = k_for(budget, base, high); rng = np.random.default_rng(1000 * seed + draw)
        return topk_bits(rng.random(NL), budget, base, high, k)

    VARIANTS = {   # LWRSA estimator x promotion set x profiling-set size  (tuned on dev-KL)
        "iso{4}":      dict(est="iso", promo=[4], frac=1.0),
        "iso{4,8}":    dict(est="iso", promo=[4, 8], frac=1.0),
        "loo{4}":      dict(est="loo", promo=[4], frac=1.0),
        "loo{4,8}":    dict(est="loo", promo=[4, 8], frac=1.0),
        "iso{4}-N/4":  dict(est="iso", promo=[4], frac=0.25),
        "loo{4}-N/4":  dict(est="loo", promo=[4], frac=0.25),
    }
    def lwrsa_bits(prof, var, budget):
        v = VARIANTS[var]
        n = max(2, int(round(prof["iso3"].shape[1] * v["frac"])))
        if v["est"] == "iso":
            dmg = {3: prof["iso3"][:, :n].mean(1)}
            for h in v["promo"]:
                dmg[h] = prof[f"iso{h}"][:, :n].mean(1)
        else:
            dmg = {3: np.zeros(NL)}
            for h in v["promo"]:
                dmg[h] = -prof[f"loo{h}"][:, :n].mean(1)
        return dp_alloc(dmg, budget)

    def heuristics(seed, prof):
        h = {"LWRSA-rank(iso3)": prof["iso3"].mean(1), "FirstLast": FL_SCORE}
        if seed == S0:
            h.update({"WikiKL": WIKI_ISO3.mean(1), "ActOutlier": ACT[0], "ActVar": ACT[1], "LocalErr": LOCAL_ERR})
        return h

    def bstr(b): return f"{b:.3f}"
    with stage("C_allocation_sweep_tuning"):
        tm = tagmap("gptq", S0); pr = PROF[S0]
        for B in BUDGETS:
            print(f"\n— budget {B:.4f} bits/weight ({(OTHER_PARAMS*16 + NL*LIN_PER_BLOCK*B)/8/1e9:.3f} GB) —")
            for var in VARIANTS:
                bits = lwrsa_bits(pr, var, B)
                proxy(S0, f"LWRSA[{var}]@{bstr(B)}", assign_of(bits, tm), bits, [128] * NL, "gptq-stitched",
                      ppl_chunks=P["sweep_ppl_chunks"] if B == B_STAR else 0)
            for hname, score in heuristics(S0, pr).items():
                bits = topk_bits(score, B)
                proxy(S0, f"{hname}@{bstr(B)}", assign_of(bits, tm), bits, [128] * NL, "gptq-stitched",
                      ppl_chunks=P["sweep_ppl_chunks"] if B == B_STAR else 0)
            for d in range(5):
                bits = random_bits(B, S0, d)
                proxy(S0, f"Random#{d}@{bstr(B)}", assign_of(bits, tm), bits, [128] * NL, "gptq-stitched",
                      ppl_chunks=P["sweep_ppl_chunks"] if B == B_STAR else 0)

        # ---- tuning: pick the LWRSA variant with the lowest dev-KL at B* (tie-break: mean over budgets)
        tab = []
        for var in VARIANTS:
            kls = [PROXY[S0][f"LWRSA[{var}]@{bstr(B)}"]["dev_kl"] for B in BUDGETS]
            tab.append((kls[0], float(np.mean(kls)), var, kls))
        tab.sort()
        BEST_VAR = tab[0][2]
        print("\nTuning (dev split only; test sets untouched):")
        for k0, km, var, kls in tab:
            print(f"  {var:<12} devKL@B*={k0:.4f}  mean over budgets={km:.4f}  " + ("<-- selected" if var == BEST_VAR else ""))

        # ---- final allocations for seed 42 (recorded so test-stage configs are fixed before any test generation)
        ALLOC = jload("alloc.json", {})
        ALLOC[str(S0)] = dict(lwrsa=lwrsa_bits(pr, BEST_VAR, B_STAR),
                              random0=random_bits(B_STAR, S0, 0),
                              firstlast=topk_bits(FL_SCORE, B_STAR),
                              p1=topk_bits(pr["iso4"].mean(1), None, base=4, high=8, k=4))
        jsave("alloc.json", ALLOC)
        jsave("tuning.json", dict(selected=BEST_VAR, B_star=B_STAR, budgets=BUDGETS,
                                  table=[dict(variant=v, kl_bstar=a, kl_mean=b, kls=c) for a, b, v, c in tab]))
        # P1 = the pre-registered proposal configuration: GPTQ W4 base, top-4 (~14%) blocks by iso sensitivity -> 8 bit
        p1 = ALLOC[str(S0)]["p1"]
        proxy(S0, "LWRSA-P1(W4+8)", assign_of(p1, tm), p1, [128] * NL, "gptq-stitched", ppl_chunks=P["sweep_ppl_chunks"])
        print("\nSelected allocations (blocks promoted):")
        for k_, bits in ALLOC[str(S0)].items():
            print(f"  {k_:<10} " + ", ".join(f"{l}:{b}b" for l, b in enumerate(bits) if b != (4 if k_ == 'p1' else 3)))

    def awq_alloc():
        """Transfer test: same LWRSA variant, profiled with AWQ-quantized blocks."""
        with stage("C2_awq_profile"):
            prof = profile_seed(S0, "awq", full=("8" in BEST_VAR))
            A = jload("alloc.json", {})
            A[str(S0)]["lwrsa_awq"] = lwrsa_bits(prof, BEST_VAR, B_STAR)
            jsave("alloc.json", A); ALLOC.update(A)
            PROF[(S0, "awq")] = prof
            print("  LWRSA-AWQ blocks:", [l for l, b in enumerate(A[str(S0)]["lwrsa_awq"]) if b != 3])


    # ===================================================================================== 7 · Answer extraction and grading (GSM8K numeric; MATH-500 via Math-Verify + normalized match)
    try:
        from math_verify import parse as mv_parse, verify as mv_verify
        HAVE_MV = True
        MV_PARSE_KW, MV_VERIFY_KW = ({}, {}) if os.name != "nt" else (dict(parsing_timeout=None), dict(timeout_seconds=None))
    except Exception as e:
        HAVE_MV = False; print("math-verify unavailable, using string normalizer only:", e)

    def last_boxed(s):
        if not s:
            return None
        i = max(s.rfind("\\boxed"), s.rfind("\\fbox"))
        if i < 0:
            return None
        j = i + (6 if s.startswith("\\boxed", i) else 5)
        while j < len(s) and s[j] == " ":
            j += 1
        if j < len(s) and s[j] == "{":
            depth = 0
            for k in range(j, len(s)):
                if s[k] == "{":
                    depth += 1
                elif s[k] == "}":
                    depth -= 1
                    if depth == 0:
                        return s[j + 1:k].strip()
            return None
        m = re.match(r"[^\s$]+", s[j:])
        return m.group(0) if m else None

    def extract_answer(text):
        """Prefer the last \\boxed{} after </think>; otherwise the last \\boxed{} anywhere. No boxed answer = wrong."""
        if "</think>" in text:
            a = last_boxed(text.split("</think>")[-1])
            if a is not None:
                return a
        return last_boxed(text)

    _NUM = re.compile(r"-?\d+(?:\.\d+)?")
    def to_number(s):
        s = re.sub(r"\\(?:text|mathrm|textbf|mbox)\{([^}]*)\}", r"\1", s)
        for a in ["\\$", "$", "\\%", "%", "\\!", "{,}", ","]:
            s = s.replace(a, "")
        if "=" in s:
            s = s.split("=")[-1]
        m = re.search(r"(-?)\\[dt]?frac\{(-?\d+(?:\.\d+)?)\}\{(\d+(?:\.\d+)?)\}", s)
        if m:
            return (-1 if m.group(1) else 1) * float(m.group(2)) / float(m.group(3))
        m = _NUM.search(s)
        return float(m.group(0)) if m else None

    def norm_tex(s):
        s = re.sub(r"\\text\{\s*([^}]*)\}", r"\1", s.strip())
        for a, b in [("\\left", ""), ("\\right", ""), ("\\!", ""), ("\\,", ""), ("\\;", ""), ("\\ ", ""), ("dfrac", "frac"),
                     ("tfrac", "frac"), ("^\\circ", ""), ("^{\\circ}", ""), ("\\$", ""), ("$", ""), (" ", "")]:
            s = s.replace(a, b)
        s = re.sub(r"\\sqrt(\w)", r"\\sqrt{\1}", s)
        s = re.sub(r"\\frac(\d)(\d)", r"\\frac{\1}{\2}", s)
        s = re.sub(r"^[a-zA-Z]=", "", s.rstrip("."))
        return s

    def grade(ds, pred, gold):
        if pred is None:
            return False
        if ds == "gsm8k":
            v = to_number(pred)
            if v is not None:
                g = float(gold)
                return abs(v - g) <= 1e-4 * max(1.0, abs(g))
        if norm_tex(pred) == norm_tex(gold):
            return True
        if HAVE_MV and (os.name != "nt" or len(pred) < 200):
            try:
                return bool(mv_verify(mv_parse("\\boxed{" + gold + "}", **MV_PARSE_KW),
                                      mv_parse("\\boxed{" + pred + "}", **MV_PARSE_KW), **MV_VERIFY_KW))
            except Exception:
                pass
        try:
            return abs(float(norm_tex(pred)) - float(norm_tex(gold))) < 1e-6
        except Exception:
            return False

    def grade_all(gens):
        recs = {}
        for t_ in TEST:
            g = gens[t_["key"]]; pred = extract_answer(g["text"])
            recs[t_["key"]] = dict(ds=t_["ds"], correct=int(grade(t_["ds"], pred, t_["gold"])), pred=pred,
                                   n_tokens=g["n_tokens"], truncated=int(g["finish_reason"] == "length"),
                                   no_answer=int(pred is None), waits=g["text"].count("Wait"),
                                   closed_think=int("</think>" in g["text"]), level=t_.get("level"))
        return recs

    def wilson(k, n, z=1.96):
        if n == 0:
            return (float("nan"),) * 2
        p_ = k / n; d = 1 + z * z / n
        c = (p_ + z * z / (2 * n)) / d; h = z * math.sqrt(p_ * (1 - p_) / n + z * z / (4 * n * n)) / d
        return (c - h, c + h)

    def summarize(recs):
        out = {}
        for ds in ["gsm8k", "math500", "all"]:
            R = [r for r in recs.values() if ds == "all" or r["ds"] == ds]
            if not R:
                continue
            k = sum(r["correct"] for r in R); n = len(R)
            out[ds] = dict(acc=100 * k / n, n=n, ci=[100 * x for x in wilson(k, n)],
                           tokens_mean=float(np.mean([r["n_tokens"] for r in R])),
                           tokens_median=float(np.median([r["n_tokens"] for r in R])),
                           trunc=100 * float(np.mean([r["truncated"] for r in R])),
                           no_answer=100 * float(np.mean([r["no_answer"] for r in R])),
                           waits=float(np.mean([r["waits"] for r in R])))
        if "gsm8k" in out and "math500" in out:
            out["macro_avg"] = (out["gsm8k"]["acc"] + out["math500"]["acc"]) / 2
        return out

    # quick self-check of the extractor/grader on hand-made cases
    _cases = [("gsm8k", "so \\boxed{1,000} dollars", "1000", True), ("gsm8k", "</think> answer \\boxed{\\$18.00}", "18", True),
              ("math500", "\\boxed{\\frac{1}{2}}", "\\dfrac{1}{2}", True), ("math500", "\\boxed{3\\sqrt{2}}", "3\\sqrt2", True),
              ("math500", "no box here 5", "5", False), ("gsm8k", "\\boxed{7}", "8", False)]
    for ds, txt, gold, exp in _cases:
        got = grade(ds, extract_answer(txt), gold)
        print(f"  grader check {'OK ' if got == exp else 'MISMATCH'}: {ds} {extract_answer(txt)!r} vs {gold!r} -> {got}")


    # ===================================================================================== Stage E1 · Test-set generation (GSM8K + MATH-500, greedy CoT): core comparison first
    # Every quantized model is evaluated with its de-quantized low-bit weights loaded in the fp16 model.
    # LWRSA and the equal-budget controls are re-quantized *sequentially* with their own per-block bit map
    # (true mixed-precision GPTQ/AWQ), not stitched, so they get exactly the same procedure as the uniform baselines.
    GEN_LIST = [   # in priority order (most important first, in case the run is interrupted)
        ("FP16",            dict(kind="fp16")),
        ("GPTQ-W3",         dict(kind="uniform", method="gptq", b=3, gs=128)),
        ("LWRSA-W3@B*",     dict(kind="mix", method="gptq", alloc="lwrsa")),
        ("GPTQ-W3-g64",     dict(kind="uniform", method="gptq", b=3, gs=64)),
        ("Random-W3@B*",    dict(kind="mix", method="gptq", alloc="random0")),
        ("GPTQ-W4",         dict(kind="uniform", method="gptq", b=4, gs=128)),
        ("FirstLast-W3@B*", dict(kind="mix", method="gptq", alloc="firstlast")),
        ("AWQ-W4",          dict(kind="uniform", method="awq", b=4, gs=128)),
        ("AWQ-W3",          dict(kind="uniform", method="awq", b=3, gs=128)),
        ("LWRSA-P1(W4+8)",  dict(kind="mix", method="gptq", alloc="p1")),
        ("RTN-W3",          dict(kind="uniform", method="rtn", b=3, gs=128)),
        ("LWRSA-AWQ-W3@B*", dict(kind="mix", method="awq", alloc="lwrsa_awq")),
        ("RTN-W4",          dict(kind="uniform", method="rtn", b=4, gs=128)),
    ]
    CORE = ["FP16", "GPTQ-W3", "LWRSA-W3@B*", "GPTQ-W3-g64", "Random-W3@B*", "GPTQ-W4", "FirstLast-W3@B*"]
    GEN = jload("gen_summary.json", {})

    def safe(s): return re.sub(r"[^A-Za-z0-9_.-]+", "_", s)

    def materialize(spec, seed):
        if spec["kind"] == "uniform":
            tag = utag(spec["method"], spec["b"], spec["gs"], seed)
            return [spec["b"]] * NL, [spec["gs"]] * NL, tag
        bits = jload("alloc.json", {})[str(seed)][spec["alloc"]]
        return bits, [128] * NL, mtag(spec["method"], bits, seed)


    def run_gen(name, spec, seed):
        rkey = f"{name}|s{seed}"
        if rkey in GEN:
            print(f"  [done] {rkey}: avg {GEN[rkey]['acc'].get('macro_avg', float('nan')):.1f}"); return
        with stage(f"E_gen {rkey}"):
            ensure_models()
            if spec["kind"] == "fp16":
                bits, gss, tag = [16] * NL, [128] * NL, None
            else:
                bits, gss, tag = materialize(spec, seed)
            assign = [tag] * NL
            m = proxy_row(name, assign, bits, gss, spec.get("method", "fp16"), ppl_chunks=P["ppl_chunks"])
            qmeta = jload("qsets_meta.json", {}).get(tag, {}) if tag else {}
            apply_assign(assign)
            gens = generate(TEST, safe(f"test_{name}_s{seed}"), P["max_tokens_math"])
            recs = grade_all(gens)
            jsave("gen/" + safe(f"correct_{name}_s{seed}") + ".json", recs)
            m.pop("dev_kl_per_seq", None)
            GEN[rkey] = dict(m, seed=seed, spec=spec, tag=tag, acc=summarize(recs), quant_seconds=qmeta.get("seconds"))
            jsave("gen_summary.json", GEN)
            if spec["kind"] == "mix" and tag:          # mixed sets are used once: free the disk space
                _join_saves(); QCACHE.pop(tag, None)
                try:
                    os.remove(f"{QDIR}/{tag}.pt")
                except OSError:
                    pass
            a = GEN[rkey]["acc"]
            print(f"  ==> {rkey}: GSM8K {a['gsm8k']['acc']:.1f}%  MATH-500 {a['math500']['acc']:.1f}%  "
                  f"avg {a.get('macro_avg', float('nan')):.1f}  | {m['gb']:.3f} GB  PPL {m['ppl']:.3f}  devKL {m['dev_kl']:.4f}"
                  f"  | notebook time so far {(time.time()-T_NOTEBOOK_START)/3600:.2f} h")

    def run_list(names, seed):
        specs = dict(GEN_LIST)
        for name in names:
            spec = specs[name]
            if spec["kind"] == "mix" and spec["alloc"] not in jload("alloc.json", {}).get(str(seed), {}):
                print(f"  skipping {name} (seed {seed}): allocation '{spec['alloc']}' unavailable"); continue
            optional(run_gen, name, spec, seed)

    run_list(CORE, S0)      # the core comparison is generated first


    # ===================================================================================== Stage D · Calibration-seed robustness (seeds 17 / 42 / 73): ranking stability + proxy metrics
    from scipy.stats import spearmanr
    def stage_D():
        with stage("D_seed_robustness"):
            A = jload("alloc.json", {})
            for s in P["seeds"][1:]:
                print(f"\n— seed {s} —")
                PROF[s] = profile_seed(s, "gptq", full=("8" in BEST_VAR))
                A.setdefault(str(s), {})
                A[str(s)].update(lwrsa=lwrsa_bits(PROF[s], BEST_VAR, B_STAR), random0=random_bits(B_STAR, s, 0),
                                 firstlast=topk_bits(FL_SCORE, B_STAR))
                jsave("alloc.json", A)
            ALLOC.update(A)
            for s in P["seeds"]:
                tm = tagmap("gptq", s)
                for nm, b in [("GPTQ-W4", 4), ("GPTQ-W3", 3)]:
                    proxy(s, nm, [tm[b]] * NL, [b] * NL, [128] * NL, "gptq")
                for key, nm in [("lwrsa", f"LWRSA[{BEST_VAR}]@{bstr(B_STAR)}"), ("firstlast", f"FirstLast@{bstr(B_STAR)}")]:
                    bits = A[str(s)][key]
                    proxy(s, nm, assign_of(bits, tm), bits, [128] * NL, "gptq-stitched")
                for d in range(5):
                    bits = random_bits(B_STAR, s, d)
                    proxy(s, f"Random#{d}@{bstr(B_STAR)}", assign_of(bits, tm), bits, [128] * NL, "gptq-stitched")
            # ranking stability
            st = dict(pairs=[])
            seeds = P["seeds"]
            for i in range(len(seeds)):
                for j in range(i + 1, len(seeds)):
                    a, b = seeds[i], seeds[j]
                    sa, sb = set(np.flatnonzero(np.array(A[str(a)]["lwrsa"]) != 3)), set(np.flatnonzero(np.array(A[str(b)]["lwrsa"]) != 3))
                    st["pairs"].append(dict(a=a, b=b,
                        spearman_iso3=float(spearmanr(PROF[a]["iso3"].mean(1), PROF[b]["iso3"].mean(1))[0]),
                        spearman_loo4=float(spearmanr(PROF[a]["loo4"].mean(1), PROF[b]["loo4"].mean(1))[0]),
                        jaccard_selected=len(sa & sb) / max(1, len(sa | sb))))
            st["selected_blocks"] = {s: [int(l) for l in np.flatnonzero(np.array(A[str(s)]["lwrsa"]) != 3)] for s in seeds}
            jsave("stability.json", st)
            print("\nRanking stability across calibration seeds:")
            for p_ in st["pairs"]:
                print(f"  seeds {p_['a']} vs {p_['b']}: Spearman(iso3) {p_['spearman_iso3']:.3f} | "
                      f"Spearman(loo3→4) {p_['spearman_loo4']:.3f} | Jaccard(selected) {p_['jaccard_selected']:.2f}")
            print("  selected blocks:", st["selected_blocks"])
    if len(P["seeds"]) > 1:
        optional(stage_D)


    # ===================================================================================== Stage F · Seed replicates of the key comparison (calibration seeds 17 and 73)
    REPL = ["GPTQ-W3", "LWRSA-W3@B*", "Random-W3@B*"][:P["replicate_configs"]]
    if RUN_REPLICATE_SEEDS and len(P["seeds"]) > 1:
        for s in P["seeds"][1:]:
            run_list(REPL, s)
    else:
        print("Replicates disabled.")


    # ===================================================================================== Stage E2 · Remaining baselines (AWQ, RTN, pre-registered P1, LWRSA on AWQ) and extra ablations
    REST = ["AWQ-W3", "LWRSA-P1(W4+8)", "RTN-W3", "LWRSA-AWQ-W3@B*", "AWQ-W4", "RTN-W4"]
    EXTRA_PROXIES = ["GPTQ-W3-g32", "GPTQ-W3-wikicalib", "AWQ-W4", "AWQ-W3"]
    if RUN_EXTRAS:
        if "lwrsa_awq" not in jload("alloc.json", {}).get(str(S0), {}):
            optional(awq_alloc)
        run_list(REST, S0)
        def extras():
            with stage("extra_proxy_ablations"):
                for name, method, b, gs, calib in [u for u in UNIFORM if u[0] in EXTRA_PROXIES]:
                    proxy(S0, name, [utag(method, b, gs, S0, calib or "reason")] * NL, [b] * NL, [gs] * NL, method,
                          ppl_chunks=P["sweep_ppl_chunks"])
        optional(extras)
    else:
        print("Extras disabled.")
    free_models()


    # ===================================================================================== Stage G · Analysis: result tables, paired statistics, proxy validity, robustness
    import pandas as pd
    from scipy.stats import spearmanr, pearsonr, binom
    pd.set_option("display.width", 250); pd.set_option("display.max_columns", 40); pd.set_option("display.max_rows", 200)
    GEN = jload("gen_summary.json", {}); ALLOC = jload("alloc.json", {}); TUN = jload("tuning.json", {})
    PROXY = {int(s): jload(f"proxy_s{s}.json", {}) for s in P["seeds"]}
    AN = {}

    def correct_vec(name, seed, ds):
        f = jpath("gen/" + safe(f"correct_{name}_s{seed}") + ".json")
        if not os.path.exists(f):
            return None
        R = json.load(open(f))
        keys = [t_["key"] for t_ in TEST if ds == "all" or t_["ds"] == ds]
        return np.array([R[k]["correct"] for k in keys], dtype=float)

    def paired(a, b, B=10000, seed=0):
        d = a - b; n = len(d); rng = np.random.default_rng(seed)
        boots = np.array([d[rng.integers(0, n, n)].mean() for _ in range(B)])
        n01, n10 = int(((a == 0) & (b == 1)).sum()), int(((a == 1) & (b == 0)).sum())
        p_mc = 1.0 if n01 + n10 == 0 else min(1.0, 2 * binom.cdf(min(n01, n10), n01 + n10, 0.5))
        return dict(delta=100 * d.mean(), lo=100 * np.percentile(boots, 2.5), hi=100 * np.percentile(boots, 97.5),
                    a_only=n10, b_only=n01, mcnemar_p=p_mc, n=n)

    def _analysis():
        global MAIN, PAIRED, SWEEP, LV, AN
        # ---------------------------------------------------------------- 1. main table (seed 42)
        fp = GEN.get(f"FP16|s{S0}")
        rows = []
        for name, _ in GEN_LIST:
            g = GEN.get(f"{name}|s{S0}")
            if not g:
                continue
            a = g["acc"]
            rows.append(dict(config=name, bpw=round(g["bpw"], 3), GB=round(g["gb"], 3),
                             GSM8K=f"{a['gsm8k']['acc']:.1f} [{a['gsm8k']['ci'][0]:.1f},{a['gsm8k']['ci'][1]:.1f}]",
                             MATH500=f"{a['math500']['acc']:.1f} [{a['math500']['ci'][0]:.1f},{a['math500']['ci'][1]:.1f}]",
                             Avg=round(a.get("macro_avg", float("nan")), 2),
                             dAvg=round(a.get("macro_avg", 0) - fp["acc"]["macro_avg"], 2) if fp else None,
                             WikiPPL=round(g["ppl"], 3), devKL=round(g["dev_kl"], 4), agree=round(100 * g["dev_agree"], 1),
                             tok_mean=round(a["all"]["tokens_mean"]), trunc=round(a["all"]["trunc"], 1),
                             no_ans=round(a["all"]["no_answer"], 1), waits=round(a["all"]["waits"], 2)))
        MAIN = pd.DataFrame(rows)
        print(f"=== Table 1 · Test results, seed {S0} (accuracy % with 95% Wilson CI; n_GSM8K={P['n_gsm']}, n_MATH={P['n_math']}, "
              f"greedy, token cap {CAP_LABEL}) ===")
        print(MAIN.to_string(index=False))
        AN["main"] = rows

        # ---------------------------------------------------------------- 2. paired comparisons
        PAIRS = [("LWRSA-W3@B*", "GPTQ-W3"), ("LWRSA-W3@B*", "GPTQ-W3-g64"), ("LWRSA-W3@B*", "Random-W3@B*"),
                 ("LWRSA-W3@B*", "FirstLast-W3@B*"), ("LWRSA-W3@B*", "GPTQ-W4"), ("LWRSA-W3@B*", "FP16"),
                 ("LWRSA-P1(W4+8)", "GPTQ-W4"), ("LWRSA-AWQ-W3@B*", "AWQ-W3"), ("GPTQ-W4", "FP16"), ("GPTQ-W3", "FP16"),
                 ("AWQ-W4", "FP16"), ("AWQ-W3", "GPTQ-W3"), ("GPTQ-W3", "RTN-W3"), ("GPTQ-W3-g64", "GPTQ-W3")]
        prow = []
        for A_, B_ in PAIRS:
            for ds in ["gsm8k", "math500", "all"]:
                a, b = correct_vec(A_, S0, ds), correct_vec(B_, S0, ds)
                if a is None or b is None:
                    continue
                r = paired(a, b); r.update(A=A_, B=B_, ds=ds); prow.append(r)
        PAIRED = pd.DataFrame(prow)
        if len(PAIRED):
            print("\n=== Table 2 · Paired differences A − B (pp), bootstrap 95% CI over problems (10k), exact McNemar p ===")
            print(PAIRED[["A", "B", "ds", "n", "delta", "lo", "hi", "a_only", "b_only", "mcnemar_p"]].round(3).to_string(index=False))
        AN["paired"] = prow

        # ---------------------------------------------------------------- 3. seed replicates
        rep = []
        for name in ["GPTQ-W3", "LWRSA-W3@B*", "Random-W3@B*"]:
            vals = [(s, GEN[f"{name}|s{s}"]) for s in P["seeds"] if f"{name}|s{s}" in GEN]
            if len(vals) < 2:
                continue
            for ds in ["gsm8k", "math500"]:
                x = [v["acc"][ds]["acc"] for _, v in vals]
                rep.append(dict(config=name, ds=ds, seeds=[s for s, _ in vals], acc=[round(v, 2) for v in x],
                                mean=round(float(np.mean(x)), 2), std=round(float(np.std(x, ddof=1)), 2)))
            x = [v["dev_kl"] for _, v in vals]
            rep.append(dict(config=name, ds="dev_kl", seeds=[s for s, _ in vals], acc=[round(v, 4) for v in x],
                            mean=round(float(np.mean(x)), 4), std=round(float(np.std(x, ddof=1)), 4)))
        if rep:
            print("\n=== Table 3 · Calibration-seed replicates (mean ± sd over seeds) ===")
            print(pd.DataFrame(rep).to_string(index=False))
            seed_pairs = []
            for ds in ["gsm8k", "math500", "all"]:
                diffs = []
                for s in P["seeds"]:
                    a, b = correct_vec("LWRSA-W3@B*", s, ds), correct_vec("GPTQ-W3", s, ds)
                    if a is not None and b is not None:
                        diffs.append(a - b)
                if len(diffs) >= 2:
                    D = np.mean(diffs, 0); rng = np.random.default_rng(1)
                    bt = np.array([D[rng.integers(0, len(D), len(D))].mean() for _ in range(10000)])
                    seed_pairs.append(dict(ds=ds, n_seeds=len(diffs), per_seed=[round(100 * d.mean(), 2) for d in diffs],
                                           mean_delta=round(100 * D.mean(), 2), lo=round(100 * np.percentile(bt, 2.5), 2),
                                           hi=round(100 * np.percentile(bt, 97.5), 2)))
            if seed_pairs:
                print("LWRSA − GPTQ-W3 pooled over seeds (bootstrap over problems of the seed-averaged difference):")
                print(pd.DataFrame(seed_pairs).to_string(index=False))
            AN["replicates"] = rep; AN["replicate_pairs"] = seed_pairs

        # ---------------------------------------------------------------- 4. proxy tables (dev split)
        px = PROXY[S0]
        def pxrow(n):
            r = px[n]
            return dict(config=n, bpw=round(r["bpw"], 3), GB=round(r["gb"], 3), devKL=round(r["dev_kl"], 4),
                        se=round(r["dev_kl_se"], 4), agree=round(100 * r["dev_agree"], 2), traceNLL=round(r["dev_nll"], 4),
                        PPL=round(r["ppl"], 3) if "ppl" in r else None)
        print("\n=== Table 4 · Uniform baselines on the dev proxy (seed 42) ===")
        print(pd.DataFrame([pxrow(n) for n in ["FP16"] + [u[0] for u in UNIFORM] if n in px]).to_string(index=False))
        print("\n=== Table 5 · Allocation strategies at equal budgets (stitched GPTQ blocks; dev split) ===")
        sweep = []
        for B in BUDGETS:
            names = [n for n in px if n.endswith(f"@{bstr(B)}") and not n.startswith("Random#")]
            rnd = [px[n]["dev_kl"] for n in px if n.startswith("Random#") and n.endswith(f"@{bstr(B)}")]
            for n in sorted(names, key=lambda n: px[n]["dev_kl"]):
                sweep.append(dict(pxrow(n), budget=round(B, 4)))
            if rnd:
                sweep.append(dict(config=f"Random (mean±sd of {len(rnd)})@{bstr(B)}", budget=round(B, 4),
                                  devKL=round(float(np.mean(rnd)), 4), se=round(float(np.std(rnd, ddof=1)), 4)))
        SWEEP = pd.DataFrame(sweep)
        print(SWEEP[["budget", "config", "bpw", "GB", "devKL", "se", "agree", "traceNLL", "PPL"]].to_string(index=False))
        AN["sweep"] = sweep
        print("\nTuning table (selected variant used for all test-set LWRSA runs):", TUN.get("selected"))
        for r in TUN.get("table", []):
            print(f"  {r['variant']:<12} devKL@B* {r['kl_bstar']:.4f} | mean {r['kl_mean']:.4f}")

        # paired dev-KL comparison LWRSA vs controls at B* (bootstrap over dev sequences)
        best = f"LWRSA[{TUN.get('selected')}]@{bstr(B_STAR)}"
        dk = []
        for ctrl in [n for n in px if n.endswith(f"@{bstr(B_STAR)}") and n != best]:
            a, b = np.array(px[best]["dev_kl_per_seq"]), np.array(px[ctrl]["dev_kl_per_seq"])
            rng = np.random.default_rng(2); d = a - b
            bt = np.array([d[rng.integers(0, len(d), len(d))].mean() for _ in range(5000)])
            dk.append(dict(control=ctrl, rel_change_pct=round(100 * d.mean() / b.mean(), 1), lo=round(100 * np.percentile(bt, 2.5) / b.mean(), 1),
                           hi=round(100 * np.percentile(bt, 97.5) / b.mean(), 1), lwrsa_better_frac=round(float((d < 0).mean()), 2)))
        if dk:
            print(f"\n=== Table 6 · {best} vs every control at B*: relative dev-KL change (%), bootstrap CI over dev sequences ===")
            print(pd.DataFrame(dk).sort_values("rel_change_pct").to_string(index=False))
        AN["devkl_vs_controls"] = dk

        # seeds proxy table
        sp = []
        for n in ["GPTQ-W4", "GPTQ-W3", best, f"FirstLast@{bstr(B_STAR)}"]:
            v = [PROXY[s][n]["dev_kl"] for s in P["seeds"] if n in PROXY.get(s, {})]
            if v:
                sp.append(dict(config=n, seeds=len(v), devKL_mean=round(float(np.mean(v)), 4),
                               devKL_sd=round(float(np.std(v, ddof=1)), 4) if len(v) > 1 else None))
        rv = [PROXY[s][n]["dev_kl"] for s in P["seeds"] for n in PROXY.get(s, {}) if n.startswith("Random#") and n.endswith(f"@{bstr(B_STAR)}")]
        if rv:
            sp.append(dict(config=f"Random@B* (all draws)", seeds=len(rv), devKL_mean=round(float(np.mean(rv)), 4), devKL_sd=round(float(np.std(rv, ddof=1)), 4)))
        print("\n=== Table 7 · Dev-KL across calibration seeds ===")
        print(pd.DataFrame(sp).to_string(index=False)); AN["seed_proxy"] = sp
        st = jload("stability.json", {})
        if st:
            print("Ranking stability:", json.dumps(st["pairs"])); print("Selected blocks per seed:", st["selected_blocks"])
        AN["stability"] = st

        # ---------------------------------------------------------------- 5. proxy validity & Gap-A (perplexity vs reasoning)
        names = [n for n, _ in GEN_LIST if f"{n}|s{S0}" in GEN and n != "FP16"]
        if len(names) >= 4 and fp:
            acc = np.array([GEN[f"{n}|s{S0}"]["acc"]["macro_avg"] for n in names])
            kl = np.array([GEN[f"{n}|s{S0}"]["dev_kl"] for n in names])
            ppl = np.array([GEN[f"{n}|s{S0}"]["ppl"] for n in names])
            corr = dict(spearman_devkl_acc=float(spearmanr(kl, acc)[0]), spearman_ppl_acc=float(spearmanr(ppl, acc)[0]),
                        pearson_logkl_acc=float(pearsonr(np.log(kl), acc)[0]), n_configs=len(names))
            print("\n=== Proxy validity across quantized test configs ===\n", json.dumps(corr, indent=1))
            print("  config, ΔPPL% vs FP16, ΔAvg acc (pp):")
            for n, p_, a_ in zip(names, ppl, acc):
                print(f"   {n:<18} {100*(p_/fp['ppl']-1):7.2f}%  {a_-fp['acc']['macro_avg']:7.2f}")
            AN["proxy_validity"] = corr

        # additivity of isolated sensitivities (justifies the knapsack objective)
        iso = {3: PROF[S0]["iso3"].mean(1), 4: PROF[S0]["iso4"].mean(1), 8: PROF[S0]["iso8"].mean(1), 16: np.zeros(NL)}
        pred, meas = [], []
        for n, r in px.items():
            if r["method"] in ("gptq-stitched",) or n in ("GPTQ-W3", "GPTQ-W4", "FP16"):
                if all(b in iso for b in r["bits"]):
                    pred.append(sum(iso[b][l] for l, b in enumerate(r["bits"]))); meas.append(r["dev_kl"])
        if len(pred) > 3:
            AN["additivity"] = dict(spearman=float(spearmanr(pred, meas)[0]), pearson=float(pearsonr(pred, meas)[0]), n=len(pred))
            print("\nAdditivity (sum of isolated block KLs vs measured dev-KL of the combined model):", AN["additivity"])

        # profiling-set size: rank stability of iso3 vs number of profiling traces
        pr_ = PROF[S0]["iso3"]; N = pr_.shape[1]; full = pr_.mean(1); rng = np.random.default_rng(3); ps = []
        for n in sorted({max(2, N // 8), max(2, N // 4), max(2, N // 2), N}):
            rh = [spearmanr(pr_[:, rng.choice(N, n, replace=False)].mean(1), full)[0] for _ in range(50)]
            ps.append(dict(n_traces=n, spearman_mean=round(float(np.mean(rh)), 3), spearman_sd=round(float(np.std(rh)), 3)))
        print("\nProfiling-set size vs rank agreement with the full profile:", ps); AN["profile_size"] = ps

        # ---------------------------------------------------------------- 6. difficulty breakdown and qualitative examples
        lv = []
        for n in ["FP16", "GPTQ-W4", "GPTQ-W3", "LWRSA-W3@B*", "GPTQ-W3-g64", "Random-W3@B*"]:
            f = jpath("gen/" + safe(f"correct_{n}_s{S0}") + ".json")
            if not os.path.exists(f):
                continue
            R = json.load(open(f))
            for L_ in range(1, 6):
                v = [r["correct"] for r in R.values() if r["ds"] == "math500" and r.get("level") == L_]
                if v:
                    lv.append(dict(config=n, level=L_, n=len(v), acc=round(100 * np.mean(v), 1)))
        if lv:
            LV = pd.DataFrame(lv).pivot(index="config", columns="level", values="acc")
            print("\n=== Table 8 · MATH-500 accuracy by difficulty level (%) ===\n", LV.to_string())
            AN["math_by_level"] = lv

        def show_examples(k=2):
            names_ = ["FP16", "GPTQ-W3", "LWRSA-W3@B*"]
            Rs = {}
            for n in names_:
                f = jpath("gen/" + safe(f"correct_{n}_s{S0}") + ".json")
                if not os.path.exists(f):
                    return
                Rs[n] = json.load(open(f))
            T = {n: {json.loads(l)["key"]: json.loads(l) for l in open(jpath("gen/" + safe(f"test_{n}_s{S0}") + ".jsonl"))} for n in names_}
            cases = [k_ for k_ in Rs["FP16"] if Rs["FP16"][k_]["correct"] and not Rs["GPTQ-W3"][k_]["correct"] and Rs["LWRSA-W3@B*"][k_]["correct"]][:k]
            cases += [k_ for k_ in Rs["FP16"] if Rs["FP16"][k_]["correct"] and not Rs["GPTQ-W3"][k_]["correct"] and not Rs["LWRSA-W3@B*"][k_]["correct"]][:k]
            tq = {t_["key"]: t_ for t_ in TEST}
            for k_ in cases:
                print("\n" + "=" * 100 + f"\n{k_} | gold = {tq[k_]['gold']}\nQ: {tq[k_]['q'][:400]}")
                for n in names_:
                    r, g = Rs[n][k_], T[n][k_]
                    print(f"--- {n}: pred={r['pred']!r} correct={r['correct']} tokens={r['n_tokens']} truncated={r['truncated']} 'Wait'x{r['waits']}")
                    print("    ...", g["text"][-500:].replace("\n", " "))
        print("\n=== Qualitative examples (end of each response) ===")
        optional(show_examples)
        jsave("analysis.json", AN)

    optional(_analysis)
    jsave("analysis.json", AN)


    # ===================================================================================== Stage H · Figures (saved as 200-dpi PNG in results/figs )
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    INK, INK2, GRID = "#191919", "#666666", "#e6e6e6"
    C_UNI, C_LW, C_CTL, C_REF = "#257de0", "#f47230", "#00b894", "#666666"   # fixed categorical order: uniform, LWRSA, controls
    plt.rcParams.update({"font.size": 10, "axes.edgecolor": INK2, "axes.labelcolor": INK, "xtick.color": INK2,
                         "ytick.color": INK2, "axes.grid": True, "grid.color": GRID, "grid.linewidth": 0.6,
                         "axes.spines.top": False, "axes.spines.right": False, "lines.linewidth": 2, "figure.dpi": 110,
                         "savefig.dpi": 200, "savefig.bbox": "tight", "legend.frameon": False, "text.color": INK})
    def family(n):
        if n == "FP16": return C_REF
        if n.startswith("LWRSA"): return C_LW
        if n.startswith(("Random", "FirstLast")) or "g64" in n: return C_CTL
        return C_UNI
    def savefig(fig, name):
        fig.savefig(jpath(f"figs/{name}.png")); plt.close(fig)
    SHORT = {"LWRSA-W3@B*": "LWRSA@B*", "Random-W3@B*": "Random@B*", "FirstLast-W3@B*": "First/Last@B*",
             "LWRSA-AWQ-W3@B*": "LWRSA-AWQ@B*", "LWRSA-P1(W4+8)": "LWRSA-P1"}

    def fig_acc_memory():
        names = [n for n, _ in GEN_LIST if f"{n}|s{S0}" in GEN]
        fig, axes = plt.subplots(1, 2, figsize=(11, 4.2), sharex=True)
        for ax, ds, title in [(axes[0], "gsm8k", "GSM8K"), (axes[1], "math500", "MATH-500")]:
            for n in names:
                g = GEN[f"{n}|s{S0}"]; a = g["acc"][ds]
                if n == "FP16":
                    ax.axhline(a["acc"], color=C_REF, lw=1.2, ls="--")
                    ax.text(0.01, a["acc"] + 0.5, f"FP16 {a['acc']:.1f}% ({g['gb']:.2f} GB)", color=INK2, fontsize=8,
                            transform=ax.get_yaxis_transform())
                    continue
                ax.errorbar(g["gb"], a["acc"], yerr=[[a["acc"] - a["ci"][0]], [a["ci"][1] - a["acc"]]], fmt="o", ms=7,
                            color=family(n), ecolor=family(n), elinewidth=1, capsize=0, mec="white", mew=1.2)
                ax.annotate(SHORT.get(n, n), (g["gb"], a["acc"]), xytext=(5, 3), textcoords="offset points", fontsize=7.5, color=INK)
            ax.set_title(title, loc="left", fontsize=11, color=INK); ax.set_xlabel("Weight memory (GB)")
        axes[0].set_ylabel("Accuracy (%)  · 95% Wilson CI")
        from matplotlib.lines import Line2D
        axes[1].legend(handles=[Line2D([], [], marker="o", ls="", color=c, label=l) for c, l in
                                [(C_UNI, "Uniform PTQ"), (C_LW, "LWRSA"), (C_CTL, "Equal-budget controls")]], loc="lower right", fontsize=8)
        fig.suptitle(f"Fig. 1  Reasoning accuracy vs. weight memory (DeepSeek-R1-Distill-Qwen-1.5B, seed {S0})", x=0.01, ha="left", fontsize=11)
        savefig(fig, "fig1_accuracy_vs_memory")

    def fig_sensitivity():
        fig, axes = plt.subplots(1, 2, figsize=(11, 3.8), sharex=True)
        cols = [C_UNI, C_LW, C_CTL]
        for i, s in enumerate(P["seeds"]):
            if s not in PROF:
                continue
            axes[0].plot(range(NL), PROF[s]["iso3"].mean(1), color=cols[i % 3], marker="o", ms=4, lw=1.6, label=f"seed {s}")
            axes[1].plot(range(NL), PROF[s]["loo4"].mean(1), color=cols[i % 3], marker="o", ms=4, lw=1.6, label=f"seed {s}")
        sel = [l for l, b in enumerate(ALLOC[str(S0)]["lwrsa"]) if b != 3]
        for ax in axes:
            for l in sel:
                ax.axvspan(l - 0.4, l + 0.4, color=C_LW, alpha=0.12, lw=0)
            ax.set_xlabel("Decoder block index")
        axes[0].set_yscale("log"); axes[0].set_ylabel("KL (nats/token), log scale")
        axes[0].set_title("Isolated sensitivity: only block l at 3 bit", loc="left", fontsize=10)
        axes[1].set_ylabel("KL reduction (nats/token)")
        axes[1].set_title("In-context gain: block l 3→4 bit, rest at 3 bit", loc="left", fontsize=10)
        axes[0].legend(fontsize=8)
        fig.suptitle(f"Fig. 2  Layer-wise reasoning sensitivity (GPTQ, calibration traces); shaded = LWRSA-selected blocks (seed {S0})",
                     x=0.01, ha="left", fontsize=11)
        savefig(fig, "fig2_sensitivity_profile")

    def fig_pareto():
        px = PROXY[S0]; best = f"LWRSA[{TUN['selected']}]@"
        fig, ax = plt.subplots(figsize=(7.5, 4.4))
        uni = [n for n in ["GPTQ-W3", "GPTQ-W3-g64", "GPTQ-W3-g32", "GPTQ-W4"] if n in px]
        ax.plot([px[n]["bpw"] for n in uni], [px[n]["dev_kl"] for n in uni], color=C_UNI, marker="s", ms=7, label="Uniform GPTQ (group size)")
        for n in uni:
            ax.annotate(n.replace("GPTQ-", ""), (px[n]["bpw"], px[n]["dev_kl"]), xytext=(5, 4), textcoords="offset points", fontsize=7.5)
        xs, ys, rm, rs = [], [], [], []
        for B in BUDGETS:
            if best + bstr(B) in px:
                xs.append(px[best + bstr(B)]["bpw"]); ys.append(px[best + bstr(B)]["dev_kl"])
            r = [px[n]["dev_kl"] for n in px if n.startswith("Random#") and n.endswith("@" + bstr(B))]
            if r:
                rm.append(np.mean(r)); rs.append(np.std(r))
        ax.plot(xs, ys, color=C_LW, marker="o", ms=8, label=f"LWRSA ({TUN['selected']})")
        if rm:
            ax.plot(BUDGETS[:len(rm)], rm, color=C_CTL, marker="o", ms=6, label="Random allocation (mean ± sd, 5 draws)")
            ax.fill_between(BUDGETS[:len(rm)], np.array(rm) - rs, np.array(rm) + rs, color=C_CTL, alpha=0.15, lw=0)
        for h in ["FirstLast", "WikiKL", "ActOutlier", "LocalErr"]:
            pts = [(px[f"{h}@{bstr(B)}"]["bpw"], px[f"{h}@{bstr(B)}"]["dev_kl"]) for B in BUDGETS if f"{h}@{bstr(B)}" in px]
            if pts:
                ax.plot(*zip(*pts), color=C_REF, lw=1, marker=".", ms=6, alpha=0.8)
                ax.annotate(h, pts[-1], xytext=(4, -2), textcoords="offset points", fontsize=7, color=INK2)
        ax.set_yscale("log"); ax.set_xlabel("Average bits per block-linear weight (incl. scales)")
        ax.set_ylabel("Dev-split KL to FP16 (nats/token, log)")
        ax.legend(fontsize=8, loc="upper right")
        ax.set_title("Fig. 3  Memory–fidelity trade-off on the held-out dev split (lower is better)", loc="left", fontsize=11)
        savefig(fig, "fig3_budget_pareto_devkl")

    def fig_lengths():
        names = [n for n, _ in GEN_LIST if f"{n}|s{S0}" in GEN]
        fig, axes = plt.subplots(1, 2, figsize=(11, 0.32 * len(names) + 1.4), sharey=True)
        y = np.arange(len(names))
        tm = [GEN[f"{n}|s{S0}"]["acc"]["all"]["tokens_mean"] for n in names]
        tr = [GEN[f"{n}|s{S0}"]["acc"]["all"]["trunc"] for n in names]
        for ax, v, xl in [(axes[0], tm, "Mean generated tokens"), (axes[1], tr, "Hit token cap (%)")]:
            ax.barh(y, v, color=[family(n) for n in names], height=0.6, edgecolor="white", linewidth=2)
            for yi, vi in zip(y, v):
                ax.text(vi, yi, f" {vi:.0f}" if xl.startswith("Mean") else f" {vi:.1f}", va="center", fontsize=7.5, color=INK)
            ax.set_xlabel(xl); ax.grid(axis="y", visible=False)
        axes[0].set_yticks(y); axes[0].set_yticklabels([SHORT.get(n, n) for n in names], fontsize=8); axes[0].invert_yaxis()
        fig.suptitle("Fig. 4  Output length and non-termination (all test problems)", x=0.01, ha="left", fontsize=11)
        savefig(fig, "fig4_length_truncation")

    def fig_ppl_acc():
        fp_ = GEN[f"FP16|s{S0}"]
        names = [n for n, _ in GEN_LIST if f"{n}|s{S0}" in GEN and n != "FP16"]
        fig, axes = plt.subplots(1, 2, figsize=(10.5, 4))
        for ax, key, xl, logx in [(axes[0], "ppl", "WikiText-2 perplexity increase vs FP16 (%)", False),
                                  (axes[1], "dev_kl", "Dev-split KL to FP16 (nats/token, log)", True)]:
            for n in names:
                g = GEN[f"{n}|s{S0}"]
                x = 100 * (g["ppl"] / fp_["ppl"] - 1) if key == "ppl" else g["dev_kl"]
                yv = g["acc"]["macro_avg"] - fp_["acc"]["macro_avg"]
                ax.plot(x, yv, "o", ms=7, color=family(n), mec="white", mew=1.2)
                ax.annotate(SHORT.get(n, n), (x, yv), xytext=(4, 3), textcoords="offset points", fontsize=7)
            if logx:
                ax.set_xscale("log")
            ax.axhline(0, color=INK2, lw=0.8); ax.set_xlabel(xl)
        axes[0].set_ylabel("Δ macro-avg accuracy vs FP16 (pp)")
        c = AN.get("proxy_validity", {})
        axes[0].set_title(f"Perplexity (Spearman ρ={c.get('spearman_ppl_acc', float('nan')):.2f})", loc="left", fontsize=10)
        axes[1].set_title(f"Reasoning-trace KL (Spearman ρ={c.get('spearman_devkl_acc', float('nan')):.2f})", loc="left", fontsize=10)
        fig.suptitle("Fig. 5  Which offline metric predicts reasoning loss?", x=0.01, ha="left", fontsize=11)
        savefig(fig, "fig5_metric_vs_accuracy")

    def fig_levels():
        lv = AN.get("math_by_level")
        if not lv:
            return
        fig, ax = plt.subplots(figsize=(7, 4))
        order = [("FP16", C_REF), ("GPTQ-W4", C_UNI), ("GPTQ-W3", "#0f4a96"), ("LWRSA-W3@B*", C_LW), ("Random-W3@B*", C_CTL)]
        for n, c in order:
            pts = sorted((r["level"], r["acc"]) for r in lv if r["config"] == n)
            if pts:
                ax.plot(*zip(*pts), color=c, marker="o", ms=6, label=SHORT.get(n, n), ls="--" if n == "FP16" else "-")
        ax.set_xticks(range(1, 6)); ax.set_xlabel("MATH difficulty level"); ax.set_ylabel("Accuracy (%)")
        ax.legend(fontsize=8)
        ax.set_title("Fig. 6  Where does accuracy go? MATH-500 by difficulty", loc="left", fontsize=11)
        savefig(fig, "fig6_math_by_level")

    def fig_additivity():
        px = PROXY[S0]
        iso = {3: PROF[S0]["iso3"].mean(1), 4: PROF[S0]["iso4"].mean(1), 8: PROF[S0]["iso8"].mean(1), 16: np.zeros(NL)}
        pts = [(sum(iso[b][l] for l, b in enumerate(r["bits"])), r["dev_kl"], n) for n, r in px.items()
               if (r["method"] == "gptq-stitched" or n in ("GPTQ-W3", "GPTQ-W4")) and all(b in iso for b in r["bits"])]
        if len(pts) < 4:
            return
        fig, ax = plt.subplots(figsize=(5.5, 4.2))
        ax.plot([p_[0] for p_ in pts], [p_[1] for p_ in pts], "o", ms=6, color=C_UNI, mec="white", mew=1)
        ax.set_xscale("log"); ax.set_yscale("log")
        ax.set_xlabel("Σ isolated block KL (calibration traces)"); ax.set_ylabel("Measured dev-split KL")
        a = AN.get("additivity", {})
        ax.set_title(f"Fig. 7  Additivity check (Spearman ρ={a.get('spearman', float('nan')):.2f}, n={len(pts)})", loc="left", fontsize=10)
        savefig(fig, "fig7_additivity")

    for f_ in [fig_acc_memory, fig_sensitivity, fig_pareto, fig_lengths, fig_ppl_acc, fig_levels, fig_additivity]:
        optional(f_)
    print("Figures saved to", jpath("figs"))


    # ===================================================================================== Final · Machine-readable results dump (this output is what the report is written from)
    # Robust to a kernel restart: everything is re-read from the results folder (Drive), nothing needs to be in memory.
    def _strip(o):
        if isinstance(o, dict):
            return {k: _strip(v) for k, v in o.items() if k not in ("dev_kl_per_seq",)}
        if isinstance(o, list):
            return [_strip(v) for v in o]
        if isinstance(o, float):
            return round(o, 5)
        return o
    def _safe(fn, default=None):
        try:
            return fn()
        except Exception as e:
            print("  (dump: skipped one item:", type(e).__name__, e, ")"); return default
    def _sens():
        out = {}
        for f in sorted(glob.glob(jpath("sens/*.npy"))):
            a = np.load(f)
            out[os.path.basename(f)[:-4]] = np.round(a.mean(1) if a.ndim == 2 else a, 6).tolist()
        return out
    _seeds = sorted({int(os.path.basename(f)[7:-5]) for f in glob.glob(jpath("proxy_s*.json"))} | set(P["seeds"]))
    ENV["finished"] = time.strftime("%Y-%m-%d %H:%M:%S")
    ENV["hours_this_session"] = round((time.time() - T_NOTEBOOK_START) / 3600, 2)
    jsave("env.json", ENV)
    _spl = _safe(lambda: jload("splits.json", {}), {})
    DUMP = dict(env=ENV, profile=PROFILE, settings=P,
                splits_sizes={k: (len(v) if hasattr(v, "__len__") else v) for k, v in _spl.items()},
                B_star=bpw(3, 64), budgets=[bpw(3, 64), bpw(3, 32)],
                tuning=jload("tuning.json"), alloc=jload("alloc.json"), stability=jload("stability.json"),
                gen_summary=jload("gen_summary.json"), gen_meta=jload("gen_meta.json"),
                proxy={s: jload(f"proxy_s{s}.json") for s in _seeds}, qsets_meta=jload("qsets_meta.json"),
                sens=_safe(_sens, {}), analysis=jload("analysis.json"), timeline=jload("timeline.json"))
    with open(jpath("RESULTS_DUMP.json"), "w") as f:
        json.dump(_strip(DUMP), f, separators=(",", ":"), default=str)
    print("Machine-readable results written to", jpath("RESULTS_DUMP.json"))
    zip_base = f"{BASE}/LWRSA_results_{PROFILE}"
    _LOGF.flush()
    _safe(lambda: shutil.make_archive(zip_base, "zip", RES))
    print(f"\nResults zip: {zip_base}.zip  (sessions so far: {len(ENV.get('sessions', []))})")
    print("=" * 100 + f"\nALL DONE. Send this file back:  {zip_base}.zip\n"
          f"(The folder {LOCAL} only holds intermediate quantized weights and can be deleted.)\n" + "=" * 100)
