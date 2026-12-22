import './build.mjs';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

// Write a new ZIP on each run so deleted files cannot carry over from an old release.
const archive='Moo Mayhem Source.zip';
const files=['README.md','CHANGELOG.md','src','assets','licenses','server.mjs','portable.mjs','render.yaml','build.mjs','package.mjs','package.json','package-lock.json','test'];
const html=readFileSync('Moo Mayhem.html','utf8');
const dev=readFileSync('Moo Mayhem Dev.html','utf8');
assert.equal(readFileSync('dist/index.html','utf8'),html);
assert.ok(dev.includes('<body data-dev data-state="menu">'));
assert.ok(!html.includes('<body data-dev'));
assert.ok(!/AREA_IMAGE_|WEAPON_IMAGE_|BOSS_IMAGE_|COVER_SOURCE|FONT_SOURCE/.test(html));
const zip=execFileSync('zip',['-qr','-',...files],{maxBuffer:64*1024*1024});
writeFileSync(archive,zip);
execFileSync('unzip',['-tq',archive]);
console.log('Verified both offline builds and source archive.',zip.length,'bytes in ZIP');
await import('./portable.mjs');
execFileSync('unzip',['-tq','Moo Mayhem LAN.zip']);
