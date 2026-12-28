import * as T from 'three';
import {KEYS,BY,BYSCAN,KNOB,W,H} from './layout.js';
import {capGeometry,capH,Atlas} from './caps.js';
import {preset,puff,loadModel} from './sculpt.js';
import {buildMouse,stepMouse} from './mouse.js';
import {DEFAULT,THEMES,merge} from './state.js';
import * as link from './link.js';
import {createVfx} from './vfx.js';
import {compose} from './wepanel.js';
import {paint,PLACE} from './backdrop.js';
import {createMusic} from './music.js';
import {inkify,inkU,setInk,addHull,lineMat,hullMat} from './ink.js';

const STUDIO=location.search.includes('studio');
export const app={state:merge(DEFAULT,{}),studio:STUDIO,sel:new Set(),onPick:null,onMouseMoved:null,stats:{frames:0}};
window.KC=app;
const wp={shadows:true,scale:1,fps:165}; // chỉnh trong bảng thuộc tính của Wallpaper Engine

// ---------- renderer ----------
const canvas=document.getElementById('c');
const R=new T.WebGLRenderer({canvas,antialias:true});
R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.18;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(14,1,1,600);

{ // môi trường phản chiếu tự dựng: vài tấm softbox, không cần tải ảnh HDR
  const e=new T.Scene(),box=(c,i,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);e.add(m)};
  e.background=new T.Color(.32,.33,.36);
  box('#ffffff',7,-5,9,-5,7,.1,4);box('#dfe8ff',3,7,7,3,3,.1,7);box('#ffffff',2,0,3,-10,14,2,.1);box('#1a1a20',1,0,-6,0,30,.1,30);
  const p=new T.PMREMGenerator(R);scene.environment=p.fromScene(e,.03).texture;scene.environmentIntensity=.62;p.dispose();
}
const sun=new T.DirectionalLight('#fff6ea',2.1);
sun.position.set(-9,22,-11);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-19,right:19,top:13,bottom:-13,near:1,far:60});
sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=3;
scene.add(sun,sun.target);

// ---------- đèn RGB: tính hoàn toàn trong shader, CPU không đụng từng phím ----------
const HITS=12;
const U={uT:{value:0},uRain:{value:0},uFront:{value:0},uK:{value:.4},uN:{value:0},uMode:{value:0},uC1:{value:new T.Color()},uC2:{value:new T.Color()},uB:{value:1},uSp:{value:1},uHit:{value:Array.from({length:HITS},()=>new T.Vector4(0,0,-99,0))},uAud:{value:new Float32Array(32)}};
const GLSL=`
uniform float uT,uB,uSp,uRain,uFront,uK;uniform int uMode,uN;uniform vec3 uC1,uC2;uniform vec4 uHit[${HITS}];uniform float uAud[32];
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
vec3 rgbAt(vec2 p){
  if(uMode==0)return vec3(0.);
  float g=clamp(p.x/${W.toFixed(3)}+.5,0.,1.);
  vec3 base=uRain>.5?hue(.66-g*.58):mix(uC1,uC2,g);
  if(uMode==1)return uC1*uB;
  if(uMode==2)return base*uB;
  if(uMode==3)return hue(fract(p.x*.045+p.y*.03-uT*.12*uSp))*uB;
  if(uMode==4)return base*uB*(.25+.75*(.5+.5*sin(uT*1.4*uSp)));
  if(uMode==7){int i=int(g*31.);float a=uAud[i];float y=1.-clamp(p.y/${H.toFixed(3)}+.5,0.,1.);return mix(uC1,uC2,y)*uB*(.12+1.5*smoothstep(y-.18,y+.05,a));}
  vec3 o=base*.5;
  for(int i=0;i<uN;i++){
    float t=uT-uHit[i].z;if(t>1.6)continue;
    float d=distance(p,uHit[i].xy);if(uMode!=5&&d>2.6)continue;
    float k=uMode==5?exp(-pow((d-t*9.*uSp)*.95,2.))*(1.-t/1.6):exp(-d*d*1.5)*smoothstep(0.,.07,t)*exp(-t*2.6)*1.3;
    o+=mix(uC2,hue(fract(uHit[i].w)),.35*uRain)*k*2.4*uK;
  }
  return o*uB;
}`;
let t0=0;
const clock=()=>performance.now()/1000-t0;
function rebase(){const c=clock();if(c<60||c-lastHit<2)return;t0+=c;lastHit=-9;U.uHit.value.forEach(h=>h.z=-99);vfx.reset()}
const vfx=createVfx(U.uT);vfx.add(scene);
const music=createMusic();app.music=music;
function inject(m,vertex,emissive){
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);inkify(s,vertex.ink,vertex.dark,vertex.flat,vertex.flip);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;'+vertex.head)
      .replace('#include <uv_vertex>','#include <uv_vertex>\n'+(vertex.uv||''))
      .replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvW=(modelMatrix*q).xyz;}');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;'+(vertex.frag||'')+GLSL)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(vertex.surf||''))
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(vertex.metal||''))
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+emissive);
  };
  m.customProgramCacheKey=()=>emissive+(vertex.ink||'')+(vertex.dark||'');
  return m;
}

// ---------- vỏ, plate, bàn ----------
const kb=new T.Group();scene.add(kb);
const lineBack=new T.MeshBasicMaterial({color:'#0b0b0c',side:T.BackSide,visible:false});
const caseMat=inject(new T.MeshStandardMaterial({roughness:.5}),{head:'',dark:`(step(abs(vW.x),${(W/2+.24).toFixed(2)})*step(abs(vW.z),${(H/2+.24).toFixed(2)})*step(nW.y,.5))`},'');
const plateMat=inject(new T.MeshStandardMaterial({roughness:.8}),{head:'',ink:'clamp((dot(rgbAt(vW.xz),vec3(.33))-.3)*1.1,0.,.8)'},'totalEmissiveRadiance+=rgbAt(vW.xz)*.95;');
const ledMat=inject(new T.MeshStandardMaterial({color:'#26272b',roughness:.35}),{head:''},'totalEmissiveRadiance+=rgbAt(vW.xz)*1.7;');
function rounded(p,x0,z0,x1,z1,r){p.moveTo(x0+r,z0);p.lineTo(x1-r,z0);p.quadraticCurveTo(x1,z0,x1,z0+r);p.lineTo(x1,z1-r);p.quadraticCurveTo(x1,z1,x1-r,z1);p.lineTo(x0+r,z1);p.quadraticCurveTo(x0,z1,x0,z1-r);p.lineTo(x0,z0+r);p.quadraticCurveTo(x0,z0,x0+r,z0);return p}
const MX=.43,MZ=.42; // viền vỏ quanh cụm phím
{
  const s=new T.Shape(),X=x=>x-W/2,Z=z=>z-H/2,g=.05;
  rounded(s,X(-MX+.1),Z(-MZ+.1),X(W+MX-.1),Z(H+MZ-.1),.34);
  for(const[a,b,c,d]of[[0,0,1,1],[2,0,6,1],[6.4,0,10.4,1],[10.8,0,14.8,1],[15,0,16,1],[16.15,0,18.15,1],[15,1.275,16,4.275],[16.15,1.275,20.15,6.275]])s.holes.push(rounded(new T.Path(),X(a-g),Z(b-g),X(c+g),Z(d+g),.08));
  const poly=l=>{const p=new T.Path();l.forEach(([x,z],i)=>i?p.lineTo(X(x),Z(z)):p.moveTo(X(x),Z(z)));p.closePath();s.holes.push(p)};
  poly([[-g,1.275-g],[14.75+g,1.275-g],[14.75+g,5.275-g],[15.75+g,5.275-g],[15.75+g,6.275+g],[12.75-g,6.275+g],[12.75-g,5.275+g],[12.5+g,5.275+g],[12.5+g,6.275+g],[-g,6.275+g]]);
  const part=(shape,depth,top,bevel)=>{const e=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:!!bevel,bevelSize:.06,bevelThickness:.06,bevelOffset:-.06,bevelSegments:4,curveSegments:10});e.rotateX(Math.PI/2);e.translate(0,top,0);const f=new T.Mesh(e,caseMat);f.castShadow=f.receiveShadow=true;kb.add(f)};
  part(s,.5,.86); // mặt vỏ có lỗ cho từng cụm phím
  const rim=rounded(new T.Shape(),X(-MX),Z(-MZ),X(W+MX),Z(H+MZ),.42);
  rim.holes.push(rounded(new T.Path(),X(-MX+.16),Z(-MZ+.16),X(W+MX-.16),Z(H+MZ-.16),.3));
  part(rim,.78,.87,true); // viền ngoài bo tròn, nhô nhẹ
  // nét mực quanh vành vỏ, chỉ hiện ở phong cách trắng đen
  const line=(o,r,w,y)=>{const a=rounded(new T.Shape(),X(-MX+o),Z(-MZ+o),X(W+MX-o),Z(H+MZ-o),r);a.holes.push(rounded(new T.Path(),X(-MX+o+w),Z(-MZ+o+w),X(W+MX-o-w),Z(H+MZ-o-w),Math.max(.02,r-w)));const e=new T.ShapeGeometry(a,10);e.rotateX(Math.PI/2);const m=new T.Mesh(e,lineMat);lineMat.side=T.DoubleSide;m.position.y=y;kb.add(m)};
  line(.05,.38,.035,.936);line(.15,.3,.04,.936);
  {const e=new T.ExtrudeGeometry(rounded(new T.Shape(),X(-MX-.07),Z(-MZ-.07),X(W+MX+.07),Z(H+MZ+.07),.48),{depth:.95,bevelEnabled:false,curveSegments:10});e.rotateX(Math.PI/2);e.translate(0,.93,0);const m=new T.Mesh(e,lineBack);kb.add(m)}
  const pl=new T.Mesh(new T.PlaneGeometry(W+.4,H+.4),plateMat);pl.rotation.x=-Math.PI/2;pl.position.y=.42;pl.receiveShadow=true;kb.add(pl);
  const bar=new T.Mesh(new T.CapsuleGeometry(.045,.82,4,10),ledMat);bar.rotation.x=Math.PI/2;bar.position.set(X(1.5),.93,Z(.5));kb.add(bar);
  const dot=new T.Mesh(new T.CapsuleGeometry(.035,.08,4,8),new T.MeshBasicMaterial({color:'#f4f4f6'}));dot.rotation.z=Math.PI/2;dot.position.set(X(16.65),.94,Z(1.14));kb.add(dot);
}
// núm xoay: vành bạc, mặt đen, gân quanh thân
const knob=new T.Group();
{
  const dark=new T.MeshStandardMaterial({color:'#25262a',roughness:.55,metalness:.3}),silver=new T.MeshStandardMaterial({color:'#e6e7ea',roughness:.18,metalness:1});
  const prof=(l,m)=>{const x=new T.Mesh(new T.LatheGeometry(l.map(p=>new T.Vector2(...p)),48),m);x.castShadow=x.receiveShadow=true;knob.add(x)};
  prof([[.62,0],[.62,.5]],dark);prof([[.62,.5],[.645,.52],[.645,.6],[.6,.655],[.53,.67],[.47,.62]],silver);prof([[.47,.62],[.44,.6],[.3,.585],[.001,.58]],dark);
  const rib=new T.InstancedMesh(new T.BoxGeometry(.03,.42,.03),silver,40),m=new T.Matrix4();for(let i=0;i<40;i++){const a=i/40*Math.PI*2;rib.setMatrixAt(i,m.makeRotationY(-a).setPosition(Math.cos(a)*.625,.25,Math.sin(a)*.625))}knob.add(rib);
  const mark=new T.Mesh(new T.CapsuleGeometry(.018,.14,3,8),silver);mark.rotation.x=Math.PI/2;mark.position.set(0,.595,-.33);knob.add(mark);
  knob.position.set(KNOB.x-W/2,.9,KNOB.y-H/2);knob.userData={t:0,down:0,y:0};kb.add(knob);
  const kh=new T.Mesh(new T.CylinderGeometry(.7,.7,.6,40),hullMat);kh.position.y=.28;knob.add(kh);
}
function stepKnob(dt){const u=knob.userData,d=u.t-knob.rotation.y,q=u.down-u.y;if(Math.abs(d)<.002&&Math.abs(q)<.004)return false;knob.rotation.y+=d*Math.min(1,dt*16);u.y+=q*Math.min(1,dt*30);knob.position.y=.9-u.y*.09;if(u.pulse&&u.y>.9){u.down=0;u.pulse=0}return true}
function turnKnob(d){if(d)knob.userData.t-=d*Math.PI/12;else{knob.userData.down=1;knob.userData.pulse=1}lastHit=clock();U.uHit.value[hitI=(hitI+1)%HITS].set(knob.position.x,knob.position.z,lastHit,.1);kick()}
app.turnKnob=turnKnob;
const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-4.1,.5,-3.3],[-4.1,.45,-4.4],[-4.5,.12,-6.4],[-3.7,.1,-9],[-4.2,.1,-20]].map(p=>new T.Vector3(...p))),70,.11,8),caseMat);
cable.castShadow=true;kb.add(cable);
const deskMat=new T.MeshStandardMaterial({roughness:.95,envMapIntensity:.5});
const desk=new T.Mesh(new T.PlaneGeometry(420,270),deskMat);desk.rotation.x=-Math.PI/2;desk.receiveShadow=true;scene.add(desk);
const weave=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),d=x.createImageData(128,128);for(let i=0;i<16384;i++){const X=i%128,Y=i>>7,v=232+((X>>1)+(Y>>1)&1)*9+Math.random()*14;d.data.set([v,v,v,255],i*4)}x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(210,135);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();

// ---------- keycap ----------
const atlas=new Atlas(KEYS,2048);atlas.t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
const capMat=inject(new T.MeshStandardMaterial({map:atlas.t}),{
  flat:'1.',flip:'vD',
  head:'attribute vec4 aUv;attribute vec3 aSurf;varying vec3 vS;varying float vH,vD;',
  uv:'vMapUv=aUv.xy+uv*aUv.zw;vS=aSurf;vH=position.y;vD=(1.-length(instanceMatrix[0].xyz))/.055;',
  frag:'varying vec3 vS;varying float vH,vD;',surf:'roughnessFactor=vS.x;',metal:'metalnessFactor=vS.y;',
},`{float low=1.-smoothstep(0.,.42,vH);totalEmissiveRadiance+=rgbAt(vW.xz)*(low*low*.7+vS.z*(.2+.8*low))*mix(vec3(1.),diffuseColor.rgb,.35);
float ink=clamp((1.-texture2D(map,vMapUv).a)*2.,0.,1.);vec3 L=rgbAt(vW.xz);totalEmissiveRadiance+=L*ink*1.5;diffuseColor.rgb*=1.-ink*min(1.,max(L.r,max(L.g,L.b)))*.75;}`);
const SURF={pbt:[.62,0,0],abs:[.24,0,0],metal:[.3,.95,0],pudding:[.35,0,1]};
export const SURF_NAMES={pbt:'PBT nhám',abs:'ABS bóng',metal:'Kim loại',pudding:'Pudding xuyên LED'};

const K=KEYS.map(k=>({k,y:0,v:0,down:false,hov:0,mesh:null,idx:0,obj:null,objHash:'',hide:false}));
const KB=Object.fromEntries(K.map(o=>[o.k.code,o]));
let capMeshes=[],curProfile='';
const TILT=[.1,.1,.05,0,-.05,-.05],TRAVEL=.27,BASE=.5;
const mtx=new T.Matrix4(),quat=new T.Quaternion(),eul=new T.Euler(),pos=new T.Vector3(),one=new T.Vector3(1,1,1),zero=new T.Vector3(1e-5,1e-5,1e-5);
const isDished=p=>p!='xda'&&p!='sa';
function place(o){
  const k=o.k,y=BASE-o.y*TRAVEL+o.hov*.06,t=isDished(curProfile)?TILT[k.row]:0;
  quat.setFromEuler(eul.set(t,0,0));pos.set(k.cx,y,k.cz);
  o.mesh.setMatrixAt(o.idx,mtx.compose(pos,quat,o.hide?zero:one.setScalar(1-o.y*.055)));o.mesh.instanceMatrix.needsUpdate=true;
  if(o.obj){o.obj.position.set(k.cx,y+o.obj.userData.lift,k.cz);o.obj.rotation.x=t;o.obj.scale.setScalar(1-o.y*.055)}
}
function buildCaps(profile){
  capMeshes.forEach(m=>{kb.remove(m);m.geometry.dispose();m.dispose()});capMeshes=[];curProfile=profile;
  const by={};K.forEach(o=>{const id=o.k.w+'x'+o.k.h+(o.k.code=='Space'?'s':'');(by[id]??=[]).push(o)});
  for(const l of Object.values(by)){
    const k=l[0].k,g=capGeometry(profile,k.w,k.h,k.code=='Space'),m=new T.InstancedMesh(g,capMat,l.length);
    const uv=new Float32Array(l.length*4),sf=new Float32Array(l.length*3);
    l.forEach((o,i)=>{o.mesh=m;o.idx=i;uv.set(atlas.uv(o.k),i*4)});
    g.setAttribute('aUv',new T.InstancedBufferAttribute(uv,4));g.setAttribute('aSurf',new T.InstancedBufferAttribute(sf,3));
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;kb.add(m);capMeshes.push(m);l.forEach(place);
  }
}

// ---------- tài nguyên (ảnh / model người dùng thêm) ----------
const cache=new Map();
export function asset(id){
  if(!id)return Promise.resolve(null);
  if(!cache.has(id))cache.set(id,(async()=>{
    if(id.startsWith('file:')){ // ảnh chọn trong Wallpaper Engine: đọc thành blob để WebGL được phép dùng
      const url='file:///'+id.slice(5),b=await Promise.race([fetch(url).then(r=>r.blob()),new Promise((_,j)=>setTimeout(()=>j(Error('đọc ảnh quá lâu')),5000))]);if(!b.size)throw Error('ảnh rỗng');
      const i=new Image();i.src=URL.createObjectURL(b);await i.decode();const f=Math.min(1,2560/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*f;c.height=i.height*f;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(i.src);return{img:c,name:id};
    }
    const a=await link.loadAsset(id);if(!a)return null;
    if(a.type.startsWith('image/')){const i=new Image();i.src=a.data;await i.decode();return{img:i,name:a.name}}
    const b=atob(a.data.split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
    return{model:await loadModel(u.buffer,a.name),name:a.name};
  })().catch(e=>{console.warn('asset',id,e.message);cache.delete(id);return null}));
  return cache.get(id);
}
app.asset=asset;
function drop(o){if(!o)return;o.removeFromParent();o.traverse(m=>{if(m.isMesh&&!m.userData.shared){m.geometry.dispose();const l=m.material;if(l&&l.map&&m.userData.own)l.map.dispose()}})}

function styleOf(k,s){
  const o=s.keys[k.code]||{},g=s.theme.rows?.[k.row]||(k.code=='Space'&&s.look=='ink'?s.theme.alpha:0)||s.theme[k.g]||s.theme.alpha;
  return{c:o.c||g[0],l:o.l||g[1],t:o.t,nl:o.nl||(s.boardImg?.nl)||false,f:s.font,p:s.legendPos,g:!!s.shine,face:k.code=='Space'&&s.look=='ink'&&!!s.face,img:o.img||null,iz:o.iz??1,ix:o.ix??0,iy:o.iy??0,fit:!!o.fit,b:s.boardImg?{z:s.boardImg.z,x:s.boardImg.x,y:s.boardImg.y,a:s.boardImg.a}:null};
}
async function sculpt(o,d){
  let m=null;
  if(d.k=='preset')m=preset(d.id);
  else{const a=await asset(d.a);if(!a)return null;
    if(d.k=='puff'){if(!a.img)return null;m=puff(a.img,d.h??.3);m.userData.own=true}
    else{if(!a.model)return null;m=a.model.clone();m.traverse(x=>{x.userData={...x.userData,shared:true}})}}
  const g=new T.Group(),top=capH(curProfile)-.03;g.add(m);
  const base=d.k=='preset'?.82:d.k=='puff'?.86:.95;
  m.scale.setScalar(base*(d.s??1));m.rotation.set((d.rx??0)*Math.PI/2,(d.ry??0)*Math.PI/180,(d.rz??0)*Math.PI/2);
  if(d.rx||d.rz){m.updateMatrixWorld(true);m.position.y=-new T.Box3().setFromObject(m).min.y}
  g.userData.lift=(d.full?0:top)+(d.y??0);g.traverse(x=>{if(x.isMesh)x.castShadow=x.receiveShadow=true});addHull(g);
  return g;
}

// ---------- chuột ----------
let mice=[],miceHash='';
async function buildMice(list){
  const h=JSON.stringify(list.map(({x,z,r,s,...o})=>o));
  if(h!==miceHash){
    miceHash=h;
    const next=await Promise.all(list.map(async m=>{
      if(m.a){const a=await asset(m.a);if(a?.model){const g=new T.Group(),i=a.model.clone();i.scale.setScalar(6.5);i.rotation.set((m.rx??0)*Math.PI/2,0,(m.rz??0)*Math.PI/2);i.updateMatrixWorld(true);i.position.y=-new T.Box3().setFromObject(i).min.y;i.traverse(x=>{x.userData={...x.userData,shared:true};if(x.isMesh)x.castShadow=x.receiveShadow=true});g.add(i);return g}}
      return buildMouse(m,ledMat);
    }));
    if(h!==miceHash)return;
    mice.forEach(m=>drop(m));mice=next;mice.forEach(m=>scene.add(m));
  }
  mice.forEach((g,i)=>{const m=app.state.mice[i];if(m)placeMouse(g,m,i)});
  link.want(app.state.mice.length>0||app.state.parallax);
}
const cur={x:.5,y:.5,sx:.5,sy:.5};
function placeMouse(g,m,i){
  const f=i==0&&app.state.follow?1:0,dx=(cur.sx-.5)*2.4*f,dz=(cur.sy-.5)*1.7*f,a=(m.r||0)*Math.PI/180;
  g.position.set(m.x+dx,.02,m.z+dz);g.rotation.y=-a-dx*.03;g.scale.setScalar(m.s||1);
}

// ---------- áp trạng thái: chỉ dựng lại phần thật sự đổi ----------
let applyN=0,deskHash='';
const shadeMat=new T.ShadowMaterial({opacity:.42});let bgTex=null;
async function backdrop(s){
  const t=s.theme,pl=place2(s),flat=s.bg=='desk'&&!s.deskImg,h=JSON.stringify(flat?[t.desk]:[s.bg,s.deskImg,pl,cam.aspect.toFixed(3)]);
  if(h===deskHash)return;deskHash=h;
  const im=s.deskImg?(await asset(s.deskImg))?.img:null;if(h!==deskHash)return;
  bgTex?.dispose();bgTex=null;
  if(flat){deskMat.map=weave;deskMat.color.set(t.desk);desk.material=deskMat;scene.background=new T.Color(t.desk)}
  else{bgTex=new T.CanvasTexture(paint(s.bg,cam.aspect,pl,im));bgTex.colorSpace=T.SRGBColorSpace;desk.material=shadeMat;scene.background=bgTex}
}
export async function apply(s){
  app.state=s;const n=++applyN,t=s.theme;
  caseMat.color.set(t.case);plateMat.color.set(t.plate);cable.visible=s.cable;
  U.uMode.value=({off:0,static:1,gradient:2,wave:3,breath:4,ripple:5,react:6,audio:7})[s.rgb.m]??0;
  U.uC1.value.set(s.rgb.c1);U.uC2.value.set(s.rgb.c2);U.uB.value=s.rgb.b;U.uSp.value=s.rgb.s;U.uRain.value=s.rgb.rain?1:0;U.uK.value=s.rgb.k??.4;vfx.set(s.vfx,s.look=='ink');music.set({m:STUDIO?'off':s.music.m,s:s.music.s,ink:s.look=='ink',light:s.bg=='paper'||s.bg=='desk',c1:s.rgb.c1,c2:s.rgb.c2});
  setInk(s.look=='ink');lineBack.visible=s.look=='ink';
  if(curProfile!==s.profile){buildCaps(s.profile);K.forEach(o=>o.objHash='~')}
  const board=s.boardImg?(await asset(s.boardImg.a))?.img:null;
  const imgs=await Promise.all(KEYS.map(k=>s.keys[k.code]?.img?asset(s.keys[k.code].img):null));
  if(n!==applyN)return;
  let dirty=false;
  K.forEach((o,i)=>{
    const st=styleOf(o.k,s);if(atlas.draw(o.k,st,imgs[i]?.img,board))dirty=true;
    const a=o.mesh.geometry.attributes.aSurf,v=SURF[s.keys[o.k.code]?.m||s.surf]||SURF.pbt;a.setXYZ(o.idx,...v);a.needsUpdate=true;
  });
  if(dirty)atlas.t.needsUpdate=true;
  await backdrop(s);if(n!==applyN)return;
  await Promise.all(K.map(async o=>{
    const d=s.keys[o.k.code]?.sc||null,h=JSON.stringify(d);if(o.objHash===h)return;o.objHash=h;
    const g=d?await sculpt(o,d):null;if(o.objHash!==h)return;
    drop(o.obj);o.obj=g;o.hide=!!(d&&d.full&&g);if(g)kb.add(g);place(o);
  }));
  await buildMice(s.mice);
  fit();shadowDirty=true;kick();
}
app.apply=apply;

// ---------- camera ----------
const orb={a:0,e:0,ta:0,te:0};let fitD=60,cx=0,cz=0;
// dịch khung hình thay vì dịch camera: bàn phím lệch sang bên mà vẫn nhìn thẳng từ trên
function place2(s){const[x,y,f]=PLACE[STUDIO?'center':s.layout]||PLACE.center;return[x+s.view.x*.5,y+s.view.y*.5,f]}
function fit(){
  const s=app.state;let x0=-W/2-MX,x1=W/2+MX,z0=-H/2-MZ,z1=H/2+MZ;
  for(const m of s.mice){x0=Math.min(x0,m.x-2.6);x1=Math.max(x1,m.x+2.6);z0=Math.min(z0,m.z-3.6);z1=Math.max(z1,m.z+3.6)}
  cx=(x0+x1)/2;cz=(z0+z1)/2;const t=Math.tan(cam.fov*Math.PI/360);
  const pad=s.mice.length?1.6:4.6;
  fitD=Math.max((x1-x0+pad)/2/t/cam.aspect,(z1-z0+1.6)/2/t)/s.view.zoom+1;
  const[px,py,frac]=place2(s);
  if(frac&&!s.mice.length)fitD=(W+2*MX)/frac/2/t/cam.aspect/s.view.zoom+1;
  // dải nhạc đi theo bàn phím: rộng bằng nó, nằm ngay trên hoặc dưới
  {const vw=canvas.clientWidth||innerWidth,vh=canvas.clientHeight||innerHeight,sc=vh/2/t/fitD,kw=(W+2*MX)*sc,kh=(H+2*MZ)*sc,mh=vh*.15,x=px*vw-kw/2,up=s.music.pos!='bottom';
   let y=up?py*vh-kh/2-vh*.03-mh:py*vh+kh/2+vh*.05;y=Math.max(8,Math.min(vh-mh-vh*.05,y));music.place(Math.round(x),Math.round(y),Math.round(kw),Math.round(mh))}
  cam.setViewOffset(1000*cam.aspect,1000,-(px-.5)*1000*cam.aspect,-(py-.5)*1000,1000*cam.aspect,1000);
}
const qA=new T.Quaternion(),camE=new T.Euler(),AXX=new T.Vector3(1,0,0),LIM=1.2,lim=x=>T.MathUtils.clamp(x,-LIM,LIM);
// ba góc theo hướng nhìn: e ngửa/chúi, a nghiêng trái/phải, spin xoay tròn. Camera xoay ngược lại quanh bàn phím nên bóng và sáng vẫn khớp
function setCam(){
  const v=app.state.view,par=app.state.parallax&&!STUDIO?1:0,r=Math.PI/180;
  const e=lim(v.tilt*r+orb.e+(cur.sy-.5)*.07*par),a=lim((v.lean||0)*r+orb.a-(cur.sx-.5)*.1*par);
  cam.quaternion.setFromAxisAngle(AXX,-Math.PI/2).multiply(qA.setFromEuler(camE.set(-e,a,(v.spin||0)*r,'XYZ')).invert());
  cam.position.set(0,0,fitD).applyQuaternion(cam.quaternion);cam.position.x+=cx;cam.position.y+=.4;cam.position.z+=cz;
}
// tư thế kéo bằng chuột được nhớ lại cho lần mở sau
const POSE='f99pose';
function savePose(){if(!STUDIO)try{localStorage.setItem(POSE,JSON.stringify([orb.ta,orb.te]))}catch{}}
function resetPose(){orb.ta=orb.te=0;savePose();kick()}
if(!STUDIO)try{const[a,e]=JSON.parse(localStorage.getItem(POSE));if(isFinite(a)&&isFinite(e)){orb.a=orb.ta=lim(a);orb.e=orb.te=lim(e)}}catch{}

// ---------- vòng lặp: đứng yên thì không vẽ khung nào ----------
let ready=false,shN=0,raf=0,last=0,idle=0,shadowDirty=true,lastHit=-9,acc=0;
export function kick(){idle=0;if(!raf){rebase();last=performance.now();raf=requestAnimationFrame(loop)}}
app.kick=kick;
const ambient=()=>['wave','breath','audio'].includes(app.state.rgb.m);
function loop(now){
  raf=requestAnimationFrame(loop);
  const el=now-last,cap=wp.fps||0;
  if(cap&&el<1000/cap-1.5)return;
  let moving=false;const dt=Math.min(.1,el/1000),sub=Math.ceil(dt/.006); // chia nhỏ bước để FPS thấp vẫn đúng tốc độ thật
  // làm mượt con trỏ
  const f=1-Math.exp(-dt*16);for(const[a,b]of[['sx','x'],['sy','y']]){const d=cur[b]-cur[a];if(Math.abs(d)>.0004){cur[a]+=d*f;moving=true}}
  for(const[a,b]of[['a','ta'],['e','te']]){const d=orb[b]-orb[a];if(Math.abs(d)>.0004){orb[a]+=d*Math.min(1,dt*10);moving=true}}
  for(const o of K){
    const t=o.down?1:0,h=o===hover&&!o.down?1:0;if(o.y===t&&!o.v&&o.hov===h)continue;
    if(o.down){o.y+=(1-o.y)*Math.min(1,dt*55);o.v=0;if(o.y>.995)o.y=1}
    else{for(let i=0;i<sub;i++){const q=dt/sub;o.v+=(-1500*o.y-27*o.v)*q;o.y+=o.v*q}if(Math.abs(o.y)<.004&&Math.abs(o.v)<.1)o.y=o.v=0}
    o.hov+=(h-o.hov)*Math.min(1,dt*18);if(Math.abs(o.hov-h)<.01)o.hov=h;
    place(o);moving=shadowDirty=true;
  }
  for(let i=0;i<mice.length;i++){if(stepMouse(mice[i],dt))moving=shadowDirty=true;const m=app.state.mice[i];if(i==0&&m&&app.state.follow){const x=mice[0].position.x,z=mice[0].position.z;placeMouse(mice[0],m,0);if(x!==mice[0].position.x||z!==mice[0].position.z)shadowDirty=true}}
  if(stepKnob(dt))moving=shadowDirty=true;
  const T0=now/1000-t0;U.uT.value=T0;U.uN.value=T0-lastHit<1.7?HITS:0; // giờ của khung hình, không phải giờ chạy lệnh: chuyển động đều từng khung
  if(T0>3600)rebase();
  const fx=(app.state.rgb.m=='ripple'||app.state.rgb.m=='react'||app.state.vfx.m!='off')&&T0-lastHit<1.7;
  if(!moving&&!shadowDirty&&!fx){
    if(ambient()){acc+=el;last=now;if(acc<31)return;acc=0} // đèn chạy nền chỉ cần ~30fps
    else if(++idle>2){cancelAnimationFrame(raf);raf=0;return}
  }else idle=0;
  last=now;setCam();
  if(shadowDirty&&(++shN&1||!moving)){R.shadowMap.needsUpdate=wp.shadows;shadowDirty=false}
  R.render(scene,cam);app.stats.frames++;
  if(app.onFrame)app.onFrame();
}

function resize(){
  const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;
  R.setPixelRatio(Math.min(2,devicePixelRatio)*wp.scale);R.setSize(w,h,false);inkU.uDot.value=Math.max(4,R.domElement.height/1440*7);
  cam.aspect=w/h;cam.updateProjectionMatrix();fit();if(ready)backdrop(app.state).then(kick);kick();
}
new ResizeObserver(resize).observe(canvas);

// ---------- nhận phím và chuột ----------
let hitI=0;
export function press(code,down){
  const o=KB[code];if(!o||o.down===down)return;
  o.down=down;
  if(down){lastHit=clock();U.uHit.value[hitI=(hitI+1)%HITS].set(o.k.cx,o.k.cz,lastHit,(o.k.x*.05+o.k.y*.09)%1);vfx.burst(o.k.cx,o.k.cz+(o.k.h-1)/2,o.k.w,lastHit);
    // phím kế bên nhún nhẹ theo lực nhấn
    if(app.state.vfx.push)for(const q of K)if(q!==o&&!q.down){const d=Math.hypot(Math.max(0,Math.abs(q.k.cx-o.k.cx)-(o.k.w-1)/2),q.k.cz-o.k.cz);if(d<2.7)q.v+=20*Math.exp(-d*1.05)}}
  kick();
}
app.press=press;
const releaseAll=()=>{K.forEach(o=>o.down=false);kick()};
function button(b,d){const m=mice[0]?.userData;if(!m?.L)return;if(b==0)m.tl=d?1:0;if(b==1)m.tr=d?1:0;kick()}
function wheel(d){const m=mice[0]?.userData;if(!m?.L)return;m.spin+=d*.5;kick()}
function cursor(x,y){if(!(app.state.follow&&app.state.mice.length)&&!app.state.parallax)return;cur.x=x;cur.y=y;kick()}
app.cursor=cursor;app.button=button;app.wheel=wheel;
link.on({
  knob:turnKnob,key:(scan,d)=>{if(d&&scan=='E030')turnKnob(1);if(d&&scan=='E02E')turnKnob(-1);if(d&&scan=='E020')turnKnob(0);const k=BYSCAN[scan];if(k)press(k.code,d)},button,wheel,cursor,
  state:s=>{if(STUDIO)return;cache.forEach((p,id)=>p.then(a=>a||cache.delete(id)));base=merge(DEFAULT,s);refresh()},
  close:releaseAll,
});

const ray=new T.Raycaster(),v2=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),-.85),hitP=new T.Vector3();
function point(e,y=.85){const r=canvas.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(v2,cam);plane.constant=-y;return ray.ray.intersectPlane(plane,hitP)}
function keyAt(e){const p=point(e);if(!p)return null;const x=p.x+W/2,z=p.z+H/2;return K.find(o=>x>=o.k.x&&x<o.k.x+o.k.w&&z>=o.k.y&&z<o.k.y+o.k.h)||null}
function mouseAt(e){const p=point(e,1.2);if(!p)return-1;return mice.findIndex(g=>Math.abs(p.x-g.position.x)<1.8*g.scale.x&&Math.abs(p.z-g.position.z)<3.3*g.scale.x)}
let hover=null,drag=null;
canvas.addEventListener('pointermove',e=>{
  // nhấn vào phím rồi kéo đi: chuyển sang nghiêng cả bàn phím
  if(drag?.t=='key'&&app.state.drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10){press(drag.o.k.code,false);drag={t:'orbit',x:e.clientX,y:e.clientY}}
  if(drag?.t=='orbit'){const v=app.state.view,r=Math.PI/180,bl=(v.lean||0)*r,bt=v.tilt*r;orb.ta=lim(bl+orb.ta+(e.clientX-drag.x)*.005)-bl;orb.te=lim(bt+orb.te-(e.clientY-drag.y)*.005)-bt;drag.x=e.clientX;drag.y=e.clientY;kick();return}
  if(drag?.t=='mouse'){const p=point(e,1.2),m=app.state.mice[drag.i];if(p&&m){m.x=+(p.x+drag.dx).toFixed(2);m.z=+(p.z+drag.dz).toFixed(2);placeMouse(mice[drag.i],m,drag.i);shadowDirty=true;kick()}return}
  if(!link.live())cursor(e.clientX/innerWidth,e.clientY/innerHeight);
  const h=keyAt(e);if(h!==hover){hover=h;canvas.style.cursor=h?'pointer':'grab';kick()}
});
canvas.addEventListener('pointerleave',()=>{hover=null;kick()});
canvas.addEventListener('pointerdown',e=>{
  const o=keyAt(e),kp=point(e,1.5);
  if(!o&&kp&&Math.hypot(kp.x-knob.position.x,kp.z-knob.position.z)<.75){turnKnob(e.shiftKey?-1:e.button==2?0:1);return}
  if(o){drag={t:'key',o,x:e.clientX,y:e.clientY};press(o.k.code,true);if(STUDIO)app.onPick?.(o.k.code,e);}
  else{const i=mouseAt(e);
    if(i>=0&&STUDIO){const p=point(e,1.2),m=app.state.mice[i];drag={t:'mouse',i,dx:m.x-p.x,dz:m.z-p.z};app.onPickMouse?.(i)}
    else if(i>=0){drag={t:'btn'};if(!link.live())button(e.button==2?1:0,true)}
    // ngoài hình nền chỉ kéo được khi bấm trúng bàn phím, để không vướng lúc quét chọn icon
    else if(STUDIO||(app.state.drag&&kp&&Math.abs(kp.x)<W/2+MX&&Math.abs(kp.z)<H/2+MZ))drag={t:'orbit',x:e.clientX,y:e.clientY}}
  try{canvas.setPointerCapture(e.pointerId)}catch{}
});
const up=()=>{
  if(drag?.t=='key')press(drag.o.k.code,false);
  if(drag?.t=='btn'&&!link.live()){button(0,false);button(1,false)}
  if(drag?.t=='mouse')app.onMouseMoved?.();
  if(drag?.t=='orbit')savePose();
  drag=null;
};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('dblclick',e=>{if(!keyAt(e)&&(STUDIO||app.state.drag))resetPose()});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{if(!link.live())wheel(Math.sign(e.deltaY))},{passive:true});
const typing=()=>/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')&&document.activeElement.type!='range'&&document.activeElement.type!='color';
addEventListener('keydown',e=>{if(typing())return;if(!e.repeat)press(e.code,true);if(/^(Tab|Space|Arrow|F\d|Alt|Quote|Slash|Backspace)/.test(e.code)&&!e.ctrlKey)e.preventDefault()});
addEventListener('keyup',e=>press(e.code,false));
addEventListener('blur',()=>{if(!link.live())releaseAll()});

// ---------- Wallpaper Engine ----------
let base=merge(DEFAULT,{}),propT=0;const props={};
function refresh(){clearTimeout(propT);propT=setTimeout(()=>{if(ready)apply(compose(base,props))},40)}
window.wallpaperPropertyListener={
  applyUserProperties(p){
    // chỉnh thanh kéo góc thì bỏ phần đã kéo bằng chuột, để số trên thanh đúng với hình
    if(['tilt','lean','spin'].some(k=>p[k]&&props[k]!==undefined&&props[k]!==p[k].value))resetPose();
    for(const k in p)if(p[k]&&'value'in p[k])props[k]=p[k].value;
    refresh();
    if(p.shadows){wp.shadows=p.shadows.value;sun.castShadow=wp.shadows;shadowDirty=true}
    if(p.fpslimit)wp.fps=p.fpslimit.value;
    if(p.renderscale){wp.scale=p.renderscale.value/100;resize()}
    kick();
  },
  // cố ý không theo mức FPS chung: wallpaper này chỉ vẽ khi có phím nhấn nên có mức riêng (fpslimit)
};
window.wallpaperRegisterAudioListener?.(a=>{music.feed(a);if(app.state.rgb.m!='audio')return;const o=U.uAud.value;for(let i=0;i<32;i++){const j=i<16?i*2:i*2,v=Math.min(1,Math.max(a[j],a[j+1],a[j+64],a[j+65])*1.15);o[i]=Math.max(v,o[i]*.82)}});

app.SURF_NAMES=SURF_NAMES;app.keyAt=e=>keyAt(e)?.k.code;
const pv=new T.Vector3();app.project=(x,y,z)=>{pv.set(x,y,z).project(cam);return[(pv.x+1)/2*canvas.clientWidth,(1-pv.y)/2*canvas.clientHeight]};
app.styleOf=k=>styleOf(k,app.state);app.THEMES=THEMES;app.R=R;app.orb=orb;app.BY=BY;
(async()=>{
  resize();
  base=merge(DEFAULT,await link.initial());ready=true;await apply(compose(base,props));
  if(STUDIO)(await import('./studio.js')).start(app,link);
  document.body.classList.add('ready');
})();
