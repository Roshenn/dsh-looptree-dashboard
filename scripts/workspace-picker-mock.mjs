#!/usr/bin/env node
/**
 * scripts/workspace-picker-mock.mjs — 「+ 项目」工作区下拉的回归测试（不需要 DSH）。
 *
 *   node scripts/workspace-picker-mock.mjs
 *
 * 背景：项目卡片 `.dsh/rotation.json` 可能被误删（例如 git 里误用 `git rm`
 * 而不是 `git rm --cached`）。注册表还在，但卡片没了；旧版 /api/workspaces 只看
 * 「注册表里有没有这条」就把它当成已登记，于是：
 *   · 面板主列表筛掉读不到卡片的条目 → 项目凭空消失；
 *   · 「+ 项目」下拉又把它当已登记 → 用户没有入口把项目加回来。
 * 本测试锁住：已登记但卡片缺失的工作区必须重新出现在下拉里（带 stale 标记），
 * 并可通过 POST /api/projects 重新添加（addProject 的 stale 接管分支）。
 */
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = '/rotation';
const PORT = 4500 + Math.floor(Math.random() * 400);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const tmp = await mkdtemp(join(tmpdir(), 'rotation-picker-'));
const dshRoot = join(tmp, 'dsh-root');
const rotationHome = join(tmp, 'rotation');
const healthyWs = join(tmp, 'ws-healthy');
const staleWs = join(tmp, 'ws-stale');
const freshWs = join(tmp, 'ws-fresh');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;

function check(ok, label, detail = '') {
  console.log(`${ok ? '✓' : '✗'} ${label}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed += 1;
}

let stderr = '';
let child = null;

try {
  await mkdir(join(dshRoot, '.dsh', 'storages'), { recursive: true });
  await mkdir(rotationHome, { recursive: true });
  await mkdir(join(healthyWs, '.dsh'), { recursive: true });
  await mkdir(join(staleWs, '.dsh'), { recursive: true });
  await mkdir(freshWs, { recursive: true });

  /* 正常项目：卡片存在 */
  await writeFile(join(healthyWs, '.dsh', 'rotation.json'), JSON.stringify({
    schema: 'rotation/v1',
    project: { name: 'healthy', workspace: healthyWs },
    milestone: { id: 'healthy-milestone', kind: 'milestone', title: '正常项目', status: 'plan', children: [] },
  }, null, 1));

  /* 已登记、但卡片缺失的项目（模拟 git rm 误删后的现场） */
  await writeFile(join(rotationHome, 'registry.json'), JSON.stringify([
    { id: 'healthy', name: 'healthy', workspace: healthyWs, file: 'healthy.rotation.json' },
    { id: 'stale-project', name: 'stale-project', workspace: staleWs, file: 'stale-project.rotation.json' },
  ], null, 1));

  /* DSH 自己的三个工作区：正常已登记 / 卡片缺失但仍登记 / 尚未登记 */
  await writeFile(join(dshRoot, '.dsh', 'storages', 'workspace.json'), JSON.stringify({
    unit: { name: 'workspace', version: 2 },
    global: { initialized: true, workspaceIds: [], archivedSessionIds: [] },
    tables: {
      workspaces: {
        w1: { path: healthyWs, title: 'healthy', sessionIds: [], updatedAt: '2026-12-20T00:00:01.000Z' },
        w2: { path: staleWs, title: 'stale-project', sessionIds: [], updatedAt: '2026-12-20T00:00:02.000Z' },
        w3: { path: freshWs, title: 'fresh-project', sessionIds: [], updatedAt: '2026-12-20T00:00:03.000Z' },
      },
    },
  }, null, 1));

  child = spawn(process.execPath, [join(ROOT, 'scripts', 'dev-host.mjs')], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(PORT),
      BASE,
      DSH_HOME: dshRoot,
      ROTATION_HOME: rotationHome,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  child.stderr.on('data', (chunk) => { stderr += String(chunk); });

  let ready = false;
  for (let i = 0; i < 80; i += 1) {
    await wait(100);
    try {
      const res = await fetch(`${ORIGIN}${BASE}/api/health`);
      if (res.ok) { ready = true; break; }
    } catch { /* 还没起来 */ }
  }
  check(ready, 'dev-host 起来了', ready ? ORIGIN : (stderr.slice(0, 200) || '超时'));
  if (!ready) throw new Error('dev-host 未就绪');

  const listWorkspaces = async () => {
    const res = await fetch(`${ORIGIN}${BASE}/api/workspaces`);
    return { status: res.status, body: await res.json() };
  };
  const listCards = async () => {
    const res = await fetch(`${ORIGIN}${BASE}/api/cards`);
    return { status: res.status, body: await res.json() };
  };

  /* 第一轮：卡片缺失的已登记项目必须回到「可添加」列表，并标明 stale */
  const first = await listWorkspaces();
  check(first.status === 200 && first.body.ok === true, 'GET /api/workspaces 成功');
  const available = Array.isArray(first.body.workspaces) ? first.body.workspaces : [];
  check(available.some((w) => w.path === staleWs), '已登记但卡片缺失的工作区仍会出现在「+ 项目」下拉里');
  check(!available.some((w) => w.path === healthyWs), '卡片正常的已登记工作区不会重复出现在下拉里');
  check(available.some((w) => w.path === freshWs), '未登记的工作区正常出现在下拉里');
  const staleItem = available.find((w) => w.path === staleWs);
  check(!!staleItem && staleItem.stale === true, '卡片缺失的选项带 stale 标记', JSON.stringify(staleItem || null));
  check(!available.some((w) => w.path === freshWs && w.stale), '普通未登记工作区不带 stale 标记');
  check(first.body.total === 3, 'total 等于 DSH 工作区总数 3', String(first.body.total));
  check(first.body.registeredCount === 2, 'registeredCount 仍按已登记计算（含卡片缺失）', String(first.body.registeredCount));
  check(first.body.missingCount === 1, 'missingCount 明确给出卡片缺失的数量', String(first.body.missingCount));

  /* 第二轮：从下拉重新添加 → 接管旧登记、创建卡片、重新出现在卡片接口里 */
  const addRes = await fetch(`${ORIGIN}${BASE}/api/projects`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'stale-project', workspace: staleWs }),
  });
  const addBody = await addRes.json();
  check(addRes.status === 200 && addBody.ok === true, '从下拉重新添加卡片缺失的项目成功', JSON.stringify(addBody));
  const second = await listWorkspaces();
  check(!(second.body.workspaces || []).some((w) => w.path === staleWs), '重新添加后该项目不再出现在下拉里');
  check(second.body.missingCount === 0, '重新添加后 missingCount 归零', String(second.body.missingCount));
  const cards = await listCards();
  const restored = (cards.body.cards || []).find((c) => c.id === 'stale-project');
  check(!!restored && !!restored.card && !restored.error, '重新添加后 /api/cards 能读到卡片', JSON.stringify(restored || null).slice(0, 200));
  const registry = JSON.parse(await readFile(join(rotationHome, 'registry.json'), 'utf8'));
  check(registry.filter((p) => p.id === 'stale-project').length === 1, '重新添加后注册表不留重复 id');
} catch (error) {
  failed += 1;
  console.error('测试异常：' + error.message);
  if (stderr) console.error(stderr.slice(0, 500));
} finally {
  try { child?.kill(); } catch { /* noop */ }
  await rm(tmp, { recursive: true, force: true }).catch(() => {});
}

if (failed) {
  console.error(`\n工作区下拉 mock 失败 ${failed} 项`);
  process.exit(1);
}
console.log('\n工作区下拉 mock 全部通过');
