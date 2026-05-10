---
id: REQ-001
title: sendCode 错友好文案 · isv code 翻译 (DEFECT-001 三期)
status: in-progress
created: 2026-05-10
parent_defect: yarnovo/interviewer-api#DEFECT-001 (三期)
related_pr: ["TBD"]
assignee: lead-claude
labels: [auth, sms, ux]
---

# 描述

prod m.interviewer.agentaily.com/login 撞阿里云 dysmsapi 业务限流 (1min/1 · 1h/5 · 1day/10) 时 ·
interviewer-api 真返 `{"detail":"SMS 网关错误: isv.BUSINESS_LIMIT_CONTROL"}` HTTP 502。

但前端 alert 只显 `send_code 502` · 老板看不懂 · 烦。

cutover 仓 (interviewer-app) `sendCode` adapter 当前:
```ts
if (!r.ok) throw new Error(`send_code ${r.status}`)
```
丢掉 response body 的 `detail` 字段 · LoginPage / LoginFlow 拿不到 isv code 翻译。

# acceptance

1. `formatSendError(status, detail?)` 纯函数真覆盖 6+ 类常见 isv code (业务限流 / 手机号非法 / 签名 / 模板 / 余额 / 服务下架)
2. 未知 isv code 不吞错 · fallback 显原 detail (lead 调研用)
3. `SendCodeError` class 真带 status + detail + retryAfter (cutover adapter 真抛)
4. LoginPage 内部 try/catch SendCodeError + 调 formatSendError → LoginFlow 真显友好文案
5. vitest 真 14 case 真过 (10 formatSendError + 4 SendCodeError)
6. typecheck 真过 (no new errors)
7. README 真补 sendCode 错友好文案段 (调用方真知道怎么用)

# IMPL

新增:
- `src/sendError.ts` · 真 88 行 · 纯函数 + class · 无依赖
- `tests/sendError.test.ts` · 14 case

改:
- `src/LoginPage.tsx` · sendCode wrapper 加 try/catch SendCodeError
- `src/index.ts` · export SendCodeError · formatSendError · ISV_ERROR_MAP
- `README.md` · 加"sendCode 错友好文案"段

# DONE (4 问)

**Q1 IMPL**: 改了啥?
- A: src/sendError.ts (新) + LoginPage.tsx + index.ts + README + sendError.test.ts

**Q2 真证据**:
- A: vitest 真 27/27 过 (14 新 + 13 旧) · tsc --noEmit 真无新错 · build 真过

**Q3 SELF-VERIFY**:
- A: contract 14 case 覆盖 6 类 isv + 未知 fallback + 4 类 status (429/502/503/4xx) · SendCodeError instanceof + 字段 round-trip

**Q4 GUARDS**:
- A: 任何 isv code 表外 fallback 显原 detail · 任何 status 都有 fallback 文案 · cutover 仓 npm update lib 真 sync 后真显友好文案 (cutover 仓 adapter 改 1 行 throw new SendCodeError)

# 不做

- 不在 lib 里写 fetch (cutover 仓自管 endpoint · adapter 注入设计不动)
- 不改 cooldown (老板 5-10 拍 · 60s 真业务限制 · 真去阿里云控制台调 5/hour → 30/hour)
- 不改 interviewer-api 后端 (后端 detail 已含 isv code · 真够用)

# 时间线

- 2026-05-10 (lead) 老板撞 send_code 502 alert 看不懂 · 调研 RCA
- 2026-05-10 (lead) 真原方案 cooldown 60s → 12min · 老板拍撤 (真业务限制 · 不动)
- 2026-05-10 (lead) 真精简方案: chat-app lib 加 formatSendError + SendCodeError · 1 PR
