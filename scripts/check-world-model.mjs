// 用 Ajv 校验世界模型 JSON 是否符合 src/core/data/world_model.schema.json。
// 借用 Ajv（MIT）做 JSON Schema 校验，避免自写校验器与 schema 漂移。
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';

const schema = JSON.parse(readFileSync('src/core/data/world_model.schema.json', 'utf8'));
const model = JSON.parse(readFileSync('src/core/data/world_model.json', 'utf8'));

const ajv = new Ajv2020({ allErrors: true, strict: true });
const validate = ajv.compile(schema);

if (!validate(model)) {
  console.error('world_model.json 不符合 schema：');
  for (const err of validate.errors ?? []) {
    console.error(`  ${err.instancePath || '/'} ${err.message ?? ''}`);
  }
  process.exit(1);
}

// schema 只管形状，引用完整性在这里补：home / schedule[].place / relations 必须指向已知 id。
const placeIds = new Set(Object.keys(model.places));
const npcIds = new Set(model.npcs.map((n) => n.id));
const problems = [];
for (const npc of model.npcs) {
  if (!placeIds.has(npc.home)) problems.push(`npc ${npc.id}: home 未知 ${npc.home}`);
  for (const block of npc.schedule) {
    if (!placeIds.has(block.place)) problems.push(`npc ${npc.id}: schedule 地点未知 ${block.place}`);
  }
}
for (const rel of model.relations) {
  if (!npcIds.has(rel.from) || !npcIds.has(rel.to)) problems.push(`relation ${rel.from}->${rel.to}: 未知人物`);
}
if (problems.length) {
  console.error('world_model.json 引用不完整：');
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}

console.log(
  `world_model: OK（${Object.keys(model.places).length} 个地点 / ${model.npcs.length} 位人物 / ${model.relations.length} 条关系）`
);
