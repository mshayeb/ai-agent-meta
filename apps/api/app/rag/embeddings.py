"""Deterministic local 256-dim L2-normalized embedding generator (zero external downloads)."""

from __future__ import annotations

import hashlib
import re

import numpy as np

EMBEDDING_DIM = 256
_TOKEN_RE = re.compile(r"[a-z0-9_]+")


def _hash_feature(feature: str) -> tuple[int, float]:
    digest = hashlib.blake2b(feature.encode("utf-8"), digest_size=8).digest()
    idx = int.from_bytes(digest[:4], "little") % EMBEDDING_DIM
    sign = 1.0 if (digest[4] & 1) == 0 else -1.0
    return idx, sign


def embed_text(text: str) -> np.ndarray:
    """Embed text into a deterministic L2-normalized float32 vector for FAISS IndexFlatIP."""
    vec = np.zeros(EMBEDDING_DIM, dtype=np.float32)
    tokens = _TOKEN_RE.findall(text.lower())
    if not tokens:
        vec[0] = 1.0
        return vec

    for tok in tokens:
        idx, sign = _hash_feature(f"u:{tok}")
        vec[idx] += sign * 1.5
        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                c_idx, c_sign = _hash_feature(f"c:{tok[i:i+3]}")
                vec[c_idx] += c_sign * 0.45

    for i in range(len(tokens) - 1):
        b_idx, b_sign = _hash_feature(f"b:{tokens[i]}_{tokens[i+1]}")
        vec[b_idx] += b_sign * 1.1

    norm = float(np.linalg.norm(vec))
    if norm > 0.0:
        vec /= norm
    else:
        vec[0] = 1.0
    return vec
