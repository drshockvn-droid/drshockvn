# Hướng dẫn khoá bảo mật Firebase (Publish Rules) – từng bước

Làm trên máy tính, mở https://console.firebase.google.com → chọn dự án **drshockvn-75287**.
Cả quá trình khoảng 15 phút. Làm lúc xưởng vắng (tối hoặc sáng sớm) cho chắc.

> Bộ Rules này đã được chạy thử tự động 87 tình huống (chủ xưởng, quản lý kho, kỹ thuật viên, kế toán, người lạ) và đều đúng.
> Bot Zalo và máy chủ thông báo đẩy dùng khoá quản trị (service account) nên **không bị Rules chặn**, không cần sửa gì trên VPS.

---

## Bước 1. Sao lưu dữ liệu (bắt buộc)
1. Menu trái: **Build → Realtime Database** → tab **Data**.
2. Bấm dấu **⋮** (3 chấm, góc phải) → **Export JSON**. Lưu file về máy, đặt tên kiểu `backup-20-12.json`.

## Bước 2. Kiểm tra cách đăng nhập
1. Menu trái: **Build → Authentication** → tab **Sign-in method**.
2. **Email/Password**: phải là *Enabled* (Bật).
3. **Anonymous** (Ẩn danh): nếu đang bật thì bấm vào → gạt **tắt** → Save. App không dùng kiểu đăng nhập này.
   (Kể cả quên tắt thì Rules vẫn chặn tài khoản ẩn danh, nhưng tắt cho gọn.)

## Bước 3. Kiểm tra quyền của từng người (QUAN TRỌNG NHẤT)
Sau khi Publish, ai **không có dòng quyền** sẽ bị chặn hoàn toàn – kể cả Chủ Xưởng.

1. **Authentication → tab Users**: mỗi người có một mã ở cột **User UID** (dãy chữ số dài).
2. **Realtime Database → Data** → mở nhánh **roles**. Mỗi người phải có một dòng:
   `UID của người đó : "admin"` (hoặc `"stock"`, `"tech"`, `"ketoan"`).
3. Đối chiếu: UID tài khoản Chủ Xưởng **bắt buộc** có dòng `"admin"`.
4. Thiếu ai thì thêm tay: rê chuột vào **roles** → bấm **+** → ô *Key* dán UID, ô *Value* gõ `admin` (hoặc `tech`, `stock`, `ketoan`) → **Add**.
   Nhân viên tạo bằng tab **Nhân sự** trong app thì app đã tự thêm dòng này.

Bảng vai trò: `admin` = Chủ Xưởng · `stock` = Quản lý kho · `tech` = Kỹ thuật viên · `ketoan` = Kế toán.

## Bước 4. Mọi máy dùng bản app mới
Tất cả điện thoại/máy tính trong xưởng phải đang **đăng nhập bằng email** (bản mới). Máy nào còn màn hình nhập mã PIN cũ: tải lại trang (kéo xuống / F5) rồi đăng nhập bằng email.

## Bước 5. Dán Rules và Publish
1. **Realtime Database → tab Rules**.
2. **Lưu bản cũ phòng khi cần quay lại**: bấm vào khung chữ → Ctrl+A → Ctrl+C → dán vào Ghi chú/Notes trên máy, đặt tên “rules cũ”.
3. Mở link sau, đây là bản Rules mới:
   https://raw.githubusercontent.com/drshockvn-droid/drshockvn/main/database.rules.json
   Bấm vào trang → Ctrl+A → Ctrl+C.
4. Quay lại tab Rules → bấm vào khung chữ → Ctrl+A → Ctrl+V (dán đè toàn bộ).
5. Bấm nút **Publish** (màu xanh, phía trên).
   - Nếu hiện chữ đỏ báo lỗi và không Publish được: **đừng sửa tay**, chụp màn hình gửi lại cho Claude.

## Bước 6. Kiểm tra ngay sau khi Publish (5 phút)
| Kiểm tra | Kết quả đúng |
|---|---|
| Mở link sau ở cửa sổ ẩn danh của trình duyệt: https://drshockvn-75287-default-rtdb.asia-southeast1.firebasedatabase.app/garage/inventory.json | Hiện chữ **Permission denied** (người lạ không đọc được kho) |
| Chủ Xưởng tải lại app | Thấy đủ kho, hoá đơn, tài chính, công nợ, Zalo đại lý |
| Kỹ thuật viên tải lại app, mở Báo giá | Thấy kho, lập bill được; **không** thấy tài chính/công nợ |
| Quản lý kho mở Phiếu nhập | Thấy danh sách phiếu, nhập hàng được |
| Kế toán mở Công nợ | Thấy sổ công nợ, thêm phiếu thu/chi mới được |
| Khách quét mã QR bảo hành trên phiếu in (bằng điện thoại không đăng nhập) | Vẫn hiện thông tin bảo hành |
| Nhắn thử bot Zalo trong nhóm | Bot vẫn trả lời như thường |

Có dòng nào **không đúng** → làm Bước 7.

## Bước 7. Nếu có sự cố
- **Một người bị báo “chưa được cấp quyền”**: quay lại Bước 3, thêm dòng `roles` cho UID của người đó. Không cần gỡ Rules.
- **Cả xưởng không dùng được**: vào tab Rules → dán lại “rules cũ” đã lưu ở Bước 5 → Publish. App chạy lại như trước. Rồi báo Claude kèm ảnh chụp lỗi.

---

## Ai được làm gì (sau khi khoá)
| Dữ liệu | Đọc | Ghi |
|---|---|---|
| Kho, hoá đơn, nhật ký kho, phiên bản app | mọi nhân viên | mọi nhân viên (KTV lập bill phải trừ kho) |
| Phiếu nhập, ảnh phiếu, ảnh sản phẩm, thông báo nhập hàng | mọi nhân viên | Chủ Xưởng, Quản lý kho |
| Nhân sự, hồ sơ garage, cấu hình AI, KPI thưởng, danh bạ khách | mọi nhân viên | Chủ Xưởng |
| Tài chính, báo cáo AI, Zalo đại lý (đơn, khách hỏi, bài đăng, dạy bot) | Chủ Xưởng | Chủ Xưởng |
| Trạng thái bot Zalo | Chủ Xưởng | chỉ bot |
| Công nợ | Chủ Xưởng, Kế toán | Chủ Xưởng; Kế toán chỉ **thêm mới** đối tác/phiếu thu chi, không sửa/xoá |
| Quyền (`roles`) | chính mình; Chủ Xưởng | Chủ Xưởng |
| Bảo hành điện tử | **ai cũng tra được** theo mã / biển số / SĐT (không lộ tên khách) | mọi nhân viên |
| Khoá bí mật thông báo đẩy (`serverSecrets`) | không ai (chỉ máy chủ) | không ai |
| Người chưa đăng nhập | chỉ tra bảo hành | không gì cả |

## Hạn chế còn lại (biết để phòng)
- Kỹ thuật viên có quyền ghi kho và hoá đơn (bắt buộc để lập bill), nên về lý thuyết vẫn có thể sửa nhầm. Nên **Export JSON sao lưu mỗi tuần**.
- Khoá API của trợ lý AI (`garage/aiConfig`) nhân viên nào cũng đọc được vì app cần dùng. Về sau nên chuyển sang gọi AI qua máy chủ.
- Việc nên làm thêm (không bắt buộc hôm nay): App Check và giới hạn API key theo tên miền – xem mục 6 trong `SECURITY_SETUP.md`.

## Dành cho người sửa code sau này
Mỗi lần sửa `database.rules.json` hoặc thêm đường dẫn mới trong `index.html`, chạy bộ kiểm tra:
`cd tests/rules && npm install && npm test` (cần Java 21+). Thêm tình huống mới vào `tests/rules/rules.test.mjs`.
