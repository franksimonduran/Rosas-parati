function buildModel(gl,redraw,mesh){
 // Reshape the loaded surface in head space, before rotating any joints.
 const P=mesh.xyz;
 for(let i=0;i<P.length;i+=14){
   if(P[i+13]!==0)continue;
   const x=P[i],u=Math.abs(x),v=473-P[i+1],z=P[i+2];
   const front=smooth((z-28)/98);
   // Restore cheek volume, round the underside of the chin and narrow the jaw corners.
   P[i+2]+=front*(8*bell(u-99,v-497,61,60)-9*bell(u,v-575,69,32)-7*bell(u,v-653,52,38));
   P[i]*=1-.062*bell(u-119,v-631,74,58);
   P[i+1]+=front*(14*bell(u-108,v-638,62,51)-5*bell(u,v-671,51,35));
   // Ease the ear rim into the temple, retaining the relief of the inner ear.
   P[i]-=Math.sign(x)*7*bell(z+39,v-459,50,76)*smooth((u-134)/42);
 }
 const program=gl.createProgram();
 function stage(type,source){
  const h=gl.createShader(type);gl.shaderSource(h,source);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(program,h)
 }
 stage(gl.VERTEX_SHADER,`attribute vec3 p,normal;attribute float material;
 uniform mat3 pose,neckPose;varying float kind,shade;varying vec2 sourceUV;varying vec3 local;attribute vec2 front,leftSide,rightSide;attribute float angle;
 uniform vec2 axis,fit,pan;varying vec2 f,l,r;varying float theta;
 void main(){
 kind=material;local=p;
 float turn=abs(axis.x);
 vec3 skull=p;
 // Align brow and jaw with the eye line in the source camera.
 float ref=1.-smoothstep(.12,.68,turn);
 float lower=smoothstep(473.,680.,473.-p.y);
 skull.x+=ref*(15.+5.*lower)*(1.-smoothstep(655.,730.,473.-p.y));
 skull.y-=ref*7.*smoothstep(493.,581.,473.-p.y);
 vec3 q=mix(pose*skull,neckPose*p,smoothstep(648.,774.,473.-p.y));
 vec3 key=normalize(vec3(-.55,.83,.93));
 vec3 N=pose*normal;
 shade=clamp(1.+.088*dot(N-normal,key),.88,1.12);
 if(kind>2.5)shade=.58+.38*dot(N,key)+.8*pow(max(0.,dot(N,normalize(key+vec3(0.,0.,1.)))),13.);
 
 
 q.yz=mat2(cos(axis.y),sin(axis.y),-sin(axis.y),cos(axis.y))*q.yz;
 float roll=.317*(1.-smoothstep(.0,1.13,abs(axis.x)));
 q.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q.xy;
 vec2 center=vec2(52.-27.*cos(axis.x)-108.*sin(axis.x)*(1.-smoothstep(.11,1.28,abs(axis.x))),368.-48.*sin(axis.x)*(1.-smoothstep(.14,.87,abs(axis.x))));
 vec2 world=q.xy*.704+center;
 world.y+=2.*smoothstep(580.,681.,473.-p.y)*(1.-smoothstep(683.,741.,473.-p.y))*smoothstep(0.,138.,abs(p.x));
 world.x=mix(world.x,54.+(q.x+32.*sin(axis.x))*.68,smoothstep(586.,760.,473.-p.y));
 // Register the forward-facing surface exactly to the portrait camera.
 float align=1.-smoothstep(.10,.46,turn);
 if(kind>.5&&kind<1.5)world+=align*vec2(30.,-29.);
 world.x+=align*9.;
 sourceUV=vec2((world.x+512.)/1024.,(768.+world.y)/1536.);
 gl_Position=vec4((world-pan)*fit,-q.z/950.,1.);
 f=front;l=leftSide;r=rightSide;theta=angle;
 }`);
 stage(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 f,l,r;varying float theta;varying float kind,shade;varying vec2 sourceUV;varying vec3 local;uniform float amount;uniform sampler2D original,profiles;uniform vec2 axis;
 void main(){
 float a=abs(axis.x),h=1.-l.y;
 // Preserve the mouth corners from the frontal camera. Fade to a single
 // side projection across the cheeks, never across the smile itself.
 vec2 face=f;
 float jawZone=smoothstep(.513,.579,h)*(1.-smoothstep(.652,.692,h));
 float span=local.x*.686-5.;
 float down=(h*1024.-403.)*.705;
 down-=smoothstep(.576,.66,h)*smoothstep(20.,98.,abs(span))*22.;
 vec2 cheekUV=vec2((520.+.938*span+.346*down)/1024.,1.-(354.-.346*span+.938*down)/1536.);
 face=mix(face,cheekUV,jawZone*(1.-smoothstep(.68,1.03,abs(theta))));
 vec3 frontal=texture2D(original,face).rgb;
 vec2 uv=axis.x<0.?l:r;
 // Keep projected texture samples inside the chin silhouette.
 float chin=smoothstep(.638,.682,h)*(1.-smoothstep(.682,.70,h));
 uv.y+=chin*.014*(1.-smoothstep(.125,.193,min(uv.x,1.-uv.x)));
 uv.x+=(axis.x<0.?1.:-1.)*.030*smoothstep(.655,.709,h)*(1.-smoothstep(.18,.26,min(uv.x,1.-uv.x)));
 float margin=smoothstep(.665,.685,h)*(1.-smoothstep(.178,.213,min(uv.x,1.-uv.x)));
 uv.x=mix(uv.x,axis.x<0.?.224:.783,margin);
 float outer=smoothstep(.35,.73,abs(theta));
 float smile=smoothstep(.48,.535,h)*(1.-smoothstep(.59,.646,h));
 float direction=axis.x<0.?1.:-1.;
 uv.x+=direction*.029*outer*smile*(1.-smoothstep(.68,1.39,a))*(1.-smoothstep(.71,1.01,abs(theta)));
 vec3 side=texture2D(profiles,uv).rgb;
 float nearSide=theta*(axis.x<0.?1.:-1.);
 // Favor the source around both eyes and the mouth until they turn away.
 float temple=smoothstep(.37,.693,nearSide);
 float cheek=smoothstep(.29,.76,nearSide);
 float profile=smoothstep(.95,1.43,a);
 float eyes=smoothstep(.335,.388,h)*(1.-smoothstep(.423,.48,h));
 float lips=smoothstep(.46,.53,h)*(1.-smoothstep(.58,.63,h));
 float weight=mix(temple,smoothstep(.56,.805,nearSide),eyes);
 weight=max(weight,cheek*smoothstep(.51,1.18,a)*(1.-max(lips,eyes)));
 weight=mix(weight,smoothstep(.71,1.08,nearSide),smoothstep(.445,.524,h)*(1.-smoothstep(.604,.671,h))*(1.-smoothstep(.7,1.26,a)));
 weight=max(weight,profile*smoothstep(-.1,.29,nearSide));
 weight=max(weight,smoothstep(1.28,1.54,a));
 float jaw=smoothstep(.607,.675,h);
 weight=mix(weight,1.,jaw*smoothstep(.28,.81,a));
 float crown=1.-smoothstep(.14,.215,h);
 weight=max(weight,crown*smoothstep(.14,.72,a));
 weight=max(weight,smoothstep(.34,.65,nearSide)*(1.-smoothstep(.22,.31,h)));
 if(nearSide<0.)weight=max(weight,smoothstep(.48,.85,-nearSide)*(1.-smoothstep(.16,.61,a)));
 float farTemple=smoothstep(.61,1.16,-nearSide)*(1.-smoothstep(.26,.63,a));
 // Constrain the far temple to visible skin instead of sampling hair.
 vec2 templeUV=f+vec2(.028,-.006)*(axis.x>0.?-1.:1.);
 frontal=mix(frontal,texture2D(original,templeUV).rgb,farTemple*smoothstep(.305,.376,h)*(1.-smoothstep(.43,.515,h)));
 float neck=smoothstep(.624,.73,h);
 float rim=smoothstep(.65,1.42,abs(theta+axis.x));
 float opacity=amount*smoothstep(.244,.342,l.y-.055*neck*rim)*(1.-smoothstep(.971,.978,l.y));
 // Blend the far temple into the original hairline before it disappears.
 if(nearSide<0.&&h>.23&&h<.59){
   float edge=smoothstep(.84,1.16,-nearSide)*(1.-smoothstep(.32,.65,a));
   side=mix(side,texture2D(profiles,axis.x<0.?r:l).rgb,edge);
 }
 float cheekbone=smoothstep(.44,.53,h)*(1.-smoothstep(.585,.636,h));
 weight=max(weight,cheekbone*smoothstep(.59,.95,nearSide));
 // Sample the neck from the uninterrupted skin below the original jaw.
 float throat=smoothstep(.65,.70,h)*(1.-smoothstep(.32,.89,a));
 vec2 neckUV=vec2((573.+local.x*.44)/1024.,1.-(551.+(h-.658)*610.)/1536.);
 vec3 rgb=mix(frontal,side,weight);
 rgb=mix(rgb,texture2D(original,neckUV).rgb,throat);
 float underJaw=smoothstep(.643,.681,h)*(1.-smoothstep(.681,.731,h));
 rgb*=1.-.105*underJaw*(1.-smoothstep(.42,1.1,a));
 vec3 roots=texture2D(profiles,vec2(.305+.075*sin(theta),.81+.085*(.5-h*5.))).rgb;
 float patch=(1.-smoothstep(.148,.193,h))*smoothstep(.11,.29,rgb.r);
 rgb=mix(rgb,roots,max(patch,1.-smoothstep(.055,.095,h)));
 if(kind>.5&&kind<1.5){
   vec2 hairUV=vec2(.344+.00037*local.x+.00039*local.z,.815+.00052*(local.y-379.));
   rgb=texture2D(profiles,hairUV).rgb*.91;
   opacity=amount;
 }
 if(kind>2.5){rgb=vec3(1.,.754,.37);opacity=amount*smoothstep(.34,.62,nearSide)*(1.-smoothstep(.63,.93,a));}
 // A single color sample covers the face at the front-view handoff.
 vec2 radial=(sourceUV-vec2(.524,.744))*vec2(7.9,8.7);
 float shared=(1.-smoothstep(.75,1.12,length(radial)))*(1.-smoothstep(.093,.194,a));
 rgb=mix(rgb,texture2D(original,mix(face,sourceUV,1.-smoothstep(.093,.194,a))).rgb,smoothstep(.0,.1,shared)*(1.-smoothstep(.45,.80,abs(theta)))*(1.-smoothstep(.59,.65,h)));
 if(opacity<.001)discard;
 gl_FragColor=vec4(rgb*opacity*shade,opacity);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const vb=gl.createBuffer(),ib=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.xyz),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(mesh.tri),gl.STATIC_DRAW);
 let ready=false;
 const sideImage=new Image(),texture=gl.createTexture();
 sideImage.onload=()=>{
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sideImage);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  for(let v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);ready=true;redraw();
 };
 sideImage.src=profileImage;
 const loc=name=>gl.getUniformLocation(program,name);
 return function(yaw,pitch,fit,x,y,amount){
   if(!ready)return false;
   gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
   for(const [key,n,off] of [['p',3,0],['front',2,12],['leftSide',2,20],['rightSide',2,28],['angle',1,36],['normal',3,40],['material',1,52]]){
    const attr=gl.getAttribLocation(program,key);
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,n,gl.FLOAT,false,56,off)
   }
   gl.uniformMatrix3fv(loc('pose'),false,mesh.pose(yaw,pitch));gl.uniformMatrix3fv(loc('neckPose'),false,mesh.neckMatrix);gl.uniform2f(loc('pan'),x,y);gl.uniform1f(loc('amount'),amount);
   gl.uniform2f(loc('axis'),yaw,pitch);gl.uniform2f(loc('fit'),...fit);
   gl.uniform1i(loc('original'),0);gl.uniform1i(loc('profiles'),1);
   // Only composite the nearest surface when the skull and bun overlap.
   if(amount<1){
     gl.colorMask(false,false,false,false);
     gl.drawElements(gl.TRIANGLES,mesh.tri.length,gl.UNSIGNED_SHORT,0);
     gl.colorMask(true,true,true,true);gl.depthFunc(gl.LEQUAL);
   }
   gl.drawElements(gl.TRIANGLES,mesh.tri.length,gl.UNSIGNED_SHORT,0);
   gl.depthFunc(gl.LESS);
   return true;
 }
}

async function upgradePortrait(){
 if(!window.loadPortrait)return;
 try{
  const mesh=await loadPortrait("Cabeza.glb");
  const upgraded=buildModel(g,()=>{ready=true;drawHead=upgraded;window.modelReady=true;draw()},mesh);
 }catch(error){console.warn('Se mantiene la vista de respaldo',error)}
}
