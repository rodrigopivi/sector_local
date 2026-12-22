"""Run Kimodo's foot cleanup in an Intel Python under Rosetta.

NVIDIA's motion_correction library uses Intel instructions and cannot be built
for Apple silicon. generate.py installs this bridge in its place. It sends the
arguments of each call to a second Python, X86_PYTHON, which loads the Intel
build from X86_LIB, and copies the corrected arrays back.
"""
import os
import pickle
import subprocess
import sys

if __name__ == '__main__':
    sys.path.insert(0, os.environ['X86_LIB'])
    import _motion_correction
    arguments = pickle.load(sys.stdin.buffer)
    _motion_correction.correct_motion(*arguments)
    pickle.dump(arguments[:2], sys.stdout.buffer)


def correct_motion(*arguments):
    import numpy as np
    plain = [a if isinstance(a, (np.ndarray, list, int, float, bool)) else np.asarray(a, dtype=np.float32) for a in arguments]
    done = subprocess.run([os.environ['X86_PYTHON'], os.path.abspath(__file__)], input=pickle.dumps(plain, protocol=4), stdout=subprocess.PIPE, check=True)
    # The library edits the first two arrays in place.
    for target, value in zip(arguments, pickle.loads(done.stdout)):
        target[...] = value


def install(package):
    """Offer NVIDIA's Python wrapper with this function beneath it."""
    import types
    module = types.ModuleType('motion_correction')
    module.correct_motion, module.__path__ = correct_motion, [package]
    sys.modules['motion_correction'] = module
