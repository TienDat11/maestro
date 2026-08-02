// maestro-config.mjs — CẤU HÌNH MODEL TRUNG TÂM (embedding + reranking).
//
// 👉 ĐỔI MODEL Ở ĐÂY: sửa giá trị trong CONFIG bên dưới là xong.
//    Env var (MAESTRO_*) ghi đè lúc chạy, ưu tiên hơn file này — bạn không cần
//    đụng code, chỉ sửa file này hoặc set env.
//
// Ví dụ đổi model embedding: sửa `model` dưới `embedding`.
// Ví dụ đổi model rerank:   sửa `model` dưới `reranker`.
export const CONFIG = {
  embedding: {
    // OpenAI-compatible embeddings endpoint (aibox /v1/embeddings)
    baseUrl: "https://api.ai-box.vn/v1",
    // ─── ĐỔI MODEL EMBEDDING Ở ĐÂY ───
    model: "text-embedding-v4",
    // "remote" (aibox, không cần Python) | "local" (cần Python + HF model)
    backend: "remote",
    // Tên model local (nếu backend="local") — HF model name
    localModel: "Qwen3-Embedding-0.6B",
  },
  reranker: {
    // "aibox" (remote, cùng key embedding — ưu tiên) | "local-bge" (cần Python) | "auto" | "none"
    backend: "aibox",
    // ─── ĐỔI MODEL RERANK REMOTE (aibox) Ở ĐÂY ───
    remoteModel: "qwen3-rerank",
    // ─── ĐỔI MODEL RERANK LOCAL Ở ĐÂY ───
    model: "bge-reranker-v2-m3",
    // Path snapshot đầy đủ (config.json + model.safetensors) của model local — ổ D
    path: "D:/huggingface_cache/hub/models--BAAI--bge-reranker-v2-m3/snapshots/953dc6f6f85a1b2dbfca4c34a2796e7dde08d41e",
    // Python executable — đã xác minh /d/miniconda3/python.exe có sentence-transformers
    python: "D:/miniconda3/python.exe",
  },
};

// Env override (MAESTRO_*) — ghi đè CONFIG lúc chạy.
export function resolveConfig() {
  return {
    embedding: {
      baseUrl: process.env.MAESTRO_EMBED_BASE_URL || CONFIG.embedding.baseUrl,
      model: process.env.MAESTRO_EMBED_MODEL || CONFIG.embedding.model,
      backend: process.env.MAESTRO_EMBED_BACKEND || CONFIG.embedding.backend,
      localModel: CONFIG.embedding.localModel,
    },
    reranker: {
      backend: process.env.MAESTRO_RERANKER || CONFIG.reranker.backend,
      model: process.env.MAESTRO_RERANK_MODEL || CONFIG.reranker.model,
      remoteModel: process.env.MAESTRO_RERANK_REMOTE_MODEL || CONFIG.reranker.remoteModel,
      path: CONFIG.reranker.path,
      python: process.env.MAESTRO_RERANK_PYTHON || CONFIG.reranker.python,
    },
  };
}
