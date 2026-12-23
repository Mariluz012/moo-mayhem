import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {mkdirSync,copyFileSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
const dir='scratch/LAN';
mkdirSync(dir+'/dist',{recursive:true});
copyFileSync('dist/index.html',dir+'/dist/index.html');
await build({entryPoints:['server.mjs'],bundle:true,platform:'node',format:'cjs',target:'node20',outfile:dir+'/host.cjs',external:['bufferutil','utf-8-validate'],banner:{js:`process.chdir(__dirname);
const os=require('node:os');
console.log('Moo Mayhem | Leave this window open while playing.');
console.log('Host: http://localhost:'+(process.env.PORT||3000));
for (const list of Object.values(os.networkInterfaces()))for(const ip of list)if(ip.family==='IPv4'&&!ip.internal) console.log('Same Wi-Fi: http://'+ip.address+':'+(process.env.PORT||3000));
`}});
writeFileSync(dir+'/Start Windows.cmd','@echo off\r\ncd /d "%~dp0"\r\nnode host.cjs\r\npause\r\n');
writeFileSync(dir+'/Start Mac.command','#!/bin/sh\ncd "$(dirname "$0")"\nnode host.cjs\n',{mode:0o755});
writeFileSync(dir+'/START HERE.txt',`MOO MAYHEM • Friends edition

1. Extract the entire ZIP. The host computer needs Node.js 20+ from https://nodejs.org.
2. Windows: double-click Start Windows.cmd. Mac: run Start Mac.command.
   Or open a terminal in the extracted folder and run node host.cjs
3. Keep the window open. Allow the app on your private network if prompted.
4. Host opens http://localhost:3000. Friends on the same Wi-Fi open the
   Same Wi-Fi address printed in the window. Choose your LAN address if
   the machine lists VPN or virtual adapters. Guest Wi-Fi may isolate devices.
5. Select Multiplayer, enter a name and create a private room. Give friends
   the six-character code. Each player clicks Ready up, then the host starts.
   If the host uses localhost, share the LAN address and code, not a localhost link.
6. Click the game to capture your mouse. WASD move, click/F shoot, 1/2 select weapons,
   V uses your chosen ability. R reloads or queues a respawn.
   E Power Moo, Shift dash, G shield. T opens chat. The match continues while paused.
   Revive teammates by standing close for 2 seconds.
7. Close the server window to stop all rooms. No port forwarding is needed.
   For separate networks use the Render deployment guide in the source ZIP.
`);
const packages=Object.keys(JSON.parse(readFileSync('package-lock.json')).packages).filter(k=>k&&!k.includes('esbuild'));
let licenses='';
for(const pkg of packages)for(const f of ['LICENSE','LICENSE.md','LICENSE.txt','LICENCE','License','LICENSE-MIT']){
 if(existsSync(pkg+'/'+f)){licenses+=pkg+'\n'+readFileSync(pkg+'/'+f,'utf8')+'\n';break}
}
writeFileSync(dir+'/Licenses.txt',licenses);
const zip=execFileSync('zip',['-qr','-','host.cjs','dist','Start Windows.cmd','Start Mac.command','START HERE.txt','Licenses.txt'],{cwd:dir,maxBuffer:12e6});
writeFileSync('Moo Mayhem LAN.zip',zip);
