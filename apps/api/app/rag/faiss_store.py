"""FAISS IndexFlatIP knowledge store indexing pre-seeded engineering artifacts."""

from __future__ import annotations

from pathlib import Path

import faiss
import numpy as np

from app.models import KnowledgeDoc, RetrievedChunk
from app.rag.budgeter import estimate_tokens
from app.rag.embeddings import EMBEDDING_DIM, embed_text

DEFAULT_KNOWLEDGE_DIR = Path(__file__).resolve().parent.parent / "knowledge"


def _parse_knowledge_markdown(path: Path) -> KnowledgeDoc:
    raw = path.read_text(encoding="utf-8")
    lines = raw.splitlines()
    meta: dict[str, str] = {}
    body_start = 0
    for idx, line in enumerate(lines):
        if not line.strip():
            body_start = idx + 1
            break
        if ":" in line:
            key, val = line.split(":", 1)
            meta[key.strip().lower()] = val.strip()
        else:
            body_start = idx
            break

    content = "\n".join(lines[body_start:]).strip() or raw.strip()
    doc_id = meta.get("id", path.stem)
    title = meta.get("title", path.stem.replace("-", " ").title())
    category = meta.get("category", "general")
    tags = [t.strip() for t in meta.get("tags", "").split(",") if t.strip()]
    priority = float(meta.get("priority", "1.0"))

    return KnowledgeDoc(
        doc_id=doc_id,
        title=title,
        category=category,
        tags=tags,
        priority=priority,
        content=content,
        token_count=estimate_tokens(content),
    )


class FaissKnowledgeStore:
    """In-memory FAISS inner-product vector index over local Markdown ADRs & runbooks."""

    def __init__(self, knowledge_dir: Path | None = None) -> None:
        self.knowledge_dir = knowledge_dir or DEFAULT_KNOWLEDGE_DIR
        self._docs: list[KnowledgeDoc] = []
        self._doc_map: dict[str, KnowledgeDoc] = {}
        self._index = faiss.IndexFlatIP(EMBEDDING_DIM)
        self._load_and_index()

    def _load_and_index(self) -> None:
        paths = sorted(self.knowledge_dir.glob("*.md"))
        if not paths:
            return
        vectors: list[np.ndarray] = []
        for path in paths:
            doc = _parse_knowledge_markdown(path)
            self._docs.append(doc)
            self._doc_map[doc.doc_id] = doc
            searchable = f"{doc.title}\n{doc.category}\n{' '.join(doc.tags)}\n{doc.content}"
            vectors.append(embed_text(searchable))

        matrix = np.vstack(vectors).astype(np.float32)
        self._index.add(matrix)

    def list_docs(self) -> list[KnowledgeDoc]:
        """Return all indexed knowledge artifacts."""
        return list(self._docs)

    def get_doc(self, doc_id: str) -> KnowledgeDoc | None:
        """Fetch a single knowledge artifact by doc_id."""
        return self._doc_map.get(doc_id)

    def search(
        self,
        query: str,
        *,
        top_k: int = 4,
        boost_doc_ids: list[str] | None = None,
    ) -> list[RetrievedChunk]:
        """Search FAISS index and optionally boost explicitly @mentioned doc IDs."""
        if not self._docs:
            return []

        mention_set = set(boost_doc_ids or [])
        k = min(len(self._docs), max(top_k, len(self._docs)))
        query_vec = embed_text(query).reshape(1, EMBEDDING_DIM).astype(np.float32)
        scores, indices = self._index.search(query_vec, k)

        scored: list[tuple[float, RetrievedChunk]] = []
        for raw_score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(self._docs):
                continue
            doc = self._docs[int(idx)]
            base_sim = max(0.05, min(0.99, round((float(raw_score) + 1.0) / 2.0, 4)))
            mentioned = doc.doc_id in mention_set
            effective_score = base_sim + (0.35 if mentioned else 0.0)
            snippet = " ".join(doc.content.split())[:280]
            chunk = RetrievedChunk(
                doc_id=doc.doc_id,
                title=doc.title,
                category=doc.category,
                snippet=snippet,
                similarity=round(min(0.99, base_sim + (0.15 if mentioned else 0.0)), 4),
                priority=doc.priority,
                token_count=doc.token_count,
                mentioned=mentioned,
            )
            scored.append((effective_score, chunk))

        scored.sort(key=lambda item: (1 if item[1].mentioned else 0, item[0]), reverse=True)
        return [item[1] for item in scored[:top_k]]
