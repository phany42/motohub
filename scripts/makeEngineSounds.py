"""Renders the two engine sounds in frontend/public/sounds. Needs numpy and ffmpeg.

Run from the repository root: python3 scripts/makeEngineSounds.py
"""
import subprocess
import numpy as np

RATE = 44100
rng = np.random.default_rng(7)


def ring(length, partials):
    t = np.arange(length) / RATE
    return sum(level * np.exp(-t * decay) * np.sin(2 * np.pi * pitch * t) for pitch, decay, level in partials)


# One firing stroke: a low thump through the pipe with a short breath of noise on top.
STROKE = int(RATE * 0.16)
thump = ring(STROKE, [(62, 26, 1.0), (118, 34, 0.7), (196, 48, 0.4), (330, 70, 0.22), (540, 110, 0.1)])
breath = np.convolve(rng.normal(size=STROKE), np.ones(9) / 9, "same") * np.exp(-np.arange(STROKE) / RATE * 95)


def engine(rpm, load):
    out = np.zeros(len(rpm) + STROKE)
    turn = np.cumsum(rpm / 60 / RATE)
    # A parallel twin that fires at uneven gaps, so it lopes at idle.
    for offset in (0.0, 0.75):
        for stroke in np.arange(np.ceil(turn[0]), turn[-1], 2.0) + offset:
            at = np.searchsorted(turn, stroke)
            if at >= len(rpm):
                continue
            power = 0.45 + 0.55 * load[at]
            out[at : at + STROKE] += power * rng.uniform(0.9, 1.1) * (thump + (0.35 + 0.5 * load[at]) * breath)
    return out[: len(rpm)]


def curve(points, seconds):
    t = np.linspace(0, seconds, int(seconds * RATE))
    return np.interp(t, *zip(*points))


def save(name, sound):
    sound = np.tanh(sound / np.abs(sound).max() * 1.6)
    fade = int(RATE * 0.02)
    sound[:fade] *= np.linspace(0, 1, fade)
    tail = int(RATE * 0.55)
    sound[-tail:] *= np.linspace(1, 0, tail) ** 1.6
    pcm = (sound * 0.8 * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-b:a", "72k", f"frontend/public/sounds/{name}.mp3"], input=pcm, check=True)


seconds = 2.3
save("engine-rev", engine(curve([(0, 1500), (0.42, 5600), (0.62, 5900), (1.5, 2100), (2.3, 1450)], seconds), curve([(0, 0.8), (0.55, 1), (0.75, 0.25), (2.3, 0.1)], seconds)))

# Starter motor whine and three slow turns, then the engine catches.
crank = 0.75
t = np.arange(int(crank * RATE)) / RATE
whine = 0.16 * np.sin(2 * np.pi * (410 * t + 6 * np.sin(2 * np.pi * 5.5 * t) / 5.5)) * (0.7 + 0.3 * np.sin(2 * np.pi * 5.5 * t))
turning = whine + 0.45 * engine(curve([(0, 300), (crank, 420)], crank), np.zeros(len(t)))
running = engine(curve([(0, 1300), (0.3, 3600), (0.9, 1900), (1.9, 1350)], 1.9), curve([(0, 0.9), (0.35, 0.9), (0.6, 0.2), (1.9, 0.1)], 1.9))
save("engine-start", np.concatenate([turning, running]))
