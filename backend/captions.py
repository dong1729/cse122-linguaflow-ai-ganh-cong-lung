"""Read public English captions or transcribe a private local WAV."""
from pathlib import Path
import json
import sys

mode, source = sys.argv[1:]
if mode == "youtube":
    from youtube_transcript_api import YouTubeTranscriptApi
    from requests import Session, Timeout, ConnectionError

    class CaptionSession(Session):
        def request(self, *args, **kwargs):
            kwargs.setdefault("timeout", (6, 15))
            return super().request(*args, **kwargs)

    # Only retry network failures. Never retry a restriction or a missing track.
    with CaptionSession() as session:
        api = YouTubeTranscriptApi(http_client=session)
        for attempt in range(2):
            try:
                cues = api.fetch(source, languages=["en", "en-US", "en-GB", "en-CA", "en-AU"])
                break
            except (Timeout, ConnectionError):
                if attempt:
                    sys.exit(75)
    result = [dict(start=s.start, end=s.start + s.duration, text=s.text) for s in cues]
elif mode in ("audio", "practice"):
    if mode == "practice":
        import numpy as np
        source = np.frombuffer(sys.stdin.buffer.read(960000), dtype="<i2").astype(np.float32) / 32768
        if not source.size or np.max(np.abs(source)) < 0.01:
            print("[]")
            sys.exit(0)
    from pywhispercpp.model import Model
    model = Path(sys.prefix) / "ggml-base.en.bin"
    if not model.is_file():
        raise FileNotFoundError(model)
    engine = Model(str(model), context_params={"use_gpu": False}, n_threads=4, print_realtime=False, print_progress=False)
    cues = engine.transcribe(source, language="en", max_len=86, split_on_word=True)
    result = [dict(start=s.t0 / 100, end=s.t1 / 100, text=s.text) for s in cues]
else:
    raise ValueError("Unknown source")
print(json.dumps(result, ensure_ascii=False))
