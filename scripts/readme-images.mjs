#!/usr/bin/env node
/**
 * Recaptures the README screenshots (docs/images/preview.jpg and split.jpg) from a running dev server.
 *
 *   npm run dev            # in another terminal
 *   npm run readme:images  # BASE_URL and CHROME_PATH override the defaults
 *
 * Drives a headless Chrome or Chromium over the DevTools protocol, so it needs no extra packages.
 * Screenshots are saved as PNG; convert them to JPEG (about quality 80) before committing.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:8080';
const CHROME_PATH = process.env.CHROME_PATH ?? {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
}[process.platform] ?? 'chromium';
const OUT_DIR = path.resolve('docs/images');
const PORT = 9333;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'noodle-shots-'));
const chrome = spawn(CHROME_PATH, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });

try {
  let targets;
  for (let i = 0; i < 50 && !targets; i += 1) {
    try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch { await sleep(200); }
  }
  if (!targets) throw new Error(`Could not start Chrome at ${CHROME_PATH}. Set CHROME_PATH.`);

  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve));
  let nextId = 0;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  });
  const send = (method, params = {}) => new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = (expression) => send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  const go = async (url) => { await send('Page.navigate', { url }); await sleep(2500); };
  const shot = async (name) => {
    const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    fs.writeFileSync(path.join(OUT_DIR, `${name}.jpg`), Buffer.from(result.data, 'base64'));
    console.log(`Saved docs/images/${name}.jpg`);
  };

  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

  // Open the "Lecture overview" template as the active project, through the dev server's modules.
  await go(`${BASE_URL}/builder`);
  await evaluate(`(async () => {
    const { PAGE_TEMPLATES } = await import('/src/lib/templates.ts');
    const projects = await import('/src/lib/projects.ts');
    const template = PAGE_TEMPLATES.find((t) => t.id === 'lecture-overview');
    const doc = projects.createProjectWithContent('Week 1 · Lecture overview', template.blocks(), { themeId: 'nordic' });
    projects.setActiveProjectId(doc.id);
  })()`);
  await go(`${BASE_URL}/builder`);
  await shot('preview');

  await evaluate(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Split')?.click()`);
  await sleep(1200);
  await shot('split');
  ws.close();
} finally {
  // Wait for Chrome to exit before removing its profile, which it writes to until the end.
  await new Promise((resolve) => {
    chrome.once('exit', resolve);
    chrome.kill();
  });
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
