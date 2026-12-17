function buildModel(gl,redraw,mesh){
 const program=gl.createProgram();
 function stage(type,source){
  const h=gl.createShader(type);gl.shaderSource(h,source);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(program,h)
 }
 stage(gl.VERTEX_SHADER,`attribute vec3 p,normal;attribute float material;
 uniform mat3 pose,neckPose;varying float kind,shade;varying vec3 local;attribute vec2 front,leftSide,rightSide;attribute float angle;
 uniform vec2 axis,fit,pan;varying vec2 f,l,r;varying float theta;
 void main(){
 kind=material;local=p;
 vec3 q=mix(pose*p,neckPose*p,smoothstep(648.,774.,473.-p.y));
 vec3 key=normalize(vec3(-.55,.83,.93));
 vec3 N=pose*normal;
 shade=clamp(1.+.088*dot(N-normal,key),.88,1.12);
 if(kind>2.5)shade=.58+.38*dot(N,key)+.8*pow(max(0.,dot(N,normalize(key+vec3(0.,0.,1.)))),13.);
 
 
 q.yz=mat2(cos(axis.y),sin(axis.y),-sin(axis.y),cos(axis.y))*q.yz;
 float roll=.344*(1.-smoothstep(.0,1.35,abs(axis.x)));
 q.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q.xy;
 vec2 center=vec2(50.-26.*cos(axis.x)-102.*sin(axis.x)*(1.-smoothstep(.12,1.27,abs(axis.x))),368.-48.*sin(axis.x)*(1.-smoothstep(.18,.86,abs(axis.x))));
 vec2 world=q.xy*.704+center;
 world.y+=2.*smoothstep(580.,681.,473.-p.y)*(1.-smoothstep(683.,741.,473.-p.y))*smoothstep(0.,138.,abs(p.x));
 world.x=mix(world.x,54.+(q.x+32.*sin(axis.x))*.68,smoothstep(570.,766.,473.-p.y));
 gl_Position=vec4((world-pan)*fit,-q.z/950.,1.);
 f=front;l=leftSide;r=rightSide;theta=angle;
 }`);
 stage(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 f,l,r;varying float theta;varying float kind,shade;varying vec3 local;uniform float amount;uniform sampler2D original,profiles;uniform vec2 axis;
 void main(){
 float a=abs(axis.x),h=1.-l.y;
 vec3 frontal=texture2D(original,f).rgb;
 vec2 uv=axis.x<0.?l:r;
 // Keep projected texture samples inside the chin silhouette.
 float chin=smoothstep(.638,.682,h)*(1.-smoothstep(.682,.70,h));
 uv.y+=chin*.014*(1.-smoothstep(.125,.193,min(uv.x,1.-uv.x)));
 uv.x+=(axis.x<0.?1.:-1.)*.030*smoothstep(.655,.709,h)*(1.-smoothstep(.18,.26,min(uv.x,1.-uv.x)));
 float margin=smoothstep(.665,.685,h)*(1.-smoothstep(.178,.213,min(uv.x,1.-uv.x)));
 uv.x=mix(uv.x,axis.x<0.?.224:.783,margin);
 vec3 side=texture2D(profiles,uv).rgb;
 float nearSide=theta*(axis.x<0.?1.:-1.);
 // Favor the source around both eyes and the mouth until they turn away.
 float temple=smoothstep(.37,.693,nearSide);
 float cheek=smoothstep(.29,.76,nearSide);
 float profile=smoothstep(.95,1.43,a);
 float eyes=smoothstep(.335,.388,h)*(1.-smoothstep(.423,.48,h));
 float lips=smoothstep(.46,.53,h)*(1.-smoothstep(.58,.63,h));
 float weight=mix(temple,smoothstep(.56,.805,nearSide),max(eyes,lips));
 weight=max(weight,cheek*smoothstep(.51,1.18,a)*(1.-max(lips,eyes)));
 weight=max(weight,profile*smoothstep(-.1,.29,nearSide));
 weight=max(weight,smoothstep(1.28,1.54,a));
 float jaw=smoothstep(.573,.672,h);
 weight=mix(weight,1.,jaw*smoothstep(.18,.85,a));
 float crown=1.-smoothstep(.14,.215,h);
 weight=max(weight,crown*smoothstep(.14,.72,a));
 weight=max(weight,smoothstep(.34,.65,nearSide)*(1.-smoothstep(.22,.31,h)));
 if(nearSide<0.)weight=max(weight,smoothstep(.48,.85,-nearSide)*(1.-smoothstep(.16,.61,a)));
 float neck=smoothstep(.624,.73,h);
 float rim=smoothstep(.65,1.42,abs(theta+axis.x));
 float opacity=amount*smoothstep(.244,.342,l.y-.055*neck*rim)*(1.-smoothstep(.971,.978,l.y));
 vec3 rgb=mix(frontal,side,weight);
 vec3 roots=texture2D(profiles,vec2(.305+.075*sin(theta),.81+.085*(.5-h*5.))).rgb;
 float patch=(1.-smoothstep(.148,.193,h))*smoothstep(.11,.29,rgb.r);
 rgb=mix(rgb,roots,max(patch,1.-smoothstep(.055,.095,h)));
 if(kind>.5&&kind<1.5){
   vec2 hairUV=vec2(.344+.00037*local.x+.00039*local.z,.815+.00052*(local.y-379.));
   rgb=texture2D(profiles,hairUV).rgb*.91;
   opacity=amount;
 }
 if(kind>2.5){rgb=vec3(1.,.754,.37);opacity=amount;}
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
   gl.drawElements(gl.TRIANGLES,mesh.tri.length,gl.UNSIGNED_SHORT,0);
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
