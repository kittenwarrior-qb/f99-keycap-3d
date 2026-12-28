// Phong cách hoạt hình trắng đen: gắn vào mọi vật liệu, bật tắt bằng một uniform nên không phải biên dịch lại
import * as T from 'three';
export const inkU={uInk:{value:0},uDot:{value:7}};
// extra: phần sáng thêm; dark: chỗ tô đen hẳn; flat: tô mảng phẳng thay vì chấm tram; flip: đảo trắng đen
export function inkify(s,extra='0.',dark='0.',flat='0.',flip='0.'){
  Object.assign(s.uniforms,inkU);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uInk,uDot;
float tram(float v){ // chấm tram: v là phần giấy trắng còn lại
  vec2 p=mat2(.7071,.7071,-.7071,.7071)*gl_FragCoord.xy/uDot;float d=length(fract(p)-.5),a=.75/uDot;
  if(v>.97)return 1.;if(v<.03)return 0.;
  return v>.5?smoothstep(-a,a,d-sqrt((1.-v)/3.1416)):1.-smoothstep(-a,a,d-sqrt(v/3.1416));}`)
  .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(uInk>.5)metalnessFactor=0.;')
  .replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
if(uInk>.5){
  float y=sqrt(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
  y=mix(y,1.-y,step(.5,${flip}));vec3 nW=inverseTransformDirection(normal,viewMatrix);
  float lit=reflectedLight.directDiffuse.g*3.1416/(max(diffuseColor.g,.002)*2.1);
  lit=smoothstep(.2,.28,lit);
  float white=smoothstep(.62,.7,y),black=1.-smoothstep(.36,.42,y);
  float v=mix(mix(.34,.6,lit),mix(.62,1.,lit),white);v*=(1.-black)*(1.-${dark});v=max(v,${extra});
  float c=mix(tram(v),v,${flat});
  // nét mực tại chỗ mặt cong gắt: phím sáng viền đen, phím tối viền trắng ở phía đón sáng
  float k=length(fwidth(normal))/max(length(fwidth(vViewPosition)),1e-5);k*=smoothstep(.3,.45,nW.y)*(1.-smoothstep(26.,36.,k));
  c=mix(c,0.,smoothstep(3.2,5.,k)*(1.-black));
  c=mix(c,1.,smoothstep(5.,8.,k)*black*lit);
  gl_FragColor=vec4(mix(vec3(.055),vec3(.965),c),1.);
}`);
}
T.MeshStandardMaterial.prototype.onBeforeCompile=function(s){inkify(s)};
// viền ngoài: bản phồng lộn trong ra ngoài, màu mực
export const hullMat=new T.MeshBasicMaterial({color:'#0b0b0c',side:T.BackSide,visible:false});
hullMat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*.045;')};
export const lineMat=new T.MeshBasicMaterial({color:'#0b0b0c',visible:false,toneMapped:false});
export function addHull(g){const l=[];g.traverse(m=>{if(m.isMesh&&m.geometry.attributes.normal)l.push(m)});for(const m of l){const h=new T.Mesh(m.geometry,hullMat);h.userData.shared=true;m.add(h)}}
export function setInk(on,px){inkU.uInk.value=on?1:0;hullMat.visible=lineMat.visible=on;if(px)inkU.uDot.value=px}
