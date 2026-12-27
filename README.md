<div align="center">

# 🎭 Fake Face HTK

**Studio Chân Dung 3D Thời Gian Thực — Mặt Người & Bàn Tay Ngay Trên Trình Duyệt**

*Không cần máy scan đắt tiền. Không cần gửi ảnh lên server. Bật camera lên là mặt bạn biến thành tượng 3D sống động ngay trước mắt!*

![Three.js](https://img.shields.io/badge/Three.js-0.188-black?style=for-the-badge&logo=three.js)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Face%20%26%20Hand-0097A7?style=for-the-badge)
![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-Realtime%203D-990000?style=for-the-badge)

</div>

---

## ✨ Có gì hay ho trong **Fake Face HTK**?

- 🎥 **Áp mặt thật trực tiếp lên lưới 3D**: Dùng MediaPipe `FaceLandmarker` (478 điểm mốc) + `VideoTexture` phủ thẳng khuôn mặt từ webcam lên mô hình 3D theo thời gian thực.
- 🖐️ **Bắt trọn 2 bàn tay (42 khớp)**: Dựng khung bàn tay 3D có khớp bo tròn, ngón tay chuyển động mượt mà cùng khuôn mặt.
- 🧍 **Chế độ Chân Dung Mẫu (khi chưa bật camera)**: Tượng bán thân người điêu khắc sẵn có da PBR, mắt bóng phản quang studio, lông mày, môi, tóc, tai, cổ áo và 2 bàn tay cử động tự nhiên.
- 📸 **Bối cảnh Studio chụp chân dung**: Phông nền gradient cong, bệ trưng tượng đá tối viền đồng, vòng sáng halo dịu và ánh sáng 3 điểm (`Studio` / `Nắng chiều` / `Điện ảnh`).
- 🎨 **4 chất liệu mô hình**: `Người thật` · `Tượng đá` · `Kim loại` · `Khung lưới`.
- 🧊 **Đóng băng 3D & Xoay 360°**: Chụp lại đúng biểu cảm và dáng tay, xoay zoom soi từng góc.
- 📦 **Xuất file cực nhanh**: Tải thẳng mô hình `.GLB` (mở bằng Blender / Windows 3D Viewer / Unity) hoặc chụp ảnh `.PNG`.
- 🔒 **Riêng tư 100%**: Toàn bộ AI & dựng hình 3D chạy hoàn toàn trên trình duyệt của bạn, không tải hình ảnh webcam lên bất kỳ server nào.

---

## 🚀 Chạy thử trên máy

```bash
git clone https://github.com/shirmtry/fake-face-HTK.git
cd fake-face-HTK
npm install
npm run dev
```

Hoặc build bản production:

```bash
npm run build
npm run preview
```

Trên Windows có sẵn script chạy nhanh:

```powershell
.\deploy.ps1
```

---

## 🎮 Hướng dẫn nhanh

1. Mở trình duyệt tại `http://localhost:5173` (hoặc `http://localhost:4173` với bản preview).
2. Ngắm chân dung 3D mẫu — kéo chuột để xoay 360°, cuộn chuột để zoom.
3. Bấm **Bật Camera Quét Mặt Thật** và cấp quyền webcam.
4. Thử đổi chất liệu (`Người thật` / `Tượng đá` / `Kim loại` / `Khung lưới`) và bối cảnh (`Studio` / `Nắng chiều` / `Điện ảnh`).
5. Bấm **Đóng băng 3D** để giữ dáng rồi **Xuất .GLB** hoặc **Chụp .PNG**!

---

## 🛠️ Công nghệ sử dụng

- **[Three.js](https://threejs.org/)** — Engine dựng hình 3D WebGL, `MeshPhysicalMaterial`, `RoomEnvironment`, `OrbitControls`, `GLTFExporter`.
- **[MediaPipe Tasks Vision](https://developers.google.com/mediapipe)** — Nhận diện khuôn mặt 478 điểm và 2 bàn tay 21 khớp thời gian thực.
- **[Vite](https://vitejs.dev/)** — Build tool siêu nhanh.

---

## ☕ Donate / Ủng hộ tác giả

Nếu thấy **Fake Face HTK** hay ho, vui vẻ hoặc hữu ích thì ném cho tao ly cà phê lấy tinh thần code tiếp nha **hẹ hẹ**!

| Ngân hàng | Số tài khoản |
| :--- | :--- |
| **MB Bank** | `0374756847` |

---

<div align="center">

Made with 😂 & WebGL · **Fake Face HTK** — *hẹ hẹ*

</div>
