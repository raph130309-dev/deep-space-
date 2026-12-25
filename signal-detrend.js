(function(root){
  function median(values){
    const sorted=values.slice().sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
    return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
  }
  function detrendLightCurve(points,options={}){
    const clean=(points||[]).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.y)).slice().sort((a,b)=>a.t-b.t);
    const n=clean.length;
    if(n<20)return {status:'insufficient-data',points:clean,baseline:[],bins:0,method:'none'};
    const requested=Number(options.bins);
    const bins=Math.max(8,Math.min(200,Math.floor(requested>0?requested:n/50)));
    const centers=[],levels=[];
    for(let b=0;b<bins;b++){
      const start=Math.floor(b*n/bins),end=Math.floor((b+1)*n/bins);
      const slice=clean.slice(start,end);
      if(!slice.length)continue;
      centers.push((start+end-1)/2);
      levels.push(median(slice.map(p=>p.y)));
    }
    const globalMedian=median(clean.map(p=>p.y));
    const baseline=new Array(n);
    let segment=0;
    for(let i=0;i<n;i++){
      while(segment<centers.length-2&&i>centers[segment+1])segment++;
      let level;
      if(i<=centers[0])level=levels[0];
      else if(i>=centers[centers.length-1])level=levels[levels.length-1];
      else{
        const span=centers[segment+1]-centers[segment];
        const fraction=span?(i-centers[segment])/span:0;
        level=levels[segment]+(levels[segment+1]-levels[segment])*fraction;
      }
      baseline[i]=level;
    }
    const detrended=clean.map((p,i)=>({t:p.t,y:p.y-baseline[i]+globalMedian}));
    return {status:'ok',points:detrended,baseline,bins:centers.length,method:'médianes robustes par segments avec interpolation linéaire',windowApprox:Math.ceil(n/centers.length)};
  }
  const api={detrendLightCurve};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.DeepSpaceDetrend=api;
})(typeof globalThis!=='undefined'?globalThis:this);
