// Thông báo đẩy cho app Dr.ShockVN (Web Push chuẩn, khoá VAPID tự tạo lần đầu).
// - Khoá bí mật lưu ở /serverSecrets/vapid (Rules cấm mọi máy khách đọc), khoá công khai ở /garage/pushConfig/vapidPublic.
// - Máy nhận đăng ký ở /garage/pushTokens/{khoá} = { uid, sub, dev, name, at }.
// - Nguồn tin: /garage/pushEvents (app ghi khi có bill mới), /garage/notifications, /garage/zaloOrders, /garage/zaloLeads.
const { onValueCreated, onValueWritten } = require('firebase-functions/v2/database');
const admin = require('firebase-admin');
const webpush = require('web-push');

admin.initializeApp();
const OPTS = { instance: 'drshockvn-75287-default-rtdb', region: 'asia-southeast1' };
const APP_URL = 'https://drshockvn-droid.github.io/drshockvn/';
const ALL_ROLES = ['admin', 'stock', 'tech', 'ketoan'];
// BẢNG PHÂN LOẠI: loại tin -> vai trò được nhận (máy chủ quyết định, không theo dữ liệu máy khách gửi lên)
//   admin = Chủ Xưởng · stock = Quản lý kho · tech = Kỹ thuật viên · ketoan = Kế toán
const ROUTES = {
  invoice: ['admin', 'stock', 'ketoan'],          // Đơn mới (có tổng tiền) – KTV không xem hóa đơn nên không nhận
  import: ['admin', 'stock', 'tech', 'ketoan'],   // Nhập hàng mới (không có giá) – mọi người
  zaloOrder: ['admin'],                           // Đại lý chốt đơn Zalo – chỉ Chủ Xưởng duyệt
  zaloLead: ['admin']                             // Khách lẻ Zalo để lại SĐT – chỉ Chủ Xưởng
};
const rolesFor = type => ROUTES[type] || ['admin']; // loại lạ -> chỉ Chủ Xưởng
const db = () => admin.database();

async function getVapid(create) {
  const ref = db().ref('serverSecrets/vapid');
  const cur = (await ref.once('value')).val();
  if (cur && cur.publicKey && cur.privateKey) return cur;
  if (!create) return null;
  const k = webpush.generateVAPIDKeys();
  const res = await ref.transaction(v => (v && v.publicKey ? undefined : k));
  return res.committed ? k : res.snapshot.val();
}

// App ghi /garage/pushConfig/request khi chưa có khoá công khai -> tạo khoá (1 lần) và công bố khoá công khai
exports.pushSetup = onValueWritten({ ref: '/garage/pushConfig/request', ...OPTS }, async () => {
  const k = await getVapid(true);
  const pubRef = db().ref('garage/pushConfig/vapidPublic');
  if ((await pubRef.once('value')).val() !== k.publicKey) await pubRef.set(k.publicKey);
});

const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

async function sendPush({ title, body, roles, dev, tag }) {
  const k = await getVapid(false);
  if (!k) return;
  webpush.setVapidDetails(APP_URL, k.publicKey, k.privateKey);
  const [tokSnap, roleSnap] = await Promise.all([db().ref('garage/pushTokens').once('value'), db().ref('roles').once('value')]);
  const tokens = tokSnap.val() || {}, userRoles = roleSnap.val() || {};
  const want = new Set((roles || []).filter(r => ALL_ROLES.includes(r)));
  if (!want.size) return;
  const payload = JSON.stringify({ title: clip(title, 120), body: clip(body, 300), tag: clip(tag, 60), link: APP_URL });
  const jobs = Object.entries(tokens).map(async ([key, t]) => {
    if (!t || !t.sub || !t.sub.endpoint || !t.uid) return;
    if (dev && t.dev === dev) return; // không báo lại cho chính máy vừa tạo tin
    if (!want.has(userRoles[t.uid])) return; // vai trò lấy từ /roles, không tin vào dữ liệu máy khách
    try {
      await webpush.sendNotification(t.sub, payload, { TTL: 86400, urgency: 'high' });
    } catch (e) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) await db().ref('garage/pushTokens/' + key).remove();
      else console.warn('push lỗi', key, e && e.statusCode, e && e.body);
    }
  });
  await Promise.all(jobs);
}

// Tin do app tạo (VD bill mới): { type, title, body, dev, tag } – vai trò nhận lấy theo ROUTES[type]
exports.pushOnEvent = onValueCreated({ ref: '/garage/pushEvents/{id}', ...OPTS }, async event => {
  const e = event.data.val() || {};
  try { await sendPush({ title: e.title, body: e.body, roles: rolesFor(e.type), dev: e.dev, tag: e.tag }); }
  finally { await event.data.ref.remove(); }
});

// Thông báo chung (nhập hàng...) -> mọi vai trò, trừ máy đã tạo
exports.pushOnNotification = onValueCreated({ ref: '/garage/notifications/{id}', ...OPTS }, async event => {
  const n = event.data.val() || {};
  const type = n.type === 'IMPORT' ? 'import' : 'other';
  await sendPush({ title: '🔔 ' + (n.title || 'Thông báo'), body: n.message || '', roles: rolesFor(type), dev: n.device, tag: event.params.id });
});

// Đại lý chốt đơn qua Zalo -> Chủ Xưởng
exports.pushOnZaloOrder = onValueCreated({ ref: '/garage/zaloOrders/{code}', ...OPTS }, async event => {
  const o = event.data.val() || {};
  if (o.status && o.status !== 'pending') return;
  const total = Number(o.total || 0).toLocaleString('vi-VN');
  await sendPush({ title: '🧾 Đơn Zalo mới ' + (o.code || event.params.code), body: (o.groupName || '') + ' · ' + total + ' đ – mở app để duyệt', roles: rolesFor('zaloOrder'), tag: 'zo-' + event.params.code });
});

// Khách lẻ để lại SĐT qua Zalo bot -> Chủ Xưởng
exports.pushOnZaloLead = onValueCreated({ ref: '/garage/zaloLeads/{id}', ...OPTS }, async event => {
  const l = event.data.val() || {};
  await sendPush({ title: '📞 Khách lẻ Zalo', body: (l.zaloName || '') + ' – ' + (l.phone || ''), roles: rolesFor('zaloLead'), tag: 'zl-' + event.params.id });
});
