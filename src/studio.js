import {KEYS,GROUPS} from './layout.js';
import {PROFILES,FONTS} from './caps.js';
import {PRESETS} from './sculpt.js';
import {SHAPES} from './mouse.js';
import {VFX} from './vfx.js';
import {MUSIC} from './music.js';
import {LOOKS,setLook} from './state.js';
import {BACKDROPS,LAYOUTS} from './backdrop.js';
import {THEMES,DEFAULT,merge} from './state.js';

// h('div.cls',{props},...con)
function h(tag,p={},...c){
  const[t,...cl]=tag.split('.'),e=document.createElement(t);if(cl.length)e.className=cl.join(' ');
  for(const k in p)k.startsWith('on')?e.addEventListener(k.slice(2),p[k]):k in e?e[k]=p[k]:e.setAttribute(k,p[k]);
  e.append(...c.flat().filter(x=>x!=null&&x!==false));return e;
}
const readURL=f=>new Promise((r,j)=>{const x=new FileReader();x.onload=()=>r(x.result);x.onerror=()=>j(Error('Không đọc được file'));x.readAsDataURL(f)});
const isImg=n=>/\.(png|jpe?g|webp)$/i.test(n),isModel=n=>/\.(glb|gltf|stl|obj)$/i.test(n);
async function shrink(url,max){ // ảnh được nén lại để wallpaper luôn nhẹ
  const i=new Image();i.src=url;await i.decode();const f=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');
  c.width=Math.max(1,i.width*f);c.height=Math.max(1,i.height*f);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/webp',.9);
}

export function start(app,link){
  document.body.classList.add('studio');
  let S=app.state,tab='key',mouseI=0,timer=0,undo=[],lastSaved=JSON.stringify(S);
  const sel=app.sel,panel=document.getElementById('panel'),body=h('div.body'),status=h('span.status'),toast=h('div.toast',{role:'status'}),marks=h('div.marks');
  const tabs={key:'Phím',theme:'Bộ màu',led:'Hiệu ứng',mouse:'Chuột',scene:'Cảnh'};
  const nav=h('nav',{role:'tablist'},Object.entries(tabs).map(([k,n])=>h('button',{role:'tab',id:'t-'+k,onclick:()=>{tab=k;draw()}},n)));
  panel.append(h('header',{},h('strong',{},'F99 Studio'),status),nav,body,h('footer',{},
    h('button',{onclick:back},'Hoàn tác'),h('button',{onclick:exportAll},'Xuất'),h('button',{onclick:()=>pick('.json',importAll)},'Nhập'),
    h('button',{onclick:()=>{if(confirm('Đưa mọi thứ về mặc định? Bạn vẫn hoàn tác được.')){S=merge(DEFAULT,{});sel.clear();save();draw()}}},'Đặt lại')));
  document.body.append(toast,marks);
  const say=(t,bad)=>{toast.textContent=t;toast.className='toast show'+(bad?' bad':'');clearTimeout(say.t);say.t=setTimeout(()=>toast.className='toast',bad?6000:2600)};
  const setLink=ok=>{status.textContent=link.hasBridge()?ok?'Đã nối với wallpaper':'Mất kết nối F99Bridge':'Chưa có F99Bridge: chỉ xem thử';status.classList.toggle('ok',ok)};
  link.on({link:setLink,state(){},library:()=>{}});setLink(link.live());

  function save(){
    app.apply(S).then(mark);clearTimeout(timer);
    timer=setTimeout(async()=>{
      const j=JSON.stringify(S);if(j===lastSaved)return;undo.push(lastSaved);if(undo.length>60)undo.shift();lastSaved=j;
      if(link.hasBridge()){const r=await link.saveState(S).catch(()=>null);if(!r?.ok)say('Chưa lưu được. Kiểm tra F99Bridge còn chạy không.',true)}
    },350);
  }
  function back(){clearTimeout(timer);const now=JSON.stringify(S);if(now===lastSaved&&!undo.length)return say('Không còn gì để hoàn tác');S=JSON.parse(now!==lastSaved?lastSaved:undo.pop());lastSaved=JSON.stringify(S);app.apply(S).then(mark);link.saveState(S);draw()}

  // khung chọn phím vẽ bằng DOM, bám theo camera
  function mark(){
    const c=document.getElementById('c').getBoundingClientRect();marks.replaceChildren(...[...sel].map(code=>{
      const k=app.BY[code],q=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>app.project(k.cx+(a-.5)*k.w,.95,k.cz+(b-.5)*k.h)),x=q.map(p=>p[0]),y=q.map(p=>p[1]),l=Math.min(...x),t=Math.min(...y);
      return h('i',{style:`left:${c.left+l}px;top:${c.top+t}px;width:${Math.max(...x)-l}px;height:${Math.max(...y)-t}px`})}));
  }
  app.onFrame=mark;
  app.onPick=(code,e)=>{
    if(e.shiftKey||e.ctrlKey){sel.has(code)?sel.delete(code):sel.add(code)}else{sel.clear();sel.add(code)}
    tab='key';draw();mark();
  };
  app.onPickMouse=i=>{mouseI=i;tab='mouse';draw()};
  app.onMouseMoved=()=>{save();draw()};

  // ---------- điều khiển ----------
  const row=(l,...c)=>h('label.row',{},h('span',{},l),...c);
  const color=(l,v,f)=>row(l,h('input',{type:'color',value:v,oninput:e=>{f(e.target.value);save()}}));
  const slider=(l,v,a,b,s,f)=>{const o=h('output',{},String(v));return row(l,h('input',{type:'range',min:a,max:b,step:s,value:v,oninput:e=>{o.textContent=e.target.value;f(+e.target.value);save()}}),o)};
  const select=(l,v,o,f)=>row(l,h('select',{onchange:e=>{f(e.target.value);save();draw()}},Object.entries(o).map(([k,n])=>h('option',{value:k,selected:k===v},n))));
  const check=(l,v,f)=>h('label.row.check',{},h('input',{type:'checkbox',checked:v,onchange:e=>{f(e.target.checked);save();draw()}}),h('span',{},l));
  const sec=(t,...c)=>h('section',{},h('h2',{},t),...c);
  const btn=(t,f,c='')=>h('button'+(c&&'.'+c),{onclick:f},t);
  const pick=(accept,f,multiple)=>{const i=h('input',{type:'file',accept,multiple:!!multiple});i.onchange=()=>i.files.length&&f([...i.files]);i.click()};
  const each=f=>{for(const c of sel){const o=S.keys[c]??={};f(o);for(const k in o)if(o[k]===undefined)delete o[k];if(!Object.keys(o).length)delete S.keys[c]}save()};
  const styleNow=k=>{const s=app.styleOf(k);return[s.c,s.l]};
  const first=()=>S.keys[[...sel][0]]||{};

  async function store(file,max=512){ // File -> id tài nguyên
    if(isImg(file.name))return link.saveAsset(file.name,'image/webp',await shrink(await readURL(file),max));
    if(isModel(file.name)){if(file.size>40e6)throw Error('Model lớn hơn 40 MB, hãy giảm lưới trước');return link.saveAsset(file.name,'model',await readURL(file))}
    throw Error('Chỉ nhận PNG, JPG, WEBP, GLB, GLTF, STL, OBJ');
  }
  async function putOnKeys(files,mode){
    if(!sel.size)return say('Chọn phím trước đã',true);
    try{const keys=[...sel];
      for(let i=0;i<files.length&&i<Math.max(1,keys.length);i++){
        const f=files[i],id=await store(f),tg=files.length>1?[keys[i]]:keys; // nhiều file: rải lần lượt vào các phím đã chọn
        const a=await app.asset(id);if(!a)throw Error('Không mở được '+f.name);
        for(const c of tg){const o=S.keys[c]??={};if(a.model){o.sc={k:'model',a:id,s:1,full:mode=='full'};const[t0,t1]=a.model.userData.tris;if(t1<t0)say(`Đã rút gọn ${Math.round(t0).toLocaleString('vi')} còn ${Math.round(t1).toLocaleString('vi')} tam giác`)}
          else if(mode=='puff')o.sc={k:'puff',a:id,s:1,h:.3};else{o.img=id;o.iz=1;o.ix=0;o.iy=0;o.nl=true}}
      }
      save();draw()}catch(e){say(e.message,true)}
  }

  // ---------- các tab ----------
  const T={
    key(){
      const o=first(),n=sel.size,k=n?app.BY[[...sel][0]]:null,sc=o.sc;
      const quick=h('div.chips',{},Object.entries({all:'Tất cả',alpha:'Chữ số',mod:'Phím chức năng',accent:'Phím nhấn',wasd:'WASD',frow:'Hàng F',num:'Numpad',arrow:'Mũi tên'}).map(([g,t])=>btn(t,()=>{sel.clear();KEYS.filter(GROUPS[g]).forEach(x=>sel.add(x.code));draw();mark()})),n?btn('Bỏ chọn',()=>{sel.clear();draw();mark()}):null);
      if(!n)return[sec('Chọn phím',h('p',{},'Muốn màu và hiệu ứng ở đây có tác dụng, tắt mục "Chỉnh ngay tại đây" trong Wallpaper Engine. Keycap gắn từng phím thì luôn hiện.'),h('p',{},'Bấm vào phím trên bàn phím. Giữ Ctrl hoặc Shift để chọn nhiều phím.'),quick)];
      const g=styleNow(k);
      return[sec(n==1?`Phím ${k.label||'Space'}`:`${n} phím`,quick),
        sec('Màu và chữ',color('Keycap',o.c||g[0],v=>each(x=>x.c=v)),color('Chữ',o.l||g[1],v=>each(x=>x.l=v)),
          select('Chất liệu',o.m||'',{'':'Theo bộ',...app.SURF_NAMES},v=>each(x=>x.m=v||undefined)),
          row('Chữ in',h('input',{type:'text',maxLength:12,value:o.t??'',placeholder:k.label||'trống',oninput:e=>each(x=>x.t=e.target.value||undefined)})),
          check('Ẩn chữ',!!o.nl,v=>each(x=>x.nl=v||undefined))),
        sec('Thêm từ ảnh hoặc file 3D',h('div.drop',{},'Kéo ảnh hoặc model thả vào đây'),
          h('div.btns',{},btn('Ảnh in lên phím',()=>pick('image/*',f=>putOnKeys(f,'img'),true)),btn('Ảnh thành khối 3D',()=>pick('image/*',f=>putOnKeys(f,'puff'),true)),
            btn('Model gắn lên phím',()=>pick('.glb,.gltf,.stl,.obj',f=>putOnKeys(f,'top'),true)),btn('Model thay cả keycap',()=>pick('.glb,.gltf,.stl,.obj',f=>putOnKeys(f,'full'),true))),
          o.img?[slider('Phóng ảnh',o.iz??1,.3,3,.05,v=>each(x=>x.iz=v)),slider('Lệch ngang',o.ix??0,-1,1,.02,v=>each(x=>x.ix=v)),slider('Lệch dọc',o.iy??0,-1,1,.02,v=>each(x=>x.iy=v)),check('Chỉ in giữa mặt phím',!!o.fit,v=>each(x=>x.fit=v||undefined)),btn('Gỡ ảnh',()=>{each(x=>{delete x.img;delete x.nl;delete x.iz;delete x.ix;delete x.iy;delete x.fit});draw()})]:null),
        sec('Keycap nhân vật',h('div.chips',{},Object.entries(PRESETS).map(([id,[t]])=>h('button',{ariaPressed:String(sc?.id===id),onclick:()=>{each(x=>x.sc={k:'preset',id,s:1});draw()}},t))),
          sc?[slider('Cỡ',sc.s??1,.4,2.2,.05,v=>each(x=>x.sc&&(x.sc.s=v))),slider('Xoay',sc.ry??0,-180,180,5,v=>each(x=>x.sc&&(x.sc.ry=v))),slider('Nâng lên',sc.y??0,-.6,.6,.02,v=>each(x=>x.sc&&(x.sc.y=v))),
            sc.k=='puff'?slider('Độ phồng',sc.h??.3,.05,.8,.05,v=>each(x=>x.sc&&(x.sc.h=v))):null,
            sc.k=='model'?h('div.btns',{},btn('Lật dọc 90°',()=>{each(x=>x.sc&&(x.sc.rx=((x.sc.rx||0)+1)%4))}),btn('Lật ngang 90°',()=>{each(x=>x.sc&&(x.sc.rz=((x.sc.rz||0)+1)%4))})):null,
            sc.k=='model'?check('Thay cả keycap',!!sc.full,v=>each(x=>x.sc&&(x.sc.full=v))):null,btn('Gỡ khối 3D',()=>{each(x=>delete x.sc);draw()})]:null),
        library(),
        h('div.btns',{},btn('Trả phím về mặc định',()=>{for(const c of sel)delete S.keys[c];save();draw()}))];
    },
    theme(){
      const t=S.theme,G={alpha:'Chữ số',mod:'Chức năng',accent:'Phím nhấn'};
      return[sec('Bộ có sẵn',h('div.themes',{},Object.values(THEMES).map(x=>h('button',{onclick:()=>{S.theme={rows:x.rows?structuredClone(x.rows):null,alpha:[...x.alpha],mod:[...x.mod],accent:[...x.accent],case:x.case,plate:x.plate,desk:x.desk};S.shine=!!x.rows;S.rgb.rain=false;S.rgb.c1=x.rgb[0];S.rgb.c2=x.rgb[1];if(S.mice[0]){S.mice[0].c=x.case;S.mice[0].c2=x.rows?x.rows[3][0]:x.accent[0]}save();draw()}},h('span.sw',{},(x.rows?x.rows.map(r=>r[0]):[x.alpha[0],x.mod[0],x.accent[0],x.case]).map(c=>h('i',{style:'background:'+c}))),x.n)))),
        sec('Màu keycap',check('Chuyển màu theo hàng',!!t.rows,v=>t.rows=v?structuredClone(THEMES.pro.rows):null),(t.rows?t.rows.map((_,i)=>[i,'Hàng '+(i+1)]):Object.entries(G)).map(([k,n])=>[t.rows||t,k,n]).map(([t,k,n])=>h('div.pair',{},h('span',{},n),h('input',{type:'color',title:'Keycap '+n,ariaLabel:'Màu keycap '+n,value:t[k][0],oninput:e=>{t[k][0]=e.target.value;save()}}),h('input',{type:'color',title:'Chữ '+n,ariaLabel:'Màu chữ '+n,value:t[k][1],oninput:e=>{t[k][1]=e.target.value;save()}}))),color('Vỏ',t.case,v=>t.case=v),color('Plate',t.plate,v=>t.plate=v)),
        sec('Keycap',select('Dáng',S.profile,PROFILES,v=>S.profile=v),select('Chất liệu',S.surf,app.SURF_NAMES,v=>S.surf=v),select('Phông chữ',S.font,Object.fromEntries(Object.entries(FONTS).map(([k,v])=>[k,v[0]])),v=>S.font=v),select('Vị trí chữ',S.legendPos,{f:'Mép trước (F99 Pro)',tl:'Góc trên trái',c:'Chính giữa'},v=>S.legendPos=v),check('LED xuyên chữ',S.shine,v=>S.shine=v)),
        sec('Ảnh phủ cả bộ keycap',h('div.btns',{},btn(S.boardImg?'Đổi ảnh':'Chọn ảnh',()=>pick('image/*',async f=>{try{S.boardImg={a:await store(f[0],2048),z:1,x:0,y:0,nl:false};save();draw()}catch(e){say(e.message,true)}})),S.boardImg?btn('Gỡ ảnh',()=>{S.boardImg=null;save();draw()}):null),
          S.boardImg?[slider('Phóng',S.boardImg.z,1,4,.05,v=>S.boardImg.z=v),slider('Ngang',S.boardImg.x,-1,1,.02,v=>S.boardImg.x=v),slider('Dọc',S.boardImg.y,-1,1,.02,v=>S.boardImg.y=v),check('Ẩn hết chữ',S.boardImg.nl,v=>S.boardImg.nl=v)]:null)];
    },
    led(){const r=S.rgb,v=S.vfx;return[sec('Dải nhạc (chỉ hiện trên hình nền)',select('Kiểu',S.music.m,MUSIC,x=>S.music.m=x),select('Vị trí',S.music.pos,{top:'Trên bàn phím',bottom:'Dưới bàn phím'},x=>S.music.pos=x)),sec('Khi nhấn phím',select('Kiểu',v.m,VFX,x=>v.m=x),color('Màu',v.c,x=>v.c=x),slider('Độ bung',v.s,.4,2,.05,x=>v.s=x),check('Phím kế bên nhún theo',v.push,x=>v.push=x)),sec('Đèn nền',h('div.chips',{},btn('Dịu mắt',()=>{Object.assign(r,structuredClone(DEFAULT.rgb));save();draw()}),btn('Tắt đèn',()=>{r.m='off';save();draw()}),btn('Cầu vồng',()=>{Object.assign(r,{m:'ripple',rain:true,b:1,k:.8});save();draw()})),select('Hiệu ứng',r.m,{off:'Tắt',static:'Một màu',gradient:'Chuyển màu tĩnh',ripple:'Gợn sóng khi gõ',react:'Sáng phím vừa gõ',wave:'Cầu vồng chạy',breath:'Nhịp thở',audio:'Theo nhạc'},v=>r.m=v),check('Nền cầu vồng',!!r.rain,v=>r.rain=v),color('Màu 1',r.c1,v=>r.c1=v),color('Màu 2',r.c2,v=>r.c2=v),slider('Độ sáng',r.b,0,2.5,.05,v=>r.b=v),slider('Sáng khi gõ',r.k??.4,0,1.5,.05,v=>r.k=v),slider('Tốc độ',r.s,.2,3,.1,v=>r.s=v),
      h('p',{},['wave','breath','audio'].includes(r.m)?'Hiệu ứng này vẽ liên tục khoảng 30 khung hình/giây.':'Hiệu ứng này không tốn GPU khi bạn không gõ.',r.m=='audio'?' Nhạc chỉ nhận được trong Wallpaper Engine.':''))]},
    mouse(){
      mouseI=Math.min(mouseI,S.mice.length-1);const m=S.mice[mouseI];
      return[sec('Chuột trên bàn',h('div.chips',{},S.mice.map((x,i)=>h('button',{ariaPressed:String(i==mouseI),onclick:()=>{mouseI=i;draw()}},`${i+1}. ${x.a?'Model riêng':SHAPES[x.shape].n}`)),S.mice.length<4?btn('Thêm chuột',()=>{const n=S.mice.length;S.mice.push({shape:Object.keys(SHAPES)[n%4],c:'#2b2d33',c2:'#17181c',x:14.2+4.6*n,z:.2,r:0,s:1,wire:false});mouseI=n;save();draw()}):null),
          check('Chuột số 1 trượt theo con trỏ thật',S.follow,v=>S.follow=v),h('p',{},'Kéo chuột ngay trên cảnh để đặt vị trí.')),
        m?sec('Chuột '+(mouseI+1),m.a?null:select('Dáng',m.shape,Object.fromEntries(Object.entries(SHAPES).map(([k,v])=>[k,v.n])),v=>m.shape=v),m.a?null:[color('Vỏ',m.c,v=>m.c=v),color('Thân dưới',m.c2,v=>m.c2=v),check('Có dây',m.wire,v=>m.wire=v)],slider('Xoay',m.r,-180,180,5,v=>m.r=v),slider('Cỡ',m.s,.5,1.6,.05,v=>m.s=v),
          h('div.btns',{},btn('Dùng model 3D riêng',()=>pick('.glb,.gltf,.stl,.obj',async f=>{try{const id=await store(f[0]);if(!await app.asset(id))throw Error('Không mở được '+f[0].name);m.a=id;save();draw()}catch(e){say(e.message,true)}})),m.a?btn('Lật dọc 90°',()=>{m.rx=((m.rx||0)+1)%4;save()}):null,m.a?btn('Lật ngang 90°',()=>{m.rz=((m.rz||0)+1)%4;save()}):null,m.a?btn('Bỏ model riêng',()=>{delete m.a;save();draw()}):null,btn('Xóa chuột này',()=>{S.mice.splice(mouseI,1);save();draw()}))):null]},
    scene(){const v=S.view;return[sec('Góc nhìn',h('div.chips',{},[['Trực diện',0],['Nghiêng nhẹ',18],['Nghiêng',40]].map(([t,a])=>h('button',{ariaPressed:String(v.tilt==a),onclick:()=>{v.tilt=a;v.lean=v.spin=0;app.orb.ta=app.orb.te=0;save();draw()}},t))),slider('Ngửa / chúi',v.tilt,-65,65,1,x=>v.tilt=x),slider('Nghiêng trái / phải',v.lean||0,-65,65,1,x=>v.lean=x),slider('Xoay tròn',v.spin||0,-180,180,1,x=>v.spin=x),slider('Phóng',v.zoom,.4,2.5,.02,x=>v.zoom=x),slider('Ngang',v.x,-1,1,.02,x=>v.x=x),slider('Dọc',v.y,-1,1,.02,x=>v.y=x),check('Cảnh xoay nhẹ theo con trỏ',S.parallax,x=>S.parallax=x),h('p',{},'Kéo vùng trống để xoay thử, bấm đúp để về chính diện.')),
      sec('Phong cách',select('Kiểu vẽ',S.look,LOOKS,x=>{setLook(S,x);draw()}),check('Mặt cười trên phím Space (trắng đen)',S.face,x=>S.face=x)),sec('Bố cục và nền',select('Vị trí trên hình nền',S.layout,LAYOUTS,x=>S.layout=x),select('Nền',S.bg,BACKDROPS,x=>S.bg=x)),sec('Mặt bàn',color('Màu',S.theme.desk,x=>{S.theme.desk=x}),h('div.btns',{},btn('Dùng ảnh làm lót bàn',()=>pick('image/*',async f=>{try{S.deskImg=await store(f[0],2560);save();draw()}catch(e){say(e.message,true)}})),S.deskImg?btn('Gỡ ảnh',()=>{S.deskImg=null;save();draw()}):null),check('Hiện dây bàn phím',S.cable,x=>S.cable=x))]},
  };

  // thư mục keycaps/: thả file vào là hiện ở đây
  let libList=null;
  function library(){
    const box=h('div.chips');
    const fill=()=>{box.replaceChildren(...(libList||[]).map(n=>btn(n.replace(/\.\w+$/,''),async()=>{const r=await link.api('file?n='+encodeURIComponent(n));if(!r.ok)return say('Không mở được '+n,true);putOnKeys([new File([await r.blob()],n)],isImg(n)?'puff':'top')})));if(!libList?.length)box.append(h('p',{},link.hasBridge()?'Thả file ảnh, GLB, STL hoặc OBJ vào thư mục keycaps rồi bấm Làm mới.':'Cần F99Bridge để đọc thư mục keycaps.'))};
    const load=async()=>{if(!link.hasBridge())return fill();const r=await link.api('library').catch(()=>null);libList=r?.ok?(await r.json()).map(decodeURIComponent):[];fill()};
    libList?fill():load();return sec('Kho keycap của bạn',box,h('div.btns',{},btn('Làm mới',load)));
  }

  function draw(){
    const y=body.scrollTop;for(const b of nav.children)b.ariaSelected=String(b.id=='t-'+tab);
    if(body.dataset.t!==tab){body.dataset.t=tab;body.replaceChildren(...T[tab]().flat().filter(Boolean));body.scrollTop=0}
    else{body.replaceChildren(...T[tab]().flat().filter(Boolean));body.scrollTop=y}
  }

  // ---------- xuất / nhập kèm toàn bộ ảnh và model ----------
  async function exportAll(){
    const ids=new Set([S.deskImg,S.boardImg?.a,...S.mice.map(m=>m.a),...Object.values(S.keys).flatMap(k=>[k.img,k.sc?.a])].filter(Boolean)),assets=[];
    for(const id of ids){const a=await link.loadAsset(id);if(a)assets.push(a)}
    const u=URL.createObjectURL(new Blob([JSON.stringify({f99:1,state:S,assets})],{type:'application/json'}));h('a',{href:u,download:'f99-keycap.json'}).click();setTimeout(()=>URL.revokeObjectURL(u),5000);
  }
  async function importAll([f]){
    try{const d=JSON.parse(await f.text());if(!d.f99||!d.state)throw 0;const map={};for(const a of d.assets||[])map[a.id]=await link.saveAsset(String(a.name),String(a.type),String(a.data));
      const fix=o=>{for(const k in o)if(typeof o[k]=='string'&&map[o[k]])o[k]=map[o[k]];else if(o[k]&&typeof o[k]=='object')fix(o[k])};fix(d.state);S=merge(DEFAULT,d.state);save();draw();say('Đã nhập cấu hình')}catch{say('File này không phải cấu hình của F99 Studio',true)}
  }

  addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drag')});
  addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
  addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drag');const f=[...e.dataTransfer.files];if(!f.length)return;
    if(!sel.size){const k=app.keyAt(e);if(k)sel.add(k)}tab='key';putOnKeys(f,isImg(f[0].name)?'puff':'top')});
  addEventListener('resize',mark);
  draw();
}
