import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const data=JSON.parse(await readFile(new URL('../data.json',import.meta.url),'utf8'));
const groups=['tasks','schools','milestones','risks'];
for(const name of groups){
  assert.ok(Array.isArray(data[name]),`${name} musí být seznam`);
  const ids=data[name].map(item=>item.id);
  assert.equal(new Set(ids).size,ids.length,`Duplicitní ID: ${name}`);
  assert.ok(ids.every(id=>typeof id==='string' && /^[a-zA-Z0-9-]+$/.test(id)),`Neplatné ID: ${name}`);
}
const taskIds=new Set(data.tasks.map(t=>t.id));
const schoolIds=new Set(data.schools.map(s=>s.id));
for(const task of data.tasks){
  assert.ok(['done','progress','todo','blocked'].includes(task.status),`Stav ${task.id}`);
  assert.ok(['critical','high','normal'].includes(task.priority),`Priorita ${task.id}`);
  assert.ok(task.evidence && task.description && task.owner,`Podklady ${task.id}`);
  for(const id of task.dependsOn??[])assert.ok(taskIds.has(id) && id!==task.id,`Závislost ${task.id}/${id}`);
  for(const id of task.schoolIds??[])assert.ok(schoolIds.has(id),`Škola ${task.id}/${id}`);
  if(task.due)assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(task.due),`Datum ${task.id}`);
}
for(const name of ['milestones','schools','risks'])for(const item of data[name])for(const id of item.taskIds??[])assert.ok(taskIds.has(id),`Odkaz ${name}/${item.id}/${id}`);
const seen=new Set(),pending=new Set();
function visit(id){if(seen.has(id))return;assert.ok(!pending.has(id),`Cyklus závislostí ${id}`);pending.add(id);for(const parent of data.tasks.find(t=>t.id===id).dependsOn??[])visit(parent);pending.delete(id);seen.add(id);}
for(const task of data.tasks)visit(task.id);
assert.equal(data.schools.length,6,'Projekt má šest škol');
assert.ok(data.project.progress>=0 && data.project.progress<=100);
if(data.workstreams?.length){assert.equal(data.workstreams.reduce((n,w)=>n+w.max,0),100);assert.equal(data.workstreams.reduce((n,w)=>n+w.earned,0),data.project.progress);}
for(const source of data.sources??[]){const url=new URL(source.url);assert.equal(url.protocol,'https:');assert.ok(['opjak.cz','www.opjak.cz'].includes(url.hostname));}
const serialized=JSON.stringify(data);
assert.ok(!/@|mail\.google|drive\.google|C:\\\\|file:\/\/|SOUKROME/i.test(serialized),'Soukromá data nejsou určena k publikaci');
console.log(`Data OK: ${data.tasks.length} úkolů, ${data.schools.length} škol, ${data.milestones.length} milníků, ${data.risks.length} rizik; připravenost ${data.project.progress}/100.`);
