const test=require('node:test');
const assert=require('node:assert/strict');
const {estimatePeriodicity}=require('../signal-periodicity.js');

test('identifie une récurrence régulière sur au moins trois événements',()=>{
  const result=estimatePeriodicity([1,3,5,7].map(midTime=>({midTime})));
  assert.equal(result.status,'possible-recurrence');
  assert.equal(result.period,2);
  assert.equal(result.eventCount,4);
  assert.equal(result.relativeMad,0);
});

test('ne qualifie pas des intervalles irréguliers de période',()=>{
  const result=estimatePeriodicity([1,3,5.8,10].map(midTime=>({midTime})));
  assert.equal(result.status,'irregular');
  assert.equal(result.period,null);
});

test('deux événements donnent seulement un intervalle, pas une période',()=>{
  const result=estimatePeriodicity([{midTime:4},{midTime:9}]);
  assert.equal(result.status,'insufficient');
  assert.equal(result.period,null);
  assert.equal(result.intervalBetweenTwoEvents,5);
});

test('signale les données insuffisantes sans événement',()=>{
  const result=estimatePeriodicity([]);
  assert.equal(result.status,'no-events');
  assert.equal(result.period,null);
});
