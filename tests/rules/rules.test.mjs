// Kiểm tra database.rules.json theo từng vai (admin / stock / tech / ketoan / người lạ).
// Chạy: cd tests/rules && npm install && npm test   (cần Java 21+, tự bật Firebase Emulator)
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import fs from 'fs';
import { fileURLToPath } from 'url';
const rulesPath = process.argv[2] || fileURLToPath(new URL('../../database.rules.json', import.meta.url));
const env = await initializeTestEnvironment({ projectId: 'demo-drshock', database: { rules: fs.readFileSync(rulesPath, 'utf8'), host: '127.0.0.1', port: 9000 } });
await env.withSecurityRulesDisabled(async c => {
  const db = c.database();
  await db.ref().set({
    roles: { uAdmin: 'admin', uStock: 'stock', uTech: 'tech', uKt: 'ketoan' },
    warranty: { codes: { 'BH-AAAA': { code: 'BH-AAAA', plate: '51A12345' } }, byPlate: { '51A12345': { 'BH-AAAA': true } } },
    garage: { inventory: [{ id: 1 }], invoices: [{ id: 'HD1' }], stockLogs: [{ id: 1 }], staff: [{ id: 'uAdmin' }], finance: { m: 1 }, profile: { n: 1 },
      debt: { partners: { p1: { name: 'x' } }, payments: { pay1: { amount: 1 } } }, customers: { c: 1 }, meta: { appVersion: 'v1', staffKpi: { a: 1 } },
      serverSecrets: { vapid: { privateKey: 'secret' } },
      pushTokens: { tOther: { uid: 'uStock', sub: 's', dev: 'd' } }, zaloOrders: { o1: { status: 'pending', createdAt: 1 } } }
  });
});
const as = u => u ? env.authenticatedContext(u).database() : env.unauthenticatedContext().database();
let pass = 0, fail = 0;
async function t(name, expectOk, p) {
  try { await (expectOk ? assertSucceeds(p) : assertFails(p)); pass++; }
  catch (e) { fail++; console.log('SAI:', name, '| mong đợi', expectOk ? 'ĐƯỢC' : 'BỊ CHẶN', '|', e.message.slice(0, 120)); }
}
const R = (u, p) => as(u).ref(p).once('value');
const W = (u, p, v) => as(u).ref(p).set(v);
const U = (u, p, v) => as(u).ref(p).update(v);
const TX = (u, p) => as(u).ref(p).transaction(c => c);

// Người lạ chưa đăng nhập
await t('lạ đọc kho', false, R(null, 'garage/inventory'));
await t('lạ đọc gốc', false, R(null, '/'));
await t('lạ đọc roles', false, R(null, 'roles'));
await t('lạ tra BH theo mã', true, R(null, 'warranty/codes/BH-AAAA'));
await t('lạ tra BH theo biển', true, R(null, 'warranty/byPlate/51A12345'));
await t('lạ liệt kê toàn bộ BH', false, R(null, 'warranty/codes'));
await t('lạ ghi BH', false, W(null, 'warranty/codes/BH-XXXX', { a: 1 }));
// Tài khoản ẩn danh / chưa cấp quyền
await t('ẩn danh đọc roles của mình (để app báo chưa cấp quyền)', true, R('uAnon', 'roles/uAnon'));
await t('ẩn danh đọc kho', false, R('uAnon', 'garage/inventory'));
await t('ẩn danh tự cấp admin', false, W('uAnon', 'roles/uAnon', 'admin'));
await t('ẩn danh ghi hoá đơn', false, W('uAnon', 'garage/invoices', []));
// Kỹ thuật viên
await t('tech đọc quyền mình', true, R('uTech', 'roles/uTech'));
await t('tech đọc quyền người khác', false, R('uTech', 'roles/uAdmin'));
await t('tech tự nâng admin', false, W('uTech', 'roles/uTech', 'admin'));
for (const p of ['garage/inventory', 'garage/invoices', 'garage/stockLogs', 'garage/staff', 'garage/profile', 'garage/customers', 'garage/meta', 'garage/aiConfig', 'garage/receipts', 'garage/notifications', 'garage/productImages', 'garage/pushConfig'])
  await t('tech đọc ' + p, true, R('uTech', p));
await t('tech lập bill (transaction hoá đơn)', true, TX('uTech', 'garage/invoices'));
await t('tech trừ kho', true, TX('uTech', 'garage/inventory'));
await t('tech ghi nhật ký kho', true, TX('uTech', 'garage/stockLogs'));
await t('tech lưu trữ nhật ký kho', true, U('uTech', 'garage/stockLogsArchive', { '2026-12/x': { a: 1 } }));
await t('tech kích hoạt BH', true, U('uTech', '/', { 'warranty/codes/BH-T1': { code: 'BH-T1' }, 'warranty/byPlate/51A1/BH-T1': true, 'warranty/byPhone/0909/BH-T1': true }));
await t('tech ghi appVersion', true, W('uTech', 'garage/meta/appVersion', 'v2'));
await t('tech đọc tài chính', false, R('uTech', 'garage/finance'));
await t('tech đọc công nợ', false, R('uTech', 'garage/debt'));
await t('tech đọc đơn Zalo', false, R('uTech', 'garage/zaloOrders'));
await t('tech đọc báo cáo AI', false, R('uTech', 'garage/aiReport/latest'));
await t('tech sửa nhân sự', false, TX('uTech', 'garage/staff'));
await t('tech sửa hồ sơ garage', false, W('uTech', 'garage/profile', { n: 2 }));
await t('tech sửa cấu hình AI', false, W('uTech', 'garage/aiConfig', null));
await t('tech sửa KPI thưởng', false, U('uTech', 'garage/meta/staffKpi', { settings: {} }));
await t('tech tạo phiếu nhập', false, U('uTech', '/', { 'garage/receipts/PN1': { id: 'PN1' }, 'garage/receiptPhotos/PN1': 'x', 'garage/notifications/N1': { id: 'N1' } }));
await t('tech ghi đè danh bạ khách', false, U('uTech', 'garage/customers', { c: 2 }));
await t('tech đăng ký thông báo đẩy', true, W('uTech', 'garage/pushTokens/tTech', { uid: 'uTech', sub: 's', dev: 'd' }));
await t('tech giả token người khác', false, W('uTech', 'garage/pushTokens/tFake', { uid: 'uStock', sub: 's', dev: 'd' }));
await t('tech xoá token người khác', false, W('uTech', 'garage/pushTokens/tOther', null));
await t('tech gửi sự kiện đẩy', true, W('uTech', 'garage/pushEvents/e1', { type: 'INVOICE', title: 't', dev: 'd' }));
await t('tech yêu cầu khoá VAPID', true, W('uTech', 'garage/pushConfig/request', 123));
await t('tech đọc khoá bí mật VAPID', false, R('uTech', 'serverSecrets/vapid'));
await t('admin đọc khoá bí mật VAPID', false, R('uAdmin', 'serverSecrets/vapid'));
await t('tech liệt kê token đẩy của mọi người', false, R('uTech', 'garage/pushTokens'));
await t('tech ghi vapidPublic', false, W('uTech', 'garage/pushConfig/vapidPublic', 'x'));
// Quản lý kho
await t('stock tạo phiếu nhập (ảnh + thông báo)', true, U('uStock', '/', { 'garage/receipts/PN1': { id: 'PN1' }, 'garage/receiptPhotos/PN1': 'x', 'garage/notifications/N1': { id: 'N1' } }));
await t('stock sửa phiếu nhập', true, TX('uStock', 'garage/receipts/PN1'));
await t('stock lưu ảnh sản phẩm', true, W('uStock', 'garage/productImages/k1', 'data'));
await t('stock đọc tài chính', false, R('uStock', 'garage/finance'));
await t('stock đọc công nợ', false, R('uStock', 'garage/debt'));
await t('stock cấp quyền', false, W('uStock', 'roles/uTech', 'admin'));
await t('stock sửa nhân sự', false, TX('uStock', 'garage/staff'));
// Kế toán
await t('kế toán đọc công nợ', true, R('uKt', 'garage/debt'));
await t('kế toán thêm đối tác mới', true, W('uKt', 'garage/debt/partners/p2', { name: 'y' }));
await t('kế toán thêm phiếu thu/chi mới', true, W('uKt', 'garage/debt/payments/pay2', { amount: 5 }));
await t('kế toán sửa phiếu cũ', false, W('uKt', 'garage/debt/payments/pay1', { amount: 9 }));
await t('kế toán xoá phiếu', false, W('uKt', 'garage/debt/payments/pay1', null));
await t('kế toán ghi đè cả sổ nợ', false, W('uKt', 'garage/debt', {}));
await t('kế toán nhập số HĐ thuế (hoá đơn)', true, TX('uKt', 'garage/invoices'));
await t('kế toán đọc tài chính', false, R('uKt', 'garage/finance'));
// Chủ xưởng
await t('admin cấp quyền NV', true, W('uAdmin', 'roles/uNew', 'tech'));
await t('admin cấp quyền sai giá trị', false, W('uAdmin', 'roles/uNew2', 'boss'));
await t('admin thu hồi quyền', true, W('uAdmin', 'roles/uNew', null));
await t('admin sửa nhân sự', true, TX('uAdmin', 'garage/staff'));
await t('admin tài chính tháng', true, W('uAdmin', 'garage/finance/2026-12', { kpi: 1 }));
await t('admin hồ sơ garage', true, W('uAdmin', 'garage/profile', { n: 3 }));
await t('admin cấu hình AI', true, W('uAdmin', 'garage/aiConfig', { key: 'k' }));
await t('admin KPI thưởng', true, U('uAdmin', 'garage/meta/staffKpi', { settings: { a: 1 }, 'months/2026-12': { t: 1 } }));
await t('admin chốt thưởng', true, W('uAdmin', 'garage/meta/staffKpi/closed/2026-12', { a: 1 }));
await t('admin sửa/xoá công nợ', true, U('uAdmin', 'garage/debt', { 'payments/pay1': null, 'partners/p1': null }));
await t('admin khôi phục công nợ', true, W('uAdmin', 'garage/debt', { partners: {}, payments: {} }));
await t('admin nhập danh bạ khách', true, U('uAdmin', 'garage/customers', { c2: 1 }));
await t('admin đọc đơn Zalo (orderByChild)', true, as('uAdmin').ref('garage/zaloOrders').orderByChild('createdAt').limitToLast(40).once('value'));
await t('admin duyệt đơn Zalo', true, W('uAdmin', 'garage/zaloOrders/o1/status', 'approved'));
await t('admin gửi bài Zalo', true, W('uAdmin', 'garage/zaloPosts/x', { status: 'pending', createdAt: 1 }));
await t('admin dạy bot', true, W('uAdmin', 'garage/zaloTeach/examples/e', { q: 1 }));
await t('admin chọn nhóm Zalo', true, W('uAdmin', 'garage/zaloGroups/enabled/g1', true));
await t('admin ghi trạng thái bot (chỉ bot ghi)', false, W('uAdmin', 'garage/zaloBot/status', {}));
await t('admin đọc trạng thái bot', true, R('uAdmin', 'garage/zaloBot/status'));
await t('admin đẩy toàn bộ dữ liệu lên mây', true, W('uAdmin', 'garage/inventory', [{ id: 1 }]));
await t('admin ghi nhánh lạ ở gốc', false, W('uAdmin', 'drshock_garage_data', { a: 1 }));
console.log(`\nKẾT QUẢ: ${pass} đúng, ${fail} sai`);
await env.cleanup();
process.exit(fail ? 1 : 0);
