# Thông báo đẩy (nhận tin cả khi đã tắt app)

App gửi thông báo tới điện thoại / iPad / máy tính kể cả khi không mở app:

| Tin | Ai nhận |
|---|---|
| 🧾 Đơn mới (bill vừa lưu) | Chủ Xưởng, Quản lý kho, Kế toán (trừ máy vừa lập bill) |
| 🔔 Thông báo chung (nhập hàng…) | Mọi vai trò (trừ máy vừa tạo) |
| 🧾 Đơn Zalo đại lý chốt | Chủ Xưởng |
| 📞 Khách lẻ Zalo để lại SĐT | Chủ Xưởng |

## 1. Cài máy chủ gửi tin (làm 1 lần, trên máy tính hoặc VPS)

Cần gói Firebase Blaze (đã có). Chi phí gần như 0 đ (nằm trong mức miễn phí của Cloud Functions).

1. Cài **Node.js 20 LTS** từ https://nodejs.org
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
