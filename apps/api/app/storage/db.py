"""SQLite storage for WorkflowRuns, Relay-style pagination, and Gatekeeper Rollouts."""

from __future__ import annotations

import base64
import math
import sqlite3
from datetime import UTC, datetime

from app.models import RolloutState, TelemetrySummary, WorkflowRun

DEFAULT_WORKFLOW_IDS = ("pr_review", "spec_rollout", "incident_triage")


def _encode_cursor(offset: int) -> str:
    return base64.b64encode(f"cursor:{offset}".encode("utf-8")).decode("ascii")


def _decode_cursor(cursor: str | None) -> int:
    if not cursor:
        return 0
    try:
        decoded = base64.b64decode(cursor.encode("ascii")).decode("utf-8")
        if decoded.startswith("cursor:"):
            return max(0, int(decoded.split(":", 1)[1]))
    except Exception:
        pass
    return 0


class Storage:
    """Thread-safe SQLite store supporting file-backed and ':memory:' databases."""

    def __init__(self, db_path: str = "llamaflow.db") -> None:
        self.db_path = db_path
        self._conn = sqlite3.connect(db_path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()
        self._seed_rollouts()

    def _init_schema(self) -> None:
        with self._conn:
            self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS workflow_runs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    run_id TEXT UNIQUE NOT NULL,
                    workflow_id TEXT NOT NULL,
                    variant TEXT NOT NULL,
                    status TEXT NOT NULL,
                    total_latency_ms REAL NOT NULL,
                    quality_score REAL NOT NULL,
                    groundedness_score REAL NOT NULL,
                    safety_passed INTEGER NOT NULL,
                    time_saved_minutes REAL NOT NULL,
                    created_at TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
                """
            )
            self._conn.execute(
                """
                CREATE TABLE IF NOT EXISTS rollout_states (
                    workflow_id TEXT PRIMARY KEY,
                    v2_traffic_pct INTEGER NOT NULL,
                    safety_threshold REAL NOT NULL,
                    p95_latency_slo_ms REAL NOT NULL,
                    status TEXT NOT NULL,
                    rollback_reason TEXT,
                    updated_at TEXT NOT NULL
                )
                """
            )

    def _seed_rollouts(self) -> None:
        now = datetime.now(UTC).isoformat()
        with self._conn:
            for wf_id in DEFAULT_WORKFLOW_IDS:
                self._conn.execute(
                    """
                    INSERT OR IGNORE INTO rollout_states (
                        workflow_id, v2_traffic_pct, safety_threshold,
                        p95_latency_slo_ms, status, rollback_reason, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (wf_id, 25, 0.95, 1500.0, "ACTIVE", None, now),
                )

    def save_run(self, run: WorkflowRun) -> WorkflowRun:
        """Persist a completed or blocked WorkflowRun."""
        with self._conn:
            self._conn.execute(
                """
                INSERT OR REPLACE INTO workflow_runs (
                    run_id, workflow_id, variant, status, total_latency_ms,
                    quality_score, groundedness_score, safety_passed,
                    time_saved_minutes, created_at, payload_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    run.run_id,
                    run.workflow_id,
                    run.variant,
                    run.status,
                    run.total_latency_ms,
                    run.quality_score,
                    run.groundedness_score,
                    1 if run.safety_passed else 0,
                    run.time_saved_minutes,
                    run.created_at,
                    run.model_dump_json(),
                ),
            )
        return run

    def get_run(self, run_id: str) -> WorkflowRun | None:
        """Fetch a single WorkflowRun by run_id."""
        row = self._conn.execute(
            "SELECT payload_json FROM workflow_runs WHERE run_id = ?",
            (run_id,),
        ).fetchone()
        if not row:
            return None
        return WorkflowRun.model_validate_json(row["payload_json"])

    def list_runs(
        self,
        *,
        first: int = 10,
        after: str | None = None,
        workflow_id: str | None = None,
    ) -> tuple[list[tuple[str, WorkflowRun]], bool, bool, int]:
        """Return Relay-paginated (cursor, run) edges, has_next, has_prev, and total_count."""
        offset = _decode_cursor(after) + (1 if after else 0)
        limit = max(1, min(first, 50))

        where = "WHERE workflow_id = ?" if workflow_id else ""
        params: tuple[object, ...] = (workflow_id,) if workflow_id else ()

        total_row = self._conn.execute(
            f"SELECT COUNT(*) AS cnt FROM workflow_runs {where}",
            params,
        ).fetchone()
        total_count = int(total_row["cnt"]) if total_row else 0

        rows = self._conn.execute(
            f"""
            SELECT payload_json FROM workflow_runs
            {where}
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            (*params, limit + 1, offset),
        ).fetchall()

        has_next = len(rows) > limit
        sliced = rows[:limit]
        edges = [
            (_encode_cursor(offset + idx), WorkflowRun.model_validate_json(r["payload_json"]))
            for idx, r in enumerate(sliced)
        ]
        has_prev = offset > 0
        return edges, has_next, has_prev, total_count

    def get_rollout_states(self) -> list[RolloutState]:
        """Return Gatekeeper rollout state for all registered workflows."""
        rows = self._conn.execute(
            "SELECT * FROM rollout_states ORDER BY workflow_id ASC"
        ).fetchall()
        return [
            RolloutState(
                workflow_id=r["workflow_id"],
                v2_traffic_pct=int(r["v2_traffic_pct"]),
                safety_threshold=float(r["safety_threshold"]),
                p95_latency_slo_ms=float(r["p95_latency_slo_ms"]),
                status=r["status"],
                rollback_reason=r["rollback_reason"],
                updated_at=r["updated_at"],
            )
            for r in rows
        ]

    def get_rollout_state(self, workflow_id: str) -> RolloutState | None:
        """Fetch rollout state for a single workflow."""
        row = self._conn.execute(
            "SELECT * FROM rollout_states WHERE workflow_id = ?",
            (workflow_id,),
        ).fetchone()
        if not row:
            return None
        return RolloutState(
            workflow_id=row["workflow_id"],
            v2_traffic_pct=int(row["v2_traffic_pct"]),
            safety_threshold=float(row["safety_threshold"]),
            p95_latency_slo_ms=float(row["p95_latency_slo_ms"]),
            status=row["status"],
            rollback_reason=row["rollback_reason"],
            updated_at=row["updated_at"],
        )

    def update_rollout_allocation(
        self, workflow_id: str, v2_traffic_pct: int
    ) -> RolloutState:
        """Update Gatekeeper canary traffic percentage (0-100)."""
        clamped = max(0, min(100, int(v2_traffic_pct)))
        now = datetime.now(UTC).isoformat()
        with self._conn:
            self._conn.execute(
                """
                INSERT INTO rollout_states (
                    workflow_id, v2_traffic_pct, safety_threshold,
                    p95_latency_slo_ms, status, rollback_reason, updated_at
                ) VALUES (?, ?, 0.95, 1500.0, 'ACTIVE', NULL, ?)
                ON CONFLICT(workflow_id) DO UPDATE SET
                    v2_traffic_pct = excluded.v2_traffic_pct,
                    status = 'ACTIVE',
                    rollback_reason = NULL,
                    updated_at = excluded.updated_at
                """,
                (workflow_id, clamped, now),
            )
        state = self.get_rollout_state(workflow_id)
        assert state is not None
        return state

    def get_telemetry_summary(self, workflow_id: str | None = None) -> TelemetrySummary:
        """Compute P50/P95 latency, safety pass rate, quality, and time saved."""
        where = "WHERE workflow_id = ?" if workflow_id else ""
        params: tuple[object, ...] = (workflow_id,) if workflow_id else ()
        rows = self._conn.execute(
            f"""
            SELECT variant, total_latency_ms, quality_score, groundedness_score,
                   safety_passed, time_saved_minutes
            FROM workflow_runs
            {where}
            """,
            params,
        ).fetchall()

        if not rows:
            return TelemetrySummary(
                total_runs=0,
                v1_runs=0,
                v2_runs=0,
                safety_pass_rate=1.0,
                p50_latency_ms=0.0,
                p95_latency_ms=0.0,
                avg_quality_score=0.0,
                avg_groundedness_score=0.0,
                total_time_saved_minutes=0.0,
            )

        latencies = sorted(float(r["total_latency_ms"]) for r in rows)
        n = len(latencies)
        p50 = latencies[max(0, math.ceil(0.50 * n) - 1)]
        p95 = latencies[max(0, math.ceil(0.95 * n) - 1)]
        v1_runs = sum(1 for r in rows if r["variant"] == "v1")
        v2_runs = sum(1 for r in rows if r["variant"] == "v2")
        safety_rate = sum(int(r["safety_passed"]) for r in rows) / n
        avg_quality = sum(float(r["quality_score"]) for r in rows) / n
        avg_ground = sum(float(r["groundedness_score"]) for r in rows) / n
        total_saved = sum(float(r["time_saved_minutes"]) for r in rows)

        return TelemetrySummary(
            total_runs=n,
            v1_runs=v1_runs,
            v2_runs=v2_runs,
            safety_pass_rate=round(safety_rate, 3),
            p50_latency_ms=round(p50, 1),
            p95_latency_ms=round(p95, 1),
            avg_quality_score=round(avg_quality, 3),
            avg_groundedness_score=round(avg_ground, 3),
            total_time_saved_minutes=round(total_saved, 1),
        )

    def evaluate_rollback(
        self,
        workflow_id: str,
        *,
        simulated_safety_rate: float | None = None,
        simulated_p95_ms: float | None = None,
    ) -> RolloutState:
        """Evaluate SLOs and auto-rollback v2 traffic to 0% if safety or latency regresses."""
        state = self.get_rollout_state(workflow_id)
        if not state:
            state = self.update_rollout_allocation(workflow_id, 25)

        telemetry = self.get_telemetry_summary(workflow_id)
        safety_rate = (
            simulated_safety_rate
            if simulated_safety_rate is not None
            else telemetry.safety_pass_rate
        )
        p95_ms = (
            simulated_p95_ms
            if simulated_p95_ms is not None
            else telemetry.p95_latency_ms
        )

        reasons: list[str] = []
        if safety_rate < state.safety_threshold:
            reasons.append(
                f"Safety pass rate {safety_rate:.2%} < threshold {state.safety_threshold:.2%}"
            )
        if p95_ms > state.p95_latency_slo_ms:
            reasons.append(
                f"P95 latency {p95_ms:.1f}ms > SLO {state.p95_latency_slo_ms:.1f}ms"
            )

        now = datetime.now(UTC).isoformat()
        if reasons:
            reason_str = "; ".join(reasons)
            with self._conn:
                self._conn.execute(
                    """
                    UPDATE rollout_states
                    SET v2_traffic_pct = 0,
                        status = 'ROLLED_BACK',
                        rollback_reason = ?,
                        updated_at = ?
                    WHERE workflow_id = ?
                    """,
                    (reason_str, now, workflow_id),
                )
        else:
            with self._conn:
                self._conn.execute(
                    """
                    UPDATE rollout_states
                    SET status = 'ACTIVE',
                        rollback_reason = NULL,
                        updated_at = ?
                    WHERE workflow_id = ?
                    """,
                    (now, workflow_id),
                )

        updated = self.get_rollout_state(workflow_id)
        assert updated is not None
        return updated
