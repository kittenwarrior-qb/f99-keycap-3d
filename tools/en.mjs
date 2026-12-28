// Bản tiếng Anh của cột cài đặt Wallpaper Engine. Thêm chữ mới trong wepanel.js thì thêm ở đây, thiếu là báo lỗi khi dựng
export const EN={
'Chỉnh ngay tại đây (tắt để dùng Studio)':'Use these settings (turn off to use Studio)',
'Phong cách':'Look','3D thật':'Realistic 3D','Hoạt hình trắng đen':'Black and white cartoon','Mặt cười trên phím Space':'Smiley on the Space key',
'Bộ màu':'Color set','Theo phong cách':'Match the look','F99 Pro đen hồng':'Black to pink','Trắng đen truyện tranh':'Comic black and white','F99 trắng xám':'White and gray','F99 xanh tím':'Blue and purple','Đen khói':'Smoky black','Máy tính cũ':'Retro computer','Tự chọn màu':'Custom colors',
'Màu chữ':'Legend color','Màu vỏ':'Case color','Dáng keycap':'Keycap shape','Cherry (giống F99 Pro)':'Cherry','XDA phẳng':'XDA (flat)','SA cao tròn':'SA (tall, round)',
'Huntsman (model của bạn)':'Huntsman (your model)','Gaming (model của bạn)':'Gaming (your model)','Khối vuông (model của bạn)':'Square (your model)',
'Chất liệu':'Material','PBT nhám':'Matte PBT','ABS bóng':'Glossy ABS','Kim loại':'Metal','Pudding xuyên LED':'Pudding (LED glows through)',
'Vị trí chữ':'Legend position','Mép trước':'Front edge','Góc trên trái':'Top left','Chính giữa':'Center','Ảnh phủ cả bộ keycap':'Image across all keycaps',
'Hiệu ứng khi nhấn':'Key press effect','Kiểu':'Style','Không':'None','Tia truyện tranh':'Comic rays','Vòng sáng':'Glow ring','Vòng sáng và tia':'Glow ring and sparks','Cánh hoa bay':'Flying petals','Bong bóng':'Bubbles','Màu':'Color','Độ bung (%)':'Burst size (%)','Phím kế bên nhún theo':'Nearby keys bounce','Sáng quanh phím khi gõ (%)':'Glow around pressed keys (%)',
'Nhạc':'Music','Dải nhạc':'Visualizer','Thanh nhạc':'Bars','Rừng thông':'Pine forest','Sóng mềm':'Soft wave','Vị trí':'Position','Trên bàn phím':'Above the keyboard','Dưới bàn phím':'Below the keyboard','Độ cao (%)':'Height (%)',
'Đèn nền':'Backlight','Tắt':'Off','Một màu':'Single color','Hai màu':'Two colors','Sáng phím vừa gõ':'Light up pressed keys','Gợn sóng khi gõ':'Ripple on key press','Nhịp thở':'Breathing','Cầu vồng chạy':'Rainbow wave','Theo nhạc':'React to music','Màu 1':'Color 1','Màu 2':'Color 2','Độ sáng (%)':'Brightness (%)','Nền cầu vồng':'Rainbow base',
'Keycap nhân vật':'Character keycaps','Chân mèo':'Cat paw','Vịt vàng':'Yellow duck','Nấm đỏ':'Red mushroom','Xương rồng':'Cactus','Hành tinh':'Planet','Trái tim':'Heart','Ma nhỏ':'Little ghost','Mèo đen':'Black cat','Ảnh của bạn, khối 3D':'Your image, 3D shape','Ảnh của bạn, in phẳng':'Your image, flat print',
'Vị trí bàn phím':'Keyboard position','Bên phải, chừa chỗ icon bên trái':'Right, room for icons on the left','Bên trái, chừa chỗ icon bên phải':'Left, room for icons on the right','Phóng (%)':'Zoom (%)','Dời ngang':'Move horizontally','Dời dọc':'Move vertically',
'Nghiêng và xoay bàn phím':'Tilt and rotate the keyboard','Kéo chuột lên bàn phím để nghiêng':'Drag the keyboard to tilt it','Ngửa ra sau / chúi tới':'Tilt back / forward','Nghiêng trái / phải':'Tilt left / right','Xoay tròn':'Rotate',
'Nền':'Background','Truyện tranh tối':'Dark comic','Truyện tranh giấy sáng':'Light comic paper','Mận chiều':'Dusk plum','Xanh đêm':'Night blue','Rêu trầm':'Deep moss','Than khói':'Charcoal','Mặt bàn vải (cũ)':'Fabric desk','Màu mặt bàn':'Desk color','Ảnh nền của bạn':'Your background image','Hiện dây':'Show cable',
'Hiệu năng':'Performance','FPS tối đa khi gõ':'Max FPS while typing','Độ nét (%)':'Render scale (%)','Đổ bóng':'Shadows',
};
const SAME=new Set(['Keycap','Matcha','Sakura','OEM','Slime','Donut']);
const tr=t=>EN[t]??(SAME.has(t)?t:/^Ảnh cho phím /.test(t)?t.replace('Ảnh cho phím ','Image for the ')+' key':/^Phím /.test(t)?t.slice(5)+' key':/^Màu hàng /.test(t)?t.replace('Màu hàng','Row')+' color':null);
// đổi chữ trong bảng thành khóa ui_..., trả về từ điển hai thứ tiếng
export function localize(props){
  const vi={},en={},ids=new Map();
  const key=t=>{
    if(!ids.has(t)){const e=tr(t);if(e==null)throw Error('Chưa dịch: '+t);
      let k='ui_kc_'+e.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');while(k in en)k+='_2';
      ids.set(t,k);vi[k]=t;en[k]=e}
    return ids.get(t)};
  for(const p of Object.values(props)){p.text=key(p.text);p.options?.forEach(o=>o.label=key(o.label))}
  return{'en-us':en,'vi-vn':vi};
}
