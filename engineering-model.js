// Original engineering meshes: educational component studies, not BMW CAD.
window.M4BuildEngineering = ({G,M,mat,radial,geom,box,ell,cyl,rod,obj,loft,PI,TAU,norm,cross,vsub,vadd,vmul,gpuReady}) => {
const parts={};let cur=''; const group=name=>{cur=name;return parts[name]??(parts[name]=[])};
const L=()=>parts[cur];
const steel=mat('a9b3bd',.88,.26), machined=mat('7c8792',.92,.35), cast=mat('474d54',.72,.55), black=mat('252a2f',.72,.43), gasket=mat('b1a988',.71,.54), bolt=mat('d1d7dc',.9,.23), copper=mat('b88a50',.82,.38), blue=mat('345d9f',.82,.30), red=mat('8c2437',.71,.35), gold=mat('9b7850',.7,.39), dark=mat('13181e',.43,.65);
const B=(m,p,s,r=[0,0,0])=>box(L(),m,p,s,r,cur), E=(m,p,s,r=[0,0,0])=>ell(L(),m,p,s,r,cur), C=(m,p,s,r=[0,0,0])=>cyl(L(),m,p,s,r,cur), R=(m,a,b,d)=>rod(L(),m,a,b,d,cur), O=(g,m,p,s=[1,1,1],r=[0,0,0])=>obj(L(),g,m,p,s,r,cur);
const V=[0,0,PI/2], Z=[0,PI/2,0], X=[0,0,0];
function ring(rOuter,rInner,depth,steps=48){const h=depth/2;return radial([[-h,rInner],[-h,rOuter],[h,rOuter],[h,rInner],[-h,rInner]],steps)}
function gear(radius,inner,depth,teeth){const n=teeth*4,p=[],idx=[];let profiles=[[-depth/2,0],[-depth/2,1],[depth/2,1],[depth/2,0],[-depth/2,0]];for(let [x,outer] of profiles)for(let j=0;j<n;j++){let a=j/n*TAU,r=outer?radius*(j%4===0||j%4===3?.89:1):inner;p.push(x,r*Math.cos(a),r*Math.sin(a))}for(let k=0;k<4;k++)for(let j=0;j<n;j++){let a=k*n+j,b=k*n+(j+1)%n,c=a+n,d=b+n;idx.push(a,b,c,b,d,c)}return geom(p,idx)}
const nut=radial([[-.5,0],[-.5,.5],[.5,.5],[.5,0]],6);
function hex(p,axis=V,s=.033,m=bolt){return O(nut,m,p,[s*.57,s,s],axis)}
function pipe(points,r,m=steel,steps=gpuReady?10:6){let p=[],ix=[];for(let i=0;i<points.length;i++){let q=points[i],t=norm(vsub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)])),a=norm(cross(t,Math.abs(t[1])>.85?[1,0,0]:[0,1,0])),b=cross(t,a);for(let j=0;j<steps;j++){let angle=j/steps*TAU;p.push(...vadd(q,vadd(vmul(a,r*Math.cos(angle)),vmul(b,r*Math.sin(angle)))))}}for(let i=0;i<points.length-1;i++)for(let j=0;j<steps;j++){let a=i*steps+j,b=i*steps+(j+1)%steps,c=a+steps,d=b+steps;ix.push(a,b,c,b,d,c)}return O(geom(p,ix),m,[0,0,0])}
function spring(x,y,z,r,height,turns,m=blue,th=.013){let n=turns*(gpuReady?18:10),p=[];for(let i=0;i<=n;i++){let a=i/n*TAU*turns;p.push([x+r*Math.cos(a),y+height*i/n,z+r*Math.sin(a)])}return pipe(p,th,m,8)}
function flanges(x,y,z,r,d,axis=Z,m=steel){O(ring(r,r*.57,d),m,[x,y,z],[1,1,1],axis)}
const zs=Array.from({length:6},(_,i)=>.82+i*.18);

// Spatially separated S58 block, internals and intake/exhaust systems.
group('block');
for(let s of [-1,1]){
 B(cast,[s*.263,.70,1.27],[.093,.40,1.18]);
 B(machined,[s*.29,.93,1.27],[.11,.035,1.21]);
 B(machined,[s*.29,.49,1.27],[.115,.052,1.20]);
 for(let i=0;i<9;i++){B(cast,[s*.323,.70,.75+i*.13],[.030,.33,.045]);hex([s*.31,.956,.76+i*.125],V,.025)}
}
for(let z of [.69,1.85])B(cast,[0,.70,z],[.59,.40,.085]);
const bore=ring(.085,.070,.31,48),deck=ring(.093,.070,.031,48);
for(let z of zs){O(bore,machined,[0,.745,z],[1,1,1],V);O(deck,steel,[0,.912,z],[1,1,1],V);
 for(let s of [-1,1]){B(cast,[s*.174,.75,z],[.19,.29,.083]);hex([s*.156,.935,z],V,.027);O(ring(.028,.018,.014),black,[s*.157,.94,z],[1,1,1],V)}
 if(z!==zs.at(-1))B(steel,[0,.905,z+.09],[.44,.028,.015]);}
B(black,[0,.48,1.27],[.50,.045,1.20]);
group('pistons');
const pBody=radial([[-.055,.062],[-.05,.075],[-.028,.075],[-.027,.069],[-.019,.069],[-.018,.075],[-.008,.075],[-.007,.068],[.001,.068],[.002,.075],[.040,.075],[.050,.067],[.050,0]],48);
for(let i=0;i<zs.length;i++){let z=zs[i], y=.83;
 const a=O(pBody,steel,[0,y,z],[1,1,1],V);a.motion=i;
 for(let j=0;j<3;j++){let r=O(ring(.076,.067,.009),black,[0,y-.024+j*.016,z],[1,1,1],V);r.motion=i}
 let pin=C(machined,[0,y-.040,z],[.142,.046,.046]);pin.motion=i;
 let con=O(ring(.036,.023,.027),steel,[0,y-.090,z],[1,1,1],Z);con.motion=i;
 let stem=R(machined,[0,y-.105,z],[0,y-.258,z],.036);stem.motion=i;
 let eye=O(ring(.052,.033,.038),machined,[0,y-.275,z],[1,1,1],Z);eye.motion=i;}
group('crank');
for(let i=0;i<=6;i++){let z=.725+i*.18;C(steel,[0,.495,z],[.085,.075,.075],Z);O(ring(.061,.034,.028),black,[0,.495,z],[1,1,1],Z)}
for(let i=0;i<6;i++){let z=zs[i],a=i%3*TAU/3,dx=Math.cos(a)*.067,dy=Math.sin(a)*.067;
 C(steel,[dx,.495+dy,z],[.088,.067,.067],Z);
 for(let k of [-1,1]){E(machined,[-dx*.56,.495-dy*.56,z+k*.055],[.19,.125,.039],[0,0,a]);R(machined,[0,.495,z+k*.055],[dx,.495+dy,z+k*.055],.075)}
}
C(steel,[0,.495,.58],[.24,.073,.073],Z);C(steel,[0,.495,1.93],[.18,.087,.087],Z);O(gear(.117,.035,.035,32),machined,[0,.495,.55],[1,1,1],Z);
group('head');
for(let s of [-1,1]){B(cast,[s*.228,1.015,1.27],[.115,.14,1.17]);B(steel,[s*.24,.956,1.27],[.105,.034,1.21]);for(let i=0;i<8;i++)hex([s*.26,1.097,.76+i*.144],V,.029)}
for(let z of zs){O(ring(.085,.068,.028),gasket,[0,.968,z],[1,1,1],V);for(let s of [-1,1])for(let dz of [-.042,.042]){
 let x=s*.068,zz=z+dz;C(steel,[x,1.035,zz],[.145,.019,.019],V);C(machined,[x,.970,zz],[.024,.047,.047],V);
 spring(x,1.006,zz,.022,.077,4,steel,.005);C(steel,[x,1.098,zz],[.016,.05,.05],V);
}}
for(let s of [-1,1]){C(steel,[s*.108,1.143,1.27],[1.18,.042,.042],Z);
 for(let z of zs)for(let dz of [-.044,.044])E(machined,[s*.108,1.143,z+dz],[.073,.057,.041],[0,0,s*.35]);
 O(gear(.092,.022,.026,28),gold,[s*.108,1.14,.665],[1,1,1],Z);
 for(let z of [.74,1.11,1.45,1.79])B(cast,[s*.108,1.14,z],[.095,.065,.040]);
}
group('cover');
B(black,[0,1.211,1.27],[.48,.084,1.16]);B(cast,[0,1.262,1.27],[.38,.045,1.10]);B(steel,[0,1.287,1.27],[.07,.016,.83]);for(let s of [-1,1])for(let z of zs){B(black,[s*.182,1.29,z],[.065,.020,.115]);hex([s*.236,1.262,z],V,.028)}
C(black,[-.13,1.31,.82],[.055,.112,.112],V);

// Two same-side turbo units with separately modeled compressor wheels.
for(let k=0;k<2;k++){let z=.99+k*.56,x=.43,y=.82;group('turboHousing');
 E(cast,[x,y,z],[.27,.30,.28]);O(ring(.147,.112,.07),machined,[x+.110,y,z]);O(ring(.106,.074,.045),gold,[x-.113,y,z]);
 C(copper,[x-.04,y-.12,z],[.12,.084,.084]);pipe([[x,y+.14,z],[x+.08,y+.19,z+.07],[x+.18,y+.19,z+.12]],.056,machined);
 for(let j=0;j<6;j++){let a=j/6*TAU;hex([x+.145,y+.13*Math.cos(a),z+.13*Math.sin(a)],X,.025)}
 group('turboWheels');
 C(steel,[x+.17,y,z],[.14,.048,.048]);C(steel,[x+.18,y,z],[.032,.14,.14]);C(gold,[x-.15,y,z],[.040,.13,.13]);
 for(let j=0;j<12;j++){let a=j/12*TAU;B(steel,[x+.203,y+.058*Math.cos(a),z+.058*Math.sin(a)],[.045,.085,.016],[a+.31,0,0]);B(gold,[x-.18,y+.051*Math.cos(a),z+.051*Math.sin(a)],[.034,.076,.016],[a-.21,0,0])}
 group('manifold');for(let i=k*3;i<k*3+3;i++){let q=zs[i];pipe([[.26,1.024,q],[.35,.985,q],[.43,.91,q],[.44,.86,z]],.032,copper)} 
 B(cast,[.275,1.025,z],[.06,.095,.49]);}
group('intake');
B(black,[-.37,1.00,1.29],[.19,.19,1.03]);for(let z of zs){pipe([[-.26,1.02,z],[-.42,1.02,z],[-.45,1.13,z],[-.58,1.13,z]],.042,black)}
B(machined,[-.63,1.145,1.30],[.24,.20,.65]);B(cast,[-.63,1.26,1.3],[.25,.025,.65]);
for(let i=0;i<16;i++)B(steel,[-.63,1.026,1.005+i*.038],[.21,.014,.012]);
pipe([[-.58,1.12,1.65],[-.69,1.04,1.83],[-.49,.87,1.96],[-.22,.87,1.96]],.071,black);
group('fuel');
C(steel,[-.16,1.12,1.27],[1.05,.052,.052],Z);C(gold,[-.16,1.12,.70],[.09,.083,.083],Z);
E(machined,[-.20,1.09,.64],[.20,.20,.18]);for(let z of zs){C(gold,[-.16,1.12,z],[.045,.070,.070],Z);pipe([[-.16,1.12,z],[-.08,1.14,z],[0,1.10,z]],.012,steel);C(machined,[0,1.07,z],[.095,.035,.035],V);C(gold,[0,1.123,z],[.031,.059,.059],V)}
group('radiator');
for(let z of [1.99,2.125]){B(machined,[0,.67,z],[1.09,.35,.062]);B(black,[-.55,.67,z],[.08,.38,.10]);B(black,[.55,.67,z],[.08,.38,.10]);for(let i=0;i<21;i++)B(steel,[0,.505+i*.016,z+.037],[1.0,.005,.011]);for(let i=0;i<8;i++)B(cast,[-.45+i*.128,.67,z+.043],[.014,.33,.01])}
for(let s of [-1,1]){pipe([[s*.53,.76,2.0],[s*.64,.70,1.79],[s*.53,.69,1.23],[s*.31,.78,1.00]],.043,black)}
group('oil');
B(cast,[0,.42,1.28],[.59,.14,1.18]);for(let i=0;i<11;i++)B(machined,[0,.341,.77+i*.10],[.56,.018,.027]);for(let s of [-1,1])for(let j=0;j<8;j++)hex([s*.28,.49,.76+j*.145],V,.024);
E(machined,[.34,.49,1.48],[.22,.21,.22]);pipe([[.34,.49,1.48],[.36,.37,1.20],[.18,.33,1.0]],.026,steel);

// Wheel cutaway models, all in the same central coordinate frame.
group('tyre');O(radial([[-.15,.28],[-.15,.33],[-.12,.39],[-.06,.405],[.06,.405],[.12,.39],[.15,.33],[.15,.28],[-.15,.28]],64),M.rubber,[0,.72,0]);
for(let i=0;i<(gpuReady?48:24);i++){let a=i/(gpuReady?48:24)*TAU;for(let x of [-.095,0,.095])B(dark,[x,.72+.403*Math.cos(a),.403*Math.sin(a)],[.08,.012,.024],[a,0,x<0?.3:-.3])}
group('rim');O(ring(.33,.303,.19),black,[0,.72,0]);O(ring(.333,.306,.026),machined,[.10,.72,0]);
for(let j=0;j<10;j++){let a=j/10*TAU;B(black,[.105,.72+.196*Math.cos(a),.196*Math.sin(a)],[.042,.23,.047],[a,0,0]);B(machined,[.13,.72+.198*Math.cos(a+.05),.198*Math.sin(a+.05)],[.012,.20,.010],[a+.05,0,0])}
C(black,[.11,.72,0],[.09,.17,.17]);C(blue,[.168,.72,0],[.025,.073,.073]);for(let i=0;i<5;i++){let a=i/5*TAU;hex([.165,.72+.058*Math.cos(a),.058*Math.sin(a)],X,.031)}
group('rotor');
O(ring(.274,.101,.042),steel,[0,.72,0]);O(ring(.274,.101,.010),machined,[.03,.72,0]);O(ring(.274,.101,.010),machined,[-.03,.72,0]);O(ring(.108,.055,.096),cast,[0,.72,0]);
for(let i=0;i<30;i++){let a=i/30*TAU;B(cast,[0,.72+.19*Math.cos(a),.19*Math.sin(a)],[.046,.145,.013],[a+.22,0,0]);for(let rr of [.158,.204,.242]){let b=a+rr*.6;C(dark,[.036,.72+rr*Math.cos(b),rr*Math.sin(b)],[.006,.013,.013]);}}
group('caliper');
E(blue,[.02,.72,.242],[.18,.18,.17]);B(blue,[.02,.72,.264],[.20,.14,.085]);for(let s of [-1,1])for(let y of [.673,.72,.767]){C(steel,[s*.081,y,.244],[.04,.046,.046]);hex([s*.099,y,.244],X,.021);}
for(let s of [-1,1])B(copper,[s*.051,.72,.215],[.022,.126,.1]);
group('hub');C(steel,[0,.72,0],[.28,.11,.11]);C(cast,[-.07,.72,0],[.10,.22,.22]);for(let i=0;i<5;i++){let a=i/5*TAU;hex([.04,.72+.072*Math.cos(a),.072*Math.sin(a)],X,.032)}

// Front corner: strut and lower links / rear corner: five distinct links.
for(let rear of [false,true]){group(rear?'rearSusp':'frontSusp');
 B(cast,[-.44,.38,0],[.18,.12,1.04]);B(black,[-.30,.48,0],[.12,.11,.83]);E(machined,[.20,.47,0],[.22,.35,.17]);C(steel,[.24,.47,0],[.24,.13,.13]);
 for(let i=0;i<(rear?5:2);i++){let z=(i-(rear?2:.5))*.19;R(i%2?steel:machined,[-.39,.37+(i%2)*.13,z],[.20,.43+(i%2)*.10,z*.18],.065);E(black,[-.39,.37+(i%2)*.13,z],[.105,.105,.105]);hex([-.39,.44+(i%2)*.13,z],V,.04)}
 if(!rear){R(steel,[.16,.47,0],[.04,1.12,0],.12);R(machined,[.04,1.04,0],[.035,1.29,0],.065);spring(.105,.62,0,.12,.43,6,blue,.019);C(black,[.04,1.11,0],[.06,.30,.30],V);C(steel,[.04,1.26,0],[.045,.24,.24],V);R(steel,[-.5,.55,-.38],[.20,.55,-.02],.042)}
 else{R(steel,[.20,.47,-.12],[.02,1.15,-.12],.085);R(machined,[.02,1.02,-.12],[.01,1.28,-.12],.050);spring(-.18,.46,.17,.135,.50,7,blue,.020);C(black,[-.18,.44,.17],[.05,.31,.31],V);C(black,[-.18,.99,.17],[.05,.31,.31],V)}
}

// Transmission: torque converter, gearsets and cutaway case.
group('gearCase');for(let s of [-1,1]){B(cast,[s*.243,.61,-.12],[.054,.37,1.26]);for(let j=0;j<10;j++)B(machined,[s*.275,.61,-.70+j*.13],[.025,.39,.021]);}
B(cast,[0,.39,-.12],[.53,.068,1.26]);for(let i=0;i<10;i++)hex([-.23+i*.05,.35,.50],V,.026);
group('gearInternals');O(ring(.25,.065,.115),machined,[0,.61,.59],[1,1,1],Z);O(ring(.22,.13,.045),copper,[0,.61,.505],[1,1,1],Z);
for(let i=0;i<16;i++){let a=i/16*TAU;B(copper,[.16*Math.cos(a),.61+.16*Math.sin(a),.535],[.135,.024,.04],[0,0,a+.25])}
C(steel,[0,.61,-.14],[1.50,.064,.064],Z);
for(let i=0;i<4;i++){let z=.33-i*.27;O(gear(.23,.165,.052,44),machined,[0,.61,z],[1,1,1],Z);O(gear(.081,.031,.08,20),gold,[0,.61,z],[1,1,1],Z);
 for(let j=0;j<3;j++){let a=j/3*TAU+i*.25;O(gear(.070,.023,.076,18),steel,[Math.cos(a)*.135,.61+Math.sin(a)*.135,z],[1,1,1],Z);C(steel,[Math.cos(a)*.135,.61+Math.sin(a)*.135,z],[.15,.042,.042],Z)}
 for(let k=0;k<4;k++)O(ring(.19,.13,.011),k%2?copper:steel,[0,.61,z-.08-k*.015],[1,1,1],Z);
}
group('transferCase');E(cast,[0,.56,-.83],[.40,.40,.35]);E(cast,[.27,.56,-.83],[.28,.27,.34]);for(let i=0;i<8;i++){let a=i/8*TAU;hex([.19*Math.cos(a),.56+.19*Math.sin(a),-.64],Z,.025)}
group('transferClutch');C(steel,[0,.56,-.80],[.62,.085,.085],Z);for(let i=0;i<9;i++)O(ring(.16,.065,.022),i%2?copper:steel,[0,.56,-.62-i*.033],[1,1,1],Z);
O(gear(.105,.03,.10,28),steel,[.28,.56,-.83],[1,1,1],Z);O(gear(.15,.04,.10,36),machined,[0,.56,-.83],[1,1,1],Z);
group('shafts');for(let s of [-1,1]){R(steel,[s*.12,.50,-1.43],[s*.95,.46,-1.43],.072);E(machined,[s*.74,.47,-1.43],[.15,.15,.15]);R(steel,[s*.12,.50,1.42],[s*.92,.46,1.42],.069)}
R(steel,[0,.45,-.83],[0,.49,-1.43],.092);R(steel,[.28,.53,-.83],[.28,.43,1.42],.068);
group('diffCase');E(cast,[0,.53,-1.43],[.40,.37,.35]);for(let i=0;i<10;i++){let a=i/10*TAU;hex([.18*Math.cos(a),.53+.18*Math.sin(a),-1.25],Z,.024)}
group('diffGear');O(gear(.19,.11,.074,40),machined,[0,.53,-1.43],[1,1,1],X);O(gear(.085,.025,.068,18),gold,[.0,.53,-1.25],[1,1,1],Z);
for(let s of [-1,1]){C(steel,[s*.13,.53,-1.43],[.31,.09,.09]);O(gear(.10,.035,.056,18),steel,[s*.096,.53,-1.43]);}
group('exhaust');
for(let s of [-1,1]){pipe([[s*.38,.57,1.4],[s*.29,.43,1.08],[s*.25,.36,.47],[s*.27,.36,-.45],[s*.32,.36,-1.36],[s*.52,.42,-1.85],[s*.62,.46,-2.37]],.052,steel);
 E(machined,[s*.26,.38,.78],[.15,.15,.45]);E(s===1?cast:machined,[s*.30,.38,-.85],[.18,.16,.42]);B(machined,[s*.49,.41,-1.84],[.39,.17,.44]);for(let x of [s*.53,s*.72]){O(ring(.072,.051,.20),steel,[x,.44,-2.26],[1,1,1],Z);}}
return parts;
};
