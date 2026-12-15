// Nhật ký áp dụng sáng kiến. Bài + ảnh qua Edge Function nhat-ky-ap-dung (kho ảnh riêng tư, máy chủ kiểm nhân viên);
// link cho hội đồng qua hàm Neon (chỉ quản trị). Hàm ném lỗi → giao diện dùng loiApDung(loi).
import { supabase } from '../lib/supabase'
import { thuNhoAnh } from '../lib/thuNhoAnh'
import { goiHamMayChu } from './taiKhoan'

const HAM = 'nhat-ky-ap-dung'

async function goi(ham) {
  const { data, error } = await supabase.rpc(ham)
  if (error) throw error
  return data
}

/** { ds: [{ id, ngay, viec, lop, noi_dung, anh: [đường dẫn], nguoi, cua_toi }], link: { đường dẫn: link tạm } } */
export const layDsApDung = () => goiHamMayChu(HAM, { viec: 'ds' })
/** Thu nhỏ rồi tải 1 ảnh → { duong, link }. */
export const taiAnhApDung = async tep => goiHamMayChu(HAM, { viec: 'tai_anh', anh: await thuNhoAnh(tep) })
/** Ghi mới / sửa (có id) → { id }. */
export const luuApDung = ({ id, ngay, viec, lop, noi_dung, anh }) =>
  goiHamMayChu(HAM, { viec: 'luu', id, ngay, viec_da_lam: viec, lop, noi_dung, anh })
export const xoaApDung = id => goiHamMayChu(HAM, { viec: 'xoa', id })
/** Trang chỉ xem (không đăng nhập): { ds, so, link } hoặc { loi: 'link_sai' }. */
export const xemApDung = ma => goiHamMayChu(HAM, { viec: 'xem', ma })
/** Mã link hội đồng (null = chưa tạo); tạo mới / đổi → mã mới, link cũ hết dùng. Chỉ quản trị. */
export const layLinkApDung = () => goi('lay_link_ap_dung')
export const doiLinkApDung = () => goi('doi_link_ap_dung')
