"""Synthesize bespoke UI & transition SFX and mix with music into a 35s master track."""

import math
import os
import random
import struct
import subprocess
import wave

SAMPLE_RATE = 48000
DURATION_SEC = 35.0
TOTAL_SAMPLES = int(SAMPLE_RATE * DURATION_SEC)

MUSIC_SRC = r"C:\Users\hosse\.agents\skills\promo-video\music\the-upbeat-inspiring-corporate-142313.mp3"
OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "audio"))
SFX_TRACK_WAV = os.path.join(OUT_DIR, "sfx-track.wav")
FINAL_MP3 = os.path.join(OUT_DIR, "promo-audio.mp3")


def clamp(v: float) -> float:
    return max(-1.0, min(1.0, v))


def add_stereo_sample(buf_l: list[float], buf_r: list[float], idx: int, l_val: float, r_val: float) -> None:
    if 0 <= idx < TOTAL_SAMPLES:
        buf_l[idx] += l_val
        buf_r[idx] += r_val


def synth_sub_impact(buf_l: list[float], buf_r: list[float], start_s: float, gain: float = 0.65, dur: float = 0.95) -> None:
    start_idx = int(start_s * SAMPLE_RATE)
    n = int(dur * SAMPLE_RATE)
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        freq = 128.0 * math.exp(-t * 5.8) + 38.0
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        env = math.exp(-t * 4.2) * min(1.0, t / 0.008)
        body = math.sin(phase) + 0.18 * math.sin(2.0 * phase) * math.exp(-t * 9.0)
        val = body * env * gain
        add_stereo_sample(buf_l, buf_r, start_idx + i, val, val)


def synth_metallic_whoosh(buf_l: list[float], buf_r: list[float], start_s: float, gain: float = 0.42, dur: float = 0.48) -> None:
    start_idx = int(start_s * SAMPLE_RATE)
    n = int(dur * SAMPLE_RATE)
    rng = random.Random(int(start_s * 1000))
    lp = 0.0
    bp = 0.0
    for i in range(n):
        u = i / n
        env = math.sin(math.pi * u) ** 1.3
        # Sweeping resonant filter + shimmering metallic harmonic
        cutoff = 0.04 + 0.42 * math.sin(math.pi * u)
        noise = rng.uniform(-1.0, 1.0)
        lp = lp + cutoff * (noise - lp)
        bp = 0.86 * bp + 0.14 * (noise - lp)
        tone_f = 340.0 + 780.0 * (u ** 1.2)
        shimmer = 0.25 * math.sin(2.0 * math.pi * tone_f * (i / SAMPLE_RATE))
        pan = 0.35 * (2.0 * u - 1.0)
        raw = (bp * 1.6 + shimmer) * env * gain
        add_stereo_sample(buf_l, buf_r, start_idx + i, raw * (1.0 - pan), raw * (1.0 + pan))


def synth_ui_click(buf_l: list[float], buf_r: list[float], start_s: float, pitch: float = 1150.0, gain: float = 0.36) -> None:
    start_idx = int(start_s * SAMPLE_RATE)
    n = int(0.065 * SAMPLE_RATE)
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 95.0) * min(1.0, t / 0.0015)
        sig = (
            math.sin(2.0 * math.pi * pitch * t)
            + 0.45 * math.sin(2.0 * math.pi * (pitch * 2.15) * t) * math.exp(-t * 140.0)
        )
        val = sig * env * gain
        add_stereo_sample(buf_l, buf_r, start_idx + i, val, val)


def synth_ui_tick(buf_l: list[float], buf_r: list[float], start_s: float, freq: float = 1480.0, gain: float = 0.22) -> None:
    start_idx = int(start_s * SAMPLE_RATE)
    n = int(0.045 * SAMPLE_RATE)
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 130.0) * min(1.0, t / 0.001)
        val = math.sin(2.0 * math.pi * freq * t) * env * gain
        add_stereo_sample(buf_l, buf_r, start_idx + i, val * 0.95, val * 1.05)


def synth_scan_sweep(buf_l: list[float], buf_r: list[float], start_s: float, gain: float = 0.30, dur: float = 1.05) -> None:
    start_idx = int(start_s * SAMPLE_RATE)
    n = int(dur * SAMPLE_RATE)
    phase = 0.0
    for i in range(n):
        u = i / n
        t = i / SAMPLE_RATE
        freq = 320.0 + 720.0 * (u ** 0.85)
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        env = math.sin(math.pi * u) * math.exp(-t * 0.9)
        pan = 0.25 * math.sin(u * math.pi * 2.0)
        val = (math.sin(phase) + 0.25 * math.sin(2.0 * phase)) * env * gain
        add_stereo_sample(buf_l, buf_r, start_idx + i, val * (1.0 - pan), val * (1.0 + pan))


def synth_chime(buf_l: list[float], buf_r: list[float], start_s: float, freqs: list[float], gain: float = 0.24, dur: float = 1.25) -> None:
    start_idx = int(start_s * SAMPLE_RATE)
    n = int(dur * SAMPLE_RATE)
    for idx_f, f in enumerate(freqs):
        delay = int(idx_f * 0.065 * SAMPLE_RATE)
        pan = -0.22 + 0.44 * (idx_f / max(1, len(freqs) - 1))
        for i in range(n):
            t = i / SAMPLE_RATE
            env = math.exp(-t * 3.4) * min(1.0, t / 0.006)
            val = (math.sin(2.0 * math.pi * f * t) + 0.22 * math.sin(2.0 * math.pi * (f * 2.0) * t) * math.exp(-t * 6.5)) * env * gain
            add_stereo_sample(buf_l, buf_r, start_idx + delay + i, val * (1.0 - pan), val * (1.0 + pan))


def write_wav(path: str, buf_l: list[float], buf_r: list[float]) -> None:
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray(TOTAL_SAMPLES * 4)
        for i in range(TOTAL_SAMPLES):
            li = int(clamp(buf_l[i] * 0.92) * 32767.0)
            ri = int(clamp(buf_r[i] * 0.92) * 32767.0)
            struct.pack_into("<hh", frames, i * 4, li, ri)
        wf.writeframes(bytes(frames))


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    buf_l = [0.0] * TOTAL_SAMPLES
    buf_r = [0.0] * TOTAL_SAMPLES

    # Scene 1: Hook & Star Reveal (0.00s - 5.40s)
    synth_sub_impact(buf_l, buf_r, 0.12, gain=0.62, dur=1.0)
    synth_chime(buf_l, buf_r, 1.55, [523.25, 659.25, 783.99], gain=0.18, dur=1.15)
    synth_metallic_whoosh(buf_l, buf_r, 4.96, gain=0.40, dur=0.48)

    # Scene 2: Landing Page + Stats + JSON Typing (5.00s - 11.40s)
    synth_ui_click(buf_l, buf_r, 5.42, pitch=980.0, gain=0.34)
    for k, freq in enumerate([1200.0, 1340.0, 1480.0, 1660.0]):
        synth_ui_tick(buf_l, buf_r, 7.20 + k * 0.34, freq=freq, gain=0.22)
    for k in range(5):
        synth_ui_tick(buf_l, buf_r, 9.05 + k * 0.16, freq=1780.0 + (k % 2) * 180.0, gain=0.14)
    synth_metallic_whoosh(buf_l, buf_r, 10.96, gain=0.40, dur=0.48)

    # Scene 3: Multi-Chain Scanner (/app/scan) (11.00s - 17.80s)
    synth_ui_click(buf_l, buf_r, 11.50, pitch=1120.0, gain=0.34)
    synth_scan_sweep(buf_l, buf_r, 12.60, gain=0.28, dur=1.05)
    for k, freq in enumerate([1180.0, 1320.0, 1460.0, 1620.0]):
        synth_ui_tick(buf_l, buf_r, 14.10 + k * 0.42, freq=freq, gain=0.24)
    synth_metallic_whoosh(buf_l, buf_r, 17.36, gain=0.42, dur=0.48)

    # Scene 4: Browser-Local ML-DSA-65 Vault (/app/vault) (17.40s - 23.80s)
    synth_ui_click(buf_l, buf_r, 18.10, pitch=1040.0, gain=0.36)
    synth_chime(buf_l, buf_r, 20.15, [587.33, 739.99, 880.0, 1174.66], gain=0.22, dur=1.35)
    synth_metallic_whoosh(buf_l, buf_r, 23.36, gain=0.42, dur=0.48)

    # Scene 5: Anchor & Authority Inspector (23.40s - 29.80s)
    synth_ui_click(buf_l, buf_r, 24.10, pitch=1180.0, gain=0.34)
    synth_sub_impact(buf_l, buf_r, 25.85, gain=0.48, dur=0.75)
    synth_chime(buf_l, buf_r, 25.85, [659.25, 830.61, 987.77], gain=0.21, dur=1.2)
    synth_ui_tick(buf_l, buf_r, 27.30, freq=1560.0, gain=0.24)
    synth_ui_tick(buf_l, buf_r, 27.72, freq=1760.0, gain=0.24)
    synth_metallic_whoosh(buf_l, buf_r, 29.36, gain=0.44, dur=0.48)

    # Scene 6: Ecosystem Strip & Closing CTA (29.40s - 35.00s)
    synth_sub_impact(buf_l, buf_r, 29.85, gain=0.58, dur=1.0)
    synth_ui_click(buf_l, buf_r, 31.85, pitch=1220.0, gain=0.34)
    synth_chime(buf_l, buf_r, 31.95, [523.25, 659.25, 783.99, 1046.5], gain=0.24, dur=1.9)

    write_wav(SFX_TRACK_WAV, buf_l, buf_r)

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        MUSIC_SRC,
        "-i",
        SFX_TRACK_WAV,
        "-filter_complex",
        (
            "[0:a]atrim=0:35,asetpts=PTS-STARTPTS,"
            "volume=0.38,afade=t=in:st=0:d=1.0,afade=t=out:st=32.4:d=2.6[music];"
            "[1:a]atrim=0:35,asetpts=PTS-STARTPTS,"
            "volume=0.90,afade=t=out:st=33.8:d=1.2[sfx];"
            "[music][sfx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[mix]"
        ),
        "-map",
        "[mix]",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "192k",
        "-ar",
        "48000",
        FINAL_MP3,
    ]
    subprocess.run(cmd, check=True)
    os.remove(SFX_TRACK_WAV)
    print(f"Built {FINAL_MP3}")


if __name__ == "__main__":
    main()
