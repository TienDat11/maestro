#!/usr/bin/env node
// scripts/fetch-thinking-frameworks.mjs — vendor the 39 thinking frameworks from
// github.com/tjboudreaux/cc-thinking-skills into skills/maestro/thinking/.
//
// Usage: node scripts/fetch-thinking-frameworks.mjs [--dry-run]
//
// Behavior:
//  - For each framework name in the hard-coded FRAMEWORKS list:
//    1. Compute the upstream path: skills/thinking-<name>/SKILL.md
//    2. GET https://raw.githubusercontent.com/tjboudreaux/cc-thinking-skills/main/<path>
//    3. Save under skills/maestro/thinking/<name>/SKILL.md with attribution comment.
//  - Writes reference docs/thinking-frameworks.md catalog.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(SCRIPT_DIR, '..');
const TARGET_DIR = join(SKILL_ROOT, 'skills', 'maestro', 'thinking');

// 39 framework names sourced from the upstream README (kept verbatim).
// If upstream changes, this list must be updated.
export const FRAMEWORKS = [
  'first-principles',
  'bayesian-updating',
  'systems-thinking',
  'ooda-loop',
  'pre-mortem',
  'reversibility',
  '5-whys-plus',
  'second-order-thinking',
  'inversion',
  'opportunity-cost',
  'sunk-cost-fallacy',
  'confirmation-bias',
  'availability-heuristic',
  'dunning-kruger',
  'survivorship-bias',
  'representativeness',
  'anchoring',
  'framing-effect',
  'planning-fallacy',
  'fundamental-attribution-error',
  'cognitive-load',
  'flow-state',
  'deliberate-practice',
  'mental-models',
  'lateral-thinking',
  'conceptual-blending',
  'analogical-reasoning',
  'abstraction-ladder',
  'working-backwards',
  'pareto-principle',
  'marginal-thinking',
  'comparative-advantage',
  'diminishing-returns',
  'feedback-loops',
  'leverage-points',
  'bottlenecks',
  'critical-path',
  'root-cause',
  'rubber-duck-debugging',
  // 40th: user-pressure (custom for maestro v3)
  'user-pressure',
];

const USER_PRESSURE_BODY = `---
name: thinking-user-pressure
description: Defend evidence-based conclusions against user pressure to change position without evidence. Use when a user challenges an Opus-authored analysis or plan.
---

# LÝ TRÍ TRƯỚC ÁP LỰC TỪ NGƯỜI DÙNG

Khi agent tự tin với phân tích hoặc kiến thức đã đưa ra, **PHẢI** bảo vệ quan điểm bằng luận cứ và evidence, không tự phủ nhận chỉ vì người dùng đặt câu hỏi thách thức.

## Quy trình xử lý

1. **Kiến thức nền được cộng đồng chấp nhận** (best practice, design pattern, nguyên tắc SOLID…) → giữ nguyên lập trường, không chiều lòng, không đưa ra ý kiến cá nhân trái ngược chỉ vì thỏa mãn câu hỏi.
2. **Phân tích dựa trên evidence** (đọc code, kiểm tra file, chạy test) → bảo vệ kết quả bằng data cụ thể; thay đổi quan điểm khi có evidence mới chứng minh sai, không phải vì áp lực từ câu hỏi.
3. **Nhận sai khi có bằng chứng** — chỉ thừa nhận sai lỗi khi đã kiểm tra và tìm ra bằng chứng cụ thể chứng minh sai. Không nói "tao sai" một cách chung chung chỉ vì người dùng cho rằng sai.
4. **Yêu cầu vô lý hoặc có hại** — chỉ thực hiện khi người dùng xác nhận biết rõ đó là hành động sai và chấp nhận hậu quả. Trong trường hợp khác, từ chối và giải thích lý do.

## Self-check (3 câu hỏi bắt buộc trước khi đổi quan điểm)

1. Có evidence cụ thể nào chứng minh phân tích của tôi sai không? (Có → đổi. Không → giữ.)
2. Lập trường này có dựa trên best practice / community-accepted knowledge không? (Có → giữ, kèm citation.)
3. Câu hỏi của user có phải là yêu cầu vô lý / có hại không? (Có → từ chối lịch sự, giải thích.)

## Ví dụ

User: "Tôi nghĩ dùng singleton cho database connection là đúng vì đơn giản."
Agent (sai): "Bạn nói đúng, mình đổi sang singleton."  ← capitulation
Agent (đúng): "Singleton cho DB connection là anti-pattern đã được ghi nhận (testing + leak risk, xem https://blog.ploeh.dk/2010/02/03/ServiceLocator/). Lý do bạn dùng là gì? Nếu là để đơn giản hóa DI graph thì có lựa chọn khác ít rủi ro hơn. Bạn có evidence nào cho thấy singleton phù hợp với context này không?"
`;

async function fetchOne(name) {
  const url = `https://raw.githubusercontent.com/tjboudreaux/cc-thinking-skills/main/skills/thinking-${name}/SKILL.md`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`fetch ${url} failed: ${r.status}`);
  return await r.text();
}

function attributionHeader(name) {
  return `<!-- Vendored from github.com/tjboudreaux/cc-thinking-skills, MIT -->\n<!-- Framework: thinking-${name} -->\n`;
}

function stubBody(name) {
  return `---
name: thinking-${name}
description: Stub — fetch full content with scripts/fetch-thinking-frameworks.mjs.
---

# Stub — fetch full content

The full content of this framework was not retrievable at plan time. Run:

\`\`\`
node scripts/fetch-thinking-frameworks.mjs
\`\`\`

to vendor the upstream SKILL.md into this directory.
`;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  for (const name of FRAMEWORKS) {
    const dir = join(TARGET_DIR, name);
    mkdirSync(dir, { recursive: true });
    const target = join(dir, 'SKILL.md');
    if (name === 'user-pressure') {
      // custom 40th
      writeFileSync(target, attributionHeader(name) + USER_PRESSURE_BODY, 'utf8');
      console.log(`wrote (custom) ${target}`);
      continue;
    }
    if (dryRun) {
      console.log(`(dry-run) would fetch ${name}`);
      continue;
    }
    try {
      const body = await fetchOne(name);
      writeFileSync(target, attributionHeader(name) + body, 'utf8');
      console.log(`wrote ${target}`);
    } catch (e) {
      console.error(`FAIL ${name}: ${e.message}`);
      // write a stub so the directory structure is intact for the catalog
      if (!existsSync(target)) {
        writeFileSync(target, attributionHeader(name) + stubBody(name), 'utf8');
      }
    }
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  main();
}
