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
    // "none" (chỉ BM25+dense) | "local-bge" (cần Python) | "aibox" (khi provider có)
    backend: "local-bge",
    // ─── ĐỔI MODEL RERANK Ở ĐÂY ───
    model: "bge-reranker-v2-m3",
    // Path cache local của model (ổ D của admin) — nếu model đổi, sửa cả path này
    path: "D:/hf_cache/hub/models--BAAI--bge-reranker-v2-m3",
    // Python executable — để trống = tự dò (python/python3/py/miniconda)
    python: "",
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
      path: CONFIG.reranker.path,
      python: process.env.MAESTRO_RERANK_PYTHON || CONFIG.reranker.python,
    },
  };
}
