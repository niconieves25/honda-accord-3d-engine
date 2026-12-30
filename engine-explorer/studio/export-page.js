import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {buildSolids} from '../landing/solids.js';
const ids=['body','lamps','wheel','dash','seats','lining','steering','lines','hydraulics','exhaust','fuel'];
const solids=buildSolids(()=>{},null,{split:true,detail:+(new URLSearchParams(location.search).get('detail')||1.6)});solids.ask(ids);
window.ready=()=>ids.every(i=>solids.ready[i])||solids.failed;
window.dump=async()=>{solids.update({shut:false,open:0,plain:{body:1,lamps:1,fuel:1,cooling:0,electric:0,cabin:1,lining:1},corners:0,wheels:1,hydraulics:1,drive:0,steering:1,off:0,bump:()=>0,road:0,roll:.3,steer:0,lamps:0,fans:0,gauges:{rpm:0,mph:0},box:{made:0,closed:0,apart:0,slot:[0,0,0,0,0,0],input:0,wheel:0,glow:0,controls:true}});
if(solids.plain.body.named.core)solids.plain.body.named.core.visible=false;if(solids.box.lines)solids.box.lines.group.visible=true;solids.root.updateMatrixWorld(true);
const out=new THREE.Scene(),mats={};
solids.root.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const n=o.userData.finish||('x_'+(o.material.name||o.material.type)+'_'+(o.material.color?.getHexString?.()||''));
 const g=new THREE.BufferGeometry();for(const a of ['position','normal','uv'])if(o.geometry.attributes[a]){const s=o.geometry.attributes[a],k=s.itemSize,f=new Float32Array(s.count*k);for(let i=0;i<s.count;i++)for(let j=0;j<k;j++)f[i*k+j]=s.getComponent(i,j);g.setAttribute(a,new THREE.BufferAttribute(f,k));}const near=o.geometry.userData.near; // the light copy that follows would lie on top of the close-up one
 if(o.geometry.index)g.setIndex(near?new THREE.BufferAttribute(o.geometry.index.array.slice(0,near),1):o.geometry.index.clone());
 const q=o.material,map=q.map||q.emissiveMap||null;mats[n]??=new THREE.MeshStandardMaterial({name:n,color:q.color?.clone(),roughness:q.roughness??.5,metalness:q.metalness??0,map});
 const count=o.isInstancedMesh?o.count:1;for(let i=0;i<count;i++){const m=new THREE.Mesh(g,mats[n]);m.name=(o.parent.name||'p')+'_'+n;m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);if(o.isInstancedMesh){const t=new THREE.Matrix4();o.getMatrixAt(i,t);m.matrix.multiply(t);}m.matrix.decompose(m.position,m.quaternion,m.scale);out.add(m);}});
const buf=await new GLTFExporter().parseAsync(out,{binary:true});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf]));a.download='car.glb';a.click();return{n:out.children.length,mb:buf.byteLength/1e6};};
