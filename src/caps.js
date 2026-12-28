import * as T from 'three';
import {W,H as KH} from './layout.js';

export const PROFILES={cherry:'Cherry (giống F99 Pro)',oem:'OEM',xda:'XDA phẳng',sa:'SA cao tròn'};
// h cao, ix/iz độ thu vào của mặt trên, d độ lõm, r bo góc, sph lõm cầu
const P={cherry:{h:.47,ix:.15,iz:.13,d:.035,r:.1},oem:{h:.58,ix:.17,iz:.15,d:.04,r:.09},xda:{h:.45,ix:.1,iz:.1,d:.03,r:.14,sph:1},sa:{h:.72,ix:.17,iz:.17,d:.055,r:.13,sph:1}};
export const capH=p=>P[p]?.h??.52;
const GAP=.0225;

function ring(hw,hd,r,n=5){
  r=Math.min(r,hw,hd);const o=[];
  for(let c=0;c<4;c++){const sx=[1,-1,-1,1][c],sz=[1,1,-1,-1][c];
    for(let i=0;i<=n;i++){const a=c*Math.PI/2+i/n*Math.PI/2;o.push([sx*(hw-r)+Math.cos(a)*r,sz*(hd-r)+Math.sin(a)*r])}}
  return o;
}

export function capGeometry(profile,w,h,space){
  const g=new T.BufferGeometry();
  {
    const c=P[profile]||P.cherry,hw=w/2-GAP,hd=h/2-GAP,tw=hw-c.ix,td=hd-c.iz,p=[],ix=[],n=24;
    const dish=(x,z)=>space?.03*(1-(z/td)**2):-c.d*(c.sph?1-Math.min(1,((x/tw)**2+(z/td)**2)/1.6):1-(x/tw)**2);
    // mỗi vòng: nửa rộng, nửa sâu, bo góc, cao, có thuộc mặt trên không
    const rings=[[hw,hd,.05,0],[hw,hd,.06,.05],[tw+.035,td+.035,c.r+.02,c.h-.05],[tw+.014,td+.014,c.r+.01,c.h-.016],[tw-.02,td-.02,c.r,c.h,1]];
    for(const s of [.8,.55,.28])rings.push([(tw-.02)*s,(td-.02)*s,c.r*s,c.h,1]);
    const zo=c.sph?-.025:-.05; // mặt trên hơi lùi về sau như keycap thật
    rings.forEach(([a,b,r,y,t])=>ring(a,b,r).forEach(([x,z])=>p.push(x,y+(t?dish(x,z):y>.3?dish(x,z)*.8:0),z+zo*y/c.h)));
    for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){const a=k*n+i,b=k*n+(i+1)%n;ix.push(a,a+n,b,b,a+n,b+n)}
    const ce=p.length/3,s=(rings.length-1)*n;p.push(0,c.h+dish(0,0),zo);
    for(let i=0;i<n;i++)ix.push(s+i,ce,s+(i+1)%n);
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
    // pháp tuyến mặt trên tính bằng công thức, tránh nếp gấp chéo của lưới thưa
    const N=g.attributes.normal,v=new T.Vector3(),e=.002;
    for(let i=4*n;i<=ce;i++){
      const x=p[i*3],z=p[i*3+2]-zo;v.set(-(dish(x+e,z)-dish(x-e,z))/2/e,1,-(dish(x,z+e)-dish(x,z-e))/2/e).normalize();
      if(i<5*n)v.multiplyScalar(2.2).add(new T.Vector3().fromBufferAttribute(N,i)).normalize();
      N.setXYZ(i,v.x,v.y,v.z);
    }
  }
  const a=g.attributes.position,u=new Float32Array(a.count*2);
  for(let i=0;i<a.count;i++){u[i*2]=a.getX(i)/w+.5;u[i*2+1]=a.getZ(i)/h+.5}
  g.setAttribute('uv',new T.BufferAttribute(u,2));
  return g;
}

export const FONTS={segoe:['Segoe UI','700 '],bahn:['Bahnschrift','600 '],mono:['Consolas','700 '],round:['Arial Rounded MT Bold','400 '],comic:['Comic Sans MS','700 '],serif:['Georgia','700 ']};

// Mặt của cả 99 keycap nằm chung 1 texture nên cả bàn phím chỉ tốn vài draw call
export class Atlas{
  constructor(keys,size){
    this.c=document.createElement('canvas');this.c.width=this.c.height=size;
    this.x=this.c.getContext('2d');this.S=size/12;this.cell={};this.hash={};
    const occ=Array.from({length:12},()=>Array(48).fill(0));
    [...keys].sort((a,b)=>b.h-a.h||b.w-a.w).forEach(k=>{
      const n=Math.ceil(k.w*4);
      for(let r=0;r+k.h<=12;r++)for(let c=0;c+n<=48;c++){
        let ok=true;
        for(let j=0;j<k.h&&ok;j++)for(let i=0;i<n;i++)if(occ[r+j][c+i]){ok=false;break}
        if(ok){for(let j=0;j<k.h;j++)for(let i=0;i<n;i++)occ[r+j][c+i]=1;this.cell[k.code]=[c/4,r];return}
      }
      throw Error('atlas full');
    });
    this.t=new T.CanvasTexture(this.c);this.t.flipY=false;this.t.colorSpace=T.SRGBColorSpace;this.t.anisotropy=8;
  }
  uv(k){const[x,y]=this.cell[k.code];return[x/12,y/12,k.w/12,k.h/12]}
  // s: kiểu đã gộp của phím; trả về true nếu ô thật sự được vẽ lại
  draw(k,s,img,board){
    const hash=JSON.stringify([s,!!img,!!board]);
    if(this.hash[k.code]===hash)return false;
    this.hash[k.code]=hash;
    const{x,S}=this,[cx,cy]=this.cell[k.code],w=k.w,H=k.h;
    x.save();x.translate(cx*S,cy*S);x.scale(S,S);x.beginPath();x.rect(0,0,w,H);x.clip();
    x.fillStyle=s.c;x.fillRect(0,0,w,H);
    if(board&&s.b){
      const b=s.b,f=Math.max(W/board.width,KH/board.height)*b.z,iw=board.width*f,ih=board.height*f;
      x.drawImage(board,(W-iw)/2+b.x*9-k.x,(KH-ih)/2+b.y*3-k.y,iw,ih);
    }
    if(img){
      const f=(s.fit?Math.min(w/img.width,H/img.height)*.68:Math.max(w/img.width,H/img.height))*s.iz,iw=img.width*f,ih=img.height*f;
      x.drawImage(img,(w-iw)/2+s.ix,(H-ih)/2+s.iy-.02,iw,ih);
    }
    if(s.face)this.face(w,H,s.l);else if(!s.nl)this.legend(k,s);
    x.restore();
    return true;
  }
  // mặt cười kiểu hoạt hình thập niên 30: mắt khuyết múi, miệng cong
  face(w,H,c){
    const x=this.x;x.save();x.translate(w/2,H*.45);x.scale(1.2,1.2);x.fillStyle=x.strokeStyle=c;x.lineCap='round';
    for(const i of[-1,1]){x.save();x.translate(i*.42,-.03);x.scale(.62,1);x.beginPath();x.moveTo(0,0);x.arc(0,0,.21,-.35,Math.PI*2-1.15);x.closePath();x.fill();x.restore()}
    x.lineWidth=.045;x.beginPath();x.arc(0,-.05,.2,.35,Math.PI-.35);x.stroke();
    for(const i of[-1,1]){x.beginPath();x.ellipse(i*.82,.1,.1,.045,0,0,7);x.globalAlpha=.55;x.fill();x.globalAlpha=1}
    x.restore();
  }
  legend(k,s){
    const x=this.x,w=k.w,H=k.h,[f,wt]=FONTS[s.f]||FONTS.segoe;
    const put=(size,t,px,py,al,flat=1)=>{
      x.save();x.translate(px,py);x.scale(.01,.01*flat);
      x.font=wt+size*100+'px "'+f+'","Segoe UI Symbol",sans-serif';x.textAlign=al;x.textBaseline='middle';x.fillStyle=s.l;
      const m=x.measureText(t).width,mx=(w-.36)*100;
      if(m>mx)x.scale(mx/m,mx/m);
      x.fillText(t,0,0);
      // khoét kênh alpha tại nét chữ: shader dùng nó làm mặt nạ cho LED xuyên chữ
      if(s.g){x.globalCompositeOperation='destination-out';x.globalAlpha=.5;x.fillText(t,0,0)}
      x.restore();
    };
    const t=s.t??k.label,sub=s.t!=null?'':k.sub;
    if(!t)return;
    const symbol=/^[←↑→↓÷×−+]$/.test(t);
    if(s.p=='f')put(.2,(sub?sub+' ':'')+t,w/2,H-.15,'center',.66); // chữ in ở mép trước như F99 Pro
    else if(s.p=='c')put(t.length>2?.2:.34,t,w/2,H/2-.03,'center');
    else if(sub&&/^Numpad/.test(k.code)){put(.25,t,.23,.3,'left');put(.15,sub,.23,.62,'left')}
    else if(sub){put(.21,sub,.25,.29,'left');put(.21,t,.25,.59,'left')}
    else if(symbol)put(.32,t,w/2,H/2-.03,'center');
    else if([...t].length==1)put(.3,t,.23,.32,'left');
    else put(.19,t,.21,H>1?H/2:.44,'left');
  }
}
