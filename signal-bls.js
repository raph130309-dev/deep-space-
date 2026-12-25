(function(root){
  function median(values){
    const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
    return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
  }
  function searchBLS(points,options={}){
    const clean=(points||[]).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.y)).slice().sort((a,b)=>a.t-b.t);
    const n=clean.length;
    if(n<100)return {status:'insufficient-data',validation:'not-validated',pointsUsed:n,reason:'Au moins 100 mesures sont nécessaires pour cette recherche exploratoire.'};
    const detrendApi=(typeof module!=='undefined'&&module.exports)?require('./signal-detrend.js'):root.DeepSpaceDetrend;
    const detrending=options.detrend===false?{status:'disabled',points:clean,bins:0,method:'désactivé'}:detrendApi.detrendLightCurve(clean,{bins:options.detrendBins});
    const analyzed=detrending.points||clean;
    const times=analyzed.map(p=>p.t),flux=analyzed.map(p=>p.y);
    const baseline=times[n-1]-times[0];
    const cadence=median(times.slice(1).map((t,i)=>t-times[i]));
    const minPeriod=Math.max(Number(options.minPeriod)||0,cadence*10,baseline/1000);
    const maxPeriod=Math.min(Number(options.maxPeriod)||baseline/2,baseline/2);
    if(!(baseline>0&&maxPeriod>minPeriod))return {status:'insufficient-baseline',validation:'not-validated',pointsUsed:n,detrending:{method:detrending.method,bins:detrending.bins,windowApprox:detrending.windowApprox},reason:'La durée de la série est trop courte pour la plage de périodes.'};
    const bins=Math.max(120,Math.min(240,Number(options.phaseBins)||180));
    const oversampling=Math.max(3,Math.min(8,Number(options.oversampling)||5));
    const fMin=1/maxPeriod,fMax=1/minPeriod;
    const nominalStep=1/(baseline*oversampling);
    const step=Math.max(nominalStep,(fMax-fMin)/1200);
    const count=Math.max(2,Math.floor((fMax-fMin)/step)+1);
    const center=median(flux);
    const residual=flux.map(v=>v-center);
    const mad=median(residual.map(v=>Math.abs(v)));
    const sigma=Math.max(1.4826*mad,Number.EPSILON);
    let best=null;
    const minWidth=2,maxWidth=Math.max(3,Math.floor(bins*0.12));
    const binSums=new Float64Array(bins),binCounts=new Uint32Array(bins);
    for(let k=0;k<count;k++){
      const frequency=fMin+k*(fMax-fMin)/(count-1);
      const period=1/frequency;
      binSums.fill(0);binCounts.fill(0);
      for(let i=0;i<n;i++){
        let phase=((times[i]-times[0])*frequency)%1;
        if(phase<0)phase+=1;
        const b=Math.min(bins-1,Math.floor(phase*bins));
        binSums[b]+=residual[i];binCounts[b]++;
      }
      const sums=new Float64Array(bins*2),counts=new Uint32Array(bins*2);
      for(let i=0;i<bins*2;i++){
        const b=i%bins;
        sums[i]=(i? sums[i-1]:0)+binSums[b];
        counts[i]=(i? counts[i-1]:0)+binCounts[b];
      }
      for(let width=minWidth;width<=maxWidth;width++){
        const duration=period*width/bins;
        if(duration<cadence*1.5||duration>period*0.15)continue;
        for(let start=0;start<bins;start++){
          const end=start+width-1;
          const inCount=counts[end]-(start?counts[start-1]:0);
          if(inCount<3||inCount>n*0.2)continue;
          const inSum=sums[end]-(start?sums[start-1]:0);
          const outCount=n-inCount;
          if(outCount<3)continue;
          const depth=-inSum/inCount;
          if(depth<=0)continue;
          const score=(-inSum)/(sigma*Math.sqrt(inCount*outCount/n));
          if(!best||score>best.snr){
            // A periodic candidate must be sampled in at least two distinct cycles.
            // This prevents one isolated dip from masquerading as a repeating event.
            const cycleFlux=new Map(),cycleOutside=new Map();
            for(let i=0;i<n;i++){
              const cycle=Math.floor((times[i]-times[0])/period);
              let phase=((times[i]-times[0])*frequency)%1;
              if(phase<0)phase+=1;
              const bin=Math.min(bins-1,Math.floor(phase*bins));
              const inside=(bin-start+bins)%bins<width;
              const target=inside?cycleFlux:cycleOutside;
              if(!target.has(cycle))target.set(cycle,[]);
              target.get(cycle).push(residual[i]);
            }
            // Require a genuine dip relative to that same cycle's local baseline.
            // This prevents one event plus unrelated noise from looking recurrent.
            const supportedCycles=[];
            let eligibleCycles=0;
            for(const [cycle,insideValues] of cycleFlux){
              const outsideValues=cycleOutside.get(cycle)||[];
              if(insideValues.length<3||outsideValues.length<3)continue;
              eligibleCycles++;
              const localDepth=median(outsideValues)-median(insideValues);
              if(localDepth>Math.max(depth*0.5,sigma*3))supportedCycles.push(cycle);
            }
            // Require the dip to recur in most adequately sampled cycles,
            // not merely in two chance noise fluctuations.
            if(supportedCycles.length<2||supportedCycles.length/Math.max(1,eligibleCycles)<0.7)continue;
            const phaseCenter=((start+width/2)/bins)%1;
            best={period,epoch:times[0]+phaseCenter*period,duration,depth,depthPercent:depth/Math.max(Math.abs(center),Number.EPSILON)*100,snr:score,phase:phaseCenter,pointsInTransit:inCount,observedTransitCycles:supportedCycles.length,phaseBins:bins,periodsScanned:count};
          }
        }
      }
    }
    if(!best)return {status:'no-candidate',validation:'not-validated',pointsUsed:n,periodsScanned:count,baseline,cadence,detrending:{method:detrending.method,bins:detrending.bins,windowApprox:detrending.windowApprox},reason:'Aucun creux périodique exploitable trouvé dans la plage testée.'};
    return {status:'candidate',validation:'not-validated',interpretation:'candidate-only',...best,pointsUsed:n,baseline,cadence,minPeriod,maxPeriod,detrending:{method:detrending.method,bins:detrending.bins,windowApprox:detrending.windowApprox},method:'BLS simplifié par repliement de phase et fenêtres rectangulaires',warning:'Un signal périodique peut aussi provenir de la variabilité stellaire, d’un artefact instrumental ou d’un effet d’échantillonnage. Ce résultat n’est pas une confirmation de transit.'};
  }
  const api={searchBLS};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.DeepSpaceBLS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
