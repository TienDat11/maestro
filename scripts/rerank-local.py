#!/usr/bin/env python
# scripts/rerank-local.py — local reranker (SF-3) dùng CrossEncoder.
# Load model từ HF cache local (config.reranker.path) qua sentence-transformers.
#
# Input  (stdin JSON): {"query": str, "candidates": [str,...], "model": str, "path": str}
# Output (stdout JSON): {"scores": [float,...], "model": str, "dims": int}
import json
import sys


def main():
    req = json.load(sys.stdin)
    query = req["query"]
    candidates = req.get("candidates", [])
    model_name = req.get("model", "BAAI/bge-reranker-v2-m3")
    model_path = req.get("path", "") or None

    from sentence_transformers import CrossEncoder

    model = CrossEncoder(model_path or model_name, max_length=512)
    pairs = [[query, c] for c in candidates]
    scores = model.predict(pairs).tolist()
    print(json.dumps({"scores": scores, "model": model_name, "count": len(candidates)}), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # noqa: BLE001 — report errors to the caller, never crash the CLI
        print(json.dumps({"error": str(e)}), flush=True)
        sys.exit(1)
