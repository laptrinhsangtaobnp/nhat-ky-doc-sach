// Mã lớp + PIN học sinh (Neon, chỉ qua hàm — nhân viên mọi lớp, GVCN lớp mình; máy chủ kiểm). PIN rõ chỉ trả lúc tạo.
import { supabase } from '../lib/supabase'
import { layTenDangNhapLop } from './hoSo'

async function goi(ham, thamSo) {
  const { data, error } = await supabase.rpc(ham, thamSo)
  if (error) throw error
  return data
}

export const layMaLop = lopId => goi('lay_ma_lop', { p_lop_id: lopId })
/** Đổi mã lớp (mã cũ hết dùng được; em đã nhớ trên máy phải nhập mã mới). */
export const doiMaLop = lopId => goi('doi_ma_lop', { p_lop_id: lopId })
/** [{ id, ho_ten, co_pin, bi_khoa }] */
export const layTinhTrangPin = lopId => goi('tinh_trang_pin_lop', { p_lop_id: lopId })
/** Đăng xuất 1 em khỏi mọi máy đã nhớ (lần sau phải nhập PIN) → số máy đã xoá. */
export const xoaTheMay = (lopId, hsId) => goi('xoa_the_may', { p_lop_id: lopId, p_hs: hsId })
/** Tạo PIN cho mọi em chưa có (hsId null) hoặc đặt lại PIN 1 em → [{ id, ho_ten, pin }]. */
export const taoPin = (lopId, hsId = null) => goi('tao_pin', { p_lop_id: lopId, p_hs: hsId })

/** Sau khi nhập học sinh: tạo PIN cho mọi em chưa có PIN ở các lớp [{ id, ten }] (em đã có PIN giữ nguyên).
 *  → { ds: [{ lop, ho_ten, ten_dang_nhap, pin }], lopLoi: [tên lớp chưa tạo được] }. 1 lớp lỗi không làm mất PIN lớp khác. */
export async function taoPinCacLop(cacLop) {
  const ds = [], lopLoi = []
  for (const l of cacLop) {
    try {
      const pin = await taoPin(l.id)
      const ten = await layTenDangNhapLop(l.id).catch(() => ({}))      // PIN chỉ trả 1 lần: thiếu tên đăng nhập vẫn phải giữ PIN
      ds.push(...pin.map(h => ({ lop: l.ten, ho_ten: h.ho_ten, ten_dang_nhap: ten[h.id], pin: h.pin })))
    } catch { lopLoi.push(l.ten) }
  }
  return { ds, lopLoi }
}
