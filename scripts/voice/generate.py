# /// script
# requires-python = ">=3.11,<3.13"
# dependencies = ["mlx-audio==0.6.9", "librosa", "numpy", "scipy"]
# ///
"""Records every line the guide says, in one of the voices in voices.json.

For each line it records a few takes, writes down what a speech recogniser hears
in each, and keeps the take that has every word right at the calmest pace.

Usage: uv run scripts/voice/generate.py <voice> [--out DIR] [--takes N]
Needs an Apple Silicon Mac, Node (to read the lines from the app) and macOS's
afconvert. The two models (about 5 GB) are downloaded on first use.

Without --out, the clips replace the app's voice: public/voice/ and
src/voice/manifest.json. With --out, they go to that folder for listening only.
"""
import argparse
import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path

import librosa
import mlx.core as mx
import numpy as np
from mlx_audio.stt.utils import load_model as load_listener
from mlx_audio.tts.utils import load_model
from scipy.io import wavfile

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
SR = 24000
# Children follow speech best at about two and a half words a second.
TARGET_WORDS_PER_SECOND = 2.5
TOO_FAST = 3.1
# A take whose pitch sits this many semitones from the voice's usual pitch sounds like someone else.
OFF_PITCH = 3.0
PAUSE_BETWEEN_SENTENCES = 0.38

parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
parser.add_argument("voice")
parser.add_argument("--out", type=Path, help="write clips here instead of into the app")
parser.add_argument("--takes", type=int, default=2, help="takes to record for every line")
parser.add_argument("--only-said-as", action="store_true", help="record again only the lines listed under said_as in voices.json")
parser.add_argument("--max-takes", type=int, default=7, help="keep trying up to this many when a line comes out wrong, rushed or off-pitch")
args = parser.parse_args()

config = json.loads((HERE / "voices.json").read_text())
if args.voice not in config["voices"]:
    raise SystemExit(f"No voice called {args.voice}. Choose from: {', '.join(config['voices'])}")
reference = HERE / "refs" / f"{args.voice}.wav"
if not reference.exists():
    raise SystemExit(f"{reference} is missing. Run design.py {args.voice} first.")

lines = json.loads(subprocess.run(["node", "scripts/voice/lines.mjs"], cwd=ROOT, check=True, capture_output=True, text=True).stdout)

# What a recogniser may write differently for the same sounds.
SAME_SOUND = {"weight": "wait", "1": "one", "2": "two", "3": "three", "4": "four", "detective": "detective"}


def words(text: str) -> list[str]:
    plain = re.sub(r"[^a-z0-9' ]", " ", text.lower().replace("-", " "))
    return [SAME_SOUND.get(w, w) for w in plain.split()]


def sentences(text: str) -> list[str]:
    """Splits a line into sentences, keeping a very short opener ("Yes.") with what follows."""
    parts = [p.strip() for p in re.split(r"(?<=[.?!])\s+", text) if p.strip()]
    merged: list[str] = []
    for part in parts:
        if merged and len(words(merged[-1])) <= 2:
            merged[-1] = f"{merged[-1]} {part}"
        else:
            merged.append(part)
    return merged


def trimmed(audio: np.ndarray) -> np.ndarray:
    cut, _ = librosa.effects.trim(audio, top_db=40)
    return cut


def say(model, text: str, seed: int) -> np.ndarray:
    """One take of a line: each sentence spoken on its own, with a breath between them."""
    pieces = []
    # Some lines are spoken from punctuation that adds pauses; the words are the same.
    for i, sentence in enumerate(sentences(config.get("said_as", {}).get(text, text))):
        mx.random.seed(seed * 100 + i)
        parts = list(model.generate(text=sentence, ref_audio=str(reference), ref_text=config["reference_text"], lang_code="English"))
        pieces.append(trimmed(np.concatenate([np.array(p.audio, dtype=np.float32) for p in parts])))
    gap = np.zeros(int(SR * PAUSE_BETWEEN_SENTENCES), dtype=np.float32)
    audio = pieces[0]
    for piece in pieces[1:]:
        audio = np.concatenate([audio, gap, piece])
    # Even loudness from clip to clip, a soft start and end, and a little quiet either side.
    audio = audio * (0.09 / max(1e-6, float(np.sqrt(np.mean(audio**2)))))
    audio = np.clip(audio, -0.97, 0.97)
    fade = int(SR * 0.012)
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade:] *= np.linspace(1, 0, fade)
    pad = lambda s: np.zeros(int(SR * s), dtype=np.float32)
    return np.concatenate([pad(0.06), audio, pad(0.18)])


def pitch_track(audio: np.ndarray) -> np.ndarray:
    f0, _, _ = librosa.pyin(audio, fmin=70, fmax=600, sr=SR, frame_length=2048)
    return f0[~np.isnan(f0)]


def measure(audio: np.ndarray, text: str) -> dict:
    f0 = pitch_track(audio)
    semitones = 12 * np.log2(f0 / np.median(f0)) if len(f0) else np.zeros(1)
    return {
        "seconds": round(len(audio) / SR, 2),
        "words_per_second": round(len(words(text)) / (len(audio) / SR - 0.24), 2),
        "pitch_hz": int(np.median(f0)) if len(f0) else 0,
        # How much the pitch moves. A flat, robotic voice is around 1 to 2; lively speech is 3 to 6.
        "pitch_movement": round(float(np.std(semitones)), 2),
    }


def wrong_words(heard: str, text: str) -> int:
    a, b = words(heard), words(text)
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]


speaker = load_model(config["speech_model"])
listener = load_listener("mlx-community/whisper-large-v3-turbo-asr-fp16")

usual_pitch = float(np.median(pitch_track(librosa.load(reference, sr=SR)[0])))

out_dir = args.out or ROOT / "public" / "voice"
out_dir.mkdir(parents=True, exist_ok=True)
manifest_path = out_dir / "manifest.json" if args.out else ROOT / "src" / "voice" / "manifest.json"
clips, report = {}, []
if args.only_said_as:
    # Keep everything already recorded and replace only the lines that have new punctuation.
    clips = json.loads(manifest_path.read_text())["clips"]
    todo = [t for t in lines if t in config.get("said_as", {})]
    report = [r for r in json.loads((out_dir / "report.json").read_text()) if r["text"] not in todo]
    lines = todo
else:
    for old in out_dir.glob("*.m4a"):
        old.unlink()

with tempfile.TemporaryDirectory() as tmp:
    for n, text in enumerate(lines, 1):
        best = None
        for take in range(args.max_takes):
            if take >= args.takes and best and best["good"]:
                break
            audio = say(speaker, text, seed=7 + take)
            wav = Path(tmp) / "take.wav"
            wavfile.write(wav, SR, (audio * 32767).astype(np.int16))
            heard = listener.generate(str(wav)).text.strip()
            m = measure(audio, text)
            m.update(wrong=wrong_words(heard, text), heard=heard, take=take)
            dull = max(0.0, 3.0 - m["pitch_movement"]) + max(0.0, m["pitch_movement"] - 6.5)
            m["off_pitch"] = round(abs(12 * np.log2(max(m["pitch_hz"], 1) / usual_pitch)), 1)
            m["off_pitch"] = float(m["off_pitch"])
            m["good"] = bool(m["wrong"] == 0 and m["words_per_second"] <= TOO_FAST and m["off_pitch"] <= OFF_PITCH)
            m["score"] = (
                m["wrong"] * 10
                + abs(m["words_per_second"] - TARGET_WORDS_PER_SECOND)
                + 0.4 * dull
                + 0.5 * max(0.0, m["off_pitch"] - OFF_PITCH / 2)
            )
            if best is None or m["score"] < best["score"]:
                best = {**m, "audio": audio}
        name = hashlib.sha1(text.encode()).hexdigest()[:12] + ".m4a"
        wav = Path(tmp) / "best.wav"
        wavfile.write(wav, SR, (best.pop("audio") * 32767).astype(np.int16))
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "56000", str(wav), str(out_dir / name)], check=True)
        clips[text] = name
        report.append({"text": text, "file": name, **best})
        flag = "" if best["wrong"] == 0 else f"  <-- {best['wrong']} word(s) differ: {best['heard']}"
        if best["wrong"] == 0 and not best["good"]:
            flag = "  <-- best of several takes, still a little fast or off-pitch"
        print(f"{n:2d}/{len(lines)} take {best['take']} {best['seconds']:5.1f}s {best['words_per_second']:.1f} w/s pitch {best['pitch_hz']}Hz movement {best['pitch_movement']:.1f}  {text[:48]}{flag}", flush=True)

manifest = {"voice": args.voice, "clips": clips}
manifest_path.parent.mkdir(exist_ok=True)
manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
(out_dir / "report.json").write_text(json.dumps(report, indent=2) + "\n")

wrong = [r for r in report if r["wrong"]]
rate = np.mean([r["words_per_second"] for r in report])
move = np.mean([r["pitch_movement"] for r in report])
print(f"\n{len(report)} clips in {out_dir}. Average pace {rate:.2f} words a second, pitch movement {move:.1f} semitones.")
print("Every word was heard correctly." if not wrong else f"{len(wrong)} clip(s) need a listen: " + "; ".join(r["text"][:40] for r in wrong))
