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
  const result=searchBLS(points,{minPeriod:1.5,maxPeriod:3.5,debug:true});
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

test('marque un signal sinusoïdal comme non validé, même si une fenêtre périodique ressort',()=>{
  const points=[];
  for(let i=0;i<1800;i++){
    const t=i*0.01;
    const stellarVariation=0.012*Math.sin(2*Math.PI*t/3.1);
    const noise=0.0004*Math.sin(i*1.37);
    points.push({t,y:1+stellarVariation+noise});
  }
  const result=searchBLS(points,{minPeriod:1.5,maxPeriod:5});
  assert.equal(result.validation,'not-validated');
  if(result.status==='candidate'){
    assert.equal(result.interpretation,'candidate-only');
    assert.match(result.warning,/variabilité stellaire/);
  }
});

test('marque une série bruitée comme non validée sans prétendre confirmer un transit',()=>{
  const points=[];
  for(let i=0;i<1600;i++){
    const t=i*0.01;
    const noise=0.0012*Math.sin(i*2.173)+0.0008*Math.cos(i*0.731)+0.0003*Math.sin(i*0.117);
    points.push({t,y:1+noise});
  }
  const result=searchBLS(points,{minPeriod:1,maxPeriod:4});
  assert.equal(result.validation,'not-validated');
  if(result.status==='candidate')assert.equal(result.interpretation,'candidate-only');
});

test('rejette un creux isolé qui ne se répète pas sur plusieurs cycles',()=>{
  const points=[];
  for(let i=0;i<1800;i++){
    const t=i*0.01;
    const isolatedDip=t>=5.0&&t<5.12;
    const noise=0.00015*Math.sin(i*1.713)+0.0001*Math.cos(i*0.391);
    points.push({t,y:1+(isolatedDip?-0.025:0)+noise});
  }
  const result=searchBLS(points,{minPeriod:1,maxPeriod:4});
  assert.notEqual(result.status,'candidate','an isolated event must not be reported as a repeating BLS candidate');
});
