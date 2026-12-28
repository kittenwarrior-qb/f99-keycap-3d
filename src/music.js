// Dải nhạc: canvas 2D nhỏ, vòng vẽ riêng. Bàn phím 3D không phải vẽ lại khi chỉ có nhạc; im lặng thì dừng hẳn
export const MUSIC={off:'Không',bars:'Thanh nhạc',forest:'Rừng thông',wave:'Sóng mềm'};
const N=30;
export function createMusic(){
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
  c.style.cssText='position:fixed;pointer-events:none;opacity:0;transition:opacity .6s;left:0;top:0';document.body.append(c);
  const tgt=new Float32Array(N),val=new Float32Array(N),cap=new Float32Array(N),vel=new Float32Array(N);
  let o={m:'off',s:1,ink:true,light:false,c1:'#fff',c2:'#fff'},R=[0,0,1,1],raf=0,last=0,gain=.3,quiet=9,bass=0,dpr=1,t=0;
  const api={frames:0,feeds:0,canvas:c,
    set(v){o=v;if(v.m=='off'){c.style.opacity=0;stop()}else if(quiet<1.5)start()},
    place(x,y,w,h){if(R[0]==x&&R[1]==y&&R[2]==w&&R[3]==h)return;R=[x,y,w,h];dpr=Math.min(2,devicePixelRatio);c.width=Math.max(1,w*dpr);c.height=Math.max(1,h*dpr);Object.assign(c.style,{width:w+'px',height:h+'px',transform:`translate(${x}px,${y}px)`})},
    // a: 128 số, 64 dải tần trái + 64 dải phải
    feed(a){
      api.feeds++;if(o.m=='off')return;
      let pk=0;const raw=[];
      for(let i=0;i<N;i++){
        const f0=Math.pow(i/N,1.35)*56,f1=Math.max(f0+1,Math.pow((i+1)/N,1.35)*56);let m=0;
        for(let j=f0|0;j<f1;j++)m=Math.max(m,(a[j]+a[j+64])/2);
        m*=.75+.9*i/N;raw[i]=m;pk=Math.max(pk,m);
      }
      // tự cân âm lượng: nhạc nhỏ vẫn nhún rõ, nhạc to không kịch trần
      gain=pk>gain?gain+(pk-gain)*.5:Math.max(.08,gain*.996);
      for(let i=0;i<N;i++){const l=raw[Math.max(0,i-1)],r=raw[Math.min(N-1,i+1)];tgt[i]=pk<.004?0:Math.min(1,Math.pow((raw[i]*.7+(l+r)*.15)/gain,1.15))}
      bass=(tgt[0]+tgt[1]+tgt[2])/3;
      if(pk>=.004){quiet=0;if(!raf)start()}
    }};
  function start(){if(raf||o.m=='off')return;last=performance.now();c.style.opacity=1;raf=requestAnimationFrame(loop)}
  function stop(){cancelAnimationFrame(raf);raf=0}
  function loop(now){
    raf=requestAnimationFrame(loop);const el=now-last;if(el<14.5)return; // khoảng 60 hình/giây là đủ mượt
    last=now;const dt=Math.min(.1,el/1000);quiet+=dt;t+=dt;if(quiet>.25)tgt.fill(0);
    for(let i=0;i<N;i++){
      if(tgt[i]>val[i]){val[i]+=(tgt[i]-val[i])*(1-Math.exp(-dt*26));vel[i]=0}
      else{vel[i]+=dt*5.5;val[i]=Math.max(tgt[i],val[i]-vel[i]*dt)}
      cap[i]=val[i]>=cap[i]?val[i]:Math.max(val[i],cap[i]-dt*.42);
    }
    if(quiet>1.5){c.style.opacity=0;if(quiet>2.3){val.fill(0);cap.fill(0);stop();g.clearRect(0,0,c.width,c.height);return}}
    draw();api.frames++;
  }
  function draw(){
    const w=c.width/dpr,h=c.height/dpr,p=6,W=w-p*2,H=(h-p*2)*Math.min(1,o.s),y0=h-p,ink=o.ink;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
    let fill;
    if(ink)fill=o.light?'#161616':'#f6f6f6';else{fill=g.createLinearGradient(p,0,p+W,0);fill.addColorStop(0,o.c1);fill.addColorStop(1,o.c2)}
    const edge=ink?(o.light?'#ffffff':'#0b0b0c'):'rgba(20,10,18,.35)',lw=ink?Math.max(2,W/420):1;
    g.lineJoin=g.lineCap='round';g.lineWidth=lw*2;g.strokeStyle=edge;g.fillStyle=fill;
    const s=W/N;
    if(o.m=='bars'){
      const b=s*.62;g.beginPath();
      for(let i=0;i<N;i++)g.roundRect(p+i*s+(s-b)/2,y0-Math.max(b*.5,val[i]*(H-b)),b,Math.max(b*.5,val[i]*(H-b)),b*.28);
      g.stroke();g.fill();g.beginPath();
      for(let i=0;i<N;i++)if(cap[i]>.02)g.roundRect(p+i*s+(s-b)/2,y0-cap[i]*(H-b)-b*.42,b,b*.2,b*.1);
      g.globalAlpha=.75;g.fill();g.globalAlpha=1;
    }else if(o.m=='forest'){
      // hai hàng cây: hàng sau mờ và nhỏ hơn, hàng trước lắc nhẹ theo tiếng trầm
      const tree=(x,H1,b,k)=>{const sw=Math.sin(t*2.2+x*.05)*(b*.05+bass*b*.16),n=3;g.moveTo(x-b*.07,y0);g.lineTo(x-b*.07,y0-H1*.16);
        for(let i=0;i<n;i++){const y=y0-H1*(.16+i*.25),bw=b*(.5-i*.12),q=sw*(.2+i*.28);g.lineTo(x-bw+q,y);g.lineTo(x-bw*(i==n-1?0:.42)+q*1.3,i==n-1?y0-H1:y-H1*.25)}
        for(let i=n-1;i>=0;i--){const y=y0-H1*(.16+i*.25),bw=b*(.5-i*.12),q=sw*(.2+i*.28);if(i<n-1)g.lineTo(x+bw*.42+q*1.3,y-H1*.25);g.lineTo(x+bw+q,y)}
        g.lineTo(x+b*.07,y0-H1*.16);g.lineTo(x+b*.07,y0);g.closePath()};
      const vary=i=>.8+.4*Math.abs(Math.sin(i*7.3+1));
      g.globalAlpha=.38;g.beginPath();for(let i=0;i<N-1;i+=2){const v=(val[i]+val[i+1])/2;tree(p+(i+1)*s,H*(.2+.5*v)*vary(i),s*1.9)}g.fill();g.globalAlpha=1;
      for(let i=1;i<N;i+=2){const v=(val[i-1]+val[i])/2;g.beginPath();tree(p+i*s,Math.min(H,H*(.16+.84*v)*vary(i+3)),s*1.75);g.stroke();g.fill()}
      g.beginPath();g.roundRect(p,y0-lw,W,lw*1.6,lw);g.fill();
    }else{
      const Y=i=>y0-lw*2-val[i]*(H-lw*6),line=()=>{g.beginPath();g.moveTo(p+s*.5,Y(0));for(let i=1;i<N;i++){const x0=p+(i-.5)*s,x1=p+(i+.5)*s,m=(x0+x1)/2;g.bezierCurveTo(m,Y(i-1),m,Y(i),x1,Y(i))}};
      line();g.lineTo(p+(N-.5)*s,y0);g.lineTo(p+s*.5,y0);g.closePath();g.globalAlpha=.2;g.fill();g.globalAlpha=1;
      line();g.lineWidth=lw*4;g.stroke();g.strokeStyle=fill;g.lineWidth=lw*2;g.stroke();
    }
  }
  return api;
}
