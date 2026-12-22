"""Generate the trial motions with NVIDIA Kimodo. Offline, outside the game.

    python generate.py encode MODELS KIMODO OUT
    python generate.py motion MODELS KIMODO OUT SEED [--blank] [--clean]

MODELS holds the pinned weights and KIMODO the pinned code. The two steps are
separate so that the 16 GB text encoder loads once. Nothing is downloaded.
--clean applies Kimodo's own foot cleanup through correct.py.
"""
import json
import os
import resource
import sys
import time

step, models, code, out = sys.argv[1], *map(os.path.abspath, sys.argv[2:5])
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', CHECKPOINT_DIR=models, TEXT_ENCODERS_DIR=models, TEXT_ENCODER_DEVICE='cpu')
plan = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prompts.json')))
sys.path.insert(0, code)
os.chdir(models)  # the adapters name their base model by relative path
import numpy as np
import torch

names, texts = list(plan['actions']), [a['text'] for a in plan['actions'].values()]
cache = os.path.join(out, 'embeddings.npz')
memory = lambda: round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1e9, 2)

if step == 'encode':
    from kimodo.model import LLM2VecEncoder
    began = time.time()
    encoder = LLM2VecEncoder('McGill-NLP/LLM2Vec-Meta-Llama-3-8B-Instruct-mntp', 'McGill-NLP/LLM2Vec-Meta-Llama-3-8B-Instruct-mntp-supervised', 'bfloat16', 4096, 'cpu')
    loaded = time.time()
    features = np.stack([encoder(t)[0].float().numpy() for t in texts])
    near = lambda a, b: float(a.ravel() @ b.ravel() / np.linalg.norm(a) / np.linalg.norm(b))
    np.savez(cache, texts=np.array(texts), features=features)
    print(json.dumps({'load': round(loaded - began, 1), 'encode': round(time.time() - loaded, 1), 'peakGB': memory(), 'shape': features.shape,
        'similarity': [[round(near(a, b), 3) for b in features] for a in features]}))
else:
    from kimodo.exports.bvh import save_motion_bvh
    from kimodo.model.load_model import load_model
    from kimodo.skeleton import SOMASkeleton30, global_rots_to_local_rots
    seed, blank, clean = int(sys.argv[5]), '--blank' in sys.argv, '--clean' in sys.argv

    class Cached:
        """Hand back the stored embedding of each prompt."""
        def __init__(self):
            self.known = {} if blank else dict(zip(*(np.load(cache)[k] for k in ('texts', 'features'))))
        def to(self, device): return self
        def eval(self): return self
        def get_device(self): return 'cpu'
        def __call__(self, asked):
            return torch.stack([torch.zeros(1, 4096) if blank else torch.tensor(self.known[t]) for t in asked]), [1] * len(asked)

    if clean:
        import correct
        correct.install(os.path.join(code, 'MotionCorrection/python/motion_correction'))

    began = time.time()
    model = load_model('Kimodo-SOMA-RP-v1.2', device='cpu', text_encoder=Cached())
    loaded = time.time()
    torch.manual_seed(seed)
    frames = [round(a['seconds'] * model.fps) + 1 for a in plan['actions'].values()]
    result = model(texts, frames, num_denoising_steps=plan['steps'], cfg_weight=[plan['textGuidance'], 2.0], post_processing=clean, progress_bar=lambda x: x)
    done = time.time()
    skeleton = model.skeleton.somaskel77 if isinstance(model.skeleton, SOMASkeleton30) else model.skeleton
    for i, name in enumerate(names):
        n = frames[i]
        local = global_rots_to_local_rots(result['global_rot_mats'][i][:n], skeleton)
        save_motion_bvh(os.path.join(out, f"{name}-{seed}{'-clean' if clean else ''}.bvh"), local, result['posed_joints'][i][:n, skeleton.root_idx], skeleton=skeleton, fps=model.fps, standard_tpose=True)
    print(json.dumps({'seed': seed, 'clean': clean, 'load': round(loaded - began, 1), 'generate': round(done - loaded, 1), 'peakGB': memory(), 'threads': torch.get_num_threads()}))
