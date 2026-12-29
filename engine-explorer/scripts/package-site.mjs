import fs from 'node:fs';
import path from 'node:path';
import {project} from './presentation.mjs';

// Preserve the local URL layout, including the explorer's OEM diagram links.
const destination=path.join(project,'dist');
fs.rmSync(destination,{recursive:true,force:true});
fs.mkdirSync(path.join(destination,'engine-explorer'),{recursive:true});
fs.copyFileSync(path.join(project,'../index.html'),path.join(destination,'index.html'));
for(const name of ['index.html','completo.html','assets']){
  fs.cpSync(path.join(project,name),path.join(destination,'engine-explorer',name),{recursive:true});
}
// The anatomy pages and their videos are internal source material: they stay in the repository and are not published.
const references='Honda Reference Library/F22A6_1993_5MT';
const diagrams='01_OEM_Diagrams';
fs.cpSync(path.join(project,'..',references,diagrams),path.join(destination,references,diagrams),{
  recursive:true,
  filter:source=>fs.statSync(source).isDirectory()||/\.(png|json)$/i.test(source)
});
console.log('Packaged landing, engine page, full explorer and OEM references into dist/');
