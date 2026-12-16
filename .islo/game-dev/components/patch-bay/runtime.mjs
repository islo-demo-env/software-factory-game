import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const out = path.join(root, 'node_modules/.cache/islo/patch-bay');
fs.mkdirSync(out, { recursive: true });
const pidFile = path.join(out, 'pid');
const pid = () => { try { return Number(fs.readFileSync(pidFile, 'utf8')); } catch { return 0; } };
const running = () => { try { const n = pid(); if (n <= 1) return false; process.kill(n, 0); return true; } catch { return false; } };
const healthy = async () => {
  if (!running()) throw Error('Patch Bay process is stopped');
  const response = await fetch('http://127.0.0.1:8080', { signal: AbortSignal.timeout(2000) });
  if (!response.ok || !(await response.text()).includes('<title>Patch Bay</title>')) throw Error('Patch Bay HTTP check failed');
};
const action = process.argv[2];
if (action === 'start' || action === 'start-verification') {
  if (!running()) {
    // Never adopt an unrelated server already using the fixed repository port.
    try { await fetch('http://127.0.0.1:8080', { signal: AbortSignal.timeout(1000) }); throw Error('Port 8080 already occupied'); }
    catch (error) { if (error.message === 'Port 8080 already occupied') throw error; }
    const log = fs.openSync(path.join(out, 'server.log'), 'a');
    const child = spawn('npm', ['start'], { cwd: root, detached: true, stdio: ['ignore', log, log] });
    await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
    fs.closeSync(log);
    fs.writeFileSync(pidFile, String(child.pid));
    child.unref();
  }
  let ready = false;
  for (let n = 0; n < 100; n++) {
    try { await healthy(); ready = true; break; } catch { await delay(100); }
  }
  if (!ready) throw Error('Patch Bay did not become healthy; inspect ' + path.join(out, 'server.log'));
  console.error('Patch Bay listening on port 8080 (all interfaces)');
  if (action === 'start-verification') console.log(JSON.stringify({ schema: 1, targets: [{ name: 'patch-bay', url: 'http://127.0.0.1:8080' }] }));
} else if (action === 'health') {
  await healthy();
  console.log(JSON.stringify({ schema: 1, status: 'healthy' }));
} else if (action === 'status') {
  console.log(JSON.stringify({ schema: 1, state: running() ? 'running' : 'stopped' }));
} else if (action === 'stop') {
  if (running()) {
    const group = pid();
    process.kill(-group, 'SIGTERM');
    for (let n = 0; n < 50 && running(); n++) await delay(100);
    if (running()) { try { process.kill(-group, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') throw error; } }
  }
  fs.rmSync(pidFile, { force: true });
} else throw Error('Unknown lifecycle action');
