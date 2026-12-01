# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["mlx-audio==0.6.9", "numpy", "scipy"]
# ///
"""Creates a voice from a written description.

The voice is described in scripts/voice/voices.json. This script speaks one
reference sentence in that voice and saves it to scripts/voice/refs/<name>.wav.
generate.py then copies that voice for every line the guide says.

Usage: uv run scripts/voice/design.py <name> [--seed N]
Needs an Apple Silicon Mac. The model (about 4 GB) is downloaded on first use.
"""
import argparse
import json
from pathlib import Path

import mlx.core as mx
import numpy as np
from mlx_audio.tts.utils import load_model
from scipy.io import wavfile

HERE = Path(__file__).parent

parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
parser.add_argument("name")
parser.add_argument("--seed", type=int, help="a different number gives a different take on the same description")
args = parser.parse_args()

config = json.loads((HERE / "voices.json").read_text())
voice = config["voices"][args.name]
seed = args.seed if args.seed is not None else voice["seed"]

model = load_model(config["design_model"])
mx.random.seed(seed)
parts = list(model.generate_voice_design(text=config["reference_text"], language="English", instruct=voice["description"]))
audio = np.concatenate([np.array(p.audio, dtype=np.float32) for p in parts])
audio = audio / max(1.0, float(np.abs(audio).max()))
out = HERE / "refs" / f"{args.name}.wav"
out.parent.mkdir(exist_ok=True)
wavfile.write(out, parts[0].sample_rate, (audio * 32767).astype(np.int16))
print(f"Saved {out} ({len(audio) / parts[0].sample_rate:.1f} s, seed {seed}). If you keep it, put the seed in voices.json.")
