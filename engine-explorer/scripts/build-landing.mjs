import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {project,presentationCss} from './presentation.mjs';
import {solidWorker} from './solid-worker.mjs';

// The 3D scene is loaded only by computers and tablets; phones show pictures of it (scripts/film.mjs).
await build({plugins:[solidWorker],stdin:{contents:"export {createStoryStage} from './landing/story-stage.js'",resolveDir:project},outfile:path.join(project,'assets/landing/stage.js'),bundle:true,minify:true,format:'iife',globalName:'AccordStage',target:'es2022',legalComments:'inline'});

const result=await build({entryPoints:[path.join(project,'landing/main.js')],bundle:true,minify:true,format:'esm',write:false,target:'es2022',legalComments:'inline'});
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const template=fs.readFileSync(path.join(project,'landing/index.html'),'utf8');
// Function replacements: bundled code may contain $& and similar patterns.
const html=template.replace('/* LANDING_STYLES */',()=>presentationCss('landing')).replace('/* LANDING_SCRIPT */',()=>js);
fs.writeFileSync(path.join(project,'../index.html'),html);
// The first drive, a sample of the new story, on a page of its own. It uses the same player on a phone, with its own pictures.
const drive={name:'drive',setup(b){b.onResolve({filter:/^\.\/(film-steps\.js|film-data\.json)$/},a=>a.importer.endsWith('phone-film.js')?{path:path.join(project,'drive',a.path)}:null);}};
await build({plugins:[solidWorker],stdin:{contents:"export {createStoryStage,WARM} from './drive/stage.js'",resolveDir:project},outfile:path.join(project,'assets/landing/stage-drive.js'),bundle:true,minify:true,format:'iife',globalName:'AccordStage',target:'es2022',legalComments:'inline'});
const run=(await build({plugins:[drive],entryPoints:[path.join(project,'drive/main.js')],bundle:true,minify:true,format:'esm',write:false,target:'es2022',legalComments:'inline'})).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
fs.writeFileSync(path.join(project,'../primera-vuelta.html'),fs.readFileSync(path.join(project,'drive/index.html'),'utf8').replace('/* LANDING_STYLES */',()=>presentationCss('landing')+'\n'+fs.readFileSync(path.join(project,'drive/style.css'),'utf8')).replace('/* LANDING_SCRIPT */',()=>run));
console.log(`Built landing · ${(Buffer.byteLength(html)/1024).toFixed(0)} KB`);
