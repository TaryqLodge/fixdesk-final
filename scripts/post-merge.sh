#!/bin/bash
set -e
pnpm install --frozen-lockfile
uv sync --frozen
# FastAPI migrations are explicit development steps with pre/post evidence.
# Never run the unused legacy Drizzle push against the application's database.
