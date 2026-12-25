const canvas=document.getElementById('universe-canvas');
const status=document.getElementById('universe-status');
const selector=document.getElementById('planet-selector');
const card={name:document.getElementById('celestial-name'),type:document.getElementById('celestial-type'),description:document.getElementById('celestial-description'),facts:document.getElementById('celestial-facts'),source:document.getElementById('celestial-source')};

const bodies=[
 {id:'sun',name:'Le Soleil',type:'Étoile · G2V',kind:'sun',color:0xffbd63,size:3.2,distance:0,speed:0,description:'Notre étoile. Son énergie lumineuse et sa gravité structurent le système solaire.',facts:[['Type','Naine jaune'],['Âge','≈ 4,6 milliards d’années'],['Diamètre','≈ 1,39 million km'],['Température','≈ 5 500 °C (surface)']],url:'https://science.nasa.gov/sun/'},
 {id:'mercury',name:'Mercure',type:'Planète tellurique',kind:'rock',color:0x9c9b9b,size:.42,distance:7,speed:1.6,description:'Un monde rocheux sans atmosphère dense, marqué par d’innombrables cratères.',facts:[['Distance moyenne','57,9 millions km'],['Année','88 jours terrestres'],['Lunes','0'],['Surface','Très cratérisée']],url:'https://science.nasa.gov/mercury/'},
 {id:'venus',name:'Vénus',type:'Planète tellurique',kind:'venus',color:0xe6b77c,size:.72,distance:10,speed:1.17,description:'Un monde volcanique enveloppé d’une atmosphère très dense dominée par le CO₂.',facts:[['Distance moyenne','108,2 millions km'],['Année','225 jours terrestres'],['Lunes','0'],['Température moyenne','≈ 465 °C']],url:'https://science.nasa.gov/venus/'},
 {id:'earth',name:'La Terre',type:'Planète tellurique',kind:'earth',color:0x3f8fe8,size:.78,distance:14,speed:1,description:'Un monde océanique dont la surface abrite une grande diversité de formes de vie connues.',facts:[['Distance moyenne','149,6 millions km'],['Année','365,25 jours'],['Lunes','1'],['Âge','≈ 4,54 milliards d’années']],url:'https://science.nasa.gov/earth/'},
 {id:'mars',name:'Mars',type:'Planète tellurique',kind:'mars',color:0xc96d4c,size:.58,distance:18,speed:.8,description:'La planète rouge conserve des traces géologiques d’anciens environnements où l’eau a circulé.',facts:[['Distance moyenne','227,9 millions km'],['Année','687 jours terrestres'],['Lunes','2'],['Type','Rocheuse']],url:'https://science.nasa.gov/mars/'},
 {id:'jupiter',name:'Jupiter',type:'Géante gazeuse',kind:'jupiter',color:0xd9ad82,size:2.05,distance:26,speed:.43,description:'La plus grande planète du système solaire. Ses bandes nuageuses et la Grande Tache rouge sont visibles dans son atmosphère.',facts:[['Distance moyenne','778,6 millions km'],['Année','11,86 ans'],['Lunes','Nombreuses'],['Type','Géante gazeuse']],url:'https://science.nasa.gov/jupiter/'},
 {id:'saturn',name:'Saturne',type:'Géante gazeuse',kind:'saturn',color:0xe4cf9e,size:1.72,distance:35,speed:.32,description:'Une géante gazeuse entourée d’un vaste système d’anneaux composés principalement de glace et de roches.',facts:[['Distance moyenne','1,43 milliard km'],['Année','29,4 ans'],['Lunes','Nombreuses'],['Type','Géante gazeuse']],url:'https://science.nasa.gov/saturn/'},
 {id:'uranus',name:'Uranus',type:'Géante glacée',kind:'uranus',color:0x8bd8dc,size:1.25,distance:44,speed:.23,description:'Une géante glacée à l’axe de rotation très incliné, avec une atmosphère froide et brumeuse.',facts:[['Distance moyenne','2,87 milliards km'],['Année','84 ans'],['Lunes','Nombreuses'],['Type','Géante glacée']],url:'https://science.nasa.gov/uranus/'},
 {id:'neptune',name:'Neptune',type:'Géante glacée',kind:'neptune',color:0x416de0,size:1.2,distance:52,speed:.18,description:'Une géante glacée lointaine, connue pour ses vents extrêmement rapides et sa couleur bleue.',facts:[['Distance moyenne','4,50 milliards km'],['Année','164,8 ans'],['Lunes','Nombreuses'],['Type','Géante glacée']],url:'https://science.nasa.gov/neptune/'}
];
const moons=[
 {id:'moon',name:'La Lune',parent:'earth',distance:1.45,size:.19,color:0xb8b8b8,type:'Satellite naturel · Terre',description:'Le seul satellite naturel permanent de la Terre. Sa surface est couverte de cratères et de mers basaltiques.',facts:[['Parent','Terre'],['Distance moyenne','384 400 km'],['Révolution','27,3 jours'],['Diamètre','3 475 km']],url:'https://science.nasa.gov/moon/'},
 {id:'phobos',name:'Phobos',parent:'mars',distance:.9,size:.10,color:0x8b8178,type:'Satellite naturel · Mars',description:'La plus grande et la plus proche des deux lunes de Mars. Sa forme est irrégulière.',facts:[['Parent','Mars'],['Révolution','7 h 39 min'],['Forme','Irrégulière'],['Nature','Corps rocheux']],url:'https://science.nasa.gov/mars/moons/phobos/'},
 {id:'deimos',name:'Déimos',parent:'mars',distance:1.25,size:.075,color:0x9c9285,type:'Satellite naturel · Mars',description:'La petite lune extérieure de Mars, au relief fortement cratérisé.',facts:[['Parent','Mars'],['Révolution','30,3 heures'],['Forme','Irrégulière'],['Nature','Corps rocheux']],url:'https://science.nasa.gov/mars/moons/deimos/'},
 {id:'io',name:'Io',parent:'jupiter',distance:3.1,size:.16,color:0xd9a64e,type:'Satellite naturel · Jupiter',description:'Un monde volcanique extrêmement actif, dont la surface est renouvelée par un volcanisme intense.',facts:[['Parent','Jupiter'],['Révolution','1,77 jour'],['Particularité','Volcanisme intense'],['Découverte','1610']],url:'https://science.nasa.gov/jupiter/moons/io/'},
 {id:'europa',name:'Europe',parent:'jupiter',distance:3.75,size:.14,color:0xc9b99c,type:'Satellite naturel · Jupiter',description:'Une lune glacée qui abriterait un océan d’eau liquide sous sa croûte.',facts:[['Parent','Jupiter'],['Révolution','3,55 jours'],['Particularité','Océan souterrain probable'],['Découverte','1610']],url:'https://science.nasa.gov/jupiter/moons/europa/'},
 {id:'ganymede',name:'Ganymède',parent:'jupiter',distance:4.45,size:.22,color:0x9b8c7c,type:'Satellite naturel · Jupiter',description:'La plus grande lune du système solaire, plus grande que la planète Mercure.',facts:[['Parent','Jupiter'],['Révolution','7,15 jours'],['Diamètre','5 268 km'],['Particularité','Champ magnétique propre']],url:'https://science.nasa.gov/jupiter/moons/ganymede/'},
 {id:'callisto',name:'Callisto',parent:'jupiter',distance:5.2,size:.19,color:0x77716b,type:'Satellite naturel · Jupiter',description:'Un monde ancien, glacé et densément cratérisé, situé à l’extérieur des lunes galiléennes.',facts:[['Parent','Jupiter'],['Révolution','16,7 jours'],['Diamètre','4 821 km'],['Surface','Très cratérisée']],url:'https://science.nasa.gov/jupiter/moons/callisto/'},
 {id:'titan',name:'Titan',parent:'saturn',distance:3.8,size:.20,color:0xc78d4b,type:'Satellite naturel · Saturne',description:'Une lune dotée d’une atmosphère dense et de lacs et mers d’hydrocarbures à sa surface.',facts:[['Parent','Saturne'],['Révolution','15,9 jours'],['Atmosphère','Azote majoritaire'],['Particularité','Lacs de méthane et d’éthane']],url:'https://science.nasa.gov/saturn/moons/titan/'},
 {id:'enceladus',name:'Encelade',parent:'saturn',distance:2.65,size:.105,color:0xe0e7e9,type:'Satellite naturel · Saturne',description:'Une petite lune glacée qui éjecte des panaches contenant de l’eau depuis sa région polaire sud.',facts:[['Parent','Saturne'],['Révolution','1,37 jour'],['Particularité','Panaches de glace et vapeur'],['Intérêt','Océan interne probable']],url:'https://science.nasa.gov/saturn/moons/enceladus/'},
 {id:'triton',name:'Triton',parent:'neptune',distance:2.4,size:.17,color:0xb5b7c8,type:'Satellite naturel · Neptune',description:'La grande lune de Neptune suit une orbite rétrograde, indice d’une capture gravitationnelle passée.',facts:[['Parent','Neptune'],['Révolution','5,9 jours'],['Orbite','Rétrograde'],['Température','≈ −235 °C']],url:'https://science.nasa.gov/neptune/moons/triton/'}
];
const allBodies=[...bodies,...moons];
function showBody(body){
 card.name.textContent=body.name;card.type.textContent=body.type;card.description.textContent=body.description;
 card.facts.innerHTML=body.facts.map(([k,v])=>'<div class="celestial-fact"><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
 card.source.href=body.url;
 [...selector.querySelectorAll('button')].forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.body===body.id)));
}
function makeSelector(){
 const groups=[['ÉTOILE & PLANÈTES',bodies],['LUNES À EXPLORER',moons]];
 groups.forEach(([heading,items])=>{
  const label=document.createElement('span');label.className='planet-group-label';label.textContent=heading;selector.append(label);
  items.forEach(body=>{
   const button=document.createElement('button');button.type='button';button.dataset.body=body.id;button.setAttribute('aria-pressed',String(body.id==='sun'));
   const dot=document.createElement('span');dot.className='planet-dot';dot.style.background='#'+body.color.toString(16).padStart(6,'0');dot.style.color=dot.style.background;
   const name=document.createElement('span');name.textContent=body.name;button.append(dot,name);button.addEventListener('click',()=>selectBody(body));selector.append(button);
  });
 });
}
makeSelector();showBody(bodies[0]);
let THREE,controls,renderer,scene,camera,raycaster,pointer,objects=[],selected=bodies[0],paused=false,frame=0,resizeObserver,flightMode=false,flightSpeed=1;\nconst flightInput=new Set();\nconst flightKeys={w:'forward',arrowup:'forward',s:'back',arrowdown:'back',a:'left',arrowleft:'left',d:'right',arrowright:'right',r:'up',f:'down'};
function selectBody(body){
 selected=body;showBody(body);
 const item=objects.find(o=>o.userData.body.id===body.id);
 if(item&&controls){const p=new THREE.Vector3();item.getWorldPosition(p);const offset=Math.max(body.size*4,body.parent?1.8:body.distance*.24+body.size*3);camera.position.copy(p).add(new THREE.Vector3(offset*.7,offset*.45,offset));controls.target.copy(p);controls.update();}
}
function fallback(message){
 status.textContent=message;
 const note=document.createElement('div');note.className='space-fallback';note.innerHTML='<div><strong>Exploration 3D indisponible sur cet appareil</strong>Vérifie la connexion internet ou réessaie avec un navigateur compatible WebGL. Les fiches des astres restent accessibles ci-dessous.</div>';
 canvas.parentElement.append(note);
}
function seededNoise(x,y,seed){const n=Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453;return n-Math.floor(n);}
function makeSurfaceTexture(kind,base){
 const w=1024,h=512,c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),img=ctx.createImageData(w,h),data=img.data;
 const bands={jupiter:[0.78,0.64,0.9,0.58,0.76,0.94,0.68],saturn:[0.88,0.72,0.95,0.77,0.84],uranus:[0.9,0.98,0.86],neptune:[0.6,0.78,0.95,0.7]};
 const baseColor=new THREE.Color(base);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,n=seededNoise(Math.floor(x/5),Math.floor(y/5),kind.length),fine=seededNoise(x,y,kind.length+4);
  let r=baseColor.r,g=baseColor.g,b=baseColor.b;
  if(kind==='jupiter'||kind==='saturn'||kind==='uranus'||kind==='neptune'){
   const arr=bands[kind],wave=(Math.sin(v*Math.PI*arr.length*2+Math.sin(u*19)*.18)+1)/2,index=Math.min(arr.length-1,Math.floor(v*arr.length));
   const shade=.68+arr[index]*.38+wave*.12+(n-.5)*.11;r*=shade;g*=shade;b*=shade;
   if(kind==='jupiter'&&u>.69&&u<.79&&v>.56&&v<.70){const dx=(u-.74)/.055,dy=(v-.63)/.07;if(dx*dx+dy*dy<1){r*=1.32;g*=.72;b*=.5;}}
  }else if(kind==='earth'){
   const continent=Math.sin(u*19+Math.sin(v*27)*1.6)+Math.cos(v*37+u*11)+Math.sin((u+v)*53)*.45+(n-.5)*.9;
   if(continent>.48){r=.18+n*.13;g=.28+n*.23;b=.12+n*.1;}else{r=.025+n*.04;g=.16+n*.14;b=.35+n*.3;}
   if(v<.12||v>.88){r*=.8;g*=.9;b*=1.2;}
  }else if(kind==='mars'||kind==='rock'){
   const shade=.62+n*.48+fine*.1;r*=shade;g*=shade;b*=shade;
   if(n>.86){r*=.62;g*=.62;b*=.62;}
  }else if(kind==='venus'){
   const cloud=.82+Math.sin(v*37+Math.sin(u*22)*.9)*.09+n*.13;r*=cloud;g*=cloud;b*=cloud;
  }
  const i=(y*w+x)*4;data[i]=Math.max(0,Math.min(255,r*255));data[i+1]=Math.max(0,Math.min(255,g*255));data[i+2]=Math.max(0,Math.min(255,b*255));data[i+3]=255;
 }
 ctx.putImageData(img,0,0);
 if(kind==='rock'||kind==='mars'||kind==='moon'||kind==='callisto'){for(let i=0;i<180;i++){const x=Math.random()*w,y=Math.random()*h,r=2+Math.random()*18;ctx.strokeStyle='rgba(20,18,17,.22)';ctx.lineWidth=1+Math.random()*3;ctx.beginPath();ctx.ellipse(x,y,r,r*.65,0,0,Math.PI*2);ctx.stroke();}}
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
function makeStars(){
 const count=7500,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
 for(let i=0;i<count;i++){const radius=100+Math.random()*180,theta=Math.random()*Math.PI*2,phi=Math.acos(2*Math.random()-1),j=i*3;positions[j]=radius*Math.sin(phi)*Math.cos(theta);positions[j+1]=radius*Math.cos(phi);positions[j+2]=radius*Math.sin(phi)*Math.sin(theta);const tint=.72+Math.random()*.28;colors[j]=tint*.78;colors[j+1]=tint*.88;colors[j+2]=tint;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
 const stars=new THREE.Points(geo,new THREE.PointsMaterial({size:.34,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.9}));scene.add(stars);
}
function addAtmosphere(mesh,color,scale=1.09,opacity=.16){
 const glow=new THREE.Mesh(new THREE.SphereGeometry(mesh.geometry.parameters.radius*scale,48,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false}));mesh.add(glow);
}
function addMoon(parent,moon){
 const orbit=new THREE.Mesh(new THREE.RingGeometry(moon.distance-.008,moon.distance+.008,96),new THREE.MeshBasicMaterial({color:0x9bb4d3,transparent:true,opacity:.2,side:THREE.DoubleSide}));orbit.rotation.x=Math.PI/2;parent.add(orbit);
 const pivot=new THREE.Group();parent.add(pivot);
 const geometry=new THREE.SphereGeometry(moon.size,32,24),mat=new THREE.MeshStandardMaterial({map:makeSurfaceTexture('rock',moon.color),roughness:1});
 const mesh=new THREE.Mesh(geometry,mat);mesh.position.x=moon.distance;pivot.add(mesh);mesh.userData.body=moon;objects.push(mesh);moon.pivot=pivot;moon.mesh=mesh;moon.parentPivot=parent;
}
async function start(){
 try{
  THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const {OrbitControls}=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js');
  scene=new THREE.Scene();scene.background=new THREE.Color(0x02040a);scene.fog=new THREE.FogExp2(0x02040a,.00065);
  camera=new THREE.PerspectiveCamera(48,1,.1,420);camera.position.set(0,34,76);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.045;controls.minDistance=1.5;controls.maxDistance=230;controls.maxPolarAngle=Math.PI;controls.rotateSpeed=.55;controls.zoomSpeed=.8;
  scene.add(new THREE.AmbientLight(0x7894bb,.34));
  const sunLight=new THREE.PointLight(0xffe0b0,260,260,1.15);scene.add(sunLight);
  makeStars();
  const sunMat=new THREE.MeshBasicMaterial({color:0xffc36c});const sun=new THREE.Mesh(new THREE.SphereGeometry(3.2,96,64),sunMat);scene.add(sun);sun.userData.body=bodies[0];objects.push(sun);
  const sunGlow=new THREE.Mesh(new THREE.SphereGeometry(4.5,48,32),new THREE.MeshBasicMaterial({color:0xffa43a,transparent:true,opacity:.16,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false}));sun.add(sunGlow);
  const corona=new THREE.Mesh(new THREE.SphereGeometry(6.4,48,32),new THREE.MeshBasicMaterial({color:0xf28c38,transparent:true,opacity:.035,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false}));sun.add(corona);
  const planetGroups={},planetMeshes={};
  bodies.slice(1).forEach(body=>{
   const orbit=new THREE.Mesh(new THREE.RingGeometry(body.distance-.012,body.distance+.012,192),new THREE.MeshBasicMaterial({color:0x7895bd,transparent:true,opacity:.19,side:THREE.DoubleSide}));orbit.rotation.x=Math.PI/2;scene.add(orbit);
   const pivot=new THREE.Group();scene.add(pivot);planetGroups[body.id]=pivot;
   const texture=makeSurfaceTexture(body.kind,body.color);
   const mat=new THREE.MeshStandardMaterial({map:texture,roughness:body.kind==='earth'?.72:.92,metalness:0});
   const planet=new THREE.Mesh(new THREE.SphereGeometry(body.size,64,48),mat);planet.position.x=body.distance;pivot.add(planet);planet.userData.body=body;objects.push(planet);body.pivot=pivot;body.mesh=planet;planetMeshes[body.id]=planet;
   if(body.id==='earth'){addAtmosphere(planet,0x3a9dff,1.12,.22);const clouds=new THREE.Mesh(new THREE.SphereGeometry(body.size*1.012,48,32),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.10,roughness:1}));planet.add(clouds);body.clouds=clouds;}
   if(body.id==='venus')addAtmosphere(planet,0xe9a75c,1.1,.18);
   if(body.id==='neptune'||body.id==='uranus')addAtmosphere(planet,0x4c9dff,1.08,.16);
   if(body.id==='saturn'){
    const ringMat=new THREE.MeshStandardMaterial({color:0xc9b68f,roughness:1,side:THREE.DoubleSide,transparent:true,opacity:.82});
    const ring=new THREE.Mesh(new THREE.RingGeometry(2.05,3.35,160),ringMat);ring.rotation.x=Math.PI/2.35;planet.add(ring);
    const inner=new THREE.Mesh(new THREE.RingGeometry(1.86,2.1,128),new THREE.MeshBasicMaterial({color:0x88765e,side:THREE.DoubleSide,transparent:true,opacity:.55}));inner.rotation.copy(ring.rotation);planet.add(inner);
   }
   if(body.id==='uranus'){planet.rotation.z=Math.PI*.48;}
  });
  moons.forEach(moon=>addMoon(planetMeshes[moon.parent],moon));
  raycaster=new THREE.Raycaster();pointer=new THREE.Vector2();
  let pointerDown=null;canvas.addEventListener('pointerdown',event=>{pointerDown={x:event.clientX,y:event.clientY};});canvas.addEventListener('pointerup',event=>{if(!pointerDown||Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)>7){pointerDown=null;return;}pointerDown=null;const rect=canvas.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(objects,false)[0];if(hit)selectBody(hit.object.userData.body);});
  const resize=()=>{const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();renderer.setSize(rect.width,rect.height,false);};resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);window.addEventListener('resize',resize);resize();
  document.getElementById('universe-home').addEventListener('click',()=>{camera.position.set(0,34,76);controls.target.set(0,0,0);controls.update();});
  document.getElementById('universe-zoom-in').addEventListener('click',()=>{camera.position.multiplyScalar(.82);controls.update();});
  document.getElementById('universe-zoom-out').addEventListener('click',()=>{camera.position.multiplyScalar(1.22);controls.update();});
  document.getElementById('universe-pause').addEventListener('click',event=>{paused=!paused;event.currentTarget.textContent=paused?'REPRENDRE':'PAUSE';});
  const flightButton=document.getElementById('universe-flight'),flightPanel=document.getElementById('flight-panel'),speedInput=document.getElementById('flight-speed'),speedValue=document.getElementById('flight-speed-value');
  flightButton.addEventListener('click',()=>{flightMode=!flightMode;flightButton.setAttribute('aria-pressed',String(flightMode));flightButton.textContent=flightMode?'PILOTAGE ACTIF':'PILOTAGE';flightPanel.hidden=!flightMode;status.textContent=flightMode?'Mode pilotage · maintiens les commandes pour te déplacer':'Exploration libre · glisse pour tourner';});
  speedInput.addEventListener('input',()=>{flightSpeed=Number(speedInput.value);speedValue.textContent=flightSpeed+'×';});
  document.querySelectorAll('[data-flight]').forEach(button=>{const key=button.dataset.flight;button.addEventListener('pointerdown',event=>{event.preventDefault();flightInput.add(key);button.classList.add('is-held');});const release=()=>{flightInput.delete(key);button.classList.remove('is-held');};button.addEventListener('pointerup',release);button.addEventListener('pointerleave',release);button.addEventListener('pointercancel',release);});
  window.addEventListener('keydown',event=>{const key=event.key.toLowerCase(),action=flightKeys[key];if(flightMode&&action){event.preventDefault();flightInput.add(action);}});window.addEventListener('keyup',event=>{const action=flightKeys[event.key.toLowerCase()];if(action)flightInput.delete(action);});window.addEventListener('blur',()=>flightInput.clear());
  status.textContent='Exploration 3D · sélectionne une planète ou une lune · glisse pour voyager';
  const clock=new THREE.Clock();
  const animate=()=>{frame=requestAnimationFrame(animate);const delta=Math.min(clock.getDelta(),.05);if(flightMode&&flightInput.size){const step=delta*flightSpeed*5,move=new THREE.Vector3();if(flightInput.has('forward'))move.z-=step;if(flightInput.has('back'))move.z+=step;if(flightInput.has('left'))move.x-=step;if(flightInput.has('right'))move.x+=step;if(flightInput.has('up'))move.y+=step;if(flightInput.has('down'))move.y-=step;move.applyQuaternion(camera.quaternion);camera.position.add(move);controls.target.add(move);}if(!paused){sun.rotation.y+=delta*.035;bodies.slice(1).forEach(body=>{body.pivot.rotation.y+=delta*body.speed*.12;body.mesh.rotation.y+=delta*.12;if(body.clouds)body.clouds.rotation.y+=delta*.15;});moons.forEach(moon=>{moon.pivot.rotation.y+=delta*(moon.parent==='jupiter'?.5:.24);});}controls.update();renderer.render(scene,camera);};animate();
 }catch(error){console.warn('3D explorer unavailable',error);fallback('Mode 3D indisponible · fiches des astres accessibles');}
}
document.querySelector('[data-view="explore"]')?.addEventListener('click',()=>{if(!renderer&&!frame)start();});
if(document.getElementById('explore')?.classList.contains('active'))start();
