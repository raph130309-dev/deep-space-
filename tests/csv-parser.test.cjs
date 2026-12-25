const test=require('node:test');
const assert=require('node:assert/strict');
const {parseCSV,detectDelimiter}=require('../csv-parser.js');

test('lit les CSV séparés par des virgules et les champs entre guillemets',()=>{
  assert.deepEqual(parseCSV('time,flux,note\\n1,2.5,"étoile, variable"\\n2,3.5,"dit ""bonjour"""'),[
    ['time','flux','note'],['1','2.5','étoile, variable'],['2','3.5','dit "bonjour"']
  ]);
});

test('détecte le point-virgule et préserve les décimales françaises',()=>{
  assert.equal(detectDelimiter('temps;flux\\n1,25;12,45'),';');
  assert.deepEqual(parseCSV('temps;flux\\r\\n1,25;12,45'),[['temps','flux'],['1,25','12,45']]);
});

test('prend en charge les tabulations, BOM et lignes vides',()=>{
  assert.deepEqual(parseCSV('\\uFEFFtemps\\tflux\\n\\n1\\t2\\n'),[['temps','flux'],['1','2']]);
});

test('ignore les séparateurs présents dans les champs cités',()=>{
  assert.deepEqual(parseCSV('a;b\\n"x;y";z'),[['a','b'],['x;y','z']]);
});
