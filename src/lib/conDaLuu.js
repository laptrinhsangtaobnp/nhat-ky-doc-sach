// Các bạn đã đăng nhập bằng PIN trên máy này (anh chị em dùng chung điện thoại bố mẹ): lưu { id, ten, lop, ma, the }
// để bấm tên là vào. `the` = thẻ máy do máy chủ cấp sau lần nhập PIN đúng (thầy chốt 08/12/2026: PIN chỉ nhập 1 lần / máy);
// GVCN thu hồi được ("Đăng xuất mọi máy"). KHÔNG lưu PIN, không lưu dữ liệu đọc sách. Lỗi bộ nhớ → coi như trống.
const KHOA = 'nkds_con'

export function docConDaLuu() {
  try {
    const ds = JSON.parse(localStorage.getItem(KHOA) ?? '[]')
    return Array.isArray(ds) ? ds.filter(c => c && typeof c.id === 'string') : []
  } catch {
    return []
  }
}

export function ghiConDaLuu(ds) {
  try { localStorage.setItem(KHOA, JSON.stringify(ds)) } catch { /* trình duyệt chặn bộ nhớ → bỏ qua */ }
}
