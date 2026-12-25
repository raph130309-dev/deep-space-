const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');

test('tous les identifiants DOM utilisés par app.js existent dans index.html',()=>{
  const ids=[...app.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map(match=>match[1]);
  const htmlIds=new Set([...html.matchAll(/\bid=['"]([^'"]+)['"]/g)].map(match=>match[1]));
  const missing=[...new Set(ids)].filter(id=>!htmlIds.has(id));
  assert.deepEqual(missing,[]);
});

test('toutes les vues ciblées par la navigation existent',()=>{
  const viewIds=new Set([...html.matchAll(/class=['"][^'"]*\bview\b[^'"]*['"][^>]*\bid=['"]([^'"]+)['"]/g)].map(match=>match[1]));
  const targets=[...html.matchAll(/data-(?:view|go)=['"]([^'"]+)['"]/g)].map(match=>match[1]);
  assert.ok(targets.length>0);
  assert.deepEqual([...new Set(targets)].filter(target=>!viewIds.has(target)),[]);
});

test('tous les scripts et feuilles de style locaux référencés existent',()=>{
  const refs=[...html.matchAll(/(?:src|href)=['"]([^'"]+\.(?:js|css))['"]/g)].map(match=>match[1]).filter(ref=>!/^https?:\/\//i.test(ref));
  assert.ok(refs.length>0);
  for(const ref of refs)assert.ok(fs.existsSync(path.join(root,ref)),ref+' is missing');
});

test('les vues principales et les fonctions de secours sont présentes',()=>{
  for(const id of ['overview','signal','missions','csv-file','demo-button','analyze-button','download-report','search-tic','archive-results'])assert.ok(html.includes('id="'+id+'"')||html.includes("id='"+id+"'"),id+' is missing');
  assert.match(app,/reader\.onerror/);
  assert.match(app,/AbortSignal\.timeout/);
});


test('les modules PHENOMENA et EXOPLANETS disposent de leurs contrôles',()=>{
  for(const id of ['phenomena','phenomena-title','phenomena-facts','phenomena-assess','phenomena-export','phenomena-report','exoplanets','exo-query','exo-search','exo-status','exo-results']){
    assert.ok(html.includes('id="'+id+'"')||html.includes("id='"+id+"'"),id+' is missing');
  }
  assert.match(app,/function searchExoplanets/);
  assert.match(app,/function searchTessTarget/);
  assert.match(app,/STATUT : NON ÉVALUÉ/);
});
