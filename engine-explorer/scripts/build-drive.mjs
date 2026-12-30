import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {project,presentationCss} from './presentation.mjs';
import {solidWorker} from './solid-worker.mjs';

// manejar.html: the drivable car, one self-contained page made from the same parts as the explorer.
const result=await build({plugins:[solidWorker],entryPoints:[path.join(project,'drive/main.js')],bundle:true,minify:true,format:'esm',write:false,target:'es2022',legalComments:'none'});
const page=fs.readFileSync(path.join(project,'drive/index.html'),'utf8')
  .replace('/* STYLES */',()=>presentationCss('drive'))
  .replace('/* SCRIPT */',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync(path.join(project,'manejar.html'),page);
console.log(`Built manejar.html · ${(Buffer.byteLength(page)/1024).toFixed(0)} KB`);
