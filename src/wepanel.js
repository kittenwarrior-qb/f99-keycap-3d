// Cột cài đặt trong Wallpaper Engine: vừa sinh project.json (tools/project.mjs) vừa ghép giá trị vào trạng thái
import {THEMES,DEFAULT,LOOKS,LOOK} from './state.js';
import {BACKDROPS,LAYOUTS} from './backdrop.js';
import {MUSIC} from './music.js';
const SLOTS={Escape:'Esc',F1:'F1',F2:'F2',F3:'F3',F4:'F4',Delete:'Delete',Enter:'Enter',Space:'Space'};
const hex=v=>'#'+String(v).trim().split(/\s+/).slice(0,3).map(x=>Math.round(Math.min(1,Math.max(0,+x))*255).toString(16).padStart(2,'0')).join('');
const rgb=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(4)).join(' ');

// steam: bản Workshop không kèm Studio nên bỏ công tắc chuyển sang Studio
export function definition({steam,PROFILES,SURF,PRESETS,VFX}){
  const P={},D=DEFAULT;let n=0;
  const put=(k,o,c)=>{P[k]={order:n++,...o};if(steam){if(c)P[k].condition=c}else if(k!='here'&&!o.free)P[k].condition='here.value == true'+(c?' && '+c:'');delete P[k].free};
  const group=t=>put('g'+n,{text:t,type:'group',value:''});
  const combo=(k,text,o,value,c)=>put(k,{text,type:'combo',value,options:Object.entries(o).map(([v,l])=>({label:l,value:v}))},c);
  const bool=(k,text,value,c)=>put(k,{text,type:'bool',value},c);
  const color=(k,text,h,c)=>put(k,{text,type:'color',value:rgb(h)},c);
  const slider=(k,text,min,max,value,c)=>put(k,{text,type:'slider',min,max,value,fraction:false},c);
  if(!steam)bool('here','Chỉnh ngay tại đây (tắt để dùng Studio)',true);
  combo('look','Phong cách',LOOKS,'ink');bool('face','Mặt cười trên phím Space',true,'look.value == "ink"');
  const auto={auto:'Theo phong cách'};
  group('Keycap');
  combo('theme','Bộ màu',{...auto,...Object.fromEntries(Object.entries(THEMES).map(([k,v])=>[k,v.n])),custom:'Tự chọn màu'},'auto');
  D.theme.rows.forEach((r,i)=>color('row'+i,'Màu hàng '+(i+1),r[0],'theme.value == "custom"'));
  color('legend','Màu chữ','#f2e6ea','theme.value == "custom"');color('case','Màu vỏ',D.theme.case,'theme.value == "custom"');
  combo('profile','Dáng keycap',PROFILES,D.profile);combo('surf','Chất liệu',SURF,D.surf);
  combo('legendpos','Vị trí chữ',{...auto,f:'Mép trước',tl:'Góc trên trái',c:'Chính giữa'},'auto');
  put('boardimg',{text:'Ảnh phủ cả bộ keycap',type:'file',fileType:'image',value:''});
  group('Hiệu ứng khi nhấn');
  combo('vfx','Kiểu',{...auto,...VFX},'auto');color('vfxcolor','Màu',D.vfx.c,'vfx.value != "off"');slider('vfxsize','Độ bung (%)',40,200,100,'vfx.value != "off"');
  bool('push','Phím kế bên nhún theo',true);slider('glow','Sáng quanh phím khi gõ (%)',0,150,40);
  group('Nhạc');
  combo('music','Dải nhạc',MUSIC,D.music.m);combo('musicpos','Vị trí',{top:'Trên bàn phím',bottom:'Dưới bàn phím'},'top','music.value != "off"');slider('musicsize','Độ cao (%)',30,100,100,'music.value != "off"');
  group('Đèn nền');
  combo('led','Kiểu',{off:'Tắt',static:'Một màu',gradient:'Hai màu',react:'Sáng phím vừa gõ',ripple:'Gợn sóng khi gõ',breath:'Nhịp thở',wave:'Cầu vồng chạy',audio:'Theo nhạc'},D.rgb.m);
  color('led1','Màu 1',D.rgb.c1,'led.value != "off"');color('led2','Màu 2',D.rgb.c2,'led.value != "off"');slider('ledb','Độ sáng (%)',0,250,50,'led.value != "off"');bool('rain','Nền cầu vồng',false,'led.value != "off"');
  group('Keycap nhân vật');
  const ch={none:'Không',...Object.fromEntries(Object.entries(PRESETS).map(([k,v])=>[k,v[0]])),puff:'Ảnh của bạn, khối 3D',print:'Ảnh của bạn, in phẳng'};
  for(const[k,l]of Object.entries(SLOTS)){const id='k'+k.toLowerCase();combo(id,'Phím '+l,ch,'none');put(id+'img',{text:'Ảnh cho phím '+l,type:'file',fileType:'image',value:''},`(${id}.value == "puff" || ${id}.value == "print")`)}
  group('Vị trí');
  combo('layout','Vị trí bàn phím',LAYOUTS,D.layout);
  slider('zoom','Phóng (%)',40,250,100);slider('posx','Dời ngang',-60,60,0);slider('posy','Dời dọc',-60,60,0);
  group('Nghiêng và xoay bàn phím');
  bool('drag','Kéo chuột lên bàn phím để nghiêng',true);
  slider('tilt','Ngửa ra sau / chúi tới',-65,65,0);slider('lean','Nghiêng trái / phải',-65,65,0);slider('spin','Xoay tròn',-180,180,0);
  group('Nền');combo('bg','Nền',{...auto,...BACKDROPS},'auto');
  color('desk','Màu mặt bàn',D.theme.desk,'bg.value == "desk"');put('deskimg',{text:'Ảnh nền của bạn',type:'file',fileType:'image',value:''});bool('cable','Hiện dây',false);
  put('gperf',{text:'Hiệu năng',type:'group',value:'',free:1});
  put('fpslimit',{text:'FPS tối đa khi gõ',type:'slider',min:30,max:165,value:165,fraction:false,free:1});
  put('renderscale',{text:'Độ nét (%)',type:'slider',min:50,max:150,value:100,fraction:false,free:1});
  put('shadows',{text:'Đổ bóng',type:'bool',value:true,free:1});
  return P;
}

// base: trạng thái từ Studio; p: {tên: giá trị} mà Wallpaper Engine gửi
export function compose(base,p){
  if(p.here===false)return base;
  const L=LOOK[p.look]||LOOK.real;p={...p};for(const k in L)if(p[k]=='auto')p[k]=L[k];
  const s=structuredClone(base),has=k=>p[k]!==undefined,num=(k,f)=>{if(has(k))f(+p[k])},file=k=>p[k]?'file:'+p[k]:null;
  const t=THEMES[p.theme]||null;
  if(t)Object.assign(s.theme,{rows:t.rows?structuredClone(t.rows):null,alpha:t.alpha,mod:t.mod,accent:t.accent,case:t.case,plate:t.plate});
  else if(p.theme=='custom'){const l=has('legend')?hex(p.legend):'#f2e6ea';s.theme.rows=THEMES.pro.rows.map((r,i)=>[has('row'+i)?hex(p['row'+i]):r[0],l]);if(has('case'))s.theme.case=hex(p.case)}
  s.shine=!!s.theme.rows;
  if(has('desk'))s.theme.desk=hex(p.desk);
  for(const[k,f]of[['profile','profile'],['surf','surf'],['legendpos','legendPos'],['cable','cable'],['layout','layout'],['bg','bg'],['look','look'],['face','face']])if(has(k))s[f]=p[k];
  if(has('vfx'))s.vfx.m=p.vfx;if(has('vfxcolor'))s.vfx.c=hex(p.vfxcolor);num('vfxsize',v=>s.vfx.s=v/100);if(has('push'))s.vfx.push=p.push;
  if(has('music'))s.music.m=p.music;if(has('musicpos'))s.music.pos=p.musicpos;num('musicsize',v=>s.music.s=v/100);
  if(has('led'))s.rgb.m=p.led;if(has('led1'))s.rgb.c1=hex(p.led1);if(has('led2'))s.rgb.c2=hex(p.led2);num('ledb',v=>s.rgb.b=v/100);num('glow',v=>s.rgb.k=v/100);if(has('rain'))s.rgb.rain=p.rain;
  for(const k of['tilt','lean','spin'])num(k,v=>s.view[k]=v);num('posx',v=>s.view.x=v/100);num('posy',v=>s.view.y=v/100);if(has('drag'))s.drag=p.drag;num('zoom',v=>s.view.zoom=v/100);
  if(file('boardimg'))s.boardImg={a:file('boardimg'),z:1,x:0,y:0,nl:false};
  if(file('deskimg'))s.deskImg=file('deskimg');
  for(const code of Object.keys(SLOTS)){
    const id='k'+code.toLowerCase(),v=p[id],f=file(id+'img');if(!v||v=='none')continue;
    const k=s.keys[code]={...s.keys[code]};delete k.sc;
    if(v=='puff'){if(f)k.sc={k:'puff',a:f,s:1.1}}else if(v=='print'){if(f)Object.assign(k,{img:f,nl:true})}else k.sc={k:'preset',id:v,s:1};
  }
  return s;
}
