"""FastAPI application entrypoint exposing Strawberry GraphQL and SSE trace streaming."""

from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncGenerator
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sse_starlette.sse import EventSourceResponse
from strawberry.fastapi import GraphQLRouter

from app.agents import AgentOrchestrator
from app.config import Settings, get_settings
from app.graphql import GraphQLContext, schema
from app.rag import FaissKnowledgeStore, TokenBudgeter
from app.safety import SafetyGate
from app.storage import Storage


class StreamRunRequest(BaseModel):
    """Request payload for POST /api/runs/stream."""

    workflow_id: str
    prompt: str
    variant: Literal["v1", "v2"] = "v2"
    mentioned_doc_ids: list[str] = Field(default_factory=list)
    max_context_tokens: int = 2048


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the LlamaFlow FastAPI app."""
    cfg = settings or get_settings()
    store = FaissKnowledgeStore()
    budgeter = TokenBudgeter()
    safety_gate = SafetyGate(cfg)
    storage = Storage(cfg.llamaflow_db_path)
    orchestrator = AgentOrchestrator(
        settings=cfg,
        store=store,
        budgeter=budgeter,
        safety_gate=safety_gate,
        storage=storage,
    )

    app = FastAPI(
        title="LlamaFlow API",
        version="0.1.0",
        description="Responsible AI Agent Orchestration, Context Engineering & Staged Rollout Studio",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.state.settings = cfg
    app.state.store = store
    app.state.storage = storage
    app.state.orchestrator = orchestrator

    async def get_graphql_context() -> GraphQLContext:
        return GraphQLContext(
            settings=cfg,
            store=store,
            storage=storage,
            orchestrator=orchestrator,
        )

    graphql_router = GraphQLRouter(schema, context_getter=get_graphql_context)
    app.include_router(graphql_router, prefix="/graphql")

    @app.get("/health")
    def health() -> dict[str, Any]:
        return {
            "status": "ok",
            "mode": cfg.llamaflow_mode,
            "model": cfg.llama_model,
            "indexed_docs": len(store.list_docs()),
        }

    @app.post("/api/runs/stream")
    async def stream_workflow_run(req: StreamRunRequest) -> EventSourceResponse:
        queue: asyncio.Queue[tuple[str, dict[str, Any]] | None] = asyncio.Queue()

        async def on_event(event_type: str, payload: dict[str, Any]) -> None:
            await queue.put((event_type, payload))

        async def runner() -> None:
            try:
                await orchestrator.run_workflow(
                    workflow_id=req.workflow_id,
                    prompt=req.prompt,
                    variant=req.variant,
                    mentioned_doc_ids=req.mentioned_doc_ids,
                    max_context_tokens=req.max_context_tokens,
                    event_callback=on_event,
                )
            except KeyError as exc:
                await queue.put(("error", {"detail": str(exc)}))
            finally:
                await queue.put(None)

        asyncio.create_task(runner())

        async def event_generator() -> AsyncGenerator[dict[str, str], None]:
            while True:
                item = await queue.get()
                if item is None:
                    break
                ev_type, payload = item
                yield {"event": ev_type, "data": json.dumps(payload)}

        return EventSourceResponse(event_generator())

    @app.get("/api/runs/{run_id}/stream")
    async def replay_run_stream(run_id: str) -> EventSourceResponse:
        run = storage.get_run(run_id)
        if not run:
            raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found")

        async def event_generator() -> AsyncGenerator[dict[str, str], None]:
            for span in run.spans:
                yield {"event": "span", "data": span.model_dump_json()}
            yield {"event": "completed", "data": run.model_dump_json()}

        return EventSourceResponse(event_generator())

    return app


app = create_app()
