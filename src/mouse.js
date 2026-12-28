import * as T from 'three';

// l/r: nửa rộng trái/phải dọc theo thân (đầu -> đuôi), h: chiều cao, f/b: độ vuông của đầu/đuôi, tw: độ nghiêng
export const SHAPES={
 ergo:{n:'Công thái học',L:6.6,l:[1.62,1.5,1.36,1.5,1.72],r:[1.55,1.42,1.45,1.72,1.7],h:[.95,1.5,2,2.1,1.5],f:4.5,b:2.3,tw:.16},
 sym:{n:'Đối xứng siêu nhẹ',L:6.5,l:[1.58,1.46,1.42,1.6,1.64],r:[1.58,1.46,1.42,1.6,1.64],h:[.9,1.45,1.9,1.95,1.35],f:5,b:2.4,tw:0},
 mini:{n:'Mini tròn',L:5.5,l:[1.5,1.52,1.55,1.66,1.6],r:[1.5,1.52,1.55,1.66,1.6],h:[.95,1.5,1.85,1.85,1.3],f:3.2,b:2.1,tw:0},
 retro:{n:'Cổ điển vuông',L:6.1,l:[1.62,1.66,1.68,1.68,1.62],r:[1.62,1.66,1.68,1.68,1.62],h:[.85,1.25,1.5,1.5,1.15],f:9,b:6,tw:0}};

const SEAM=.44; // vị trí khe giữa nút bấm và thân
function spline(a,t){
  t=Math.min(.9999,Math.max(0,t))*(a.length-1);
  const i=t|0,f=t-i,p=k=>a[Math.min(a.length-1,Math.max(0,k))],p0=p(i-1),p1=p(i),p2=p(i+1),p3=p(i+2);
  return .5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f*f*f);
}
const sp=(v,e)=>Math.sign(v)*Math.abs(v)**e;
function surf(s,v,u,off){
  const e=v<.5?s.f:s.b,q=Math.abs(v*2-1),cap=Math.max(0,1-q**e)**(1/e),a=Math.PI*u,c=Math.cos(a);
  const w=c>0?spline(s.r,v):spline(s.l,v),h=spline(s.h,v)*Math.max(0,1-q**(e*1.6))**(1/2.6);
  return new T.Vector3(sp(c,.62)*w*cap+s.tw*(v-.5)*2,sp(Math.sin(a),.72)*h*(1-s.tw*.45*c)+off*Math.sin(a),(v-.5)*s.L);
}
// Một mảnh vỏ nổi trên thân, viền gập xuống để tạo khe hở thật
function patch(s,v0,v1,u0,u1,off,nv=18,nu=14,skirt=.07){
  const p=[],ix=[],row=nu+3;
  for(let i=-1;i<=nv+1;i++)for(let j=-1;j<=nu+1;j++){
    const edge=i<0||j<0||i>nv||j>nu,v=v0+(v1-v0)*Math.min(nv,Math.max(0,i))/nv,u=u0+(u1-u0)*Math.min(nu,Math.max(0,j))/nu;
    const q=surf(s,v,u,edge?off-skirt:off);p.push(q.x,q.y,q.z);
  }
  for(let i=0;i<nv+2;i++)for(let j=0;j<nu+2;j++){const a=i*row+j;ix.push(a,a+1,a+row,a+1,a+row+1,a+row)}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  return g;
}

export function buildMouse(o,ledMat){
  const s=SHAPES[o.shape]||SHAPES.ergo,g=new T.Group(),side=T.DoubleSide;
  const mk=(geo,m,to=g)=>{const x=new T.Mesh(geo,m);x.castShadow=x.receiveShadow=true;to.add(x);return x};
  const shell=new T.MeshStandardMaterial({color:o.c,roughness:.42,side});
  const dark=new T.MeshStandardMaterial({color:o.c2,roughness:.6,side});
  const rub=new T.MeshStandardMaterial({color:'#17181c',roughness:.75,side});
  mk(patch(s,0,1,0,1,-.06,44,30,0),dark);
  mk(patch(s,SEAM+.015,.985,.13,.87,.02,22,22),shell);
  const L=mk(patch(s,.02,SEAM,.545,.865,.03),shell),R=mk(patch(s,.02,SEAM,.135,.455,.03),shell);

  const at=v=>surf(s,v,.5,0),w=at(.19),wg=new T.Group();
  wg.position.set(w.x,w.y-.13,w.z);g.add(wg);
  mk(new T.CylinderGeometry(.42,.42,.3,28),rub,wg).rotation.z=Math.PI/2;
  for(const x of[-.1,.1]){const r=new T.Mesh(new T.TorusGeometry(.425,.022,6,28),ledMat);r.rotation.y=Math.PI/2;r.position.x=x;wg.add(r)}
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2,b=new T.Mesh(new T.BoxGeometry(.14,.03,.035),dark);b.position.set(0,Math.cos(a)*.42,Math.sin(a)*.42);b.rotation.x=a;wg.add(b)}

  const d=at(.36),dpi=mk(new T.CapsuleGeometry(.075,.2,4,10),rub);
  dpi.rotation.x=Math.PI/2+.2;dpi.position.set(d.x,d.y-.04,d.z);
  if(o.shape!='retro')for(const[a,b]of[[.36,.475],[.49,.605]])mk(patch(s,a,b,.905,.95,.05,8,4,.1),rub);
  mk(patch(s,.66,.80,.492,.508,.035,8,4,.03),ledMat).castShadow=false;
  if(o.wire){
    const z=-s.L/2,c=new T.CatmullRomCurve3([[0,.35,z+.2],[0,.3,z-1],[.35,.12,z-2.4],[-.25,.1,z-4.5],[.2,.1,z-9],[.1,.1,z-16]].map(p=>new T.Vector3(...p)));
    mk(new T.TubeGeometry(c,60,.075,6),rub);
  }
  g.userData={L,R,wheel:wg,shape:s,pl:0,pr:0,tl:0,tr:0,spin:0};
  return g;
}

// Trả về true khi chuột còn đang chuyển động
export function stepMouse(g,dt){
  const u=g.userData;if(!u.L)return false;
  let busy=false;
  for(const[k,t,m]of[['pl','tl',u.L],['pr','tr',u.R]]){
    const d=u[t]-u[k];
    if(Math.abs(d)>.002){u[k]+=d*Math.min(1,dt*38);busy=true}else u[k]=u[t];
    // xoay quanh mép sau của nút: đầu nút chúc xuống
    const z=(SEAM-.5)*u.shape.L,y=1.5,a=-u[k]*.032,c=Math.cos(a),n=Math.sin(a);
    m.rotation.x=a;m.position.set(0,y-(y*c-z*n),z-(y*n+z*c));
  }
  if(u.spin){const q=u.spin*Math.min(1,dt*14);u.wheel.rotation.x+=q;u.spin-=q;if(Math.abs(u.spin)<.004)u.spin=0;busy=true}
  return busy;
}
