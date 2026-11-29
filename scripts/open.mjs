#!/usr/bin/env node
/** Open the built extension folder and the browser's extensions page. */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'apps', 'extension', 'dist');
const platform = process.platform;
const browsers = {
  chrome: { app: 'Google Chrome', programs: ['google-chrome', 'google-chrome-stable'], win: 'Google/Chrome/Application/chrome.exe', scheme: 'chrome' },
  chromium: { app: 'Chromium', programs: ['chromium', 'chromium-browser'], win: 'Chromium/Application/chrome.exe', scheme: 'chrome' },
  edge: { app: 'Microsoft Edge', programs: ['microsoft-edge', 'microsoft-edge-stable'], win: 'Microsoft/Edge/Application/msedge.exe', scheme: 'edge' },
  brave: { app: 'Brave Browser', programs: ['brave-browser', 'brave-browser-stable'], win: 'BraveSoftware/Brave-Browser/Application/brave.exe', scheme: 'brave' },
};

function readLocalJson(name) {
  const path = join(root, '.local', name);
  if (!existsSync(path)) return {};
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    throw new Error(`Could not read .local/${name}. Check that it contains valid JSON.`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`.local/${name} must contain a JSON object.`);
  return data;
}

function copyPath() {
  const commands = platform === 'darwin' ? [['pbcopy']] : platform === 'win32' ? [['clip.exe']]
    : [['wl-copy'], ['xclip', '-selection', 'clipboard']];
  return commands.some(([command, ...args]) => spawnSync(command, args, { input: dist, stdio: ['pipe', 'ignore', 'ignore'] }).status === 0);
}

function launch(command, args) {
  return new Promise((started) => {
    const child = spawn(command, args, { stdio: 'ignore', detached: true });
    child.once('error', () => started(false));
    child.once('spawn', () => {
      child.unref();
      started(true);
    });
  });
}

async function openBrowser(browser, profile, pages) {
  const urls = [`${browser.scheme}://extensions/`, ...pages];
  const args = [...(profile ? [`--profile-directory=${profile}`] : []), ...urls];
  if (platform === 'darwin') {
    if (!profile) return spawnSync('open', ['-a', browser.app, ...urls], { stdio: 'ignore' }).status === 0;
    const binary = ['/', homedir()].map((base) => join(base, 'Applications', `${browser.app}.app`, 'Contents', 'MacOS', browser.app)).find(existsSync);
    return binary ? launch(binary, args) : false;
  }
  const commands = platform === 'win32'
    ? [process.env.LOCALAPPDATA, process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)
      .map((base) => join(base, browser.win)).filter(existsSync)
    : browser.programs;
  for (const command of commands) {
    if (await launch(command, args)) return true;
  }
  return false;
}

async function main() {
  if (!existsSync(join(dist, 'manifest.json'))) throw new Error('The extension is not built yet. Run: npm run setup');
  const config = readLocalJson('chrome.json');
  if (config.browser && !Object.hasOwn(browsers, config.browser)) {
    throw new Error('Set browser in .local/chrome.json to chrome, chromium, edge, or brave.');
  }
  const profile = typeof config.profileDirectory === 'string' ? config.profileDirectory.trim() : '';
  const pages = [];
  let dashboard;
  if (process.argv.includes('--server')) {
    const deployment = readLocalJson('server.json');
    if (!deployment.apiUrl) throw new Error('No server deployment is saved. See docs/self-hosting.md.');
    const origin = new URL(deployment.apiUrl);
    if (origin.protocol !== 'https:' || origin.username || origin.password) throw new Error('The saved server URL must be HTTPS without credentials.');
    const setup = new URL('/dashboard#cloud', origin);
    if (/^[a-p]{32}$/.test(deployment.extensionId ?? '')) setup.searchParams.set('ext', deployment.extensionId);
    dashboard = setup.href;
    pages.push(dashboard);
  } else if (typeof config.gmailAccount === 'string' && config.gmailAccount.trim()) {
    pages.push(`https://mail.google.com/mail/?authuser=${encodeURIComponent(config.gmailAccount.trim())}#inbox`);
  }

  const hasDesktop = platform !== 'linux' || Boolean(process.env.DISPLAY || process.env.WAYLAND_DISPLAY);
  const copied = hasDesktop && copyPath();
  if (hasDesktop) {
    const folderCommand = platform === 'darwin' ? 'open' : platform === 'win32' ? 'explorer.exe' : 'xdg-open';
    await launch(folderCommand, [dist]);
    const choices = config.browser ? [browsers[config.browser]] : Object.values(browsers);
    for (const browser of choices) {
      if (await openBrowser(browser, profile, pages)) {
        console.log(`Opened ${browser.app}${profile ? ` (${profile})` : ''} to ${browser.scheme}://extensions/.`);
        break;
      }
    }
  }

  console.log(`Extension folder${copied ? ' (copied to the clipboard)' : ''}:\n  ${dist}`);
  console.log('In your Gmail browser profile, open Manage Extensions. Reload the existing PigeonBox card, or turn on Developer mode and use Load unpacked.');
  console.log(dashboard ? `Server setup: ${dashboard}` : 'After loading or reloading PigeonBox, open or refresh https://mail.google.com/.');
}

await main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
