#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

echo "Running tests..."
./venv/Scripts/python.exe -m pytest -q

echo "Starting FastAPI backend..."
./venv/Scripts/python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
