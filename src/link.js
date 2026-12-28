// Nối với F99Bridge.exe. Trong Wallpaper Engine trang chạy từ file:// nên đọc cấu hình bằng thẻ script;
// trong Studio trang chạy từ http://127.0.0.1 nên dùng fetch kèm token.
const HTTP=location.protocol.startsWith('http');
const h={};let ws=null,ok=false,wantMouse=true,token=HTTP?location.hash.slice(1):'',port=HTTP?+location.port:0;
if(HTTP&&token){try{sessionStorage.kc=token}catch{}history.replaceState(null,'',location.pathname+location.search)}
if(HTTP&&!token)try{token=sessionStorage.kc||''}catch{}
export const on=o=>Object.assign(h,o);
export const live=()=>ok;
export const hasBridge=()=>HTTP&&!!token;
const script=src=>new Promise(r=>{const s=document.createElement('script');s.src=src;s.onload=()=>{s.remove();r(true)};s.onerror=()=>{s.remove();r(false)};document.head.append(s)});
export const api=(p,o={})=>fetch('/api/'+p,{...o,headers:{'X-KC':token,...o.headers}});

export async function initial(){
  let s=null;
  if(HTTP){if(token){const r=await api('state').catch(()=>null);if(r?.ok)s=await r.json().catch(()=>null)}}
  else{await script('user/state.js');s=window.KC_STATE||null}
  connect();
  return s||{};
}
async function connect(){
  if(!HTTP){window.KC_BRIDGE=null;await script('user/bridge.js?'+Date.now());if(window.KC_BRIDGE)({port,token}=window.KC_BRIDGE)}
  if(!token||!port)return void setTimeout(connect,4000);
  ws=new WebSocket(`ws://127.0.0.1:${port}/ws?t=${token}`);
  ws.onopen=()=>{ok=true;ws.send(wantMouse?'m1':'m0');h.link?.(true)};
  ws.onmessage=e=>{
    const d=e.data,v=d.slice(2);
    switch(d[0]){
      case'd':h.key(v,true);break;
      case'u':h.key(v,false);break;
      case'm':{const i=v.indexOf(',');h.cursor(+v.slice(0,i),+v.slice(i+1));break}
      case'b':h.button(+v[0],v[2]=='1');break;
      case'k':h.knob(+v);break;
      case'w':h.wheel(+v);break;
      case's':h.state(JSON.parse(v));break;
      case'l':h.library?.();break;
    }
  };
  ws.onclose=()=>{const was=ok;ok=false;if(was){h.close();h.link?.(false)}setTimeout(connect,3000)};
}
export function want(m){if(m===wantMouse)return;wantMouse=m;if(ok)ws.send(m?'m1':'m0')}

const mem=new Map();
export async function loadAsset(id){
  if(mem.has(id))return mem.get(id);
  if(HTTP){if(!token)return null;const r=await api('asset?id='+id);if(!r.ok)return null;return JSON.parse((await r.text()).replace(/^KC_ASSET\(/,'').replace(/\);?\s*$/,''))}
  let got=null;const prev=window.KC_ASSET;window.KC_ASSET=a=>{if(a.id===id)got=a;else prev?.(a)};
  await script(`user/assets/${id}.js`);return got;
}
export async function saveAsset(name,type,data){
  const b=new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(name+data)));
  const id=[...b].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join(''),a={id,name,type,data};
  mem.set(id,a);
  if(hasBridge()){const r=await api('asset?id='+id,{method:'POST',body:`KC_ASSET(${JSON.stringify(a)});`});if(!r.ok)throw Error('Không lưu được file (mã '+r.status+')')}
  return id;
}
export const saveState=s=>hasBridge()?api('state',{method:'POST',body:JSON.stringify(s)}):Promise.resolve({ok:false});
