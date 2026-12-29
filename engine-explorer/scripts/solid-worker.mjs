import path from 'node:path';
import {build} from 'esbuild';
import {project} from './presentation.mjs';

// The solid parts are made in a worker; its code travels inside the page as text.
export const solidWorker={name:'solid-worker',setup(b){
  b.onResolve({filter:/^worker:/},a=>({path:path.join(project,'landing',a.path.slice(7)+'.js'),namespace:'worker'}));
  b.onLoad({filter:/.*/,namespace:'worker'},async a=>({loader:'text',contents:(await build({entryPoints:[a.path],bundle:true,minify:true,format:'iife',write:false,target:'es2022',legalComments:'inline'})).outputFiles[0].text}));
}};
