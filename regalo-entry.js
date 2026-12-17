import * as THREE from 'three';
const layer=document.querySelector('#sorpresa');
const canvas=document.querySelector('#escena-regalo');
const abrir=document.querySelector('#abrir-regalo');
const reducir=matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try {renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});}catch(error){layer.classList.add('sin-3d');}
const easing=t=>t*t*(3-2*t);
let complete=false,opening=false,start=0,raf=0,drag=false,downX=0,startRot=0,moved=false,scene,camera,world,gift,bear,particles,lid,ribbonBow,meshList=[];
function finish(){
 if(complete)return;complete=true;cancelAnimationFrame(raf);document.body.classList.remove('en-sorpresa');
 layer.classList.add('salida');layer.setAttribute('aria-hidden','true');setTimeout(()=>{layer.hidden=true;renderer?.dispose();document.querySelector('#ramo').focus({preventScroll:true})},650);
}
function openGift(){
 if(opening)return;opening=true;abrir.disabled=true;layer.classList.add('abriendo');
 if(!renderer||reducir){finish();return}start=performance.now();
}
abrir.addEventListener('click',openGift);
if(renderer){
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(34,1,.1,70);camera.position.set(0,2.75,10.3);camera.lookAt(0,1.4,0);
 scene.add(new THREE.HemisphereLight(0xd4dfff,0x2d273e,1.8));
 const key=new THREE.DirectionalLight(0xffe5c7,2.6);key.position.set(-4,7,6);scene.add(key);
 const fill=new THREE.DirectionalLight(0x9bc8ed,1.7);fill.position.set(5,3,-3);scene.add(fill);
 world=new THREE.Group();world.rotation.y=-.16;scene.add(world);
 function mat(color,roughness=.65,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
 const ivory=mat(0x27293e,.38,.32),gold=mat(0xd1af78,.25,.73),fur=mat(0xd1aa83,.96),cream=mat(0xf4ddc1,.95),dark=mat(0x332b30,.36),wine=mat(0x703145,.55),nose=mat(0x6d514a,.65);
 const midnight=mat(0x101623,.34,.64),trim=mat(0x707f91,.36,.75);
 const fuzz=document.createElement('canvas');fuzz.width=fuzz.height=256;const ctx=fuzz.getContext('2d');ctx.fillStyle='#c8a681';ctx.fillRect(0,0,256,256);
 let rng=68;function rand(){rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
 for(let i=0;i<11000;i++){let x=rand()*256,y=rand()*256,a=.035+rand()*.11;ctx.strokeStyle=rand()>.48?'rgba(255,239,214,'+a+')':'rgba(92,53,32,'+a+')';ctx.lineWidth=.5+rand()*.55;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rand()-.5)*2,y+1+rand()*2.8);ctx.stroke()}
 const tex=new THREE.CanvasTexture(fuzz);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2,1.3);fur.map=tex;fur.color.set(0xf4ddc4);
 const sphere=new THREE.SphereGeometry(1,32,24), boxGeo=new THREE.BoxGeometry(1,1,1);
 function add(parent,geom,material,pos,scale){const m=new THREE.Mesh(geom,material);m.position.set(...pos);m.scale.set(...scale);parent.add(m);meshList.push(m);return m}
 function ball(parent,pos,scale,material=fur){return add(parent,sphere,material,pos,scale)}
 function cube(parent,pos,scale,material){return add(parent,boxGeo,material,pos,scale)}
 // A low circular plinth reflects the warm metallic details.
 const platform=new THREE.Group();world.add(platform);
 add(platform,new THREE.CylinderGeometry(2.93,2.93,.12,96),midnight,[.05,-.12,0],[1,1,1]);
 const haloMat=new THREE.MeshBasicMaterial({color:0xb7d6e8,transparent:true,opacity:.66,depthWrite:false});
 const goldLight=new THREE.MeshBasicMaterial({color:0xe9c08b,transparent:true,opacity:.8,depthWrite:false});
 function ring(radius,tube,y,material){const m=add(platform,new THREE.TorusGeometry(radius,tube,8,120),material,[.05,y,0],[1,1,1]);m.rotation.x=Math.PI/2;return m}
 ring(2.86,.012,-.04,haloMat);ring(2.68,.008,-.047,goldLight);ring(2.14,.004,-.045,trim);
 for(let k=0;k<48;k++){let a=k*Math.PI*2/48,r=2.76;let tick=cube(platform,[.05+r*Math.cos(a),-.035,r*Math.sin(a)],[.012,.009,k%4===0?.085:.038],k%4===0?goldLight:haloMat);tick.rotation.y=-a}
 // Soft pools anchor the objects on the stage.
 function shadow(x,z,rx,rz){let m=new THREE.Mesh(new THREE.CircleGeometry(1,64),new THREE.MeshBasicMaterial({color:0x140d12,transparent:true,opacity:.25,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.015,z);m.scale.set(rx,rz,1);world.add(m);meshList.push(m)}
 shadow(-.68,0,1.40,.64);shadow(1.36,.08,.72,.48);
 gift=new THREE.Group();gift.position.set(-.68,.06,0);world.add(gift);
 cube(gift,[0,.69,0],[1.75,1.38,1.47],ivory);
 // Fine metallic inlays make the box read as a crafted object.
 for(const z of [-.741,.741]){
  for(const x of [-.77,.77])cube(gift,[x,.69,z],[.009,1.19,.008],gold);
  for(const y of [.09,1.29])cube(gift,[0,y,z],[1.55,.009,.008],gold);
 }
 for(const x of [-.877,.877]){
  for(const z of [-.64,.64])cube(gift,[x,.69,z],[.008,1.19,.009],gold);
  for(const y of [.09,1.29])cube(gift,[x,y,0],[.008,.009,1.28],gold);
 }
 // Continuous bands wrap around the front, back and top of the box.
 for(const z of [-.744,.744])cube(gift,[0,.69,z],[.155,1.39,.015],gold);
 for(const x of [-.884,.884])cube(gift,[x,.69,0],[.014,1.39,.155],gold);
 lid=new THREE.Group();lid.position.set(0,1.38,0);gift.add(lid);
 cube(lid,[0,.105,0],[1.88,.21,1.6],ivory);
 cube(lid,[0,.217,0],[.155,.014,1.6],gold);cube(lid,[0,.217,0],[1.88,.016,.155],gold);
 for(const z of [-.806,.806])cube(lid,[0,.105,z],[.155,.21,.012],gold);
 for(const x of [-.946,.946])cube(lid,[x,.105,0],[.012,.21,.155],gold);
 // A fine-lined gem mark sits on the front of the ribbon.
 const gem=add(gift,new THREE.OctahedronGeometry(.078),gold,[0,.82,.77],[1,1.14,.28]);
 // Soft double-loop ribbon with a satin sheen.
 ribbonBow=new THREE.Group();ribbonBow.position.set(0,.25,0);lid.add(ribbonBow);
 for(const sign of [-1,1]){
  let points=[];for(let i=0;i<=32;i++){let t=i/32*Math.PI*2;points.push(new THREE.Vector3(sign*(.22+.21*Math.cos(t)),.16+.15*Math.sin(t),.015+.055*Math.cos(t)))}
  const curve=new THREE.CatmullRomCurve3(points,true);let loop=add(ribbonBow,new THREE.TubeGeometry(curve,64,.058,8,true),gold,[0,0,0],[1,1,1]);loop.rotation.z=sign*.13;
  let tail=cube(ribbonBow,[sign*.19,.025,.13],[.30,.026,.13],gold);tail.rotation.y=sign*.42;
 }
 ball(ribbonBow,[0,.13,0],[.12,.09,.105],gold);
 // A seated teddy with separate rounded ears, paws, snout and bow.
 bear=new THREE.Group();bear.position.set(1.31,.03,.12);bear.rotation.y=-.17;world.add(bear);
 ball(bear,[0,.53,0],[.55,.59,.39]);ball(bear,[0,1.27,0],[.48,.43,.37]);
 for(const sign of [-1,1]){
  ball(bear,[sign*.35,1.58,-.02],[.19,.20,.14]);ball(bear,[sign*.35,1.59,.095],[.10,.11,.052],cream);
  let arm=ball(bear,[sign*.49,.66,.12],[.19,.35,.19]);arm.rotation.z=sign*.63;
  ball(bear,[sign*.30,.22,.25],[.25,.21,.31]);ball(bear,[sign*.30,.19,.505],[.15,.11,.045],cream);
  ball(bear,[sign*.16,1.30,.332],[.037,.047,.022],dark);ball(bear,[sign*.151,1.315,.35],[.011,.012,.008],ivory);
  let ribbon=ball(bear,[sign*.14,.94,.34],[.17,.09,.06],wine);ribbon.rotation.z=sign*.45;
 }
 ball(bear,[0,1.10,.34],[.235,.17,.14],cream);ball(bear,[0,1.16,.474],[.072,.046,.035],nose);
 const mouth=add(bear,new THREE.TorusGeometry(.072,.009,8,24,Math.PI),nose,[0,1.06,.47],[1,1,1]);mouth.rotation.z=Math.PI;
 ball(bear,[0,.94,.39],[.06,.06,.06],gold);
 // A few slow lights give the scene depth without obscuring the objects.
 const dustGeometry=new THREE.BufferGeometry(),dustPoints=new Float32Array(140*3),dustColors=new Float32Array(140*3);
 for(let i=0;i<140;i++){dustPoints.set([(rand()-.5)*7,.15+rand()*4.6,(rand()-.5)*2.5],3*i);let c=new THREE.Color(i%4===0?'#9ac4d7':'#ddc09c');dustColors.set([c.r,c.g,c.b],3*i)}
 dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPoints,3));dustGeometry.setAttribute('color',new THREE.BufferAttribute(dustColors,3));
 const dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({size:.025,vertexColors:true,transparent:true,opacity:.55,depthWrite:false}));world.add(dust);meshList.push(dust);
 // Particles leave the box and gather into a bouquet-shaped cloud before reveal.
 const total=1100,geometry=new THREE.BufferGeometry(),positions=new Float32Array(total*3),colors=new Float32Array(total*3),origins=[],targets=[],directions=[];
 const palette=[new THREE.Color('#f6d6a3'),new THREE.Color('#dcaf72'),new THREE.Color('#fff0d4'),new THREE.Color('#ae4a4b')];
 for(let i=0;i<total;i++){
  let x=(rand()-.5)*1.7-.68,y=.18+rand()*1.5,z=(rand()-.5)*1.4;
  origins.push(new THREE.Vector3(x,y,z));let angle=rand()*Math.PI*2,r=Math.sqrt(rand()),top=rand()<.84;
  targets.push(top?new THREE.Vector3(Math.cos(angle)*r*2.1,2.05+Math.sin(angle)*r*1.4,(rand()-.5)*.38):new THREE.Vector3((rand()-.5)*.55,.25+rand()*.76,(rand()-.5)*.3));
  directions.push(new THREE.Vector3((rand()-.5)*3.7,.5+rand()*3,(rand()-.5)*2));positions.set([x,y,z],i*3);let col=palette[Math.floor(rand()*palette.length)];colors.set([col.r,col.g,col.b],i*3)
 }
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
 const sprite=document.createElement('canvas');sprite.width=sprite.height=64;const sc=sprite.getContext('2d');const grad=sc.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.3,'rgba(255,255,255,.8)');grad.addColorStop(1,'rgba(255,255,255,0)');sc.fillStyle=grad;sc.fillRect(0,0,64,64);
 particles=new THREE.Points(geometry,new THREE.PointsMaterial({size:.065,map:new THREE.CanvasTexture(sprite),transparent:true,opacity:0,vertexColors:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(particles);
 function resize(){let w=layer.clientWidth,h=layer.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;platform.scale.x=platform.scale.z=w/h<.72?.76:.88;camera.position.z=w/h<.72?15.0:10.3;camera.position.y=w/h<.72?2.55:2.75;camera.lookAt(0,1.4,0);camera.updateProjectionMatrix()}
 window.addEventListener('resize',resize);resize();
 canvas.addEventListener('pointerdown',e=>{if(opening)return;drag=true;downX=e.clientX;startRot=world.rotation.y;moved=false;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!drag||opening)return;let d=e.clientX-downX;if(Math.abs(d)>6)moved=true;world.rotation.y=THREE.MathUtils.clamp(startRot+d*.004,-.45,.45)});
 canvas.addEventListener('pointerup',e=>{if(!drag)return;drag=false;if(moved)return;let r=canvas.getBoundingClientRect(),p=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),ray=new THREE.Raycaster();ray.setFromCamera(p,camera);if(ray.intersectObject(gift,true).length)openGift()});
 function frame(now){
  if(complete)return;
  if(!opening){bear.rotation.z=.018*Math.sin(now*.0011);gift.position.y=.06+.018*Math.sin(now*.0014);ribbonBow.rotation.y=.018*Math.sin(now*.001);dust.rotation.y=.025*Math.sin(now*.00045)}
  else{
   const elapsed=(now-start)/1000;let t=Math.min(1,elapsed/3.6);
   lid.position.y=1.38+Math.min(1,elapsed/.65)*.55;lid.rotation.z=Math.min(1,elapsed/.7)*.25;
   let vanish=easing(Math.min(1,Math.max(0,(elapsed-.38)/.53)));
   for(let m of meshList){if(m.userData.baseOpacity===undefined)m.userData.baseOpacity=m.material.opacity;if(!m.material.transparent)m.material.transparent=true;m.material.opacity=m.userData.baseOpacity*(1-vanish);m.material.depthWrite=vanish<.6}
   particles.material.opacity=Math.sin(Math.PI*Math.min(1,Math.max(0,(elapsed-.32)/3.15)))*.95;
   let explode=easing(Math.min(1,Math.max(0,(elapsed-.3)/1.12))),gather=easing(Math.min(1,Math.max(0,(elapsed-1.05)/1.7)));
   for(let i=0;i<total;i++){let o=origins[i],d=directions[i],target=targets[i],x=o.x+d.x*explode,y=o.y+d.y*explode,z=o.z+d.z*explode;positions[i*3]=THREE.MathUtils.lerp(x,target.x,gather);positions[i*3+1]=THREE.MathUtils.lerp(y,target.y,gather);positions[i*3+2]=THREE.MathUtils.lerp(z,target.z,gather)}geometry.attributes.position.needsUpdate=true;
   if(elapsed>2.75)document.body.classList.add('mostrar-ramo');
   if(t>=1){finish();return}
  }
  renderer.render(scene,camera);raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame);
}
