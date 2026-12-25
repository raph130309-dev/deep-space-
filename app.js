const views=[...document.querySelectorAll('.view')];
function showView(name){views.forEach(v=>v.classList.toggle('active',v.id===name));document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===name));window.scrollTo({top:0,behavior:'smooth'});}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)));

const fileInput=document.getElementById('csv-file');
const analyzeButton=document.getElementById('analyze-button');
const demoButton=document.getElementById('demo-button');
let parsedRows=[],lastReport=null,currentFileLabel='',currentSourceMeta=null;
function parseCSV(text){
  return window.DeepSpaceCSV.parseCSV(text);
}
function setDataset(text,label){
  currentSourceMeta=null;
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
function detectDipCandidates(points){
  const n=points.length,windowSize=Math.max(9,Math.min(101,Math.floor(n/15)*2+1)),half=Math.floor(windowSize/2);
  const baseline=points.map((_,i)=>median(points.slice(Math.max(0,i-half),Math.min(n,i+half+1)).map(p=>p.y)));
  const residuals=points.map((p,i)=>p.y-baseline[i]);
  const center=median(residuals),mad=median(residuals.map(v=>Math.abs(v-center))),sigma=1.4826*mad;
  const threshold=Math.max(sigma*3,Number.EPSILON);
  const mask=residuals.map(v=>v-center < -threshold);
  const events=[];let start=-1;
  for(let i=0;i<=n;i++){
    if(i<n&&mask[i]&&start<0)start=i;
    if((i===n||!mask[i])&&start>=0){
      const end=i-1;
      if(end-start+1>=2){
        const depth=median(points.slice(start,end+1).map((p,j)=>baseline[start+j]-p.y));
        events.push({start,end,depth,midTime:(points[start].t+points[end].t)/2,duration:Math.abs(points[end].t-points[start].t)});
      }
      start=-1;
    }
  }
  return {events,flagged:points.filter((p,i)=>mask[i]),baseline,threshold,windowSize};
}
function assessEventMorphology(points,event,baseline){
  const count=event.end-event.start+1;
  const segment=points.slice(event.start,event.end+1);
  const residual=segment.map((p,j)=>Math.max(0,baseline[event.start+j]-p.y));
  const half=Math.floor(residual.length/2);
  const left=median(residual.slice(0,Math.max(1,half)));
  const right=median(residual.slice(Math.max(1,half)));
  const balance=Math.max(left,right)/Math.max(Math.min(left,right),Number.EPSILON);
  const cadence=segment.length>1?median(segment.slice(1).map((p,i)=>p.t-segment[i].t)):NaN;
  const duration=event.duration;
  let morphology='Profil à examiner';
  if(count<=2)morphology='Événement très bref — impulsion ou artefact possible';
  else if(Number.isFinite(cadence)&&duration>0&&duration<cadence*3)morphology='Événement très bref — résolution temporelle limitée';
  else if(balance<=1.8)morphology='Creux relativement équilibré — forme compatible avec plusieurs causes';
  else morphology='Creux asymétrique — variabilité ou effet instrumental à examiner';
  return {morphology,balance,cadence,count};
}
function buildEventDiagnostics(points,detected){
  return detected.events.map((event,index)=>({index:index+1,...event,...assessEventMorphology(points,event,detected.baseline)}));
}
function drawChart(points,flagged,baseline){
  const canvas=document.getElementById('light-curve'),ctx=canvas.getContext('2d'),rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  canvas.width=Math.max(1,rect.width*dpr);canvas.height=Math.max(1,rect.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  const w=rect.width,h=rect.height,pad=24,ys=points.map(p=>p.y),min=Math.min(...ys),max=Math.max(...ys),range=max-min||1;
  const x=i=>pad+(w-2*pad)*i/(points.length-1),y=v=>h-pad-(v-min)/range*(h-2*pad);
  ctx.strokeStyle='#253650';ctx.lineWidth=1;
  for(let i=0;i<4;i++){const gy=pad+(h-2*pad)*i/3;ctx.beginPath();ctx.moveTo(pad,gy);ctx.lineTo(w-pad,gy);ctx.stroke();}
  ctx.strokeStyle='#6ea8ff';ctx.lineWidth=1.5;ctx.beginPath();
  points.forEach((p,i)=>{i?ctx.lineTo(x(i),y(p.y)):ctx.moveTo(x(i),y(p.y));});ctx.stroke();
  if(baseline){ctx.strokeStyle='#5be2e2';ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.beginPath();baseline.forEach((v,i)=>{i?ctx.lineTo(x(i),y(v)):ctx.moveTo(x(i),y(v));});ctx.stroke();ctx.setLineDash([]);}
  ctx.fillStyle='#ffbf73';flagged.forEach(p=>{const i=points.indexOf(p);ctx.beginPath();ctx.arc(x(i),y(p.y),3,0,Math.PI*2);ctx.fill();});
}
analyzeButton.addEventListener('click',()=>{
  if(parsedRows.length<4)return;
  const timeIndex=Math.max(0,Number(document.getElementById('time-col').value)||0),fluxIndex=Math.max(0,Number(document.getElementById('flux-col').value)||1);
  const points=parsedRows.map(row=>({t:Number(String(row[timeIndex]??'').replace(',','.')),y:Number(String(row[fluxIndex]??'').replace(',','.'))})).filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.y)).sort((a,b)=>a.t-b.t);
  if(points.length<10){alert('Le fichier doit contenir au moins dix lignes numériques exploitables. Vérifie les index des colonnes.');return;}
  const values=points.map(p=>p.y),center=median(values),mad=median(values.map(v=>Math.abs(v-center))),detected=detectDipCandidates(points);
  const diagnostics=buildEventDiagnostics(points,detected);
  const bls=window.DeepSpaceBLS.searchBLS(points);
  lastReport={points,center,mad,threshold:detected.threshold,flagged:detected.flagged,events:detected.events,diagnostics,bls,baseline:detected.baseline,label:currentFileLabel};
  document.getElementById('empty-state').hidden=true;document.getElementById('results').hidden=false;
  document.getElementById('analysis-state').textContent='ANALYSE TERMINÉE';
  document.getElementById('metric-points').textContent=points.length.toLocaleString('fr-FR');
  document.getElementById('metric-outliers').textContent=detected.flagged.length.toLocaleString('fr-FR');
  document.getElementById('metric-threshold').textContent=detected.threshold.toPrecision(3);
  const eventMetric=document.getElementById('metric-events');if(eventMetric)eventMetric.textContent=detected.events.length.toLocaleString('fr-FR');
  const eventText=diagnostics.length?diagnostics.map(ev=>'Creux '+ev.index+' : centre '+ev.midTime.toFixed(5)+' ; durée '+ev.duration.toFixed(5)+' ; profondeur relative '+(ev.depth/Math.max(Math.abs(center),Number.EPSILON)*100).toFixed(4)+' % ; '+ev.morphology+'.').join(' '):'Aucun creux continu de deux points ou plus n’a dépassé le seuil local.';
  document.getElementById('finding').textContent=eventText+' Détection exploratoire par médiane glissante et MAD local (fenêtre '+detected.windowSize+' points, seuil 3σ). Ces candidats peuvent être dus à du bruit, à des artefacts ou à des phénomènes astrophysiques ; ce ne sont pas des transits confirmés.';
  drawChart(points,detected.flagged,detected.baseline);
  renderInvestigationDossier(points,detected,bls);
});
document.getElementById('download-report').addEventListener('click',()=>{
  if(!lastReport)return;
  const lines=['time,flux,dip_candidate,local_baseline,source',...lastReport.points.map((p,i)=>[p.t,p.y,lastReport.flagged.includes(p),lastReport.baseline[i],JSON.stringify(lastReport.label)].join(','))];
  const blob=new Blob([lines.join('\n')],{type:'text/csv'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='deep-space-signal-report.csv';link.click();URL.revokeObjectURL(url);
});
window.addEventListener('resize',()=>{if(lastReport)drawChart(lastReport.points,lastReport.flagged,lastReport.baseline);});

function renderInvestigationDossier(points,detected,bls){
  const section=document.getElementById('investigation-dossier');
  const content=document.getElementById('dossier-content');
  if(!section||!content)return;
  section.hidden=false;
  const source=currentSourceMeta||{};
  const dateRange=points.length?points[0].t.toFixed(5)+' → '+points[points.length-1].t.toFixed(5):'—';
  const reference=median(points.map(p=>p.y));
  const diagnostics=buildEventDiagnostics(points,detected);
  const recurrence=window.DeepSpacePeriodicity.estimatePeriodicity(diagnostics);
  const blsTitle=bls.status==='candidate'?'Candidat périodique BLS à vérifier':bls.status==='no-candidate'?'Aucun candidat BLS retenu':'Recherche BLS non concluante';
  const blsDetail=bls.status==='candidate'?'Période candidate : '+bls.period.toFixed(5)+' unité(s) de temps ; durée estimée : '+bls.duration.toFixed(5)+' ; profondeur : '+bls.depthPercent.toFixed(4)+' % ; SNR exploratoire : '+bls.snr.toFixed(2)+' ; points dans la fenêtre : '+bls.pointsInTransit+' ; cycles observés : '+(bls.observedTransitCycles??'non renseigné')+' ; prétraitement : '+(bls.detrending?.method||'non renseigné')+' ('+(bls.detrending?.bins??0)+' segments). '+(bls.warning||''):(bls.reason||'Recherche non disponible.');
  const recurrenceTitle=recurrence.status==='possible-recurrence'?'Récurrence possible':recurrence.status==='irregular'?'Intervalles irréguliers':recurrence.status==='insufficient'?'Données insuffisantes':'Aucun événement exploitable';
  const recurrenceDetail=recurrence.status==='possible-recurrence'?'Intervalle médian entre creux : '+recurrence.period.toFixed(5)+' unité(s) de temps ; dispersion relative des intervalles : '+(recurrence.relativeMad*100).toFixed(1)+' %.':recurrence.status==='irregular'?'Les intervalles entre creux varient trop pour retenir une périodicité simple.':recurrence.status==='insufficient'?'Deux creux détectés : intervalle observé de '+recurrence.intervalBetweenTwoEvents.toFixed(5)+' unité(s), mais deux événements ne suffisent pas à établir une récurrence.':'Il faut au moins deux creux distincts pour calculer un intervalle.';
  const eventRows=diagnostics.length?diagnostics.map(ev=>'<tr><td>'+ev.index+'</td><td>'+ev.midTime.toFixed(5)+'</td><td>'+ev.duration.toFixed(5)+'</td><td>'+(ev.depth/Math.max(Math.abs(reference),Number.EPSILON)*100).toFixed(4)+' %</td><td>'+escapeHTML(ev.morphology)+'</td></tr>').join(''):'<tr><td colspan="5">Aucun creux candidat détecté.</td></tr>';
  const sourceRows=[['Source des données',source.kind||'Fichier CSV importé / démonstration'],['Cible',source.tic?'TIC '+source.tic:'Non renseignée'],['Observation MAST',source.obsid||'Non renseignée'],['Secteur TESS',source.sector||'Non renseigné'],['Produit FITS',source.filename||currentFileLabel||'—'],['Colonne de flux',source.fluxName||'Définie par le fichier CSV'],['Cadences reçues',source.total??'Non renseigné'],['Cadences écartées (QUALITY)',source.rejectedQuality??'Non renseigné'],['Cadences conservées avec un autre indicateur QUALITY',source.retainedFlagged??'Non renseigné'],['Masque QUALITY appliqué',source.qualityMask??'Non renseigné'],['Valeurs invalides',source.rejectedNaN??'Non renseigné'],['Intervalle temporel',dateRange],['Mesures analysées',points.length.toLocaleString('fr-FR')],['Méthode','Médiane glissante + MAD robuste local'],['Fenêtre',detected.windowSize+' points'],['Seuil','3 × sigma robuste local (sigma = 1,4826 × MAD)']];
  content.innerHTML='<div class="dossier-grid">'+sourceRows.map(([k,v])=>'<div class="dossier-field"><small>'+escapeHTML(k)+'</small><strong>'+escapeHTML(v)+'</strong></div>').join('')+'</div><div class="bls-box"><strong>'+escapeHTML(blsTitle)+'</strong><p>'+escapeHTML(blsDetail)+'</p><small>Recherche BLS simplifiée sur la courbe complète, par repliement de phase et fenêtres rectangulaires. La meilleure statistique trouvée est un candidat à examiner, pas une détection validée.</small></div><div class="recurrence-box"><strong>'+escapeHTML(recurrenceTitle)+'</strong><p>'+escapeHTML(recurrenceDetail)+'</p><small>Estimation exploratoire sur les intervalles entre creux détectés ; seuil de régularité heuristique (MAD relatif ≤ 15 %). Ce calcul n’est pas une recherche BLS et ne confirme pas une période orbitale.</small></div><h4>Creux candidats à vérifier</h4><div class="dossier-table-wrap"><table class="dossier-table"><thead><tr><th>#</th><th>Temps central</th><th>Durée</th><th>Profondeur relative</th><th>Lecture morphologique</th></tr></thead><tbody>'+eventRows+'</tbody></table></div><p class="dossier-caveat">La morphologie est un indicateur descriptif uniquement : elle ne permet pas de conclure à un transit, à une variabilité stellaire ou à un artefact instrumental. Il faut vérifier la répétition, les données de pixels, les indicateurs QUALITY, les tendances et les catalogues indépendants. Les temps restent dans l’échelle fournie par le fichier : aucune conversion temporelle n’est appliquée.</p>';
}
// Recherche de données TESS dans l'archive officielle MAST.
const ticInput=document.getElementById('tic-search');
const ticButton=document.getElementById('search-tic');
const archiveStatus=document.getElementById('archive-status');
const archiveResults=document.getElementById('archive-results');
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function formatDate(value){if(!value)return '—';const date=new Date(value);return Number.isNaN(date.getTime())?String(value):date.toLocaleDateString('fr-FR',{year:'numeric',month:'short',day:'numeric'});}

async function crossMatchKnownPlanets(tic){
  const box=document.getElementById('known-planets');
  box.hidden=false;box.innerHTML='<div class="known-title">Vérification du catalogue NASA Exoplanet Archive…</div>';
  const query="select pl_name,hostname,tic_id,pl_orbper,pl_rade,pl_bmasse,discoverymethod,disc_year from ps where tic_id like '%"+tic+"%'";
  const url='https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query='+encodeURIComponent(query)+'&format=json';
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const data=await response.json();
    const rows=Array.isArray(data)?data:(data.data||[]);
    if(!rows.length){
      box.innerHTML='<div class="known-title">Catalogue des exoplanètes confirmées</div><p>Aucune planète confirmée associée à ce TIC n’a été trouvée dans la table PS consultée. Cela ne signifie pas qu’aucun candidat n’existe : d’autres catalogues et tables peuvent contenir des candidats non confirmés.</p><a href="https://exoplanetarchive.ipac.caltech.edu/" target="_blank" rel="noopener noreferrer">Consulter la NASA Exoplanet Archive ↗</a>';
      return;
    }
    box.innerHTML='<div class="known-title">Correspondances dans le catalogue NASA Exoplanet Archive</div><p>'+rows.length+' planète(s) listée(s) pour cette cible.</p>'+rows.map(row=>{
      const details=[row.pl_orbper!=null?'Période : '+Number(row.pl_orbper).toPrecision(5)+' j':'',row.pl_rade!=null?'Rayon : '+Number(row.pl_rade).toPrecision(4)+' R⊕':'',row.pl_bmasse!=null?'Masse : '+Number(row.pl_bmasse).toPrecision(4)+' M⊕':'',row.discoverymethod?'Méthode : '+row.discoverymethod:'',row.disc_year?'Année : '+row.disc_year:''].filter(Boolean).join(' · ');
      return '<article class="known-planet"><strong>'+escapeHTML(row.pl_name||'Planète répertoriée')+'</strong><small>'+escapeHTML(row.hostname||'Hôte non précisé')+' · '+escapeHTML(details||'Paramètres non disponibles')+'</small></article>';
    }).join('')+'<a href="https://exoplanetarchive.ipac.caltech.edu/" target="_blank" rel="noopener noreferrer">Source : NASA Exoplanet Archive, table Planetary Systems (PS) ↗</a>';
  }catch(error){
    box.innerHTML='<div class="known-title">Vérification du catalogue indisponible</div><p>'+escapeHTML(error.message)+'. Ouvre la NASA Exoplanet Archive pour effectuer la vérification manuellement.</p><a href="https://exoplanetarchive.ipac.caltech.edu/" target="_blank" rel="noopener noreferrer">NASA Exoplanet Archive ↗</a>';
  }
}
async function searchTessTarget(){
  const tic=ticInput.value.trim().replace(/^TIC\s*/i,'');
  if(!/^\d{1,12}$/.test(tic)){archiveStatus.textContent='Entre un identifiant TIC composé uniquement de chiffres.';archiveResults.hidden=true;return;}
  ticButton.disabled=true;ticButton.textContent='Recherche…';archiveResults.hidden=true;
  archiveStatus.textContent='Interrogation de l’archive MAST…';
  const request={service:'Mast.Caom.Filtered',format:'json',params:{columns:'*',filters:[{paramName:'target_name',values:['TIC '+tic],separator:','},{paramName:'obs_collection',values:['TESS'],separator:','},{paramName:'dataproduct_type',values:['timeseries'],separator:','}]}};
  try{
    const response=await fetch('https://mast.stsci.edu/api/v0/invoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'request='+encodeURIComponent(JSON.stringify(request))+'&format=json',signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw new Error('MAST a répondu avec le statut '+response.status);
    const payload=await response.json();
    if(payload.status==='ERROR')throw new Error(payload.msg||'Erreur renvoyée par MAST');
    const rows=Array.isArray(payload)?payload:(payload.data||[]);
    crossMatchKnownPlanets(tic);
    archiveResults.hidden=false;
    if(!rows.length){archiveStatus.textContent='Aucune observation TESS de type série temporelle trouvée pour TIC '+tic+'.';archiveResults.innerHTML='';return;}
    archiveStatus.textContent=rows.length+' observation(s) TESS trouvée(s) pour TIC '+tic+'.';
    archiveResults.innerHTML=rows.slice(0,30).map(row=>{
      const title=row.obs_id||row.obsid||row.obs_title||'Observation TESS';
      const sector=row.sequence_number??'';
      const start=formatDate(row.t_min),end=formatDate(row.t_max);
      const portal='https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html?searchQuery='+encodeURIComponent('TIC '+tic);
      return '<article class="archive-result"><div><strong>'+escapeHTML(title)+'</strong><small>'+escapeHTML(start)+' → '+escapeHTML(end)+(sector!==''?' · Secteur '+escapeHTML(sector):'')+'</small><small>Produit : '+escapeHTML(row.dataproduct_type||'timeseries')+' · Collection : TESS</small></div><button class="button button-primary load-tess" data-obsid="'+escapeHTML(row.obsid||'')+'" data-tic="'+escapeHTML(tic)+'" data-title="'+escapeHTML(title)+'" data-sector="'+escapeHTML(sector)+'" data-start="'+escapeHTML(row.t_min||'')+'" data-end="'+escapeHTML(row.t_max||'')+'">Charger la courbe</button><a href="'+portal+'" target="_blank" rel="noopener noreferrer">MAST ↗</a></article>';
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
  const response=await fetch('https://mast.stsci.edu/api/v0/invoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'request='+encodeURIComponent(JSON.stringify(request))+'&format=json',signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw new Error('Erreur MAST HTTP '+response.status);
  const data=await response.json();
  if(data.status==='ERROR')throw new Error(data.msg||'Erreur MAST');
  return Array.isArray(data)?data:(data.data||[]);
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
    const response=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!response.ok)throw new Error('Téléchargement FITS impossible (HTTP '+response.status+').');
    const parsed=window.parseTessFits(await response.arrayBuffer());
    parsedRows=parsed.points.map(p=>[p.t,p.y]);currentFileLabel=product.productFilename;currentSourceMeta={kind:'TESS / MAST',tic,obsid,title:button.dataset.title||'',sector:button.dataset.sector||'',start:button.dataset.start||'',end:button.dataset.end||'',filename:product.productFilename,fluxName:parsed.fluxName,total:parsed.total,rejectedQuality:parsed.rejectedQuality,retainedFlagged:parsed.retainedFlagged,qualityMask:parsed.qualityMask,rejectedNaN:parsed.rejectedNaN};
    lastReport=null;analyzeButton.disabled=false;
    document.getElementById('file-name').textContent=product.productFilename+' · '+parsed.points.length.toLocaleString('fr-FR')+' points';
    document.getElementById('time-col').value='0';document.getElementById('flux-col').value='1';
    archiveStatus.textContent='Courbe chargée : '+parsed.points.length.toLocaleString('fr-FR')+' mesures conservées sur '+parsed.total.toLocaleString('fr-FR')+'. Flux : '+parsed.fluxName+'. Cadences écartées par QUALITY : '+parsed.rejectedQuality+'. Cadences conservées malgré un autre indicateur QUALITY : '+parsed.retainedFlagged+'. Valeurs invalides : '+parsed.rejectedNaN+'.';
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


// PHENOMENA : dossier descriptif, sans classification automatique de l'origine.
let phenomenaReportText='';
const phenomenaAssess=document.getElementById('phenomena-assess');
if(phenomenaAssess)phenomenaAssess.addEventListener('click',()=>{
  const get=id=>document.getElementById(id).value.trim();
  const title=get('phenomena-title'),facts=get('phenomena-facts');
  if(!title||!facts){alert('Ajoute au minimum un titre et une description factuelle.');return;}
  const fields=[
    ['Titre',title],['Date / période',get('phenomena-date')||'Non renseignée'],
    ['Lieu général',get('phenomena-place')||'Non renseigné'],['Catégorie',get('phenomena-category')],
    ['Description rapportée',facts],['Éléments disponibles',get('phenomena-evidence')],
    ['Explications à examiner',get('phenomena-alternatives')||'À établir']
  ];
  phenomenaReportText='DEEP SPACE — PHENOMENA\\nFICHE D’EXAMEN PRÉLIMINAIRE\\n\\n'+fields.map(([k,v])=>k+' :\\n'+v).join('\\n\\n')+
    '\\n\\nSTATUT : NON ÉVALUÉ — Aucune conclusion sur l’origine ne peut être tirée de cette fiche seule.\\n\\nProchaines vérifications : conserver les fichiers originaux et leurs métadonnées ; établir la chronologie ; vérifier les conditions d’observation ; rechercher des sources indépendantes ; tester les explications conventionnelles.';
  const report=document.getElementById('phenomena-report');
  report.innerHTML='<strong>Fiche créée — examen préliminaire</strong><p>Les faits rapportés sont séparés des hypothèses. Le dossier ne reçoit aucune étiquette « inexpliqué » ou « extraterrestre » automatiquement.</p><ul>'+fields.map(([k,v])=>'<li><b>'+escapeHTML(k)+' :</b> '+escapeHTML(v).replace(/\\n/g,' ')+'</li>').join('')+'</ul><p><b>Statut :</b> Non évalué. Les preuves et les hypothèses doivent être examinées séparément.</p>';
  document.getElementById('phenomena-export').disabled=false;
});
const phenomenaExport=document.getElementById('phenomena-export');
if(phenomenaExport)phenomenaExport.addEventListener('click',()=>{
  if(!phenomenaReportText)return;
  const url=URL.createObjectURL(new Blob([phenomenaReportText],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='deep-space-phenomena-dossier.txt';link.click();URL.revokeObjectURL(url);
});

// EXOPLANETS : interrogation du catalogue public NASA TAP.
async function searchExoplanets(){
  const input=document.getElementById('exo-query'),status=document.getElementById('exo-status'),results=document.getElementById('exo-results'),button=document.getElementById('exo-search');
  const term=input.value.trim();
  if(term.length<2){status.textContent='Entre au moins deux caractères.';return;}
  button.disabled=true;button.textContent='Recherche…';status.textContent='Interrogation de la NASA Exoplanet Archive…';results.innerHTML='';
  const safe=term.replace(/'/g,"''");
  const query="select top 30 pl_name,hostname,discoverymethod,disc_year,pl_orbper,pl_rade,pl_bmasse,sy_dist from ps where pl_name like '%"+safe+"%' or hostname like '%"+safe+"%' order by disc_year desc";
  const url='https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query='+encodeURIComponent(query)+'&format=json';
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const data=await response.json(),rows=Array.isArray(data)?data:(data.data||[]);
    if(!rows.length){status.textContent='Aucun résultat dans la table PS pour « '+term+' ». Essaie un autre nom ou vérifie l’orthographe.';return;}
    status.textContent=rows.length+' résultat(s) affiché(s) — table Planetary Systems (PS).';
    results.innerHTML=rows.map(row=>{
      const details=[
        row.pl_orbper!=null?'Période orbitale : '+Number(row.pl_orbper).toPrecision(5)+' jours':null,
        row.pl_rade!=null?'Rayon : '+Number(row.pl_rade).toPrecision(4)+' R⊕':null,
        row.pl_bmasse!=null?'Masse : '+Number(row.pl_bmasse).toPrecision(4)+' M⊕':null,
        row.sy_dist!=null?'Distance : '+Number(row.sy_dist).toPrecision(4)+' pc':null,
        row.discoverymethod?'Méthode : '+row.discoverymethod:null,
        row.disc_year?'Découverte : '+row.disc_year:null
      ].filter(Boolean);
      return '<article class="exo-card"><div><strong>'+escapeHTML(row.pl_name||'Planète sans nom')+'</strong><small>Étoile hôte : '+escapeHTML(row.hostname||'Non renseignée')+'</small></div><p>'+escapeHTML(details.join(' · ')||'Paramètres non disponibles')+'</p></article>';
    }).join('');
  }catch(error){status.textContent='Catalogue momentanément inaccessible : '+error.message+'. Réessaie plus tard ou consulte directement la NASA Exoplanet Archive.';results.innerHTML='<a href="https://exoplanetarchive.ipac.caltech.edu/" target="_blank" rel="noopener noreferrer">Ouvrir la NASA Exoplanet Archive ↗</a>';}
  finally{button.disabled=false;button.textContent='Rechercher';}
}
const exoButton=document.getElementById('exo-search');
if(exoButton)exoButton.addEventListener('click',searchExoplanets);
const exoInput=document.getElementById('exo-query');
if(exoInput)exoInput.addEventListener('keydown',event=>{if(event.key==='Enter')searchExoplanets();});
