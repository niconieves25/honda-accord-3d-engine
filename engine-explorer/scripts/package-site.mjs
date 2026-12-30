import fs from 'node:fs';
import path from 'node:path';
import {project} from './presentation.mjs';

// Preserve the local URL layout.
const destination=path.join(project,'dist');
fs.rmSync(destination,{recursive:true,force:true});
fs.mkdirSync(path.join(destination,'engine-explorer'),{recursive:true});
fs.copyFileSync(path.join(project,'../index.html'),path.join(destination,'index.html'));
fs.copyFileSync(path.join(project,'../primera-vuelta.html'),path.join(destination,'primera-vuelta.html'));
for(const name of ['index.html','completo.html','assets']){
  fs.cpSync(path.join(project,name),path.join(destination,'engine-explorer',name),{recursive:true});
}
// The anatomy pages and their videos are internal source material: they stay in the repository and are not published.
console.log('Packaged landing, engine page and full explorer into dist/');
