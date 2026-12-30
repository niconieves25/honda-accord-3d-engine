import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {project,presentationCss} from './presentation.mjs';
import {solidWorker} from './solid-worker.mjs';

// realista.html: the finished car in daylight, one self-contained page made from the same parts as the explorer.
const result=await build({plugins:[solidWorker],entryPoints:[path.join(project,'real/main.js')],bundle:true,loader:{'.webp':'dataurl'},minify:true,format:'esm',write:false,target:'es2022',legalComments:'none'});
const page=fs.readFileSync(path.join(project,'real/index.html'),'utf8')
  .replace('/* STYLES */',()=>presentationCss('real'))
  .replace('/* SCRIPT */',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync(path.join(project,'realista.html'),page);
console.log(`Built realista.html · ${(Buffer.byteLength(page)/1024).toFixed(0)} KB`);
