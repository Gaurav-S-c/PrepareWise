import av
import numpy as np
import torch

from silero_vad import (
    get_speech_timestamps,
    load_silero_vad,
)


AUDIO_PATH = "data/audio/test_audio.m4a"
SAMPLE_RATE = 16000


def load_audio(path: str) -> torch.Tensor:
    """Decode audio with PyAV and return mono 16 kHz audio."""

    container = av.open(path)

    samples = []

    for frame in container.decode(audio=0):
        array = frame.to_ndarray()

        # Convert to mono.
        if array.ndim > 1:
            array = array.mean(axis=0)

        samples.append(array)

    container.close()

    if not samples:
        raise RuntimeError("No audio samples were decoded.")

    audio = np.concatenate(samples).astype(np.float32)

    # Normalize integer PCM if necessary.
    if np.max(np.abs(audio)) > 1.0:
        audio /= np.iinfo(np.int16).max

    # Resample to 16 kHz.
    resampler = av.AudioResampler(
        format="fltp",
        layout="mono",
        rate=SAMPLE_RATE,
    )

    container = av.open(path)
    resampled = []

    for frame in container.decode(audio=0):
        output = resampler.resample(frame)

        if not isinstance(output, list):
            output = [output]

        for out_frame in output:
            data = out_frame.to_ndarray()
            resampled.append(data.reshape(-1))

    container.close()

    if not resampled:
        raise RuntimeError("Audio resampling failed.")

    audio = np.concatenate(resampled).astype(np.float32)

    return torch.from_numpy(audio)


print("Loading VAD...")
model = load_silero_vad()

print("Loading and resampling audio...")
audio = load_audio(AUDIO_PATH)

print(
    f"Audio samples: {len(audio)} "
    f"({len(audio) / SAMPLE_RATE:.2f}s)"
)

print("Running VAD...")

timestamps = get_speech_timestamps(
    audio,
    model,
    sampling_rate=SAMPLE_RATE,
)

print(f"Speech segments detected: {len(timestamps)}")

for segment in timestamps:
    start = segment["start"] / SAMPLE_RATE
    end = segment["end"] / SAMPLE_RATE

    print(f"{start:.2f}s - {end:.2f}s")