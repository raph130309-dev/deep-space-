const test=require('node:test');
const assert=require('node:assert/strict');
const {detrendLightCurve}=require('../signal-detrend.js');

test('retire une tendance lente tout en conservant un creux bref',()=>{
  const points=[];
  for(let i=0;i<2000;i++){
    const t=i*0.01;
    const trend=1+0.0008*t+0.006*Math.sin(2*Math.PI*t/12);
    const dip=(t%3)<0.08?-0.02:0;
    points.push({t,y:trend+dip});
  }
  const result=detrendLightCurve(points);
  assert.equal(result.status,'ok');
  assert.ok(result.bins>=8);
  const out=result.points;
  const outside=out.filter((p,i)=>((points[i].t%3)>0.2&& (points[i].t%3)<2.8)).map(p=>p.y);
  const dipValues=out.filter((p,i)=>(points[i].t%3)<0.08).map(p=>p.y);
  const outsideMedian=outside.slice().sort((a,b)=>a-b)[Math.floor(outside.length/2)];
  const dipMedian=dipValues.slice().sort((a,b)=>a-b)[Math.floor(dipValues.length/2)];
  assert.ok(outsideMedian-dipMedian>0.012,'brief dip should remain visible after detrending');
});

test('retourne une série inchangée lorsque les données sont insuffisantes',()=>{
  const points=Array.from({length:10},(_,i)=>({t:i,y:1+i}));
  const result=detrendLightCurve(points);
  assert.equal(result.status,'insufficient-data');
  assert.equal(result.points.length,10);
});

test('garde une série constante stable',()=>{
  const points=Array.from({length:500},(_,i)=>({t:i,y:1}));
  const result=detrendLightCurve(points);
  assert.ok(result.points.every(p=>Math.abs(p.y-1)<1e-12));
});
