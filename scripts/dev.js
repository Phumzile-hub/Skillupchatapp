// `npm run dev` from the project folder: starts the backend and the app together.
// Ctrl+C stops both.
const { spawn, execFileSync } = require('child_process');
const net = require('net');
const path = require('path');
const fs = require('fs');
const os = require('os');

const root = path.join(__dirname, '..');
const isWin = process.platform === 'win32';
// `npm run phone`: an Android phone on a USB cable reaches the PC through adb, not Wi-Fi.
const usb = process.argv.includes('--usb');
// `npm run tunnel`: the phone reaches the app over the internet, on any network
// (guest Wi-Fi, mobile data). The backend goes through the same link (metro.config.js).
const tunnel = process.argv.includes('--tunnel');
const gold = (s) => `\x1b[33m${s}\x1b[0m`;
const red = (s) => `\x1b[31m${s}\x1b[0m`;

function portInUse(port) {
  return new Promise((resolve) => {
    const s = net.createServer().once('error', () => resolve(true)).once('listening', () => s.close(() => resolve(false)));
    s.listen(port, '0.0.0.0');
  });
}

function start(name, cwd, args, colour, interactive = false) {
  // The app gets the real terminal so Expo can draw its QR code and read keys (w, r, a).
  // One command string (no separate args) avoids Node's shell-argument warning on Windows.
  const child = spawn(`npm ${args.join(' ')}`, {
    cwd: path.join(root, cwd), shell: true, env: process.env,
    stdio: interactive ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  });
  if (interactive) return child;
  const tag = `\x1b[${colour}m[${name}]\x1b[0m `;
  const pipe = (stream, out) => {
    let buf = '';
    stream.on('data', (d) => {
      buf += d.toString();
      const lines = buf.split(/\r?\n/);
      buf = lines.pop();
      for (const l of lines) out.write(tag + l + '\n');
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => console.log(tag + (code ? red(`stopped (exit ${code})`) : 'stopped')));
  return child;
}

(async () => {
  for (const dir of ['backend', 'frontend']) {
    if (!fs.existsSync(path.join(root, dir, 'node_modules'))) {
      console.log(red(`Packages missing in ${dir}. Run "npm run setup" first.`));
      process.exit(1);
    }
  }
  if (!fs.existsSync(path.join(root, 'backend', '.env'))) {
    console.log(red('backend/.env is missing. Copy backend/.env.example to backend/.env and fill it in.'));
    process.exit(1);
  }
  const busy = [];
  if (await portInUse(4000)) busy.push('4000 (backend)');
  if (await portInUse(8081)) busy.push('8081 (app)');
  if (busy.length) {
    console.log(red(`Port ${busy.join(' and ')} is already in use: Skill Up Chat is probably already running in another terminal or window. Stop it there first (Ctrl+C).`));
    process.exit(1);
  }

  if (usb) {
    // Find adb even in a terminal opened before it was installed (old PATH).
    const exe = isWin ? 'adb.exe' : 'adb';
    const homes = [process.env.ANDROID_HOME,
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Packages',
        'Google.PlatformTools_Microsoft.Winget.Source_8wekyb3d8bbwe')].filter(Boolean);
    const found = homes.map((h) => path.join(h, 'platform-tools', exe)).find((f) => fs.existsSync(f));
    const adb = found || 'adb';
    try {
      for (const port of ['8081', '4000']) execFileSync(adb, ['reverse', `tcp:${port}`, `tcp:${port}`], { stdio: 'pipe' });
      console.log(gold('Phone connected over USB: ports 8081 and 4000 go through the cable.'));
    } catch (e) {
      console.log(red('No phone found over USB. Plug it in, allow USB debugging, check "adb devices", then try again.'));
      process.exit(1);
    }
  }
  // Give Expo the PC's Wi-Fi address, so a phone on the same network can reach it
  // (Expo sometimes picks 127.0.0.1, which a phone can't use).
  if (!usb && !tunnel && !process.env.REACT_NATIVE_PACKAGER_HOSTNAME) {
    const nets = Object.entries(os.networkInterfaces())
      .sort(([a], [b]) => Number(/wi-?fi|wlan/i.test(b)) - Number(/wi-?fi|wlan/i.test(a)));
    for (const [, addrs] of nets) {
      const v4 = (addrs || []).find((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'));
      if (v4) { process.env.REACT_NATIVE_PACKAGER_HOSTNAME = v4.address; break; }
    }
    if (process.env.REACT_NATIVE_PACKAGER_HOSTNAME) console.log(gold(`Phones on this network: the app is at ${process.env.REACT_NATIVE_PACKAGER_HOSTNAME}`));
  }
  console.log(gold('Starting Skill Up Chat: backend on http://localhost:4000, app on http://localhost:8081'));
  console.log(gold('In the app output: press w for the browser, or scan the QR code with Expo Go. Ctrl+C stops both.\n'));
  const kids = [
    start('backend', 'backend', ['run', 'dev'], 36),
    start('app', 'frontend', usb ? ['run', 'start', '--', '--localhost'] : tunnel ? ['run', 'start', '--', '--tunnel'] : ['run', 'start'], 33, true),
  ];
  const stop = () => { for (const k of kids) { try { isWin ? spawn('taskkill', ['/pid', String(k.pid), '/T', '/F']) : k.kill('SIGINT'); } catch {} } setTimeout(() => process.exit(0), 800); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
})();
