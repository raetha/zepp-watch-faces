// Talk to the new (Docker) emulator of simulator 2.1.4. node new.mjs level 5.0 | install zip appid(dec) | face appid | set json
import { createRequire } from 'node:module';
import fs from 'node:fs';
const WebSocket = createRequire(process.cwd() + '/package.json')('ws');
const [cmd, a, b] = process.argv.slice(2);
const ws = new WebSocket('ws://localhost:17833/SIMULATOR');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
ws.on('message', (m) => console.log('REPLY', String(m).slice(0, 300)));
ws.on('error', (e) => { console.error('ws', e.message); process.exit(3); });
await new Promise((r) => ws.on('open', r));
const hex = (n) => Number(n).toString(16).toUpperCase().padStart(8, '0');
if (cmd === 'level') ws.send(JSON.stringify({ method: 'API_LEVEL', value: a }));
if (cmd === 'install') {
  const f = fs.readFileSync(a);
  ws.send(Buffer.concat([Buffer.from(`{"method":"Project","type":"install","appid":"${hex(b)}","length":${f.length},"file":"`), f, Buffer.from('"}')]));
  await sleep(3000);
}
if (cmd === 'install' || cmd === 'face') ws.send(JSON.stringify({ method: 'ChangeWatchFace', appid: hex(cmd === 'face' ? a : b) }));
if (cmd === 'open') ws.send(JSON.stringify({ method: 'OpenProject', appid: hex(a) }));
await sleep(2500); ws.close(); process.exit(0);
