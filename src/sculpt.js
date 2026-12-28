import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {STLLoader} from 'three/examples/jsm/loaders/STLLoader.js';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';

const C=new T.Color();
function part(g,col,x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){
  g=g.index?g.toNonIndexed():g;
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));
  C.set(col);const n=g.attributes.position.count,a=new Float32Array(n*3);
  for(let i=0;i<n;i++)a.set([C.r,C.g,C.b],i*3);
  g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');
  return g;
}
const S=(c,...a)=>part(new T.SphereGeometry(1,16,10),c,...a);
const CY=(c,r1,r2,h,...a)=>part(new T.CylinderGeometry(r1,r2,h,18),c,...a);
const CO=(c,...a)=>part(new T.ConeGeometry(1,1,16),c,...a);
const TO=(c,r,...a)=>part(new T.TorusGeometry(1,r,8,24),c,...a);
const INK='#1b1b22';

// y=0 là mặt trên keycap; nhìn từ trên xuống nên mặt nhân vật hướng lên camera
export const PRESETS={
 paw:['Chân mèo',()=>[S('#fff4ec',0,.02,.02,.4,.2,.38),S('#ff9bb0',0,.13,.1,.17,.12,.14),
   ...[[-.23,-.06],[-.085,-.18],[.085,-.18],[.23,-.06]].map(([x,z])=>S('#ff9bb0',x,.14,z,.068,.08,.082))]],
 duck:['Vịt vàng',()=>[S('#ffd23c',0,.08,.1,.33,.2,.27),S('#ffd23c',0,.26,-.1,.2),CO('#ff8a2a',0,.34,.1,.09,.16,.05,Math.PI/2),
   S(INK,-.09,.42,-.03,.03),S(INK,.09,.42,-.03,.03),S('#f5bd1f',-.28,.13,.13,.08,.09,.17),S('#f5bd1f',.28,.13,.13,.08,.09,.17)]],
 mushroom:['Nấm đỏ',()=>[S('#e8353f',0,.12,0,.38,.26,.38),
   ...[[0,0,.1],[.22,.05,.07],[-.2,.12,.075],[-.08,-.23,.065],[.13,-.2,.05],[.1,.24,.06]].map(([x,z,r])=>S('#ffffff',x,.12+.26*Math.sqrt(1-(x*x+z*z)/.1444)-.01,z,r,.03,r))]],
 cactus:['Xương rồng',()=>[CY('#c9693f',.34,.27,.16,0,.08,0),CY('#5a3a28',.29,.29,.02,0,.165,0),S('#3fa45b',0,.3,0,.2,.26,.2),
   S('#3fa45b',.22,.28,.02,.09,.13,.09),S('#3fa45b',-.21,.32,.03,.08,.12,.08),S('#ff7fb0',0,.55,0,.08,.05,.08),S('#ffd84d',0,.59,0,.035)]],
 planet:['Hành tinh',()=>[S('#7c6cf0',0,.26,0,.26),TO('#ffd59a',.09,0,.26,0,.4,.4,.12,1.25,.25),S('#a99cff',-.08,.46,-.06,.07,.03,.06)]],
 heart:['Trái tim',()=>{const s=new T.Shape();s.moveTo(0,-.32);s.bezierCurveTo(-.55,.05,-.34,.42,0,.17);s.bezierCurveTo(.34,.42,.55,.05,0,-.32);
   return[part(new T.ExtrudeGeometry(s,{depth:.08,bevelSize:.07,bevelThickness:.09,bevelSegments:5,curveSegments:12}),'#ff4469',0,.05,.02,1,1,1,-Math.PI/2)]}],
 ghost:['Ma nhỏ',()=>[S('#f4f6ff',0,.1,-.06,.3,.24,.3),...[-.2,0,.2].map(x=>S('#f4f6ff',x,.08,.2,.11,.16,.13)),
   S(INK,-.1,.31,-.08,.045,.03,.065),S(INK,.1,.31,-.08,.045,.03,.065),S('#ff9bb0',-.18,.27,.03,.045,.02,.03),S('#ff9bb0',.18,.27,.03,.045,.02,.03)]],
 slime:['Slime',()=>[S('#57d68d',0,.05,0,.37,.3,.34),S('#d9ffe8',-.13,.28,-.14,.07,.03,.05),S('#17402a',-.1,.31,.06,.035,.03,.05),S('#17402a',.1,.31,.06,.035,.03,.05)]],
 donut:['Donut',()=>[TO('#d99a55',.42,0,.12,0,.25,.25,.25,Math.PI/2),TO('#ff8fc0',.4,0,.15,0,.25,.25,.25,Math.PI/2),
   ...Array.from({length:14},(_,i)=>{const a=i*2.4,r=.19+(i%3)*.055;return part(new T.BoxGeometry(.06,.018,.018),['#ffffff','#6fd3ff','#ffe066','#9b7bff'][i%4],Math.cos(a)*r,.247,Math.sin(a)*r,1,1,1,0,i)})]],
 cat:['Mèo đen',()=>[S('#2b2b33',0,.1,.03,.35,.24,.31),CO('#2b2b33',-.21,.2,-.24,.12,.22,.09,-.9,0,.3),CO('#2b2b33',.21,.2,-.24,.12,.22,.09,-.9,0,-.3),
   S('#ffd84d',-.13,.31,.02,.06,.03,.065),S('#ffd84d',.13,.31,.02,.06,.03,.065),S('#111111',-.13,.336,.02,.018,.01,.05),S('#111111',.13,.336,.02,.018,.01,.05),S('#ff9bb0',0,.33,.12,.03,.02,.02)]],
};
const presetMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.38});
export const preset=id=>new T.Mesh(mergeGeometries(PRESETS[id][1]()),presetMat);

// Ảnh -> khối 3D phồng: tách nền, tính khoảng cách tới viền rồi đẩy cao dần vào giữa
export function puff(img,depth=.3){
  const N=72,Q=256,c=document.createElement('canvas');c.width=c.height=Q;
  const x=c.getContext('2d',{willReadFrequently:true}),f=Math.min(Q/img.width,Q/img.height)*.96,iw=img.width*f,ih=img.height*f;
  x.drawImage(img,(Q-iw)/2,(Q-ih)/2,iw,ih);
  const d=x.getImageData(0,0,Q,Q),a=d.data,ox=Math.ceil((Q-iw)/2)+1,oy=Math.ceil((Q-ih)/2)+1;
  let clear=0;
  for(let y=oy;y<Q-oy;y+=4)for(let X=ox;X<Q-ox;X+=4)if(a[(y*Q+X)*4+3]<128)clear++;
  if(clear<20){ // ảnh không có nền trong suốt: loang màu từ 4 góc để xoá nền
    const seen=new Uint8Array(Q*Q),st=[];
    const push=(X,Y,r,g,b)=>{
      if(X<ox||Y<oy||X>=Q-ox||Y>=Q-oy)return;
      const i=Y*Q+X,j=i*4;
      if(seen[i]||Math.abs(a[j]-r)+Math.abs(a[j+1]-g)+Math.abs(a[j+2]-b)>54)return;
      seen[i]=1;st.push(i);
    };
    for(const[X,Y]of[[ox,oy],[Q-ox-1,oy],[ox,Q-oy-1],[Q-ox-1,Q-oy-1]]){
      const j=(Y*Q+X)*4,r=a[j],g=a[j+1],b=a[j+2];push(X,Y,r,g,b);
      while(st.length){const i=st.pop(),u=i%Q,v=i/Q|0;push(u+1,v,r,g,b);push(u-1,v,r,g,b);push(u,v+1,r,g,b);push(u,v-1,r,g,b)}
    }
    let n=0;for(const v of seen)n+=v;
    if(n<Q*Q*.93)for(let i=0;i<Q*Q;i++)if(seen[i])a[i*4+3]=0;
    x.putImageData(d,0,0);
  }
  const D=new Float32Array((N+1)**2),I=(i,j)=>j*(N+1)+i;
  const solid=(i,j)=>a[(Math.min(Q-1,j*Q/N|0)*Q+Math.min(Q-1,i*Q/N|0))*4+3]>110;
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)D[I(i,j)]=i&&j&&i<N&&j<N&&solid(i,j)?99:0;
  const rl=(i,j,k,l,w)=>{if(k>=0&&l>=0&&k<=N&&l<=N)D[I(i,j)]=Math.min(D[I(i,j)],D[I(k,l)]+w)};
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){rl(i,j,i-1,j,1);rl(i,j,i,j-1,1);rl(i,j,i-1,j-1,1.41);rl(i,j,i+1,j-1,1.41)}
  for(let j=N;j>=0;j--)for(let i=N;i>=0;i--){rl(i,j,i+1,j,1);rl(i,j,i,j+1,1);rl(i,j,i+1,j+1,1.41);rl(i,j,i-1,j+1,1.41)}
  let mx=1;for(const v of D)mx=Math.max(mx,v);
  const src=a.slice(),al=(X,Y)=>src[(Math.min(Q-1,Math.max(0,Y|0))*Q+Math.min(Q-1,Math.max(0,X|0)))*4+3];
  const lim=Math.min(mx,N*.2),p=[],u=[],ix=[],id=new Int32Array(D.length).fill(-1);
  const vert=k=>{
    if(id[k]<0){id[k]=p.length/3;const X=k%(N+1),Y=k/(N+1)|0,t=Math.min(1,D[k]/lim);
      let px=X*Q/N,py=Y*Q/N;
      if(!D[k]){ // đỉnh ngoài viền: kéo về đúng đường biên của ảnh để mép mịn, không răng cưa
        let sx=0,sy=0,c=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=X+i,b=Y+j;if(a>=0&&b>=0&&a<=N&&b<=N&&D[I(a,b)]>0){sx+=a;sy+=b;c++}}
        if(c){sx=sx/c*Q/N;sy=sy/c*Q/N;let lo=0,hi=1;for(let q=0;q<7;q++){const m=(lo+hi)/2;if(al(px+(sx-px)*m,py+(sy-py)*m)>110)hi=m;else lo=m}px+=(sx-px)*hi;py+=(sy-py)*hi}
      }
      p.push(px/Q-.5,depth*Math.sqrt(1-(1-t)**2),py/Q-.5);u.push(px/Q,1-py/Q)}
    return id[k];
  };
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const q=[I(i,j),I(i,j+1),I(i+1,j),I(i+1,j+1)];
    if(!q.some(k=>D[k]>0))continue;
    const v=q.map(vert);ix.push(v[0],v[1],v[2],v[2],v[1],v[3]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
  // loang màu ra ngoài viền để mép không dính màu nền
  for(let it=0;it<8;it++){const b=a.slice();for(let y=1;y<Q-1;y++)for(let X=1;X<Q-1;X++){const i=(y*Q+X)*4;if(b[i+3]>200)continue;for(const o of[-4,4,-Q*4,Q*4])if(b[i+o+3]>200){a[i]=b[i+o];a[i+1]=b[i+o+1];a[i+2]=b[i+o+2];a[i+3]=255;break}}}
  x.putImageData(d,0,0);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return new T.Mesh(g,new T.MeshStandardMaterial({map:t,roughness:.4,side:T.DoubleSide}));
}

const tris=g=>(g.index?g.index.count:g.attributes.position.count)/3;
// Rút gọn lưới bằng cách gộp đỉnh theo ô; đủ nhanh để chạy ngay lúc nạp file in 3D nặng
function slim(g,cells){
  g.computeBoundingBox();
  const b=g.boundingBox,s=b.getSize(new T.Vector3()),q=Math.max(s.x,s.y,s.z)/cells||1,a=g.attributes.position,uv=g.attributes.uv,idx=g.index;
  const n=idx?idx.count:a.count,map=new Map(),sum=[],U=[],out=[];
  const vid=i=>{
    const k=Math.round((a.getX(i)-b.min.x)/q)*1048576+Math.round((a.getY(i)-b.min.y)/q)*1024+Math.round((a.getZ(i)-b.min.z)/q);
    let v=map.get(k);
    if(v===undefined){map.set(k,v=sum.length);sum.push([0,0,0,0]);if(uv)U.push(uv.getX(i),uv.getY(i))}
    const t=sum[v];t[0]+=a.getX(i);t[1]+=a.getY(i);t[2]+=a.getZ(i);t[3]++;
    return v;
  };
  for(let i=0;i<n;i+=3){const v=[0,1,2].map(j=>vid(idx?idx.getX(i+j):i+j));if(v[0]!=v[1]&&v[1]!=v[2]&&v[0]!=v[2])out.push(v[0],v[1],v[2])}
  const r=new T.BufferGeometry();
  r.setAttribute('position',new T.Float32BufferAttribute(sum.flatMap(t=>[t[0]/t[3],t[1]/t[3],t[2]/t[3]]),3));
  if(uv)r.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  r.setIndex(out);r.computeVertexNormals();
  return r;
}

const MAXTRI=16000;
// Trả về Group đã canh giữa, đáy ở y=0, cạnh dài nhất = 1
export async function loadModel(buf,name,color='#cfd3dc'){
  const ext=name.split('.').pop().toLowerCase(),plain=()=>new T.MeshStandardMaterial({color,roughness:.45});
  let o;
  if(ext=='stl'){o=new T.Mesh(new STLLoader().parse(buf),plain());o.rotation.x=-Math.PI/2}
  else if(ext=='obj'){o=new OBJLoader().parse(new TextDecoder().decode(buf));o.traverse(m=>{if(m.isMesh)m.material=plain()})}
  else if(ext=='glb'||ext=='gltf')o=(await new GLTFLoader().parseAsync(buf,'')).scene;
  else throw Error('Chỉ nhận GLB, GLTF (gộp 1 file), STL, OBJ');
  o.updateMatrixWorld(true);
  const list=[],r=new T.Group();let total=0;
  o.traverse(m=>{if(m.isMesh){list.push(m);total+=tris(m.geometry)}});
  if(!list.length)throw Error('File không có khối 3D nào');
  for(const m of list){
    let g=m.geometry.clone();
    g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');g.morphAttributes={};g.applyMatrix4(m.matrixWorld);
    if(total>MAXTRI){for(const c of[72,52,38,28]){const q=slim(g,c);if(tris(q)<=MAXTRI*tris(m.geometry)/total||c==28){g=q;break}}}
    else if(!g.attributes.normal)g.computeVertexNormals();
    const mt=Array.isArray(m.material)?m.material[0]:m.material;
    for(const k of['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap']){
      const t=mt[k];
      if(t?.image?.width>512){
        const c=document.createElement('canvas'),f=512/Math.max(t.image.width,t.image.height);
        c.width=t.image.width*f;c.height=t.image.height*f;c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);
        t.source=new T.Source(c);t.needsUpdate=true;
      }
    }
    r.add(new T.Mesh(g,mt));
  }
  const b=new T.Box3().setFromObject(r),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),k=1/Math.max(s.x,s.z,s.y*.7);
  r.children.forEach(m=>{m.geometry.translate(-c.x,-b.min.y,-c.z);m.geometry.scale(k,k,k)});
  r.userData.tris=[total,r.children.reduce((n,m)=>n+tris(m.geometry),0)];
  return r;
}
