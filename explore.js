const canvas=document.getElementById('universe-canvas');
const status=document.getElementById('universe-status');
const selector=document.getElementById('planet-selector');
const card={name:document.getElementById('celestial-name'),type:document.getElementById('celestial-type'),description:document.getElementById('celestial-description'),facts:document.getElementById('celestial-facts'),source:document.getElementById('celestial-source')};

const bodies=[
 {id:'sun',name:'Le Soleil',type:'Étoile · G2V',color:0xffc66d,size:3.2,distance:0,speed:0,description:'Notre étoile. Son énergie lumineuse et sa gravité structurent le système solaire.',facts:[['Type','Naine jaune'],['Âge','≈ 4,6 milliards d’années'],['Diamètre','≈ 1,39 million km'],['Température','≈ 5 500 °C (surface)']],url:'https://science.nasa.gov/sun/'},
 {id:'mercury',name:'Mercure',type:'Planète tellurique',color:0x9c9b9b,size:.42,distance:7,speed:1.6,description:'La planète la plus proche du Soleil. Sa surface est fortement marquée par les cratères.',facts:[['Distance moyenne','57,9 millions km'],['Année','88 jours terrestres'],['Lunes','0'],['Type','Rocheuse']],url:'https://science.nasa.gov/mercury/'},
 {id:'venus',name:'Vénus',type:'Planète tellurique',color:0xe6b77c,size:.72,distance:10,speed:1.17,description:'Un monde rocheux recouvert d’une atmosphère très dense, avec un puissant effet de serre.',facts:[['Distance moyenne','108,2 millions km'],['Année','225 jours terrestres'],['Lunes','0'],['Température moyenne','≈ 465 °C']],url:'https://science.nasa.gov/venus/'},
 {id:'earth',name:'La Terre',type:'Planète tellurique',color:0x3f8fe8,size:.78,distance:14,speed:1,description:'Notre planète, connue pour la présence durable d’eau liquide en surface et la vie.',facts:[['Distance moyenne','149,6 millions km'],['Année','365,25 jours'],['Lunes','1'],['Âge','≈ 4,54 milliards d’années']],url:'https://science.nasa.gov/earth/'},
 {id:'mars',name:'Mars',type:'Planète tellurique',color:0xc96d4c,size:.58,distance:18,speed:.8,description:'La planète rouge. Elle conserve des traces géologiques d’anciens environnements où l’eau a circulé.',facts:[['Distance moyenne','227,9 millions km'],['Année','687 jours terrestres'],['Lunes','2'],['Type','Rocheuse']],url:'https://science.nasa.gov/mars/'},
 {id:'jupiter',name:'Jupiter',type:'Géante gazeuse',color:0xd9ad82,size:2.05,distance:26,speed:.43,description:'La plus grande planète du système solaire, célèbre notamment pour la Grande Tache rouge.',facts:[['Distance moyenne','778,6 millions km'],['Année','11,86 ans'],['Lunes','Nombreuses'],['Type','Géante gazeuse']],url:'https://science.nasa.gov/jupiter/'},
 {id:'saturn',name:'Saturne',type:'Géante gazeuse',color:0xe4cf9e,size:1.72,distance:35,speed:.32,description:'Une géante gazeuse entourée d’un vaste système d’anneaux composés principalement de glace et de roches.',facts:[['Distance moyenne','1,43 milliard km'],['Année','29,4 ans'],['Lunes','Nombreuses'],['Type','Géante gazeuse']],url:'https://science.nasa.gov/saturn/'},
 {id:'uranus',name:'Uranus',type:'Géante glacée',color:0x8bd8dc,size:1.25,distance:44,speed:.23,description:'Une géante glacée à l’axe de rotation très incliné, donnant l’impression qu’elle roule autour du Soleil.',facts:[['Distance moyenne','2,87 milliards km'],['Année','84 ans'],['Lunes','Nombreuses'],['Type','Géante glacée']],url:'https://science.nasa.gov/uranus/'},
 {id:'neptune',name:'Neptune',type:'Géante glacée',color:0x416de0,size:1.2,distance:52,speed:.18,description:'Une géante glacée lointaine, connue pour ses vents extrêmement rapides.',facts:[['Distance moyenne','4,50 milliards km'],['Année','164,8 ans'],['Lunes','Nombreuses'],['Type','Géante glacée']],url:'https://science.nasa.gov/neptune/'}
];

function showBody(body){
 card.name.textContent=body.name;card.type.textContent=body.type;card.description.textContent=body.description;
 card.facts.innerHTML=body.facts.map(([k,v])=>'<div class="celestial-fact"><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
 card.source.href=body.url;
 [...selector.querySelectorAll('button')].forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.body===body.id)));
}
function makeSelector(){
 bodies.forEach(body=>{
  const button=document.createElement('button');button.type='button';button.dataset.body=body.id;button.setAttribute('aria-pressed',String(body.id==='sun'));
  const dot=document.createElement('span');dot.className='planet-dot';dot.style.background='#'+body.color.toString(16).padStart(6,'0');dot.style.color=dot.style.background;
  const label=document.createElement('span');label.textContent=body.name;
  button.append(dot,label);button.addEventListener('click',()=>selectBody(body));selector.append(button);
 });
}
makeSelector();showBody(bodies[0]);

let THREE,controls,renderer,scene,camera,raycaster,pointer,objects=[],selected=bodies[0],paused=false,frame=0;
function selectBody(body){
 selected=body;showBody(body);
 const item=objects.find(o=>o.userData.body.id===body.id);
 if(item&&controls){const p=item.position.clone();controls.target.copy(p);camera.position.set(p.x+body.size*3+7,p.y+body.size*1.6+5,p.z+body.size*3+10);controls.update();}
}
function fallback(message){
 status.textContent=message;
 const note=document.createElement('div');note.className='space-fallback';note.innerHTML='<div><strong>Exploration 3D indisponible sur cet appareil</strong>Vérifie la connexion internet ou réessaie avec un navigateur compatible WebGL. Les fiches des astres restent accessibles ci-dessous.</div>';
 canvas.parentElement.append(note);
}
async function start(){
 try{
  THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const {OrbitControls}=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js');
  scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x050b18,.0025);
  camera=new THREE.PerspectiveCamera(48,1,.1,500);camera.position.set(0,34,76);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setClearColor(0x000000,0);
  controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.055;controls.minDistance=5;controls.maxDistance=125;controls.maxPolarAngle=Math.PI*.48;
  scene.add(new THREE.AmbientLight(0x9ab8e8,.9));
  const sunLight=new THREE.PointLight(0xffdfaa,170,220,1.35);scene.add(sunLight);
  const sun=new THREE.Mesh(new THREE.SphereGeometry(3.2,48,32),new THREE.MeshBasicMaterial({color:0xffc66d}));scene.add(sun);sun.userData.body=bodies[0];objects.push(sun);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(4.5,32,24),new THREE.MeshBasicMaterial({color:0xffa93b,transparent:true,opacity:.11,side:THREE.BackSide}));scene.add(glow);
  const starPositions=new Float32Array(9000);
  for(let i=0;i<starPositions.length;i+=3){const radius=75+Math.random()*115,theta=Math.random()*Math.PI*2,phi=Math.acos(2*Math.random()-1);starPositions[i]=radius*Math.sin(phi)*Math.cos(theta);starPositions[i+1]=radius*Math.cos(phi);starPositions[i+2]=radius*Math.sin(phi)*Math.sin(theta);}
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(starPositions,3));
  scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xc7ddff,size:.42,sizeAttenuation:true,transparent:true,opacity:.8})));
  bodies.slice(1).forEach(body=>{
   const orbit=new THREE.Mesh(new THREE.RingGeometry(body.distance-.018,body.distance+.018,160),new THREE.MeshBasicMaterial({color:0x6683aa,transparent:true,opacity:.23,side:THREE.DoubleSide}));orbit.rotation.x=Math.PI/2;scene.add(orbit);
   const pivot=new THREE.Group();scene.add(pivot);
   const planet=new THREE.Mesh(new THREE.SphereGeometry(body.size,36,28),new THREE.MeshStandardMaterial({color:body.color,roughness:.88,metalness:.02}));
   planet.position.x=body.distance;pivot.add(planet);planet.userData.body=body;planet.userData.pivot=pivot;objects.push(planet);
   if(body.id==='saturn'){const ring=new THREE.Mesh(new THREE.RingGeometry(2.1,3.15,64),new THREE.MeshBasicMaterial({color:0xcbb98f,side:THREE.DoubleSide,transparent:true,opacity:.72}));ring.rotation.x=Math.PI/2.35;planet.add(ring);}
   body.pivot=pivot;body.mesh=planet;
  });
  raycaster=new THREE.Raycaster();pointer=new THREE.Vector2();
  canvas.addEventListener('click',event=>{
   const rect=canvas.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
   raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(objects,false)[0];if(hit)selectBody(hit.object.userData.body);
  });
  const resize=()=>{const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();renderer.setSize(rect.width,rect.height,false);};
  new ResizeObserver(resize).observe(canvas);window.addEventListener('resize',resize);resize();
  document.getElementById('universe-home').addEventListener('click',()=>{camera.position.set(0,34,76);controls.target.set(0,0,0);controls.update();});
  document.getElementById('universe-zoom-in').addEventListener('click',()=>{camera.position.multiplyScalar(.82);controls.update();});
  document.getElementById('universe-zoom-out').addEventListener('click',()=>{camera.position.multiplyScalar(1.22);controls.update();});
  document.getElementById('universe-pause').addEventListener('click',event=>{paused=!paused;event.currentTarget.textContent=paused?'REPRENDRE':'PAUSE';});
  status.textContent='Glisse pour tourner · sélectionne une planète · zoome pour t’approcher';
  const animate=()=>{frame=requestAnimationFrame(animate);if(!paused){sun.rotation.y+=.0015;bodies.slice(1).forEach(body=>{body.pivot.rotation.y+=body.speed*.0018;body.mesh.rotation.y+=.006;});}controls.update();renderer.render(scene,camera);};
  animate();
 }catch(error){console.warn('3D explorer unavailable',error);fallback('Mode 3D indisponible · fiches des astres accessibles');}
}
document.querySelector('[data-view="explore"]')?.addEventListener('click',()=>{if(!renderer&&!frame)start();});
if(document.getElementById('explore')?.classList.contains('active'))start();
