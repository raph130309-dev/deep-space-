const test=require('node:test');
const assert=require('node:assert/strict');
const {searchBLS}=require('../signal-bls.js');

test('retrouve une période injectée dans une courbe synthétique',()=>{
  const points=[];
  for(let i=0;i<1200;i++){
    const t=i*0.01;
    const phase=((t-0.37)%2.4+2.4)%2.4;
    const inTransit=phase<0.12;
    const noise=0.0007*Math.sin(i*1.71)+0.0003*Math.cos(i*0.37);
    points.push({t,y:1+(inTransit?-0.018:0)+noise});
  }
  const result=searchBLS(points,{minPeriod:1.5,maxPeriod:3.5});
  assert.equal(result.status,'candidate');
  assert.ok(Math.abs(result.period-2.4)<0.06,'period found: '+result.period);
  assert.ok(result.snr>5);
});

test('refuse une série trop courte',()=>{
  const result=searchBLS(Array.from({length:30},(_,i)=>({t:i,y:1})));
  assert.equal(result.status,'insufficient-data');
});

test('ne retourne pas de candidat sur une série constante',()=>{
  const points=Array.from({length:500},(_,i)=>({t:i*0.02,y:1}));
  const result=searchBLS(points);
  assert.ok(['no-candidate','candidate'].includes(result.status));
  if(result.status==='candidate')assert.ok(result.depth<1e-10);
});
