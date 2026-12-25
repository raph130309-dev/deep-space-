(function(root){
  function median(values){
    const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
    return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
  }
  function estimatePeriodicity(events){
    const times=(events||[]).map(event=>Number(event.midTime)).filter(Number.isFinite).sort((a,b)=>a-b);
    if(times.length<2)return {status:'no-events',eventCount:times.length,period:null,intervals:[],relativeMad:null};
    const intervals=times.slice(1).map((time,index)=>time-times[index]).filter(value=>value>0);
    if(intervals.length<1)return {status:'insufficient',eventCount:times.length,period:null,intervals,relativeMad:null};
    const period=median(intervals);
    if(times.length<3)return {status:'insufficient',eventCount:times.length,period:null,intervals,intervalBetweenTwoEvents:period,relativeMad:null};
    const intervalCenter=median(intervals);
    const mad=median(intervals.map(value=>Math.abs(value-intervalCenter)));
    const relativeMad=mad/Math.max(Math.abs(intervalCenter),Number.EPSILON);
    const regular=relativeMad<=0.15;
    return {status:regular?'possible-recurrence':'irregular',eventCount:times.length,period:regular?period:null,intervals,relativeMad};
  }
  const api={estimatePeriodicity};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.DeepSpacePeriodicity=api;
})(typeof globalThis!=='undefined'?globalThis:this);
