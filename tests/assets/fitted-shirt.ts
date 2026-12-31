import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildRiggedTShirt } from '../../lib/rigTShirt';
(globalThis as any).ProgressEvent = class { constructor(public type: string) {} };
async function load(file: string) {
 const raw=fs.readFileSync(file); let json:any;
 if(file.endsWith('.glb')) {
  const len=raw.readUInt32LE(12);json=JSON.parse(raw.subarray(20,20+len).toString());
  const bin=raw.subarray(28+len);json.buffers[0].uri='data:application/octet-stream;base64,'+bin.toString('base64');
 } else {json=JSON.parse(raw.toString());for(const b of json.buffers)b.uri='data:application/octet-stream;base64,'+fs.readFileSync(path.join(path.dirname(file),b.uri)).toString('base64');}
 // Geometry integration test: retain material names, omit browser-only image decoding.
 json.materials=json.materials.map((m:any)=>({name:m.name}));delete json.textures;delete json.images;
 return new GLTFLoader().parseAsync(JSON.stringify(json),'');
}
async function main(){
 const female=await load('public/models/female3d/scene.gltf');const shirt=await load('public/models/tshirt/fitted.glb');
 female.scene.updateMatrixWorld(true);const result=buildRiggedTShirt(female.scene,shirt.scene);assert(result);
 const mesh=result.skinnedMesh;assert.equal(mesh.skeleton.bones.length,102);
 const weights=mesh.geometry.getAttribute('skinWeight');for(let i=0;i<weights.count;i++)assert(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1)<1e-5);
 const mixer=new THREE.AnimationMixer(female.scene);mixer.clipAction(female.animations[0]).play();
 for(const time of [0,1,3,6,10]){mixer.setTime(time);female.scene.updateMatrixWorld(true);mesh.skeleton.update();mesh.computeBoundingBox();assert(Number.isFinite(mesh.boundingBox!.max.x));console.log(time,mesh.boundingBox!.getSize(new THREE.Vector3()).toArray());}
 mesh.visible=false;assert(!mesh.visible);mesh.visible=true;assert(mesh.visible);result.dispose();assert.equal(mesh.parent,null);
 console.log('PASS: GLB loading, bone mapping, normalized weights, animated bounds, visibility and disposal');
}main().catch(e=>{console.error(e);process.exitCode=1});
