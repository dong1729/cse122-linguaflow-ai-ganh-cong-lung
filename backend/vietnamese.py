"""Translate bounded English cue batches offline. Only JSON travels on stdin/stdout."""
import json
import re
import sys
from pathlib import Path

import ctranslate2
import sentencepiece

model = Path(sys.prefix) / "translate-en_vi-1_9"
tokenizer = sentencepiece.SentencePieceProcessor(model_file=str(model / "sentencepiece.model"))
engine = ctranslate2.Translator(str(model / "model"), device="cpu", inter_threads=1, intra_threads=3,
                                compute_type="int8")

def translate(lines):
    # Split a long caption before tokenization, keeping its output at the same index.
    parts = [[] for _ in lines]
    inputs, owners = [], []
    for i, line in enumerate(lines):
        for piece in re.findall(r'.{1,230}(?:\s+|$)|.{1,230}', " ".join(line.split())):
            tokens = tokenizer.encode(piece.strip(), out_type=str)
            if tokens:
                owners.append(i)
                inputs.append(tokens)
    # OPUS-MT has a distinct target vocabulary. Decode its word boundaries directly.
    if inputs:
        results = engine.translate_batch(inputs, beam_size=2, max_batch_size=16,
                                         max_decoding_length=300, disable_unk=True)
        for index, result in zip(owners, results):
            parts[index].append("".join(result.hypotheses[0]).replace("▁", " ").strip())
    return [" ".join(row).strip() for row in parts]

if __name__ == "__main__":
    print(json.dumps(translate(json.load(sys.stdin)), ensure_ascii=False))
