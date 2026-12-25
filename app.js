const views=[...document.querySelectorAll('.view')];
function showView(name){views.forEach(v=>v.classList.toggle('active',v.id===name));document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===name));window.scrollTo({top:0,behavior:'smooth'});}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)));

const fileInput=document.getElementById('csv-file');
const analyzeButton=document.getElementById('analyze-button');
const demoButton=document.getElementById('demo-button');
let parsedRows=[],lastReport=null,currentFileLabel='';
function parseCSV(text){
  return String(text).replace(/^\uFEFF/,'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>line.split(/[;,\t]/).map(v=>v.trim().replace(/^"|"$/g,'')));
}
function setDataset(text,label){
  parsedRows=parseCSV(text);
  currentFileLabel=label;
  document.getElementById('file-name').textContent=label;
  analyzeButton.disabled=parsedRows.length<4;
}
fileInput.addEventListener('change',()=>{
  const file=fileInput.files[0];
  if(!file){analyzeButton.disabled=true;return;}
  const reader=new FileReader();
  reader.onload=()=>setDataset(reader.result,file.name);
  reader.onerror=()=>alert('Impossible de lire ce fichier. Essaie un autre CSV.');
  reader.readAsText(file);
});
demoButton.addEventListener('click',async()=>{
  demoButton.disabled=true;demoButton.textContent='Chargement…';
  try{
    const response=await fetch('data/demo-light-curve.csv');
    if(!response.ok)throw new Error('Fichier de démonstration indisponible');
    setDataset(await response.text(),'Exemple synthétique — non astronomique');
  }catch(error){alert('Le jeu de démonstration ne peut pas être chargé. Si le site est ouvert depuis GitHub, vérifie que le fichier data/demo-light-curve.csv existe.');}
  finally{demoButton.disabled=false;demoButton.textContent='Charger un exemple de démonstration';}
});
function median(values){const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;}
function drawChart(points,flagged){
  const canvas=document.getElementById('light-curve'),ctx=canvas.getContext('2d'),rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  canvas.width=Math.max(1,rect.width*dpr);canvas.height=Math.max(1,rect.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  const w=rect.width,h=rect.height,pad=24,ys=points.map(p=>p.y),min=Math.min(...ys),max=Math.max(...ys),range=max-min||1;
  ctx.strokeStyle='#253650';ctx.lineWidth=1;
  for(let i=0;i<4;i++){const y=pad+(h-2*pad)*i/3;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(w-pad,y);ctx.stroke();}
  ctx.strokeStyle='#6ea8ff';ctx.lineWidth=1.5;ctx.beginPath();
  points.forEach((p,i)=>{const x=pad+(w-2*pad)*i/(points.length-1),y=h-pad-(p.y-min)/range*(h-2*pad);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();
  ctx.fillStyle='#ffbf73';flagged.forEach(p=>{const i=points.indexOf(p),x=pad+(w-2*pad)*i/(points.length-1),y=h-pad-(p.y-min)/range*(h-2*pad);ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();});
}
analyzeButton.addEventListener('click',()=>{
  if(parsedRows.length<4)return;
  const timeIndex=Math.max(0,Number(document.getElementById('time-col').value)||0),fluxIndex=Math.max(0,Number(document.getElementById('flux-col').value)||1);
  const points=parsedRows.map(row=>({t:Number(String(row[timeIndex]??'').replace(',','.')),y:Number(String(row[fluxIndex]??'').replace(',','.'))})).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.y));
  if(points.length<4){alert('Le fichier doit contenir au moins quatre lignes numériques exploitables. Vérifie les index des colonnes.');return;}
  const values=points.map(p=>p.y),center=median(values),mad=median(values.map(v=>Math.abs(v-center))),robustSigma=1.4826*mad,threshold=3.5*robustSigma;
  const flagged=threshold>0?points.filter(p=>Math.abs(p.y-center)>threshold):[];
  lastReport={points,center,mad,threshold,flagged,label:currentFileLabel};
  document.getElementById('empty-state').hidden=true;document.getElementById('results').hidden=false;
  document.getElementById('analysis-state').textContent='ANALYSE TERMINÉE';
  document.getElementById('metric-points').textContent=points.length.toLocaleString('fr-FR');
  document.getElementById('metric-outliers').textContent=flagged.length.toLocaleString('fr-FR');
  document.getElementById('metric-threshold').textContent=threshold.toPrecision(3);
  document.getElementById('finding').textContent=flagged.length?flagged.length+' point(s) dépassent le seuil robuste de 3,5 σ estimé par MAD. Ce sont des candidats à examiner, pas des découvertes : bruit, artefacts instrumentaux et variabilité astrophysique restent possibles.':'Aucun point ne dépasse le seuil robuste de 3,5 σ. Cela ne prouve pas l’absence de phénomène intéressant.';
  drawChart(points,flagged);
});
document.getElementById('download-report').addEventListener('click',()=>{
  if(!lastReport)return;
  const lines=['time,flux,flagged,source',...lastReport.points.map(p=>[p.t,p.y,lastReport.flagged.includes(p),JSON.stringify(lastReport.label)].join(','))];
  const blob=new Blob([lines.join('\n')],{type:'text/csv'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='deep-space-signal-report.csv';link.click();URL.revokeObjectURL(url);
});
window.addEventListener('resize',()=>{if(lastReport)drawChart(lastReport.points,lastReport.flagged);});