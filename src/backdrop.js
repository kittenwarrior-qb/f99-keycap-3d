// Nền vẽ sẵn theo màn hình: tối dịu, vùng icon gần như phẳng để chữ trắng dễ đọc, quầng sáng nằm sau bàn phím
export const BACKDROPS={ink:'Truyện tranh tối',paper:'Truyện tranh giấy sáng',plum:'Mận chiều',navy:'Xanh đêm',moss:'Rêu trầm',smoke:'Than khói',desk:'Mặt bàn vải (cũ)'};
export const LAYOUTS={right:'Bên phải, chừa chỗ icon bên trái',center:'Chính giữa',left:'Bên trái, chừa chỗ icon bên phải'};
// tâm bàn phím (tỉ lệ màn hình) và bề ngang nó chiếm
export const PLACE={right:[.672,.55,.5],left:[.328,.55,.5],center:[.5,.5,0]};
const C={plum:['#2b2430','#382a38','#a06a7c','#4a3444'],navy:['#1d2531','#24303f','#5f7f9f','#2f4156'],moss:['#222a26','#2b3630','#7c957c','#3a4a40'],smoke:['#26272a','#2e2f33','#83858d','#3b3d42']};
export function paint(id,aspect,[px,py],img){
  const w=1920,h=Math.round(w/aspect),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  if(img){const f=Math.max(w/img.width,h/img.height);g.drawImage(img,(w-img.width*f)/2,(h-img.height*f)/2,img.width*f,img.height*f);return c}
  if(id=='ink'||id=='paper'){
    const D=id=='ink',cx=px*w,cy=py*h;g.fillStyle=D?'#1b1b1d':'#eceae4';g.fillRect(0,0,w,h);
    // mảng nổ răng cưa sau bàn phím
    const star=(rx,ry,n)=>{g.beginPath();for(let i=0;i<n*2;i++){const A=i/n*Math.PI,j=1+.09*Math.sin(i*12.9),k=(i%2?.84:1)*j;g.lineTo(cx+Math.cos(A)*rx*k,cy+Math.sin(A)*ry*k)}g.closePath()};
    star(w*.285,h*.3,22);g.fillStyle=D?'#29292c':'#ffffff';g.fill();g.lineWidth=5;g.lineJoin='round';g.strokeStyle=D?'#0d0d0e':'#161616';g.stroke();
    // chấm tram to dần về phía bàn phím, tắt hẳn trước vùng icon
    g.fillStyle=D?'#3b3b3f':'#c4c2bb';const q=13;
    for(let j=-2;j*q<h+q;j++)for(let i=-2;i*q<w+q;i++){const x=i*q+(j&1)*q/2,y=j*q,d=Math.hypot((x-cx)/(w*.36),(y-cy)/(h*.42)),r=q*.46*Math.max(0,1-d);if(r>.6){g.beginPath();g.arc(x,y,r,0,7);g.fill()}}
    return c;
  }
  const[a,b,glow,hill]=C[id]||C.plum,bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,a);bg.addColorStop(1,b);g.fillStyle=bg;g.fillRect(0,0,w,h);
  // quầng sáng tách vỏ đen khỏi nền
  g.save();g.translate(px*w,py*h);g.scale(1,.56);const R=w*.4,q=g.createRadialGradient(0,0,0,0,0,R);
  for(let i=0;i<=12;i++){const k=i/12;q.addColorStop(k,glow+Math.round(215*Math.pow(1-k,1.7)*(1-k*.25)).toString(16).padStart(2,'0'))}
  g.fillStyle=q;g.fillRect(-w*2,-h*2,w*4,h*4);g.restore();
  // vài lớp đồi rất nhạt ở đáy cho có chiều sâu
  for(let i=0;i<3;i++){const y=h*(.83+i*.06);g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x/w*(3.2+i)+i*2.1)*h*.032+Math.sin(x/w*7+i)*h*.008);g.lineTo(w,h);g.closePath();g.globalAlpha=.3;g.fillStyle=i==2?a:hill;g.fill()}
  g.globalAlpha=1;
  // nhiễu rất nhẹ để dải màu không bị sọc
  const d=g.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(Math.random()+Math.random()-1)*2.4;p[i]+=n;p[i+1]+=n;p[i+2]+=n}g.putImageData(d,0,0);
  return c;
}
