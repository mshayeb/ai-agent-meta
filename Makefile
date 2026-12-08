.PHONY: help setup dev-api dev-web dev-docs test test-api test-web eval build build-web build-docs clean

help:
	@echo "LlamaFlow Monorepo Targets:"
	@echo "  make setup       Install Python 3.12 (uv) and Node workspace dependencies"
	@echo "  make dev-api     Run FastAPI + Strawberry GraphQL backend (port 8000)"
	@echo "  make dev-web     Run React 19 + StyleX + Lexical frontend"
	@echo "  make dev-docs    Run Docusaurus documentation site"
	@echo "  make test        Run all backend (pytest) and frontend (Jest) tests"
	@echo "  make test-api    Run Python backend pytest suite"
	@echo "  make test-web    Run frontend Jest test suite"
	@echo "  make eval        Run packages/evals A/B benchmark & regression gate"
	@echo "  make build       Build web and docs production bundles"
	@echo "  make build-web   Build web production bundle"
	@echo "  make build-docs  Build Docusaurus production bundle"
	@echo "  make clean       Remove local build artifacts and caches"

setup:
	cd apps/api && uv sync --python 3.12
	npm install

dev-api:
	cd apps/api && uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

dev-web:
	npm --workspace=apps/web run dev

dev-docs:
	npm --workspace=apps/docs run start

test-api:
	cd apps/api && uv run pytest

test-web:
	npm --workspace=apps/web test

test: test-api test-web

eval:
	cd apps/api && PYTHONPATH=../../packages/evals uv run python -m evals.run

build-web:
	npm --workspace=apps/web run build

build-docs:
	npm --workspace=apps/docs run build

build: build-web build-docs

clean:
	rm -rf apps/web/dist apps/web/coverage apps/docs/build apps/docs/.docusaurus
	rm -rf apps/api/.pytest_cache apps/api/.ruff_cache apps/api/llamaflow.db
	find . -type d -name "__pycache__" -prune -exec rm -rf {} +
