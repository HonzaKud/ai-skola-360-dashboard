import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildWorkspace} from '../vr-model.js';
const data=JSON.parse(await readFile(new URL('../data.json',import.meta.url),'utf8'));
const w=buildWorkspace(data);
assert.equal(data.schools.length,6);
assert.equal(data.project.progress,data.workstreams.reduce((sum,w)=>sum+w.earned,0));
for(const p of w.pages.values())for(const item of p.items)if(item.target)assert.ok(w.pages.has(item.target),`Broken target ${item.target}`);
for(const school of data.schools){
 assert.ok(w.pages.has(`school:${school.id}`));
 assert.ok(school.documentChecks.length>0,`Missing documents for ${school.id}`);
 assert.equal(new Set(school.documentChecks.map(x=>x.id)).size,school.documentChecks.length);
 for(const doc of school.documentChecks){
  assert.ok(['done','partial','missing','todo'].includes(doc.status));
  assert.ok(doc.evidence && data.tasks.some(t=>t.id===doc.taskId));
 }
}
for(const task of data.tasks){
 const p=w.pages.get(`task:${task.id}`);assert.ok(p);
 assert.ok(p.items.some(i=>i.detail===task.description));
 assert.ok(p.items.some(i=>i.detail===task.evidence));
 for(const dep of task.dependsOn||[])assert.ok(p.items.some(i=>i.target===`task:${dep}`));
}
assert.equal(data.schools.find(s=>s.id==='karlov').documents,'done');
for(const doc of data.schools.find(s=>s.id==='karlov').documentChecks)assert.equal(doc.status,'done');
assert.equal(data.schools.find(s=>s.id==='chotysany').documentChecks.find(d=>d.id==='D045').status,'partial');
assert.equal(data.schools.find(s=>s.id==='chotysany').documentChecks.find(d=>d.id==='D047').status,'partial');
assert.equal(data.schools.find(s=>s.id==='partner-5').documentChecks.find(d=>d.id==='D050').status,'partial');
assert.equal(data.schools.find(s=>s.id==='partner-5').name,'ZŠ a MŠ Louňovice pod Blaníkem');
assert.ok(data.project.progressAfterApproval>=data.project.progress && data.project.progressAfterApproval<=100);
const raw=JSON.stringify(data);assert.ok(!/25059491|Kuklen|Duhov|@|mail\.google|C:\\/.test(raw),'Private or side-project data');
for(const filename of ['vr.html','vr.css','vr.js','vr-model.js','vr-scene.js','vendor/three.module.js','vendor/three.core.js','vendor/THREE-LICENSE.txt'])assert.ok((await readFile(new URL('../'+filename,import.meta.url))).length>0);
const source=await readFile(new URL('../vr-scene.js',import.meta.url),'utf8');
assert.ok(source.includes("'selectstart'"));assert.ok(source.includes("'immersive-vr'"));
console.log(`VR model OK: ${data.schools.length} schools, ${data.tasks.length} tasks, ${w.pages.size} base panels, ${data.schools.reduce((n,s)=>n+s.documentChecks.length,0)} document checks. No side projects.`);
