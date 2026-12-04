# Thông báo đẩy (nhận tin cả khi đã tắt app)

App gửi thông báo tới điện thoại / iPad / máy tính kể cả khi không mở app:

| Tin | Ai nhận |
|---|---|
| Loại tin | Chủ Xưởng | Quản lý kho | Kế toán | Kỹ thuật viên |
|---|:-:|:-:|:-:|:-:|
| 🧾 Đơn mới (có tổng tiền) | ✔ | ✔ | ✔ | — |
| 🔔 Nhập hàng mới (không có giá) | ✔ | ✔ | ✔ | ✔ |
| 🧾 Đơn Zalo đại lý chốt | ✔ | — | — | — |
| 📞 Khách lẻ Zalo để lại SĐT | ✔ | — | — | — |

- Máy vừa tạo tin không bị báo lại.
- Vai trò lấy trực tiếp từ mục Phân quyền (`/roles`) trên máy chủ: đổi vai trò cho ai thì tin nhận theo vai trò mới ngay.
- Bảng phân loại nằm ở `ROUTES` trong `functions/index.js` (và `PUSH_ROUTES_TEXT` trong `index.html` để hiện cho người dùng).

## 1. Cài máy chủ gửi tin (làm 1 lần, trên máy tính hoặc VPS)

Cần gói Firebase Blaze (đã có). Chi phí gần như 0 đ (nằm trong mức miễn phí của Cloud Functions).

1. Cài **Node.js 22 LTS** (chọn v22.x LTS, bấm "Windows Installer (.msi)") từ https://nodejs.org
2. Mở **PowerShell** (Windows) hoặc **Terminal** (Mac / VPS Ubuntu), chạy lần lượt:

```
npm install -g firebase-tools
firebase login
git clone https://github.com/drshockvn-droid/drshockvn.git
cd drshockvn/functions
npm install
cd ..
firebase deploy --only functions,database --project drshockvn-75287
```

- `firebase login` mở trình duyệt: đăng nhập đúng tài khoản Google sở hữu dự án Firebase.
- Nếu được hỏi bật API (Cloud Functions, Cloud Build, Eventarc, Artifact Registry…) → chọn **Yes**.
- Lần đầu có thể báo lỗi quyền Eventarc: đợi 3–5 phút rồi chạy lại lệnh `firebase deploy ...`.
- Lệnh này cũng đăng luôn **Rules** trong `database.rules.json` lên Firebase (không cần dán tay).

Khoá bảo mật (VAPID) được máy chủ tự tạo lần đầu, không cần làm gì thêm.

## 2. Bật trên từng máy

- **Android / máy tính (Chrome, Edge):** mở app → bấm 🔔 → **📲 Bật thông báo đẩy** → **Cho phép**.
- **iPhone / iPad (iOS 16.4 trở lên):** mở app bằng Safari → nút **Chia sẻ** → **Thêm vào MH chính** → mở app **Dr.ShockVN từ biểu tượng mới** → bấm 🔔 → **📲 Bật thông báo đẩy** → **Cho phép**.

Đăng xuất thì máy đó ngừng nhận tin; người khác đăng nhập trên cùng máy sẽ nhận tin theo vai trò của họ.

## Cập nhật sau này

Chỉ khi thư mục `functions/` thay đổi mới cần chạy lại:

```
cd drshockvn
git pull
cd functions && npm install && cd ..
firebase deploy --only functions --project drshockvn-75287
```
