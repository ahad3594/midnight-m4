(() => {
'use strict';
const $=id=>document.getElementById(id), PI=Math.PI, TAU=PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, rad=d=>d*PI/180;
const vadd=(a,b)=>a.map((v,i)=>v+b[i]), vsub=(a,b)=>a.map((v,i)=>v-b[i]), vmul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>vmul(a,1/(Math.hypot(...a)||1));
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mm(a,b){let c=new Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)c[j*4+i]=a[i]*b[j*4]+a[i+4]*b[j*4+1]+a[i+8]*b[j*4+2]+a[i+12]*b[j*4+3];return c}
const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1], S=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
const Rx=a=>[1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1], Ry=a=>[Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1], Rz=a=>[Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1,0,0,0,0,1];
const tr=(p=[0,0,0],r=[0,0,0],s=[1,1,1])=>mm(T(...p),mm(Ry(r[1]),mm(Rx(r[0]),mm(Rz(r[2]),S(...s)))));
function look(eye,target){const z=norm(vsub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function persp(fov,aspect,n,f){let k=1/Math.tan(fov/2);return [k/aspect,0,0,0,0,k,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]}
let canvas=$('scene'); const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});
let program, uni={}, attr={}, neutralTex=null,gpuReady=false, cameraPos=[4,2,5], vp=I(), objects=[];
const vertex=`
attribute vec3 aPos,aNormal;
attribute vec2 aUV;
uniform mat4 uM,uVP;
varying vec3 vP,vN;
varying vec2 vUV;
void main(){vUV=aUV;vec4 p=uM*vec4(aPos,1.);vP=p.xyz;mat3 m=mat3(uM);vec3 n=aNormal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));vN=normalize(m*n);gl_Position=uVP*p;}
`;
const fragment=`
precision mediump float;
uniform vec3 uColor,uEye;
uniform float uMetal,uRough,uGlow,uMode,uAlpha,uTextured;
uniform sampler2D uTexture;
varying vec3 vP,vN;
varying vec2 vUV;
float stripe(float x,float p,float w){return 1.-smoothstep(w,w+.07,abs(x-p));}
void main(){
 vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.), v=normalize(uEye-vP), r=reflect(-v,n);
 vec3 l1=normalize(vec3(-.5,.9,.5)),l2=normalize(vec3(.6,.6,-.6)),l3=normalize(vec3(.2,.3,.9));
 float a=max(0.,dot(n,l1)),b=max(0.,dot(n,l2)),c=max(0.,dot(n,l3));
 float p=mix(12.,130.,1.-uRough);
 float spec=pow(max(0.,dot(n,normalize(l1+v))),p)*1.2+pow(max(0.,dot(n,normalize(l2+v))),p)*.8;
 float fres=pow(1.-max(0.,dot(n,v)),3.);
 float band=stripe(r.y,.74,.035)*.8+stripe(r.y,.31,.045)*.55+stripe(r.x,-.65,.055)*.44+stripe(r.z,.65,.035)*.3;
 vec3 env=vec3(.14,.19,.27)*(max(0.,r.y)*.35+.25)+vec3(.8,.9,1.)*band;
 vec3 col=uColor*(.22+a*.75+b*.32+c*.25)+env*(uMetal*.8+.07)+vec3(.87,.94,1.)*spec*(.12+uMetal*.55)+fres*vec3(.11,.17,.24)*(uMetal+.25);
 if(uMode==1.){float d=length(vP.xz-vec2(0.,0.));float shade=1.-.7*exp(-dot(vP.xz/vec2(1.3,2.6),vP.xz/vec2(1.3,2.6))*1.8);col=vec3(.105,.125,.15)*shade*(.75+.25*exp(-d*.2));float grain=fract(sin(dot(floor(vP.xz*150.),vec2(12.9898,78.233)))*43758.5453);col+=grain*.009; }
 if(uMode==2.) {float grain=fract(sin(dot(floor(vP.xz*180.),vec2(12.9898,78.233)))*43758.5453);col=uColor*(.65+grain*.22);}
 if(uMode==3.){col=uColor;}
 col+=uColor*uGlow;
 if(uTextured>.5){vec3 tex=texture2D(uTexture,vUV).rgb;col=tex*(.75+.22*a+.12*b);}
 float fog=1.-exp(-max(0.,distance(uEye,vP)-20.)*.022);col=mix(col,vec3(.055,.076,.112),fog);
 col=pow(max(col,vec3(0.)),vec3(.83));gl_FragColor=vec4(col,uAlpha);
}
`;
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
if(gl){try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);for(const k of ['uM','uVP','uColor','uEye','uMetal','uRough','uGlow','uMode','uAlpha','uTextured','uTexture'])uni[k]=gl.getUniformLocation(program,k);for(const k of ['aPos','aNormal','aUV'])attr[k]=gl.getAttribLocation(program,k);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.clearColor(.055,.071,.099,1);neutralTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,neutralTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gpuReady=true}catch(e){console.error(e);$('noGL').classList.remove('hidden')}}else $('noGL').classList.remove('hidden');
let ctx2=null, faces=[], swW=0,swH=0;
if(!gpuReady){if(gl){let n=canvas.cloneNode();canvas.replaceWith(n);canvas=n}ctx2=canvas.getContext('2d',{alpha:false});if(ctx2){$('noGL').classList.add('hidden');}}
function geom(points,indices,normals,uvs=null){if(!normals){normals=points.map(()=>0);for(let i=0;i<indices.length;i+=3){let a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3, n=cross(vsub(points.slice(b,b+3),points.slice(a,a+3)),vsub(points.slice(c,c+3),points.slice(a,a+3)));for(let j of [a,b,c])for(let k=0;k<3;k++)normals[j+k]+=n[k]}for(let i=0;i<normals.length;i+=3)normals.splice(i,3,...norm(normals.slice(i,i+3)))}let g={points,indices,normals,uvs};if(gpuReady){g.pos=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.pos);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);g.nor=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.nor);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);if(uvs){g.uv=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.uv);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uvs),gl.STATIC_DRAW)}g.idx=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)}return g}
function cube(){let p=[],n=[],i=[];const faces=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];for(let [no,u,v] of faces){let s=p.length/3;for(let [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(...vmul(vadd(no,vadd(vmul(u,x),vmul(v,y))),.5));n.push(...no)}i.push(s,s+1,s+2,s,s+2,s+3)}return geom(p,i,n)}
function sphere(rows=18,cols=28){if(!gpuReady){rows=12;cols=20}let p=[],n=[],i=[];for(let a=0;a<=rows;a++){let b=a/rows*PI;for(let c=0;c<=cols;c++){let t=c/cols*TAU;let v=[Math.sin(b)*Math.cos(t),Math.cos(b),Math.sin(b)*Math.sin(t)];p.push(...vmul(v,.5));n.push(...v)}}for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let a=y*(cols+1)+x,b=a+cols+1;i.push(a,a+1,b,a+1,b+1,b)}return geom(p,i,n)}
function radial(profile,steps=48){if(!gpuReady)steps=Math.min(steps,24);let p=[],i=[];for(let [x,r] of profile)for(let j=0;j<steps;j++){let a=j/steps*TAU;p.push(x,Math.cos(a)*r,Math.sin(a)*r)}for(let y=0;y<profile.length-1;y++)for(let j=0;j<steps;j++){let a=y*steps+j,b=y*steps+(j+1)%steps,c=a+steps,d=b+steps;i.push(a,b,c,b,d,c)}return geom(p,i)}
function torus(r=.35,t=.04){let pro=[];for(let i=0;i<= (gpuReady?16:8);i++){let a=TAU*i/(gpuReady?16:8);pro.push([Math.cos(a)*t,r+Math.sin(a)*t])}return radial(pro,52)}
function tubeY(){return radial([[-.5,0],[-.5,.5],[.5,.5],[.5,0]],40)}
const G={box:cube(),sphere:sphere(),cyl:tubeY(),tire:radial([[-.13,0],[-.13,.33],[-.115,.385],[-.07,.407],[.07,.407],[.115,.385],[.13,.33],[.13,0]],64),rim:torus(.32,.026),rotor:radial([[-.015,0],[-.015,.266],[.015,.266],[.015,0]],48),steer:torus(.18,.025),turbo:torus(.12,.06)};
const C=(hex)=>[parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255];
const mat=(hex,metal=.1,rough=.55,glow=0,mode=0,alpha=1)=>({color:C(hex),metal,rough,glow,mode,alpha});
const M={paint:mat('24292e',.92,.2),dark:mat('171b21',.62,.28),carbon:mat('14181d',.45,.42),glass:mat('26384c',.86,.13),rubber:mat('121316',.06,.94),alloy:mat('6d7785',.88,.22),rotor:mat('a2a8ae',.78,.42),chrome:mat('bec7d0',.94,.18),light:mat('dceeff',.28,.19,1.5),red:mat('a92535',.35,.22,.8),leather:mat('242731',.08,.72),stitch:mat('8496a7',.13,.8),engine:mat('626974',.75,.38),gold:mat('b8975e',.72,.35),blue:mat('557dbc',.65,.25),floor:mat('242b35',.2,.9,0,1),road:mat('333941',.04,.96,0,2),line:mat('bcc7d1',0,.8,0,3),grass:mat('182428',0,.88,0,2),land:mat('1b2935',0,.95),skin:mat('9d7160',0,.8),white:mat('e8edf2',0,.65),panel:mat('090e16',.4,.4),led:mat('5c91d3',.1,.35,1.2),amber:mat('f8ca62',.08,.18,1.3),wheel:mat('242730',.92,.28),hoodie:mat('1a657e',.08,.82)};
let root=[],car=[],studio=[],track=[],wheels=[],pistons=[],turboFans=[],people=[],enginePieces=[];
function texture(path){const image=new Image(),t={image,ready:false,glTex:null};image.onload=()=>{t.ready=true;if(gpuReady){t.glTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t.glTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}if(typeof dirty!=='undefined')dirty=true};image.src=path;return t;}
const aceTexture=texture('./assets/ace-face.webp'),leonTexture=texture('./assets/leon-logo.webp');
function faceMesh(oval=true){const p=[],uv=[],ind=[],n=32;p.push(0,0,.005);uv.push(.5,.5);for(let k=0;k<=n;k++){let a=k/n*TAU,x=Math.cos(a)*.5,y=Math.sin(a)*.5;if(!oval){let f=.5/Math.max(Math.abs(x),Math.abs(y));x*=f;y*=f}p.push(x,y,0);uv.push(x+.5,.5-y)}for(let k=1;k<=n;k++)ind.push(0,k,k+1);return geom(p,ind,null,uv);}
const faceOval=faceMesh(true),faceLogo=faceMesh(false);

function obj(list,g,m,p=[0,0,0],s=[1,1,1],r=[0,0,0],part='misc'){const o={g,m,p,s,r,part};list.push(o);return o}
const box=(l,m,p,s,r=[0,0,0],part='misc')=>obj(l,G.box,m,p,s,r,part), ell=(l,m,p,s,r=[0,0,0],part='misc')=>obj(l,G.sphere,m,p,s,r,part), cyl=(l,m,p,s,r=[0,0,0],part='misc')=>obj(l,G.cyl,m,p,s,r,part);
function rod(l,m,a,b,th=.02,part='misc'){const d=vsub(b,a),len=Math.hypot(...d),p=vmul(vadd(a,b),.5), r=[0,Math.atan2(-d[2],d[0]),Math.atan2(d[1],Math.hypot(d[0],d[2]))];return cyl(l,m,p,[len,th,th],r,part)}
function poly(l,m,pts,part,flip=false){let p=pts.flat(),idx=[];for(let i=1;i<pts.length-1;i++)idx.push(0,flip?i+1:i,flip?i:i+1);let o=obj(l,geom(p,idx),m,[0,0,0],[1,1,1],[0,0,0],part);o.doubleSided=true;return o}
function loft(l,m,sections,part){const p=[],i=[],s=sections[0].length;for(let ring of sections)p.push(...ring.flat());for(let j=0;j<sections.length-1;j++)for(let k=0;k<s;k++){let a=j*s+k,b=j*s+(k+1)%s,c=a+s,d=b+s;i.push(a,c,b,b,c,d)}for(let k=1;k<s-1;k++){i.push(0,k,k+1);let z=(sections.length-1)*s;i.push(z,z+k+1,z+k)}return obj(l,geom(p,i),m,[0,0,0],[1,1,1],[0,0,0],part)}
// Tensioned spline surface for curved bodywork, preserving character lines.
function smoothLoft(l,m,sections,part){
 const cats=(a,b,c,d,t)=>b.map((v,k)=>.5*((2*v)+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t));
 const ringN=sections[0].length,steps=gpuReady?5:3,along=gpuReady?4:3,expanded=[];
 for(let z=0;z<(sections.length-1)*along+1;z++){
   let i=Math.min(sections.length-2,Math.floor(z/along)),t=z/along-i,row=[];
   for(let j=0;j<ringN;j++)row.push(cats(sections[Math.max(0,i-1)][j],sections[i][j],sections[i+1][j],sections[Math.min(sections.length-1,i+2)][j],t));
   let smooth=[];
   for(let j=0;j<ringN;j++)for(let v=0;v<steps;v++){let q=cats(row[(j+ringN-1)%ringN],row[j],row[(j+1)%ringN],row[(j+2)%ringN],v/steps);smooth.push(q)}
   expanded.push(smooth);
 }
 return loft(l,m,expanded,part);
}
// G82-inspired procedural shell: 4.8 m long, separate nose, cabin, tail & chassis.
const slices=[[-2.38,.66,.83],[-2.28,.89,.98],[-2.12,.96,1.025],[-1.85,.99,1.045],[-1.63,1.005,1.04],[-1.42,1.01,1.045],[-1.20,.99,1.04],[-.94,.95,1.03],[-.72,.93,1.02],[-.30,.91,1.0],[.2,.91,1.00],[.63,.93,1.04],[.95,.98,1.06],[1.20,1.01,1.075],[1.42,1.01,1.065],[1.63,.99,1.045],[1.90,.96,1.02],[2.12,.93,.94],[2.29,.88,.83],[2.37,.75,.72]];
function shellRing(z,w,h){let bottom=.43;for(let tireZ of [-1.42,1.42]){let d=Math.abs(z-tireZ);if(d<.48)bottom=Math.max(bottom,.40+Math.sqrt(.48*.48-d*d))}return [[0,h+.025,z],[w*.71,h,z],[w*.92,h-.045,z],[w,h-.14,z],[w*.998,bottom,z],[w*.79,Math.min(bottom,.52),z],[0,.46,z],[-w*.79,Math.min(bottom,.52),z],[-w*.998,bottom,z],[-w,h-.14,z],[-w*.92,h-.045,z],[-w*.71,h,z]]}
smoothLoft(car,M.paint,slices.filter(s=>s[0]<=-.72).map(s=>shellRing(...s)),'rear');
smoothLoft(car,M.paint,slices.filter(s=>s[0]>=-.72&&s[0]<=.63).map(s=>shellRing(...s)),'body');
smoothLoft(car,M.paint,slices.filter(s=>s[0]>=.63).map(s=>shellRing(...s)),'front');
box(car,M.carbon,[0,.41,0],[1.68,.15,3.55],[0,0,0],'chassis');
for(let side of [-1,1]){
  box(car,M.carbon,[side*.91,.45,0],[.14,.16,1.95],[0,0,0],'body');
  box(car,M.dark,[side*.91,.84,-.06],[.026,.035,1.18],[0,0,0],'body');
  box(car,M.chrome,[side*.928,.93,-.54],[.024,.036,.19],[0,0,0],'body');
  rod(car,M.dark,[side*.72,1.18,.63],[side*.98,1.14,.69],.051,'cabin');
  ell(car,M.paint,[side*1.013,1.15,.67],[.30,.16,.31],[0,side*.15,0],'cabin');
  box(car,M.light,[side*1.04,1.137,.81],[.19,.016,.025],[0,side*.12,0],'cabin');
}
// tapered coupe glass envelope and carbon-fiber roof
const cabSections=[[-1.60,.71,1.04,1.05],[-1.19,.75,1.04,1.25],[-.70,.76,1.04,1.43],[-.22,.75,1.03,1.49],[.30,.72,1.03,1.47],[.59,.69,1.04,1.40],[.93,.71,1.05,1.075]];
function cabRing(z,w,b,h){return [[0,h,z],[w*.68,h-.015,z],[w*.87,h-.085,z],[w,b,z],[-w,b,z],[-w*.87,h-.085,z],[-w*.68,h-.015,z]]}
smoothLoft(car,M.glass,cabSections.map(s=>cabRing(...s)),'cabin');
smoothLoft(car,M.carbon,[[-.74,.49,1.447],[-.30,.53,1.513],[.24,.50,1.495],[.55,.42,1.427]].map(([z,w,y])=>[[0,y+.013,z],[w,y-.012,z],[w,y-.036,z],[-w,y-.036,z],[-w,y-.012,z]]),'cabin');
for(let side of [-1,1]){
 rod(car,M.dark,[side*.74,1.04,.94],[side*.52,1.4,.57],.055,'cabin');
 rod(car,M.dark,[side*.54,1.46,-.22],[side*.758,1.04,-.23],.052,'cabin');
 rod(car,M.dark,[side*.5,1.43,-.7],[side*.71,1.055,-1.59],.06,'cabin');
 rod(car,M.chrome,[side*.7,1.04,.93],[side*.72,1.04,-1.5],.023,'cabin');
}
// A sculpted splitter, deep nose intakes, large twin-kidney openings and lamps.
box(car,M.carbon,[0,.41,2.35],[1.94,.065,.30],[0,0,0],'front');
box(car,M.dark,[0,.66,2.376],[.91,.62,.035],[0,0,0],'front');
for(let s of [-1,1]){
 let x=s*.236, z=2.401, A=[[x-.18,.94,z-.04],[x+.18,.94,z-.04],[x+.2,.85,z],[x+.16,.48,z-.04],[x-.15,.48,z-.04],[x-.20,.84,z]];
 poly(car,M.panel,A,'front');
 for(let j=0;j<A.length;j++)rod(car,M.dark,A[j],A[(j+1)%A.length],.026,'front');
 for(let j=0;j<7;j++)rod(car,M.dark,[x-.15,.53+j*.056,z+.007],[x+.15,.53+j*.056,z+.007],.016,'front');
 let outer=s*.90,inner=s*.49;
 let P=[[inner,.88,2.34],[outer,.94,2.20],[outer,.83,2.22],[inner,.81,2.35]];
 poly(car,M.dark,s===1?P:P.slice().reverse(),'front');
 rod(car,M.amber,[inner,.887,2.353],[s*.72,.90,2.302],.038,'front');rod(car,M.amber,[s*.75,.90,2.29],[outer,.935,2.21],.038,'front');
 rod(car,M.amber,[s*.61,.83,2.335],[s*.67,.87,2.31],.027,'front');
 box(car,M.dark,[s*.69,.58,2.30],[.34,.21,.1],[0,s*-.16,0],'front');
 box(car,M.carbon,[s*.38,1.052,1.35],[.09,.018,.53],[0,s*.07,0],'front');
}
// Bonnet seams, fender crests, intake fins and headlamp trim.
for(let sign of [-1,1]){
 let x=sign*.45;
 for(let j=0;j<9;j++){let z=.73+j*.16;rod(car,M.dark,[x+sign*.04*Math.sin(j/8*PI),1.075,z],[x+sign*.04*Math.sin((j+1)/8*PI),1.075,z+.16],.013,'front')}
 for(let j=0;j<7;j++){let a=j/7*PI,b=(j+1)/7*PI;rod(car,M.paint,[sign*.997,.407+.48*Math.sin(a),1.42+.48*Math.cos(a)],[sign*.997,.407+.48*Math.sin(b),1.42+.48*Math.cos(b)],.035,'front');rod(car,M.paint,[sign*.997,.407+.48*Math.sin(a),-1.42+.48*Math.cos(a)],[sign*.997,.407+.48*Math.sin(b),-1.42+.48*Math.cos(b)],.035,'rear')}
 let outer=sign*.887;
 for(let j=0;j<4;j++)rod(car,M.dark,[sign*.51,.57+j*.035,2.355-j*.007],[outer,.57+j*.035,2.241],.012,'front');
 rod(car,M.chrome,[sign*.52,.955,2.32],[outer,.987,2.19],.012,'front');
 rod(car,M.dark,[sign*.918,.92,.43],[sign*.921,.54,.35],.015,'body');
 rod(car,M.dark,[sign*.919,.91,-.60],[sign*.925,.52,-.66],.013,'body');
 rod(car,M.dark,[sign*.921,.53,.34],[sign*.924,.53,-.66],.013,'body');
}
// rear lamps, diffuser, ducktail and four exhaust outlets
box(car,M.dark,[0,.57,-2.31],[1.58,.23,.17],[0,0,0],'rear');box(car,M.carbon,[0,1.03,-2.19],[1.72,.075,.16],[0,0,0],'rear');
for(let s of [-1,1]){
 rod(car,M.red,[s*.40,.92,-2.325],[s*.85,.935,-2.25],.062,'rear');rod(car,M.red,[s*.85,.935,-2.25],[s*.94,.97,-2.06],.045,'rear');
 for(let x of [s*.54,s*.72]){cyl(car,M.chrome,[x,.49,-2.401],[.18,.135,.135],[0,PI/2,0],'rear');cyl(car,M.panel,[x,.49,-2.49],[.015,.101,.101],[0,PI/2,0],'rear')}
}
box(car,M.panel,[0,.795,-2.375],[.41,.13,.021],[0,0,0],'rear');
for(let x of [-.33,-.18,0,.18,.33])box(car,M.carbon,[x,.47,-2.29],[.035,.13,.31],[0,0,0],'rear');
// Wheel assemblies: tires, machined lips, ventilated rotors and spokes.
for(let s of [-1,1])for(let z of [-1.42,1.42]){
 let list=[],pos=[s*.98,.407,z];
 obj(list,G.tire,M.rubber);obj(list,G.rotor,M.rotor,[s*.095,0,0]);obj(list,G.rim,M.wheel,[s*.132,0,0]);obj(list,G.rim,M.dark,[-s*.13,0,0]);
 cyl(list,M.dark,[s*.127,0,0],[.046,.17,.17]);
 for(let j=0;j<10;j++){let a=j/10*TAU;box(list,M.wheel,[s*.139,Math.cos(a)*.205,Math.sin(a)*.205],[.036,.233,.041],[a,0,0]);box(list,M.dark,[s*.158,Math.cos(a+.05)*.20,Math.sin(a+.05)*.20],[.012,.22,.018],[a+.06,0,0])}
 for(let j=0;j<5;j++){let a=j/5*TAU;cyl(list,M.chrome,[s*.162,Math.cos(a)*.060,Math.sin(a)*.060],[.014,.022,.022])}
 cyl(list,M.blue,[s*.167,0,0],[.018,.079,.079]);box(list,M.red,[s*.146,0,.224],[.056,.13,.12]);
 wheels.push({list,pos,s,z});
}
// Chassis, suspension, longitudinal transmission, and AWD shafts.
box(car,M.engine,[0,.48,0],[.42,.30,1.04],[0,0,0],'transmission');
cyl(car,M.chrome,[0,.43,-.6],[1.70,.095,.095],[0,PI/2,0],'transmission');
for(let z of [-1.42,1.42]){cyl(car,M.engine,[0,.43,z],[1.76,.11,.11],[0,0,0],'chassis');ell(car,M.dark,[0,.43,z],[.37,.25,.29],[0,0,0],'chassis');
 for(let s of [-1,1]){rod(car,M.chrome,[s*.68,.44,z],[s*.79,.91,z],.09,'chassis');for(let j=0;j<6;j++)obj(car,G.rim,M.blue,[s*.76,.54+j*.05,z],[.28,.28,.28],[0,0,PI/2],'chassis');rod(car,M.engine,[s*.32,.45,z+.15],[s*.91,.38,z],.06,'chassis')}}
for(let s of [-1,1])rod(car,M.chrome,[s*.27,.35,.80],[s*.27,.35,-2.28],.08,'chassis');
// Cockpit: bucket seats, console, dashboard, instruments & placeholders.
box(car,M.carbon,[0,.56,-.23],[1.53,.10,1.77],[0,0,0],'interior');
for(let side of [-1,1]){
 let x=side*.39;
 ell(car,M.leather,[x,.69,-.15],[.65,.24,.76],[0,0,0],'interior');
 box(car,M.carbon,[x,.60,-.18],[.5,.09,.6],[0,0,0],'interior');
 ell(car,M.leather,[x,1.00,-.51],[.58,.70,.21],[-.16,0,0],'interior');ell(car,M.leather,[x,1.34,-.58],[.28,.26,.19],[-.08,0,0],'interior');
 rod(car,M.stitch,[x-.23,.84,-.40],[x-.23,1.24,-.48],.018,'interior');
 rod(car,M.stitch,[x+.23,.84,-.40],[x+.23,1.24,-.48],.018,'interior');
 // Personalized texture-mapped avatar heads: exact cropped photo and logo.
 ell(people,side===-1?M.hoodie:M.leather,[x,.98,-.12],[.44,.58,.29],[-.10,0,0],'people');
 ell(people,M.panel,[x,1.34,-.13],[.255,.30,.235],[0,0,0],'people');
 let f=obj(people,side===-1?faceOval:faceLogo,M.white,[x,1.34,-.005],side===-1?[.238,.30,.24]:[.218,.132,.20],[0,0,0],'people');f.texture=side===-1?aceTexture:leonTexture;
 for(let a of [-1,1])rod(people,side===-1?M.hoodie:M.dark,[x+a*.19,1.08,-.1],[x+a*.16,.96,.26],.10,'people');
}
box(car,M.leather,[0,1.03,.66],[1.40,.21,.42],[0,0,0],'interior');
box(car,M.carbon,[0,.72,.11],[.24,.29,.81],[0,0,0],'interior');
box(car,M.alloy,[0,.92,.20],[.11,.12,.13],[0,0,0],'interior');
box(car,M.panel,[-.30,1.14,.48],[.64,.18,.035],[-.15,0,0],'interior');box(car,M.led,[-.30,1.14,.456],[.58,.025,.008],[-.15,0,0],'interior');
obj(car,G.steer,M.dark,[-.39,1.02,.36],[1,1,1],[0,PI/2,0],'interior');cyl(car,M.chrome,[-.39,1.02,.36],[.048,.12,.12],[0,PI/2,0],'interior');
for(let a of [0,2*PI/3,4*PI/3])rod(car,M.dark,[-.39,1.02,.36],[-.39+Math.sin(a)*.17,1.02+Math.cos(a)*.17,.36],.037,'interior');
// Cockpit trim and detail: shaped bolsters, door trim, vents and belts.
for(let side of [-1,1]){
 let x=side*.39;
 for(let q of [-1,1]){
  ell(car,M.leather,[x+q*.24,.73,-.12],[.16,.23,.66],[0,0,q*.19],'interior');
  ell(car,M.leather,[x+q*.23,1.04,-.43],[.15,.55,.26],[-.13,0,q*.12],'interior');
 }
 box(car,M.carbon,[side*.76,.91,.08],[.075,.24,1.12],[0,0,0],'interior');
 box(car,M.alloy,[side*.72,.98,.04],[.028,.028,.70],[0,0,0],'interior');
 rod(car,M.led,[side*.716,.969,-.38],[side*.716,.969,.49],.012,'interior');
 for(let q of [-1,1]){ell(people,side===-1?M.hoodie:M.dark,[x+q*.10,.72,.04],[.17,.19,.45],[.07,0,0],'people');ell(people,M.skin,[x+q*.17,.98,.26],[.095,.10,.10],[0,0,0],'people')}
 rod(people,M.dark,[x-.20,1.20,-.03],[x+.18,.78,.06],.033,'people');
}
for(let i=0;i<4;i++){
 let x=-.49+i*.325;box(car,M.panel,[x,1.02,.455],[.22,.085,.024],[0,0,0],'interior');
 for(let j=0;j<4;j++)box(car,M.alloy,[x,.990+j*.018,.438],[.19,.006,.01],[0,0,0],'interior');
}
box(car,M.carbon,[0,1.11,.62],[1.33,.026,.34],[0,0,0],'interior');
box(car,M.led,[0,1.03,.43],[1.29,.012,.009],[0,0,0],'interior');
for(let i=0;i<7;i++)box(car,M.panel,[-.06+i*.021,.88,.08],[.015,.010,.026],[0,0,0],'interior');
// Environment: reflective studio with subdued overhead strips, and closed test track.
box(studio,M.floor,[0,-.065,0],[90,.1,90]);
for(let x of [-5.5,5.5]){box(studio,M.dark,[x,2.2,-1],[.12,4.5,15]);for(let z of [-6,-2,2,6])box(studio,M.panel,[x*.99,2.2,z],[.1,4.45,.055]);}
box(studio,M.dark,[0,2.0,-7],[11,4,.15]);for(let x of [-3.7,0,3.7])box(studio,M.panel,[x,2,-6.90],[.025,4,.04]);
for(let x of [-3,0,3])box(studio,M.light,[x,4.4,-1],[.08,.025,9]);
box(track,M.grass,[0,-.09,10],[300,.1,380]);box(track,M.road,[0,-.03,10],[9.0,.05,350]);
for(let x of [-4.3,4.3])box(track,M.line,[x,.002,10],[.065,.009,350]);
let stripes=[],rails=[],lamps=[];
for(let z=-50;z<130;z+=8){stripes.push(box(track,M.line,[0,.008,z],[.085,.012,4]));for(let s of [-1,1]){rails.push(box(track,M.chrome,[s*5.05,.68,z],[.075,.13,7.9]));rails.push(box(track,M.dark,[s*5.05,.32,z],[.08,.7,.12]));}}
for(let z=-36;z<140;z+=22)for(let s of [-1,1]){lamps.push([box(track,M.dark,[s*6.0,2.7,z],[.09,5.4,.09]),box(track,M.chrome,[s*5.65,5.25,z],[.72,.09,.10]),box(track,M.light,[s*5.35,5.18,z],[.32,.08,.22])]);}
for(let i=0;i<55;i++){let s=i%2?1:-1,z=-80+(i*13.7)%220,x=s*(24+(i*7.31)%49);ell(track,M.land,[x,-1.9,z],[10+((i*11)%25),4+((i*3)%14),16+((i*9)%25)]);}
// Detailed component journey (data and original engineering meshes).
const chapterData=window.M4EngineeringData;
const engineering=window.M4BuildEngineering({G,M,mat,radial,geom,box,ell,cyl,rod,obj,loft,PI,TAU,norm,cross,vsub,vadd,vmul,gpuReady});
const N=chapterData.length, lastChapter=N-1;
let photoMode=false,photoZoom=1.03,photoPan=[0,0],photoDrag=null,lastChapterScroll=0,wheelAccum=0,wheelStamp=0,detailSeparation=1;
let detailMotion={}, partAnimation=true;
const areaNames=['EXTERIOR','COCKPIT','CHASSIS','POWERTRAIN','DRIVETRAIN','FINALE'];
const photoFor=d=>['cockpit','interior','gift'].includes(d.view)?'cockpit.webp':['engine','block','pistons','crank','head','turbo','intake','fuel','thermal'].includes(d.view)?'engine.webp':['full','nose','final'].includes(d.view)?'exterior.webp':'anatomy.webp';
let stage='intro',mode='explore',chapter=0,angle=.66,pitch=.24,dist=6.8,goalAngle=.66,goalPitch=.24,goalDist=6.8,target=[0,.75,0],goalTarget=[0,.75,0],explode=.72,engineAnim=true,engineCut=true,showPeople=true,partFilter='all',paintIndex=0,drag=null,frame=0,last=0,modelScale=1,mobile=innerWidth<=760;
const paintColors=['24292e','154d64','7b2938','d8d5ce','23584d'];
let state={running:false,gear:1,manual:false,speed:0,rpm:0,throttle:0,brake:0,steer:0,offset:0,best:0,distance:0,profile:1,camera:0,shiftTime:0};
const keys=new Set(), holds=new Set();let toastTimer,soundChosen=false;
function toast(t){$('toast').textContent=t;$('toast').style.opacity='1';$('toast').style.transform='translate(-50%,0)';clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').style.opacity='0';$('toast').style.transform='translate(-50%,-12px)'},2100)}
function resetCamera(immediate=false){let d=chapterData[chapter],c=d.cam;goalAngle=c[0];goalPitch=c[1];goalDist=c[2]*(mobile?1.20:1);goalTarget=d.focus.slice();if(immediate){angle=goalAngle;pitch=goalPitch;dist=goalDist;target=goalTarget.slice()}dirty=true}
function updatePhoto(){if(!photoMode||mode!=='explore')return;$('cinemaImage').style.backgroundImage='url(./assets/'+photoFor(chapterData[chapter])+')';$('cinemaImage').style.transform='translate('+photoPan[0]+'px,'+photoPan[1]+'px) scale('+photoZoom+')'}
function setView(cinematic){photoMode=cinematic;$('experience').classList.toggle('is-cinematic',cinematic&&mode==='explore');$('cinema').classList.toggle('hidden',!cinematic||mode==='drive');canvas.classList.toggle('hidden',cinematic&&mode==='explore');$('cinemaView').classList.toggle('active',cinematic);$('threeView').classList.toggle('active',!cinematic);$('cameraHelp').textContent=cinematic?'Scroll through chapters · Drag to pan':'Scroll through parts · Drag to orbit · Shift + scroll to zoom';$('sceneLabel').textContent=mode==='drive'?'TEST TRACK / LIVE SIMULATION'+(gpuReady?'':' · COMPATIBILITY'):cinematic?'CINEMATIC / RELATED ILLUSTRATION':'LIVE 3D / ENGINEERING STUDY'+(gpuReady?'':' · COMPATIBILITY');if(cinematic){photoZoom=1.03;photoPan=[0,0];updatePhoto()}else resetCamera();}
$('cinemaView').onclick=()=>setView(true);$('threeView').onclick=()=>setView(false);
function journeyWheel(e){
 if(mode!=='explore'||stage!=='experience')return;
 e.preventDefault();if(e.shiftKey||e.ctrlKey||e.metaKey){if(photoMode){photoZoom=clamp(photoZoom+e.deltaY*.0013,1.03,1.75);updatePhoto()}else goalDist=clamp(goalDist*Math.exp(e.deltaY*.001),.6,22);dirty=true;return}
 let now=performance.now(),dy=e.deltaMode===1?e.deltaY*17:e.deltaMode===2?e.deltaY*500:e.deltaY;
 if(Math.sign(dy)!==Math.sign(wheelAccum)||now-wheelStamp>400)wheelAccum=0;wheelStamp=now;wheelAccum+=dy;
 if(Math.abs(wheelAccum)>36&&now-lastChapterScroll>280){lastChapterScroll=now;selectChapter(chapter+Math.sign(wheelAccum));wheelAccum=0;}
}
const cinema=$('cinema');cinema.addEventListener('wheel',journeyWheel,{passive:false});$('chapterPanel').addEventListener('wheel',e=>{if(e.target.closest('input,select'))return;const p=$('chapterPanel');if(p.scrollHeight<=p.clientHeight+2||(e.deltaY>0&&p.scrollTop+p.clientHeight>=p.scrollHeight-2)||(e.deltaY<0&&p.scrollTop<=0))journeyWheel(e)},{passive:false});
cinema.addEventListener('pointerdown',e=>{photoDrag={x:e.clientX,y:e.clientY};cinema.setPointerCapture(e.pointerId)});cinema.addEventListener('pointermove',e=>{if(!photoDrag)return;let lim=(photoZoom-1)*Math.max(innerWidth,innerHeight)*.32;photoPan[0]=clamp(photoPan[0]+e.clientX-photoDrag.x,-lim,lim);photoPan[1]=clamp(photoPan[1]+e.clientY-photoDrag.y,-lim,lim);photoDrag={x:e.clientX,y:e.clientY};updatePhoto()});['pointerup','pointercancel','lostpointercapture'].forEach(e=>cinema.addEventListener(e,()=>photoDrag=null));
const menu=$('journeyMenu');chapterData.forEach((d,i)=>{const opt=document.createElement('option');opt.value=i;opt.textContent=String(i+1).padStart(2,'0')+'  '+d.title.replace(/<br>/g,' ').replace(/<[^>]+>/g,'');menu.append(opt)});
menu.onchange=()=>selectChapter(+menu.value);
$('journeyRange').max=lastChapter;$('journeyRange').oninput=e=>selectChapter(+e.target.value);
function selectChapter(n){
 let next=clamp(Math.round(n),0,lastChapter);if(next!==chapter){detailSeparation=1;partAnimation=true}chapter=next;
 let d=chapterData[chapter];$('chapterKicker').innerHTML='<span class="dash"></span> '+d.area+' / '+String(chapter+1).padStart(2,'0');$('chapterTitle').innerHTML=d.title;$('chapterDescription').textContent=d.desc;$('chapterFacts').innerHTML=d.facts.map(([a,b])=>'<div class="fact"><span>'+a+'</span><strong>'+b+'</strong></div>').join('');$('chapterCount').textContent=String(chapter+1).padStart(2,'0');$('chapterTotal').textContent='/ '+String(N).padStart(2,'0');$('journeyRange').value=chapter;$('journeyRange').style.setProperty('--progress',chapter/lastChapter*100+'%');menu.value=chapter;document.querySelectorAll('[data-area]').forEach(b=>{b.classList.toggle('selected',b.dataset.area===d.area);b.setAttribute('aria-selected',String(b.dataset.area===d.area))});$('prev').disabled=chapter===0;$('next').disabled=chapter===lastChapter;
 let a=$('chapterActions');a.replaceChildren();
 function button(label,fn,active=false){let b=document.createElement('button');b.textContent=label;b.classList.toggle('selected',active);b.onclick=fn;a.append(b);return b}
 function inspect(){if(photoMode)setView(false)}
 function note(t){let d=document.createElement('div');d.className='part-note';d.textContent=t;a.append(d)}
 if(d.view==='full'||d.view==='final'){
  button('Front',()=>{inspect();goalAngle=0;goalPitch=.12;goalDist=6.8});button('Side',()=>{inspect();goalAngle=PI/2;goalPitch=.15;goalDist=7.4});button('Rear',()=>{inspect();goalAngle=PI;goalPitch=.18;goalDist=6.8});if(d.view==='final')button('Drive',()=>setMode('drive'),true);
  let lab=document.createElement('div');lab.className='control-label';lab.textContent='PAINT FINISH';a.append(lab);paintColors.forEach((c,i)=>{let b=document.createElement('button');b.className='swatch'+(i===paintIndex?' active':'');b.style.background='#'+c;b.setAttribute('aria-label',['Graphite','Ocean blue','Crimson','Silver','Emerald'][i]);b.onclick=()=>{inspect();paintIndex=i;M.paint.color=C(c);a.querySelectorAll('.swatch').forEach((el,j)=>el.classList.toggle('active',i===j));dirty=true};a.append(b)})
 }else if(!['cockpit','gift'].includes(d.view)){
  let lab=document.createElement('label');lab.className='control-label';lab.textContent='COMPONENT SEPARATION';lab.htmlFor='separation';a.append(lab);let slider=document.createElement('input');slider.type='range';slider.id='separation';slider.min=0;slider.max=100;slider.value=Math.round(detailSeparation*100);slider.oninput=()=>{inspect();detailSeparation=+slider.value/100;dirty=true};a.append(slider);
  if(['pistons','crank','turbo','gearbox','transfer','diff'].includes(d.view)){let b=button('Pause motion',()=>{inspect();partAnimation=!partAnimation;b.textContent=partAnimation?'Pause motion':'Play motion';dirty=true});}
 }
 if(['cockpit','interior','gift'].includes(d.view)){
  let pairs=document.createElement('div');pairs.className='portrait-pair';pairs.innerHTML='<div class="portrait-person"><img src="./assets/ace-face.webp" alt="Ace"><span>Ace · Driver</span></div><div class="portrait-person"><img src="./assets/leon-logo.webp" alt="Leon logo"><span>Leon · Passenger</span></div>';a.append(pairs);
  button('Both seats',()=>{inspect();goalAngle=.05;goalPitch=.35;goalTarget=[0,1.15,-.07];goalDist=3.1},true);button('Ace',()=>{inspect();goalAngle=.18;goalPitch=.13;goalDist=1.25;goalTarget=[-.39,1.31,-.04]});button('Leon',()=>{inspect();goalAngle=-.18;goalPitch=.13;goalDist=1.25;goalTarget=[.39,1.31,-.04]});button('Cinematic cabin',()=>setView(true));if(d.view==='gift')button('Take the wheel',()=>setMode('drive'),true);
 }
 if(d.note)note(d.note);
 let link=document.createElement('a');link.href=d.source[1];link.target='_blank';link.rel='noopener noreferrer';link.textContent=d.source[0]+' ↗';link.className='source-link';a.append(link);
 resetCamera();photoZoom=1.03;photoPan=[0,0];updatePhoto();dirty=true;
}
function setMode(m){stage='experience';mode=m;$('intro').classList.add('hidden');$('experience').classList.remove('hidden');$('exploreMode').classList.toggle('active',m==='explore');$('driveMode').classList.toggle('active',m==='drive');$('chapterPanel').classList.toggle('hidden',m==='drive');$('chapters').classList.toggle('hidden',m==='drive');$('studioTools').classList.toggle('hidden',m==='drive');$('driveUI').classList.toggle('hidden',m!=='drive');$('viewSwitch').classList.toggle('hidden',m==='drive');$('sceneLabel').textContent=(m==='drive'?'TEST TRACK / LIVE SIMULATION':'STUDIO / INTERACTIVE 3D')+(gpuReady?'':' · COMPATIBILITY');if(m==='explore'){if(state.running)toggleEngine(false);setView(photoMode);resetCamera()}else{$('cinema').classList.add('hidden');canvas.classList.remove('hidden');$('experience').classList.remove('is-cinematic');state.offset=0;keys.clear();holds.clear();toast('Press I or Start engine to begin.')}} 
$('home').onclick=()=>{stage='intro';if(state.running)toggleEngine(false);$('experience').classList.add('hidden');$('intro').classList.remove('hidden')};
$('enter').onclick=()=>setMode('explore');$('exploreMode').onclick=()=>setMode('explore');$('driveMode').onclick=()=>setMode('drive');$('prev').onclick=()=>selectChapter(chapter-1);$('next').onclick=()=>selectChapter(chapter+1);document.querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>selectChapter(chapterData.findIndex(d=>d.area===b.dataset.area)));$('resetCam').onclick=()=>{if(photoMode){photoZoom=1.03;photoPan=[0,0];updatePhoto()}else resetCamera()};$('zoomIn').onclick=()=>{if(photoMode){photoZoom=clamp(photoZoom+.18,1.03,1.72);updatePhoto()}else goalDist=clamp(goalDist*.81,.60,22)};$('zoomOut').onclick=()=>{if(photoMode){photoZoom=clamp(photoZoom-.18,1.03,1.72);updatePhoto()}else goalDist=clamp(goalDist*1.23,.60,22)};
canvas.addEventListener('pointerdown',e=>{if(mode!=='explore')return;drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag||mode!=='explore')return;goalAngle-=.007*(e.clientX-drag.x);goalPitch=clamp(goalPitch+.005*(e.clientY-drag.y),-.08,1.40);drag={x:e.clientX,y:e.clientY}});function endDrag(){drag=null}canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);canvas.addEventListener('wheel',journeyWheel,{passive:false});
window.addEventListener('blur',()=>{keys.clear();holds.clear();document.querySelectorAll('.pedal').forEach(b=>b.classList.remove('active'))});
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(stage!=='experience'||['input','textarea','select'].includes(document.activeElement?.tagName.toLowerCase()))return;if(mode==='drive'&&['w','a','s','d','q','e','c','i',' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);if(!e.repeat){if(k==='i')toggleEngine();if(k==='q')shift(-1);if(k==='e')shift(1);if(k==='c')changeCamera()}}else if(mode==='explore'){if(['arrowleft','arrowup','pageup','arrowright','arrowdown','pagedown'].includes(k)){e.preventDefault();selectChapter(chapter+(['arrowleft','arrowup','pageup'].includes(k)?-1:1))}}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function hold(id,k){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);holds.add(k);b.classList.add('active')});const clear=()=>{holds.delete(k);b.classList.remove('active')};b.addEventListener('pointerup',clear);b.addEventListener('pointercancel',clear);b.addEventListener('lostpointercapture',clear);b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();holds.add(k);b.classList.add('active')}});b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')clear()});b.addEventListener('blur',clear)}
hold('throttle','w');hold('brake','s');hold('leftSteer','a');hold('rightSteer','d');$('shiftUp').onclick=()=>shift(1);$('shiftDown').onclick=()=>shift(-1);$('ignition').onclick=()=>toggleEngine();$('transmission').onclick=()=>{state.manual=!state.manual;$('transmission').textContent=state.manual?'MANUAL':'AUTO';toast(state.manual?'Manual transmission · Q / E to shift':'Automatic transmission')};$('speedPackage').onclick=()=>{maxSpeed=maxSpeed===250?290:250;$('speedPackage').textContent=maxSpeed===250?'250 KM/H LIMIT':'M DRIVER’S · 290';toast(maxSpeed===250?'Standard speed limiter: 250 km/h':'Optional M Driver’s Package: 290 km/h')};$('driveProfile').onclick=()=>{state.profile=(state.profile+1)%3;$('driveProfile').textContent=['COMFORT','SPORT','SPORT PLUS'][state.profile]};$('cameraChange').onclick=changeCamera;
function changeCamera(){state.camera=(state.camera+1)%3;$('cameraChange').textContent=['CHASE VIEW','BONNET VIEW','COCKPIT VIEW'][state.camera]}
function shift(dir){if(!state.running)return;let n=clamp(state.gear+dir,1,8);if(n===state.gear)return;state.gear=n;state.shiftTime=.23;state.rpm=clamp(state.rpm*(dir>0?.69:1.30),900,7400);engineAudio.shift(dir)}
function toggleEngine(force){state.running=typeof force==='boolean'?force:!state.running;$('ignition').classList.toggle('running',state.running);$('ignition').innerHTML='<span class="engine-dot"></span> '+(state.running?'Stop engine':'Start engine');if(state.running){state.rpm=1050;state.gear=1;engineAudio.init();if(!soundChosen)setSound(true);engineAudio.ignition();toast('Engine started · hold W to accelerate')}else{state.rpm=0;state.speed=0;state.gear=1;state.throttle=0;engineAudio.stop()}}
const audioEngine=()=>{
 let ctx,master,osc=[],noise,filter,ngain,starter,windGain,windFilter,exhaustSource,exhaustGain,exhaustMedia,exhaustLoaded=false;const E={enabled:false};
 E.init=()=>{if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}try{ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=0;const compressor=ctx.createDynamicsCompressor();master.connect(compressor);compressor.connect(ctx.destination);filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=350;filter.Q.value=.8;filter.connect(master);for(let i=0;i<4;i++){let o=ctx.createOscillator(),g=ctx.createGain();o.type=['sawtooth','triangle','sine','triangle'][i];o.frequency.value=38*(i+1);g.gain.value=0;o.connect(g);g.connect(filter);o.start();osc.push([o,g])}let buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buf.getChannelData(0),prev=0;for(let i=0;i<data.length;i++){prev=.87*prev+.13*(Math.random()*2-1);data[i]=prev*2}noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;ngain=ctx.createGain();ngain.gain.value=0;let nf=ctx.createBiquadFilter();nf.type='bandpass';nf.frequency.value=165;nf.Q.value=.9;noise.connect(nf);nf.connect(ngain);ngain.connect(filter);windFilter=ctx.createBiquadFilter();windFilter.type='highpass';windFilter.frequency.value=600;windGain=ctx.createGain();windGain.gain.value=0;noise.connect(windFilter);windFilter.connect(windGain);windGain.connect(master);noise.start();exhaustGain=ctx.createGain();exhaustGain.gain.value=0;exhaustGain.connect(master);
 if(location.protocol!=='file:'){fetch('./assets/exhaust-loop.wav').then(r=>{if(!r.ok)throw Error('exhaust unavailable');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(buf=>{exhaustSource=ctx.createBufferSource();exhaustSource.buffer=buf;exhaustSource.loop=true;exhaustSource.connect(exhaustGain);exhaustSource.start();exhaustLoaded=true}).catch(()=>{});}
 else {exhaustMedia=new Audio('./assets/exhaust-loop.wav');exhaustMedia.loop=true;exhaustMedia.preservesPitch=false;exhaustMedia.volume=0;exhaustMedia.play().then(()=>{exhaustLoaded=true}).catch(()=>{});}
 ctx.resume().catch(()=>{})}catch(e){console.warn('Audio unavailable',e)}};
 E.update=(rpm,t,s,run)=>{if(!ctx)return;let now=ctx.currentTime,active=run&&E.enabled;master.gain.setTargetAtTime(active?.58:0,now,.075);let f=Math.max(22,rpm/60*3);let rate=clamp(rpm/1500,.58,3.95);if(exhaustSource){exhaustSource.playbackRate.setTargetAtTime(rate,now,.05);exhaustGain.gain.setTargetAtTime(active?(.46+t*.52):0,now,.08)}if(exhaustMedia){exhaustMedia.playbackRate=rate;exhaustMedia.volume=active?(.22+t*.22):0}for(let i=0;i<osc.length;i++){osc[i][0].frequency.setTargetAtTime(f*[1,.5,2,3][i],now,.045);osc[i][1].gain.setTargetAtTime(active?([.22,.26,.10,.045][i])*(.39+t*.58)*(exhaustLoaded?.6:1):0,now,.07)}filter.frequency.setTargetAtTime(260+rpm*.18+t*1100,now,.06);ngain.gain.setTargetAtTime(active?.12+t*.20:0,now,.07);windGain.gain.setTargetAtTime(active?(s/300)**1.5*.14:0,now,.12);windFilter.frequency.setTargetAtTime(300+s*2.5,now,.13)};
 E.shift=dir=>{if(!ctx||!E.enabled)return;const o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime;o.type='triangle';o.frequency.setValueAtTime(dir>0?130:85,now);o.frequency.exponentialRampToValueAtTime(32,now+.18);g.gain.setValueAtTime(.14,now);g.gain.exponentialRampToValueAtTime(.001,now+.19);o.connect(g);g.connect(master);o.start(now);o.stop(now+.20)};
 E.ignition=()=>{if(!ctx||!E.enabled)return;let o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(20,now);o.frequency.linearRampToValueAtTime(100,now+.45);o.frequency.linearRampToValueAtTime(48,now+.95);g.gain.setValueAtTime(.015,now);g.gain.linearRampToValueAtTime(.2,now+.28);g.gain.exponentialRampToValueAtTime(.001,now+1.1);o.connect(g);g.connect(master);o.start();o.stop(now+1.2)};
 E.stop=()=>E.update(0,0,0,false);return E
};
const engineAudio=audioEngine();
function setSound(on){engineAudio.enabled=on;if(on)engineAudio.init();$('sound').setAttribute('aria-pressed',String(on));$('soundText').textContent=on?'Sound on':'Sound off';$('soundIcon').textContent=on?'◖))':'◖'}
$('sound').onclick=()=>{soundChosen=true;setSound(!engineAudio.enabled);toast(engineAudio.enabled?'Engine audio enabled':'Sound muted')};
const pressed=(...k)=>k.some(x=>keys.has(x)||holds.has(x));
const gearRatios=[5.000,3.200,2.143,1.720,1.313,1.000,.823,.640];let maxSpeed=250;
function updateDrive(dt){let running=state.running,th=running&&pressed('w','arrowup'),br=pressed('s','arrowdown',' '),steer=(pressed('d','arrowright')?1:0)-(pressed('a','arrowleft')?1:0);
 state.throttle=mix(state.throttle,th?1:0,1-Math.exp(-dt*7));state.brake=mix(state.brake,br?1:0,1-Math.exp(-dt*12));state.steer=mix(state.steer,steer,1-Math.exp(-dt*6));state.shiftTime=Math.max(0,state.shiftTime-dt);
 if(running){let load=state.throttle*(1-state.brake),r=gearRatios[state.gear-1],wheelRPM=state.speed*1000/60/2.08,linked=wheelRPM*r*3.154;
 let boost=[.76,1,1.08][state.profile],rpmTarget=clamp(Math.max(900,linked+load*(state.speed<15?2200:130)),900,7200);
 if(state.brake>.35&&state.speed<3)rpmTarget=900+state.throttle*6600;
 state.rpm=mix(state.rpm,state.shiftTime>0?rpmTarget*.78:rpmTarget,1-Math.exp(-dt*(state.shiftTime>0?14:9)));
 if(!state.manual&&state.shiftTime<=0){if(state.rpm>6950&&state.gear<8&&state.throttle>.15)shift(1);else if(state.rpm<2200&&state.gear>1&&state.throttle>.5)shift(-1);else if(state.rpm<1050&&state.gear>1)shift(-1)}
 let acc=(9.8*boost*load*Math.min(1,1.1*r)*(1-Math.pow(state.speed/maxSpeed,1.9)))*(state.shiftTime>0?.14:1);
 if(state.manual&&state.rpm>7160)acc*=.06;
 state.speed=clamp(state.speed+(acc-state.brake*15.5-(.23+state.speed*.008)*(1-state.throttle))*dt*3.6,0,maxSpeed);
 }else state.speed=0;
 state.offset=clamp(state.offset+state.steer*state.speed/100*dt*1.9,-2.8,2.8);state.distance+=state.speed/3.6*dt;state.best=Math.max(state.best,state.speed);
 $('speed').textContent=String(Math.round(state.speed)).padStart(3,'0');$('rpm').textContent=Math.round(state.rpm).toLocaleString('en-US');$('rpmFill').style.width=clamp(state.rpm/8000*100,0,100)+'%';$('gear').textContent=running?state.gear:'N';$('driveStatus').textContent=running?(state.shiftTime>0?'SHIFTING':state.rpm>7000?'REDLINE':state.brake>0.4?'BRAKING':(state.throttle>.2?'ACCELERATING':'ENGINE ON')):'ENGINE OFF';$('bestSpeed').textContent='BEST '+Math.round(state.best)+' KM/H';$('throttle').classList.toggle('active',th);$('brake').classList.toggle('active',br);engineAudio.update(state.rpm,state.throttle,state.speed,running);
}
const transform=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m[3]*x+m[7]*y+m[11]*z+m[15]];
const cssColor=c=>'rgb('+c.map(x=>Math.round(clamp(x,0,1)*255)).join(',')+')';
function softwareDraw(o,model){
 const m=o.m, g=o.g,pp=g.points,ix=g.indices,world=[],clip=[], pv=mm(vp,model);
 const near=.055;
 if(o.texture?.ready){let far=transform(model,0,0,0).slice(0,3),n=norm([model[8],model[9],model[10]]);if(dot(n,vsub(cameraPos,far))<=0)return;let cp=[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]].map(([x,y])=>transform(pv,x,y,0));if(cp.some(v=>v[3]<near))return;let scr=cp.map(v=>[(v[0]/v[3]*.5+.5)*swW,(.5-v[1]/v[3]*.5)*swH]);faces.push({scr,z:cp.reduce((q,v)=>q+v[3],0)/4-.045,color:'#121722',textureQuad:o.texture.image,oval:o.texture===aceTexture});return;}
 for(let i=0;i<pp.length;i+=3){world.push(transform(model,pp[i],pp[i+1],pp[i+2]).slice(0,3));clip.push(transform(pv,pp[i],pp[i+1],pp[i+2]))}
 const center=world[0], l1=[-.40,.82,.40],l2=[.58,.60,-.55];
 if(o.m===M.floor)return;
 for(let j=0;j<ix.length;j+=3){
  let a=ix[j],b=ix[j+1],c=ix[j+2], verts=[clip[a],clip[b],clip[c]];
  if(verts.every(v=>v[3]<near))continue;
  let A=world[a],B=world[b],C=world[c],normal=norm(cross(vsub(B,A),vsub(C,A))), mid=vmul(vadd(vadd(A,B),C),1/3), view=norm(vsub(cameraPos,mid));
  if(dot(normal,view)<0){if(!o.doubleSided)continue;normal=vmul(normal,-1)}
  if(!o.doubleSided){let vn=[0,0,0];for(let idx of [a,b,c])for(let k=0;k<3;k++)vn[k]+=g.normals[3*idx+k];let nn=norm([model[0]*vn[0]/(o.s[0]**2)+model[4]*vn[1]/(o.s[1]**2)+model[8]*vn[2]/(o.s[2]**2),model[1]*vn[0]/(o.s[0]**2)+model[5]*vn[1]/(o.s[1]**2)+model[9]*vn[2]/(o.s[2]**2),model[2]*vn[0]/(o.s[0]**2)+model[6]*vn[1]/(o.s[1]**2)+model[10]*vn[2]/(o.s[2]**2)]);if(dot(nn,normal)>.15)normal=nn;}
  let clipped=[];
  for(let v=0;v<3;v++){let x=verts[v],y=verts[(v+1)%3],inside=x[3]>=near,next=y[3]>=near;if(inside)clipped.push(x);if(inside!==next){let t=(near-x[3])/(y[3]-x[3]);clipped.push(x.map((vv,k)=>mix(vv,y[k],t)))}} 
  if(clipped.length<3)continue;
  let scr=clipped.map(v=>[(v[0]/v[3]*.5+.5)*swW,(.5-v[1]/v[3]*.5)*swH]);
  if(scr.length===3&&Math.abs((scr[1][0]-scr[0][0])*(scr[2][1]-scr[0][1])-(scr[1][1]-scr[0][1])*(scr[2][0]-scr[0][0]))<.55)continue;
  if(scr.every(v=>v[0]<0)||scr.every(v=>v[0]>swW)||scr.every(v=>v[1]<0)||scr.every(v=>v[1]>swH))continue;
  let diff=.33+Math.max(0,dot(normal,l1))*.82+Math.max(0,dot(normal,l2))*.45;
  let reflection=vsub(vmul(normal,2*dot(normal,view)),view), spec=Math.pow(Math.max(0,dot(normal,norm(vadd(l1,view)))),mix(8,64,1-m.rough)),fres=Math.pow(1-Math.max(0,dot(normal,view)),2),band=Math.exp(-Math.pow((reflection[1]-.69)*12,2))*.35;
  let col=m.color.map((v,k)=>Math.pow(clamp(v*(diff+m.glow)+m.metal*(band+.04+fres*.12+spec*.4)+(k===2?.025:0),0,1),.83));
  let fog=1-Math.exp(-Math.max(0,Math.hypot(...vsub(cameraPos,mid))-20)*.021);
  col=col.map((v,k)=>mix(v,[.055,.076,.112][k],fog));
  if(m.mode===2)col=m.color.map((v,k)=>mix(v*.80,[.055,.076,.112][k],fog));
  if(m.mode===3)col=m.color;
  faces.push({scr,z:clipped.reduce((sum,v)=>sum+v[3],0)/clipped.length,color:cssColor(col),image:o.texture?.ready&&clipped.length===3?o.texture.image:null,uv:o.texture?.ready&&g.uvs&&clipped.length===3?[a,b,c].map(i=>g.uvs.slice(i*2,i*2+2)):null});
 }
}
function draw(o,parent=I(),override=null){let m=o.m,model=mm(parent,tr(o.p,o.r,o.s));if(!gpuReady){if(ctx2)softwareDraw(o,model);return}gl.uniformMatrix4fv(uni.uM,false,model);gl.uniform3fv(uni.uColor,m.color);gl.uniform1f(uni.uMetal,m.metal);gl.uniform1f(uni.uRough,m.rough);gl.uniform1f(uni.uGlow,m.glow);gl.uniform1f(uni.uMode,m.mode);gl.uniform1f(uni.uAlpha,m.alpha);gl.uniform1f(uni.uTextured,o.texture?.ready&&o.texture.glTex?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,o.texture?.ready&&o.texture.glTex?o.texture.glTex:neutralTex);gl.uniform1i(uni.uTexture,0)
 if(o.doubleSided)gl.disable(gl.CULL_FACE);else gl.enable(gl.CULL_FACE);gl.bindBuffer(gl.ARRAY_BUFFER,o.g.pos);gl.vertexAttribPointer(attr.aPos,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(attr.aPos);gl.bindBuffer(gl.ARRAY_BUFFER,o.g.nor);gl.vertexAttribPointer(attr.aNormal,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(attr.aNormal);if(o.g.uv){gl.bindBuffer(gl.ARRAY_BUFFER,o.g.uv);gl.enableVertexAttribArray(attr.aUV);gl.vertexAttribPointer(attr.aUV,2,gl.FLOAT,false,0,0)}else{gl.disableVertexAttribArray(attr.aUV);gl.vertexAttrib2f(attr.aUV,0,0)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.g.idx);gl.drawElements(gl.TRIANGLES,o.g.indices.length,gl.UNSIGNED_SHORT,0)}
let wheelSpin=0,explodedActual=0,dirty=true,lastDraw=0;document.addEventListener('click',()=>dirty=true);document.addEventListener('input',()=>dirty=true);window.addEventListener('resize',()=>dirty=true);
let detailMoving=true;
function drawJourney(t,dt){
 const d=chapterData[chapter],v=d.view,a=detailSeparation,lerp=1-Math.exp(-dt*5.2);detailMoving=false;const transformCache={};
 function transformFor(id,offset=[0,0,0]){if(transformCache[id])return transformCache[id];let wanted=offset.map(x=>x*a),old=detailMotion[id]||[0,0,0],now=old.map((x,i)=>mix(x,wanted[i],lerp));detailMotion[id]=now;if(now.some((x,i)=>Math.abs(x-wanted[i])>.003))detailMoving=true;return transformCache[id]=T(...now)}
 function shell(parts,offsets={}){for(let o of car){if(!parts.includes(o.part))continue;draw(o,transformFor('car:'+o.part,offsets[o.part]||[0,0,0]))}}
 function occupants(off=[0,0,0]){let m=transformFor('people',off);for(let o of people)draw(o,m)}
 function wheelSet(spread=0){for(let w of wheels){let m=mm(transformFor('wheel:'+w.s+':'+w.z,[w.s*spread,.04*spread,w.z*spread*.35]),T(...w.pos));for(let o of w.list)draw(o,m)}}
 function list(name,offset=[0,0,0],animate=false){
  let l=engineering[name];if(!l)return;let p=transformFor('detail:'+name,offset);
  if(animate&&partAnimation&&name==='crank')p=mm(p,mm(T(0,.495,1.27),mm(Rz(t*1.9),T(0,-.495,-1.27))));
  for(let o of l){
   let m=p;
   if(animate&&partAnimation&&name==='pistons'&&o.motion!==undefined)m=mm(p,T(0,.047*Math.sin(t*3.3+o.motion*TAU/3),0));
   if(animate&&partAnimation&&name==='turboWheels'){let z=o.p[2]<1.27?.99:1.55;m=mm(p,mm(T(0,.82,z),mm(Rx(t*5),T(0,-.82,-z))))}
   if(animate&&partAnimation&&['gearInternals','transferClutch','diffGear'].includes(name)&&o.g!==G.box){let c=o.p;m=mm(p,mm(T(...c),mm(name==='diffGear'?Rx(t*1.8):Rz(t*1.8),T(...c.map(x=>-x)))))}
   draw(o,m);
  }
 }
 const body=['front','rear','body','cabin','chassis','transmission','interior'];
 const engine=['block','pistons','crank','head','cover','turboHousing','turboWheels','manifold','intake','fuel','radiator','oil'];
 const power=['gearCase','gearInternals','transferCase','transferClutch','shafts','diffCase','diffGear','exhaust'];
 if(v==='full'||v==='final'){shell(body);wheelSet();return}
 if(v==='nose'){
   shell(['front','chassis'],{front:[0,.16,.62],chassis:[0,-.07,-.14]});list('radiator',[0,0,-.12]);return;
 }
 if(v==='shell'){
   shell(body,{front:[0,.30,1.08],rear:[0,.30,-1.00],body:[0,1.35,0],cabin:[0,1.94,0],interior:[0,.44,0],transmission:[0,-.04,-.26]});
   wheelSet(.43);list('block',[0,.38,.13]);list('cover',[0,.48,.13]);list('turboHousing',[0,.38,.13]);list('radiator',[0,.13,.28]);occupants([0,.40,0]);return;
 }
 if(v==='cockpit'||v==='interior'||v==='gift'){
   // Cabin cutaway leaves both front seats unobstructed.
   let cabinOffset=v==='interior'?[0,.25,0]:[0,0,0];shell(['interior'],{interior:cabinOffset});occupants(v==='interior'?[0,.31,-.19]:[0,0,0]);return;
 }
 if(v==='chassis'){
   shell(['chassis'],{chassis:[0,-.09,0]});wheelSet(.32);
   for(let name of power)list(name,name==='gearCase'?[0,.14,0]:name==='gearInternals'?[0,.25,0]:[0,.02,0]);return;
 }
 if(v==='wheel'||v==='brake'){
   if(v==='wheel'){list('tyre',[.75,0,0]);list('rim',[.39,0,0]);list('rotor',[-.05,0,0]);list('caliper',[-.18,0,.06]);list('hub',[-.46,0,0])}
   else {list('rotor',[0,0,0]);list('caliper',[.18,.08,.43]);list('hub',[-.38,0,0])}return;
 }
 if(v==='frontSusp'||v==='rearSusp'){list(v,[0,0,0]);let m=transformFor('susp:wheel',[.65,0,0]);for(let o of engineering.hub)draw(o,mm(m,T(.21,-.25,0)));for(let o of engineering.rotor)draw(o,mm(m,T(.25,-.25,0)));return}
 if(v==='engine'){
   const off={block:[0,0,0],pistons:[0,.23,0],crank:[0,-.22,0],head:[0,.48,0],cover:[0,.69,0],turboHousing:[.30,.03,0],turboWheels:[.43,.03,0],manifold:[.18,.04,0],intake:[-.29,.07,0],fuel:[-.14,.48,0],radiator:[0,0,.24],oil:[0,-.15,0]};
   for(let name of engine)list(name,off[name]);return;
 }
 if(v==='block'){list('block');list('head',[0,.38,0]);return}
 if(v==='pistons'){list('block',[0,-.36,0]);list('pistons',[0,.40,0],true);list('crank',[0,-.14,0]);return}
 if(v==='crank'){list('crank',[0,.12,0],true);list('pistons',[0,.62,0]);return}
 if(v==='head'){list('head',[0,.10,0]);list('cover',[0,.45,0]);return}
 if(v==='turbo'){list('manifold',[-.18,0,0]);list('turboHousing',[.02,0,0]);list('turboWheels',[.34,0,0],true);return}
 if(v==='intake'){list('intake',[-.12,.10,0]);list('block',[.25,-.15,0]);return}
 if(v==='fuel'){list('head',[.17,-.26,0]);list('fuel',[-.10,.21,0]);return}
 if(v==='thermal'){list('radiator',[0,.15,.16]);list('oil',[0,-.02,-.17]);list('block',[0,.12,-.15]);return}
 if(v==='gearbox'){list('gearCase',[-.33,-.12,0]);list('gearInternals',[.18,.16,0],true);return}
 if(v==='transfer'){list('transferCase',[-.43,0,0]);list('transferClutch',[.34,.05,0],true);return}
 if(v==='diff'){list('diffCase',[-.39,0,0]);list('diffGear',[.26,0,0],true);return}
 if(v==='exhaust'){list('exhaust',[0,.08,0]);list('radiator',[0,.05,.18]);return}
}
function render(t,dt){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const ratio=gpuReady?Math.min(devicePixelRatio||1,mobile?1.35:1.6):Math.min(1,900/w);if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);if(gpuReady)gl.viewport(0,0,canvas.width,canvas.height)}
 let cam,lookAt,aspect=canvas.width/canvas.height,proj,driving=mode==='drive';
 if(!driving){
  angle=mix(angle,goalAngle,1-Math.exp(-dt*5));pitch=mix(pitch,goalPitch,1-Math.exp(-dt*5));dist=mix(dist,goalDist,1-Math.exp(-dt*5));target=target.map((x,i)=>mix(x,goalTarget[i],1-Math.exp(-dt*5)));
  cam=[target[0]+Math.sin(angle)*Math.cos(pitch)*dist,target[1]+Math.sin(pitch)*dist,target[2]+Math.cos(angle)*Math.cos(pitch)*dist];
  lookAt=target.slice();proj=persp(rad(mobile?47:40),aspect,.045,180);
  // Lens shift keeps the 3D scene away from the chapter copy.
  if(mobile)proj[9]=-.29;else{proj[8]=-.33;proj[9]=-.12;}
 }else{
  const x=state.offset;
  if(state.camera===0){cam=[x*.75+2.4,2.95,-7.0];lookAt=[x,.80,1.5]}
  else if(state.camera===1){cam=[x,1.31,1.23];lookAt=[x+state.steer*.65,1.05,25]}
  else {cam=[x-.39,1.30,-.10];lookAt=[x-.39+state.steer*.40,1.16,20]}
  proj=persp(rad(state.camera===0?57:68),aspect,.045,190);if(mobile)proj[9]=-.18;else if(state.camera===0)proj[9]=-.15;
 }
 cameraPos=cam;vp=mm(proj,look(cam,lookAt));if(gpuReady){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(uni.uVP,false,vp);gl.uniform3fv(uni.uEye,cam);gl.disable(gl.CULL_FACE)}else if(ctx2){swW=canvas.width;swH=canvas.height;faces=[];let bg=ctx2.createLinearGradient(0,0,0,swH);bg.addColorStop(0,'#101823');bg.addColorStop(.48,'#26323e');bg.addColorStop(.52,'#151e28');bg.addColorStop(1,'#0c1016');ctx2.fillStyle=bg;ctx2.fillRect(0,0,swW,swH);if(!driving){let p=transform(vp,0,.02,0),x=(p[0]/p[3]*.5+.5)*swW,y=(.5-p[1]/p[3]*.5)*swH;ctx2.save();ctx2.translate(x,y);ctx2.scale(1,.26);let g=ctx2.createRadialGradient(0,0,10,0,0,swW*.34);g.addColorStop(0,'#000c');g.addColorStop(1,'#0000');ctx2.fillStyle=g;ctx2.fillRect(-swW,-swW,swW*2,swW*2);ctx2.restore()}}
 if(driving){
  for(let i=0;i<stripes.length;i++){let z=-50+i*8;stripes[i].p[2]=-50+((z+50-state.distance)%180+180)%180}
  for(let i=0;i<rails.length;i++){let z=-50+Math.floor(i/4)*8;rails[i].p[2]=-50+((z+50-state.distance)%180+180)%180}
  for(let i=0;i<lamps.length;i++){let z=-36+Math.floor(i/2)*22;for(let l of lamps[i])l.p[2]=-36+((z+36-state.distance)%176+176)%176}
  for(let o of track){if(!gpuReady&&o.m===M.land)continue;if(!gpuReady&&o.p[2]>65&&o.m!==M.road&&o.m!==M.grass)continue;draw(o)}let p=tr([state.offset,0,0],[0,state.steer*.03,0]);wheelSpin-=state.speed/3.6/.407*dt;
  for(let o of car){if(state.camera===2&&['cabin','front','body','rear'].includes(o.part))continue;if(state.camera===1&&o.part==='cabin')continue;draw(o,p)}
  
  if(state.camera===2){for(let o of car)if(o.part==='interior'){} } // dashboard & steering already drawn
  if(state.camera===0)for(let o of people)draw(o,p);
  for(let w of wheels){let m=mm(p,tr(w.pos,[wheelSpin,w.z>0?state.steer*.12:0,0]));for(let o of w.list)draw(o,m)}
 }else{
  for(let o of studio)if(gpuReady||o.m!==M.floor)draw(o);
  drawJourney(t,dt);

 }
 if(!gpuReady&&ctx2){faces.sort((a,b)=>b.z-a.z);for(let f of faces){if(f.textureQuad){let d=f.scr,[x,y]=d[0],u=[d[1][0]-x,d[1][1]-y],v=[d[3][0]-x,d[3][1]-y];ctx2.save();ctx2.transform(u[0],u[1],v[0],v[1],x,y);if(f.oval){ctx2.beginPath();ctx2.ellipse(.5,.5,.5,.5,0,0,TAU);ctx2.clip()}ctx2.drawImage(f.textureQuad,0,0,1,1);ctx2.restore();continue}ctx2.beginPath();ctx2.moveTo(...f.scr[0]);for(let i=1;i<f.scr.length;i++)ctx2.lineTo(...f.scr[i]);ctx2.closePath();ctx2.fillStyle=f.color;ctx2.strokeStyle=f.color;ctx2.lineWidth=.38;ctx2.fill();ctx2.stroke();if(f.image&&f.uv){let q=f.uv.map(v=>[v[0]*f.image.width,v[1]*f.image.height]),d=f.scr;let [x0,y0]=q[0],[x1,y1]=q[1],[x2,y2]=q[2],det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(det)>1e-5){let [X0,Y0]=d[0],[X1,Y1]=d[1],[X2,Y2]=d[2],a=((X1-X0)*(y2-y0)-(X2-X0)*(y1-y0))/det,b=((Y1-Y0)*(y2-y0)-(Y2-Y0)*(y1-y0))/det,c=((X2-X0)*(x1-x0)-(X1-X0)*(x2-x0))/det,e=((Y2-Y0)*(x1-x0)-(Y1-Y0)*(x2-x0))/det;ctx2.save();ctx2.clip();ctx2.transform(a,b,c,e,X0-a*x0-c*y0,Y0-b*x0-e*y0);ctx2.drawImage(f.image,0,0);ctx2.restore()}}}}
}
function loop(now){let dt=last?Math.min(.25,(now-last)/1000):.016;last=now;frame++;if(stage==='experience'){if(mode==='drive')updateDrive(dt);if((gpuReady||ctx2)&&(mode==='drive'||!photoMode)&&(mode==='drive'||dirty||Math.abs(goalAngle-angle)+Math.abs(goalPitch-pitch)+Math.abs(goalDist-dist)+goalTarget.reduce((sum,v,i)=>sum+Math.abs(v-target[i]),0)>.005||detailMoving||chapterData[chapter].view==='pistons'&&partAnimation||['crank','turbo','gearbox','transfer','diff'].includes(chapterData[chapter].view)&&partAnimation)&& (gpuReady||now-lastDraw>45)){dirty=false;let renderDt=Math.min(.25,(now-lastDraw)/1000)||.016;lastDraw=now;render(now/1000,renderDt)}}requestAnimationFrame(loop)}
window.addEventListener('resize',()=>{let was=mobile;mobile=innerWidth<=760;if(was!==mobile)resetCamera()});selectChapter(0);resetCamera(true);setView(false);requestAnimationFrame(loop);
})();
