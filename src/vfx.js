import * as T from 'three';
// Hiệu ứng khi nhấn: mọi hạt được tính trong shader từ thời điểm nhấn, CPU chỉ ghi 1 vec4 mỗi lần gõ
export const VFX={off:'Không',pop:'Tia truyện tranh',ring:'Vòng sáng',spark:'Vòng sáng và tia',petal:'Cánh hoa bay',bubble:'Bong bóng'};
const B=20,P=16,ID={off:0,ring:1,spark:2,petal:3,bubble:4,pop:5};

export function createVfx(uT){
  const U={uT,uB:{value:Array.from({length:B},()=>new T.Vector4(0,0,-99,1))},uM:{value:2},uC:{value:new T.Color()},uS:{value:1},uI:{value:0}};
  const quad=(n,attr)=>{const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('aI',new T.InstancedBufferAttribute(attr,4));g.instanceCount=n;return g};
  const mat=(vs,fs)=>new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`uniform float uT,uS,uI;uniform int uM;uniform vec4 uB[${B}];attribute vec4 aI;varying vec2 vP;varying float vA;varying vec4 vX;\nvoid main(){vP=position.xy;vA=0.;vX=vec4(0.);vec4 b=uB[int(aI.x)];float t=uT-b.z;vec3 p=vec3(0.,-50.,0.);${vs}\ngl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform vec3 uC;uniform int uM;uniform float uI;varying vec2 vP;varying float vA;varying vec4 vX;\nvoid main(){float a=0.;vec3 c=uC;${fs}\nif(a<.004)discard;gl_FragColor=vec4(c,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});

  // vòng sáng theo đúng hình chữ nhật của phím rồi nở ra
  const ra=new Float32Array(B*4);for(let i=0;i<B;i++)ra[i*4]=i;
  const ring=new T.Mesh(quad(B,ra),mat(`
    float L=uM==5?.46:.68;if((uM==1||uM==2||uM==5)&&t>=0.&&t<L){float k=t/L,e=1.-pow(1.-k,4.);vec2 h=vec2(b.w*.5,.5)+e*(uM==5?.8:.55)*uS;p=vec3(b.x,uM==5?1.3:1.02,b.y)+vec3(position.x*(h.x+.2),0.,position.y*(h.y+.2));vX=vec4(h,k,0.);vP=position.xy*(h+.2);vA=smoothstep(0.,.06,k)*(uM==5?1.:pow(1.-k,1.8));vX.w=b.x*7.+b.y*3.;}`,`
    if(uM==5){ // vòng tia đều quanh phím: mọc ra nhanh rồi rút dần từ trong ra ngoài
      vec2 u=vP/vX.xy;float n=floor(10.+vX.x*3.),r=length(u),g=(fract(atan(u.y,u.x)/6.2832*n)-.5)/n*6.2832*r*min(vX.x,vX.y),
      i=mix(.74,1.06,vX.z*vX.z),o=1.1,q=clamp((r-i)/max(o-i,.001),0.,1.),m=abs(g)-.075*(1.-q*.75),f=fwidth(r)*.7+.003,e=max(i-r,r-o)*min(vX.x,vX.y);
      m=max(m,e);a=smoothstep(f,-f,m-.03);c=mix(uC,vec3(.03),smoothstep(-f,f,m));if(vA<.05)a=0.;}
    else{
    vec2 q=abs(vP)-vX.xy+.2;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.2,w=mix(.075,.02,vX.z);a=(smoothstep(w,0.,abs(d))+(1.-uI)*.22*smoothstep(.2,0.,abs(d)))*vA*.95;if(uI>.5){a=smoothstep(w*1.6,w*1.2,abs(d))*step(.05,vA);c=mix(vec3(1.),vec3(.03),smoothstep(w*.6,w*.9,abs(d)));}}`));

  const pa=new Float32Array(B*P*4);
  for(let i=0;i<B*P;i++)pa.set([i/P|0,(i%P+Math.random()*.7)/P,Math.random(),Math.random()],i*4);
  const parts=new T.Mesh(quad(B*P,pa),mat(`
    float L=uM==2||uM==5?.5+.35*aI.z:uM==3?.9+.6*aI.z:.7+.6*aI.z;
    if(uM>=2&&t>=0.&&t<L){
      float k=t/L,an=aI.y*6.2832+b.x*3.1;vec2 d=vec2(cos(an),sin(an));
      vec2 o=vec2(b.x,b.y)+vec2(clamp(d.x*1.4,-1.,1.)*(b.w*.5-.08),clamp(d.y*1.4,-1.,1.)*.42);
      vec2 r=d,s;float y=1.05;
      if(uM==2||uM==5){if(uM==5&&aI.w<.35)vA=0.;float v=(1.+1.5*aI.w)*uS;o+=d*v*(1.-exp(-5.*t))*.5;y+=1.4*t;s=vec2(mix(.2,.03,k)*(.6+aI.w*.7),.028)*(1.+uI*vec2(.5,1.4));vA=smoothstep(0.,.06,k)*(1.-k)*(1.+k*.6);}
      else if(uM==3){float v=(.7+.8*aI.w)*uS;o+=d*v*(1.-exp(-2.6*t))+vec2(.35*t*t+.1*sin(t*5.+aI.z*6.),.22*t*t);y+=2.2*t-1.2*t*t;float q=aI.z*6.28+t*(2.+3.*aI.w);r=vec2(cos(q),sin(q));s=vec2(.15,.1*(.35+.65*abs(cos(t*4.+aI.w*6.))))*(.7+.6*aI.w);vA=smoothstep(0.,.08,k)*(1.-smoothstep(.6,1.,k));}
      else{if(aI.w>.62)s=vec2(0.);else s=vec2(.05+.13*aI.w)*(.5+k);o+=d*(.35+.6*aI.z)*uS*(1.-exp(-2.5*t))+vec2(.08*sin(t*6.+aI.z*6.),-.5*t);y+=2.*t;vA=(1.-smoothstep(.75,1.,k))*.9;}
      vec2 n=vec2(-r.y,r.x),q2=r*position.x*s.x+n*position.y*s.y;p=vec3(o.x+q2.x,y,o.y+q2.y);vX=vec4(aI.w,k,0.,0.);
    }`,`
    float d=length(vP);
    if(uI>.5&&(uM==2||uM==5)){float s=abs(vP.y)-(1.-abs(vP.x)*.8);a=smoothstep(.05,-.05,s)*step(.04,vA);c=mix(vec3(1.),vec3(.03),smoothstep(-.5,-.4,s));}
    else if(uM==2||uM==5){a=smoothstep(1.,.1,abs(vP.y))*smoothstep(1.,.5,abs(vP.x))*vA;}
    else if(uM==3){float w=.95*sqrt(max(0.,1.-vP.x*vP.x))*(.62+.38*vP.x);float notch=smoothstep(.0,.12,length(vP-vec2(1.05,0.))-.2);a=smoothstep(0.,.12,w-abs(vP.y))*notch*vA;c=mix(uC,uC*vec3(1.,.72,.78),smoothstep(.6,-1.,vP.x)*.8);if(uI>.5){a=step(.5,a/max(vA,.01))*step(.15,vA);c=mix(vec3(.03),vec3(1.),smoothstep(.16,.24,w-abs(vP.y)));}}
    else{a=(smoothstep(.16,0.,abs(d-.82))*.9+.14*step(d,.82)+smoothstep(.2,.1,length(vP-vec2(-.35,-.38)))*.9)*vA;if(uI>.5){a=smoothstep(1.,.95,d)*smoothstep(.55,.6,d)*step(.1,vA);c=mix(vec3(1.),vec3(.03),smoothstep(.76,.8,d));}}`));
  for(const m of[ring,parts]){m.frustumCulled=false;m.renderOrder=5}
  let n=0;
  return{
    add(scene){scene.add(ring,parts)},
    set(v,ink){U.uI.value=ink?1:0;U.uM.value=ID[v.m]??0;U.uC.value.set(ink?'#ffffff':v.c);U.uS.value=v.s;ring.visible=v.m=='ring'||v.m=='spark'||v.m=='pop';parts.visible=v.m!='off'&&v.m!='ring'&&v.m!='pop'},
    burst(x,z,w,t){U.uB.value[n=(n+1)%B].set(x,z,t,w)},
    reset(){U.uB.value.forEach(b=>b.z=-99)},
  };
}
