# F99 Keycap 3D

Hình nền Wallpaper Engine: bàn phím cơ 3D 99 phím có núm xoay, nhún theo bàn phím thật, có dải nhạc.

*Interactive 3D mechanical keyboard wallpaper for Wallpaper Engine. Fan-made, not affiliated with any keyboard brand.*

![Xem trước](dist/preview.jpg)

**[Subscribe trên Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3864939485)**: cài nhanh nhất, có dải nhạc và cột cài đặt tiếng Anh, tiếng Việt. Bản này không nhún theo bàn phím thật; muốn có thì cài bản đầy đủ bên dưới.

*Get it on [Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3864939485) (no real key reaction), or install the full version from [Releases](https://github.com/kittenwarrior-qb/f99-keycap-3d/releases).*

## Có gì

- Phím lún và nảy theo phím thật (cần F99Bridge), bấm chuột vào phím cũng được
- Hai phong cách: 3D thật và hoạt hình trắng đen
- Hiệu ứng khi nhấn, đèn nền, dải nhạc (thanh nhạc, rừng thông, sóng)
- Nghiêng, xoay, dời, phóng tự do
- Studio: đổi màu, in ảnh, biến ảnh thành keycap 3D, gắn model GLB, GLTF, STL, OBJ cho từng phím
- Chỉ vẽ khi có gì đó chuyển động

## Cài bản đầy đủ

1. Tải file zip ở mục Releases, hoặc tự dựng theo phần dưới.
2. Chép thư mục vào `wallpaper_engine/projects/myprojects/`.
3. Chọn wallpaper trong Wallpaper Engine.
4. Chạy `F99Bridge.exe` trong thư mục đó để nhận phím thật và mở Studio.

## F99Bridge làm gì

Wallpaper Engine không đưa phím bấm vào wallpaper web, nên cần một chương trình nhỏ chuyển tín hiệu. Nó đọc phím và chuột trên toàn máy, vì vậy hãy đọc [mã nguồn](src/Bridge.cs) trước khi chạy.

- Chỉ nghe ở `127.0.0.1`, bắt buộc token ngẫu nhiên, kiểm tra Host và Origin
- Không ghi phím ra đĩa, không gửi gì ra mạng
- Không có wallpaper kết nối thì ngừng nhận phím
- File exe chưa ký số nên Windows có thể cảnh báo. Không yên tâm thì tự dựng từ mã nguồn.

## Tự dựng

Cần Windows và Node.js 18 trở lên. F99Bridge được biên dịch bằng csc có sẵn trong .NET Framework.

```powershell
npm run build
```

- `dist/`: bản đầy đủ, có F99Bridge.exe
- `steam/`: bản cho Steam Workshop, không có exe

## Giấy phép

Mã nguồn: [MIT](LICENSE). Có dùng [three.js](https://threejs.org) (MIT). Tên sản phẩm thuộc về chủ sở hữu của chúng.
