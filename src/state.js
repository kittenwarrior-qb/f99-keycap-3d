// alpha / mod / accent = [màu keycap, màu chữ]
export const THEMES={
 pro:{n:'F99 Pro đen hồng',rows:[['#2c2b2f','#d8d8de'],['#45444c','#d8d8de'],['#463d4b','#e6d6e6'],['#a85f7d','#ffe6f0'],['#dd98a5','#6d2f42'],['#e3b2c2','#6d2f42']],alpha:['#45444c','#d8d8de'],mod:['#2c2b2f','#d8d8de'],accent:['#dd98a5','#6d2f42'],case:'#2b2c2f',plate:'#1a1a1d',desk:'#d9d4d3',rgb:['#ffd3c4','#ffc0cc']},
 ink:{n:'Trắng đen truyện tranh',alpha:['#ffffff','#111111'],mod:['#1a1a1a','#ffffff'],accent:['#b4b4b4','#111111'],case:'#ffffff',plate:'#050505',desk:'#1b1b1d',rgb:['#ffffff','#ffffff']},
 f99:{n:'F99 trắng xám',alpha:['#eceae6','#26272b'],mod:['#bdbab5','#26272b'],accent:['#33363b','#f2f2f0'],case:'#efeeeb',plate:'#2a2b30',desk:'#3b3d42',rgb:['#4aa8ff','#c04dff']},
 blue:{n:'F99 xanh tím',alpha:['#f3f4f8','#4b5a86'],mod:['#a9c3ea','#33446e'],accent:['#a493dc','#ffffff'],case:'#f4f5f9',plate:'#3a4160',desk:'#c4d1e6',rgb:['#66b3ff','#a98bff']},
 night:{n:'Đen khói',alpha:['#2b2d33','#d9dce3'],mod:['#1d1f24','#9aa1ae'],accent:['#d8553f','#fff4ee'],case:'#17181c',plate:'#0f1013',desk:'#23252a',rgb:['#ff5a3c','#ff2e88']},
 matcha:{n:'Matcha',alpha:['#f1efdf','#4c6144'],mod:['#93ac7d','#f6f5e8'],accent:['#56744c','#f1efdf'],case:'#e8e4d0',plate:'#4d5c43',desk:'#8a7358',rgb:['#b9e07a','#ffe39a']},
 sakura:{n:'Sakura',alpha:['#fff3f4','#b04a68'],mod:['#f5b5c3','#8a2f4c'],accent:['#d9607f','#fff3f4'],case:'#fbe3e7',plate:'#8d5464',desk:'#e6c3c9',rgb:['#ff9fbd','#ffd1a8']},
 retro:{n:'Máy tính cũ',alpha:['#ddd5c0','#3b362d'],mod:['#a69c86','#2e2a22'],accent:['#c2573a','#fbf3df'],case:'#cfc6af',plate:'#4a4436',desk:'#5e6a5f',rgb:['#ffb14a','#ff7a3c']},
};
const t=THEMES.pro;
export const DEFAULT={v:1,theme:{rows:t.rows,alpha:t.alpha,mod:t.mod,accent:t.accent,case:t.case,plate:t.plate,desk:t.desk},profile:'cherry',surf:'pbt',font:'segoe',legendPos:'f',shine:true,
  keys:{},boardImg:null,rgb:{m:'react',rain:false,k:.4,c1:t.rgb[0],c2:t.rgb[1],b:.5,s:1},
  mice:[],follow:true,cable:false,bg:'plum',layout:'right',deskImg:null,parallax:false,vfx:{m:'spark',c:'#ffe6dc',s:1,push:true},drag:true,music:{m:'bars',s:1,pos:'top'},look:'real',face:true,view:{tilt:0,lean:0,spin:0,zoom:1,x:0,y:0}};
// mỗi phong cách kéo theo bộ màu, nền, hiệu ứng, vị trí chữ hợp với nó
export const LOOKS={real:'3D thật',ink:'Hoạt hình trắng đen'};
export const LOOK={real:{theme:'pro',bg:'plum',vfx:'spark',legendpos:'f'},ink:{theme:'ink',bg:'ink',vfx:'pop',legendpos:'c'}};
export function setLook(s,l){
  const o=LOOK[l],t=THEMES[o.theme];s.look=l;Object.assign(s.theme,{rows:t.rows?structuredClone(t.rows):null,alpha:t.alpha,mod:t.mod,accent:t.accent,case:t.case,plate:t.plate});
  s.shine=!!t.rows;s.bg=o.bg;s.vfx.m=o.vfx;s.legendPos=o.legendpos;
}
export function merge(d,s){ // sao chép sâu, giữ mặc định cho trường thiếu
  const o=structuredClone(d);
  for(const k in s||{}){const v=s[k];if(v===undefined)continue;o[k]=v&&typeof v=='object'&&!Array.isArray(v)&&o[k]&&typeof o[k]=='object'&&!Array.isArray(o[k])&&k!='keys'?merge(o[k],v):structuredClone(v)}
  return o;
}
