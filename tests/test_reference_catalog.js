// Run with: node tests/test_reference_catalog.js
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/reference-presets.js','utf8');
const {styles,ids}=vm.runInNewContext(source+';({styles:REFERENCE_STYLES,ids:REFERENCE_IDS})');
const css=fs.readFileSync('dist/style.css','utf8');
assert.equal(styles.length,76);assert.equal(new Set(ids).size,76);
for(const p of styles){
 assert.equal(p.layout,'reference');assert(p.words>=1&&p.words<=8);assert(p.y>=0&&p.y<=100);assert(p.rows.length>0);
 for(const r of p.rows){assert(r.size>0);assert(r.weight>=100&&r.weight<=900);assert(r.n>=1);assert(css.includes("font-family:'"+r.font+"'")||css.includes('font-family:'+r.font),r.font);assert(/^#[a-fA-F0-9]{6}([a-fA-F0-9]{2})?$/.test(r.color),p.name);}
}
assert(styles.find(s=>s.label==='Signature').fontSubstitutions.length>0);
console.log('76 reference presets, unique IDs, valid geometry, font families and substitutions verified.');
