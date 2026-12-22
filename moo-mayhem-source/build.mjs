import {build} from 'esbuild';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {icons, logo} from './src/art.mjs';

const read = name=> readFileSync(name,'utf8');
const data = (name, type) => 'data:'+type+';base64,'+readFileSync(name).toString('base64');
const code = (await build({entryPoints:['src/main.js'],bundle:true, write:false, minify:true, target:'es2020', legalComments:'none',format:'iife'})).outputFiles[0].text;
const html = read('src/game.html')
  .replace("<!--ONLINE-->",()=>read("src/online.html"))
  .replace('/*STYLE*/',()=>read('src/ui.css'))
  .replace('FONT_SOURCE',()=>data('node_modules/@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2','font/woff2'))
  .replace('COVER_SOURCE',()=>data('assets/pasture.png','image/png'))
  .replace(/AREA_IMAGE_(\d)/g,(_,id)=>data('assets/region-'+id+'.jpg','image/jpeg'))
  .replace(/BOSS_IMAGE_(\d)/g,(_,id)=>data('assets/boss-'+id+'.png','image/png'))
  .replace(/WEAPON_IMAGE_(\d+)/g,(_,id)=>data('assets/weapon-'+id+'.png','image/png'))
  .replace('<!--LOGO-->',()=>logo())
  .replace('<!--ICONS-->',()=>icons())
  .replace('/*CODE*/',()=>code)
  .replace('<!--LICENSES-->',()=> '<!--\n'+['three','@fontsource/jersey-10'].map(pkg=>read('node_modules/'+pkg+'/LICENSE')).join('\n').replaceAll('--','==')+'\n-->');
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',html);
writeFileSync('Moo Mayhem.html',html);
writeFileSync('Moo Mayhem Dev.html',html.replace('<body data-state="menu">','<body data-dev data-state="menu">').replace('<title>Moo Mayhem','<title>Moo Mayhem Dev'));
