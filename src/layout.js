// Toạ độ đo từ ảnh AULA F99 Pro (99 phím + núm xoay). Đơn vị: 1u = 19.05mm
const R=[0,1.275,2.275,3.275,4.275,5.275],V=15,N=16.15; // V: cột Home/PgUp/PgDn, N: numpad
export const KEYS=[];
const add=(code,scan,x,y,w,label,sub='',g='alpha',h=1,row=0)=>KEYS.push({i:KEYS.length,code,scan,x,y,w,h,label,sub,g,row});
const run=(x,row,list,g)=>list.forEach(([c,s,l,b],i)=>add(c,s,x+i,R[row],1,l,b,g,1,row));
const letters=(s,scan)=>[...s].map((c,i)=>['Key'+c,(scan+i).toString(16).toUpperCase(),c]);

add('Escape','1',0,0,1,'Esc','','accent',1,0);
['3B','3C','3D','3E','3F','40','41','42','43','44','57','58'].forEach((s,i)=>add('F'+(i+1),s,2+i+(i>>2)*.4,0,1,'F'+(i+1),'',(i>>2)==1?'mod':'alpha',1,0));
add('Delete','E053',V,0,1,'Delete','','mod',1,0);
run(N,0,[['ScrollLock','46','Scroll'],['LaunchApp2','E021','Calc']],'mod');

run(0,1,[['Backquote','29','`','~'],['Digit1','2','1','!'],['Digit2','3','2','@'],['Digit3','4','3','#'],['Digit4','5','4','$'],['Digit5','6','5','%'],['Digit6','7','6','^'],['Digit7','8','7','&'],['Digit8','9','8','*'],['Digit9','A','9','('],['Digit0','B','0',')'],['Minus','C','-','_'],['Equal','D','=','+']],'alpha');
add('Backspace','E',13,R[1],1.75,'← Back','','mod',1,1);
run(V,1,[['Home','E047','Home']],'mod');
run(N,1,[['NumLock','45','Num'],['NumpadDivide','E035','/'],['NumpadMultiply','37','*'],['NumpadSubtract','4A','-']],'mod');

add('Tab','F',0,R[2],1.5,'Tab','','mod',1,2);
run(1.5,2,letters('QWERTYUIOP',16).concat([['BracketLeft','1A','[','{'],['BracketRight','1B',']','}']]),'alpha');
add('Backslash','2B',13.5,R[2],1.25,'\\','|','alpha',1,2);
run(V,2,[['PageUp','E049','PgUp']],'mod');
run(N,2,[['Numpad7','47','7'],['Numpad8','48','8'],['Numpad9','49','9']],'alpha');
add('NumpadAdd','4E',N+3,R[2],1,'+','','mod',2,3);

add('CapsLock','3A',0,R[3],1.75,'Caps','','mod',1,3);
run(1.75,3,letters('ASDFGHJKL',30).concat([['Semicolon','27',';',':'],['Quote','28',"'",'"']]),'alpha');
add('Enter','1C',12.75,R[3],2,'Enter','','accent',1,3);
run(V,3,[['PageDown','E051','PgDn']],'mod');
run(N,3,[['Numpad4','4B','4'],['Numpad5','4C','5'],['Numpad6','4D','6']],'alpha');

add('ShiftLeft','2A',0,R[4],2.25,'⇧ Shift','','mod',1,4);
run(2.25,4,letters('ZXCVBNM',44).concat([['Comma','33',',','<'],['Period','34','.','>'],['Slash','35','/','?']]),'alpha');
add('ShiftRight','36',12.25,R[4],1.5,'⇧ Shift','','mod',1,4);
run(13.75,4,[['ArrowUp','E048','↑']],'accent');
run(N,4,[['Numpad1','4F','1'],['Numpad2','50','2'],['Numpad3','51','3']],'alpha');
add('NumpadEnter','E01C',N+3,R[4],1,'Enter','','accent',2,5);

add('ControlLeft','1D',0,R[5],1.25,'Ctrl','','mod',1,5);
add('MetaLeft','E05B',1.25,R[5],1.25,'Win','','mod',1,5);
add('AltLeft','38',2.5,R[5],1.25,'Alt','','mod',1,5);
add('Space','39',3.75,R[5],6.25,'━','','accent',1,5);
add('AltRight','E038',10,R[5],1.25,'Alt','','mod',1,5);
add('Fn','',11.25,R[5],1.25,'Fn','','mod',1,5);
run(12.75,5,[['ArrowLeft','E04B','←'],['ArrowDown','E050','↓'],['ArrowRight','E04D','→']],'accent');
add('Numpad0','52',N,R[5],2,'0','','alpha',1,5);
add('NumpadDecimal','53',N+2,R[5],1,'.','','alpha',1,5);

export const W=20.15,H=6.275;
export const KNOB={x:19.6,y:.43};
KEYS.forEach(k=>{k.cx=k.x+k.w/2-W/2;k.cz=k.y+k.h/2-H/2});
export const BY=Object.fromEntries(KEYS.map(k=>[k.code,k]));
export const BYSCAN=Object.fromEntries(KEYS.filter(k=>k.scan).map(k=>[k.scan,k]));
export const GROUPS={all:()=>true,alpha:k=>k.g=='alpha',mod:k=>k.g=='mod',accent:k=>k.g=='accent',wasd:k=>/^Key[WASD]$/.test(k.code),frow:k=>k.y==0,num:k=>k.x>=N&&k.y>1,arrow:k=>/^Arrow/.test(k.code)};
