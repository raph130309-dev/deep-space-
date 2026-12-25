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

// Recherche de données TESS dans l'archive officielle MAST.
const ticInput=document.getElementById('tic-search');
const ticButton=document.getElementById('search-tic');
const archiveStatus=document.getElementById('archive-status');
const archiveResults=document.getElementById('archive-results');
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function formatDate(value){if(!value)return '—';const date=new Date(value);return Number.isNaN(date.getTime())?String(value):date.toLocaleDateString('fr-FR',{year:'numeric',month:'short',day:'numeric'});}
async function searchTessTarget(){
  const tic=ticInput.value.trim().replace(/^TIC\\s*/i,'');
  if(!/^\\d{1,12}$/.test(tic)){archiveStatus.textContent='Entre un identifiant TIC composé uniquement de chiffres.';archiveResults.hidden=true;return;}
  ticButton.disabled=true;ticButton.textContent='Recherche…';archiveResults.hidden=true;
  archiveStatus.textContent='Interrogation de l’archive MAST…';
  const request={service:'Mast.Caom.Filtered',format:'json',params:{columns:'*',filters:[{paramName:'target_name',values:['TIC '+tic],separator:','},{paramName:'obs_collection',values:['TESS'],separator:','},{paramName:'dataproduct_type',values:['timeseries'],separator:','}]}};
  try{
    const response=await fetch('https://mast.stsci.edu/api/v0/invoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'request='+encodeURIComponent(JSON.stringify(request))+'&format=json'});
    if(!response.ok)throw new Error('MAST a répondu avec le statut '+response.status);
    const payload=await response.json();
    if(payload.status==='ERROR')throw new Error(payload.msg||'Erreur renvoyée par MAST');
    const rows=Array.isArray(payload)?payload:(payload.data||[]);
    archiveResults.hidden=false;
    if(!rows.length){archiveStatus.textContent='Aucune observation TESS de type série temporelle trouvée pour TIC '+tic+'.';archiveResults.innerHTML='';return;}
    archiveStatus.textContent=rows.length+' observation(s) TESS trouvée(s) pour TIC '+tic+'.';
    archiveResults.innerHTML=rows.slice(0,30).map(row=>{
      const title=row.obs_id||row.obsid||row.obs_title||'Observation TESS';
      const sector=row.sequence_number??'';
      const start=formatDate(row.t_min),end=formatDate(row.t_max);
      const portal='https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html?searchQuery='+encodeURIComponent('TIC '+tic);
      return '<article class="archive-result"><div><strong>'+escapeHTML(title)+'</strong><small>'+escapeHTML(start)+' → '+escapeHTML(end)+(sector!==''?' · Secteur '+escapeHTML(sector):'')+'</small><small>Produit : '+escapeHTML(row.dataproduct_type||'timeseries')+' · Collection : TESS</small></div><button class="button button-primary load-tess" data-obsid="'+escapeHTML(row.obsid||'')+'" data-tic="'+escapeHTML(tic)+'">Charger la courbe</button><a href="'+portal+'" target="_blank" rel="noopener noreferrer">MAST ↗</a></article>';
    }).join('')+(rows.length>30?'<p class="tiny-note">30 premières observations affichées sur '+rows.length+'. Consulte MAST pour la liste complète.</p>':'');
  }catch(error){
    archiveStatus.textContent='La recherche automatique n’a pas abouti : '+error.message+'. Tu peux ouvrir directement le portail MAST pour vérifier la cible.';
    const portal='https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html?searchQuery='+encodeURIComponent('TIC '+tic);
    archiveResults.hidden=false;archiveResults.innerHTML='<a class="mast-fallback" href="'+portal+'" target="_blank" rel="noopener noreferrer">Ouvrir TIC '+escapeHTML(tic)+' dans le portail officiel MAST ↗</a>';
  }finally{ticButton.disabled=false;ticButton.textContent='Rechercher';}
}
ticButton.addEventListener('click',searchTessTarget);
ticInput.addEventListener('keydown',event=>{if(event.key==='Enter')searchTessTarget();});


// Téléchargement et lecture du tableau FITS des courbes de lumière TESS.
// Le lecteur couvre les colonnes numériques standard des fichiers SPOC LC.
async function mastInvoke(request){
  const response=await fetch('https://mast.stsci.edu/api/v0/invoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'request='+encodeURIComponent(JSON.stringify(request))+'&format=json'});
  if(!response.ok)throw new Error('Erreur MAST HTTP '+response.status);
  const data=await response.json();
  if(data.status==='ERROR')throw new Error(data.msg||'Erreur MAST');
  return Array.isArray(data)?data:(data.data||[]);
}
function readFitsHeader(bytes,offset){
  const decoder=new TextDecoder('ascii');let cards=[],end=offset;
  for(let p=offset;p+80<=bytes.length;p+=80){
    const card=decoder.decode(bytes.subarray(p,p+80));cards.push(card);end=p+80;
    if(card.slice(0,8).trim()==='END')break;
  }
  const header={};
  for(const card of cards){
    const key=card.slice(0,8).trim();
    if(!key||key==='END'||card[8]!=='=')continue;
    let value=card.slice(10).split('/')[0].trim();
    if(value.startsWith("'"))value=value.slice(1,value.lastIndexOf("'"));
    else if(value==='T')value=true;else if(value==='F')value=false;else if(value!=='')value=Number(value);
    header[key]=value;
  }
  return {header,dataOffset:Math.ceil(end/2880)*2880};
}
function parseTessFits(buffer){
  const bytes=new Uint8Array(buffer),view=new DataView(buffer);let offset=0,table=null;
  while(offset+2880<=bytes.length){
    const parsed=readFitsHeader(bytes,offset),h=parsed.header;
    const dataBytes=Number(h.NAXIS1||0)*Number(h.NAXIS2||0);
    if(h.XTENSION==='BINTABLE'&&h.NAXIS1&&h.NAXIS2){table={header:h,offset:parsed.dataOffset,rowLength:Number(h.NAXIS1),rows:Number(h.NAXIS2)};break;}
    offset=parsed.dataOffset+Math.ceil(dataBytes/2880)*2880;
  }
  if(!table)throw new Error('Aucune table FITS BINTABLE trouvée.');
  const columns=[];let colOffset=0;
  for(let i=1;i<=Number(table.header.TFIELDS||0);i++){
    const name=String(table.header['TTYPE'+i]||'').trim().toUpperCase();
    const form=String(table.header['TFORM'+i]||'').trim().toUpperCase();
    const match=form.match(/^(\\d*)([A-Z])(?:\\(.*\\))?$/);if(!match)continue;
    const repeat=Number(match[1]||1),code=match[2],sizes={L:1,B:1,I:2,J:4,K:8,A:1,E:4,D:8,C:8,M:16};
    const size=(sizes[code]||0)*repeat;
    columns.push({name,offset:colOffset,repeat,code,size});colOffset+=size;
  }
  const find=name=>columns.find(c=>c.name===name);
  const timeCol=find('TIME'),fluxCol=find('PDCSAP_FLUX')||find('SAP_FLUX'),qualityCol=find('QUALITY');
  if(!timeCol||!fluxCol)throw new Error('Le fichier ne contient pas TIME et SAP_FLUX/PDCSAP_FLUX.');
  function numberAt(row,col){
    const p=table.offset+row*table.rowLength+col.offset;
    if(col.code==='D')return view.getFloat64(p,false);
    if(col.code==='E')return view.getFloat32(p,false);
    if(col.code==='J')return view.getInt32(p,false);
    if(col.code==='I')return view.getInt16(p,false);
    if(col.code==='K')return Number(view.getBigInt64(p,false));
    return NaN;
  }
  const points=[];let rejectedQuality=0,rejectedNaN=0;
  for(let i=0;i<table.rows;i++){
    const t=numberAt(i,timeCol),y=numberAt(i,fluxCol),q=qualityCol?numberAt(i,qualityCol):0;
    if(!Number.isFinite(t)||!Number.isFinite(y)||t<0){rejectedNaN++;continue;}
    if(qualityCol&&q!==0){rejectedQuality++;continue;}
    points.push({t,y,quality:q});
  }
  if(points.length<10)throw new Error('Moins de 10 mesures valides après les contrôles qualité.');
  return {points,fluxName:fluxCol.name,total:table.rows,rejectedQuality,rejectedNaN};
}
async function loadTessObservation(button){
  const obsid=button.dataset.obsid,tic=button.dataset.tic;
  if(!obsid){archiveStatus.textContent='Identifiant d’observation manquant dans la réponse MAST.';return;}
  button.disabled=true;button.textContent='Récupération…';archiveStatus.textContent='Recherche du fichier FITS pour l’observation '+obsid+'…';
  try{
    const products=await mastInvoke({service:'Mast.Caom.Products',format:'json',params:{obsid}});
    const product=products.find(p=>String(p.productFilename||'').toLowerCase().endsWith('_lc.fits')&&p.dataURI);
    if(!product)throw new Error('Aucun produit de courbe de lumière _lc.fits trouvé pour cette observation.');
    archiveStatus.textContent='Téléchargement de '+product.productFilename+'…';
    const url='https://mast.stsci.edu/api/v0.1/Download/file?uri='+encodeURIComponent(product.dataURI);
    const response=await fetch(url);if(!response.ok)throw new Error('Téléchargement FITS impossible (HTTP '+response.status+').');
    const parsed=parseTessFits(await response.arrayBuffer());
    parsedRows=parsed.points.map(p=>[p.t,p.y]);currentFileLabel=product.productFilename;
    lastReport=null;analyzeButton.disabled=false;
    document.getElementById('file-name').textContent=product.productFilename+' · '+parsed.points.length.toLocaleString('fr-FR')+' points';
    document.getElementById('time-col').value='0';document.getElementById('flux-col').value='1';
    archiveStatus.textContent='Courbe chargée : '+parsed.points.length.toLocaleString('fr-FR')+' mesures conservées sur '+parsed.total.toLocaleString('fr-FR')+'. Flux : '+parsed.fluxName+'. Cadences écartées par QUALITY : '+parsed.rejectedQuality+'. Valeurs invalides : '+parsed.rejectedNaN+'.';
    showView('signal');
    archiveStatus.scrollIntoView({behavior:'smooth',block:'center'});
    analyzeButton.click();
  }catch(error){
    archiveStatus.textContent='Impossible de charger cette courbe : '+error.message+' Vérifie aussi si le navigateur autorise l’accès direct aux fichiers MAST.';
  }finally{button.disabled=false;button.textContent='Charger la courbe';}
}
archiveResults.addEventListener('click',event=>{
  const button=event.target.closest('.load-tess');
  if(button)loadTessObservation(button);
});
