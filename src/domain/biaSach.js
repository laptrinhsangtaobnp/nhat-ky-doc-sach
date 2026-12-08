// Ảnh bìa sách tìm trên mạng: kiểm link, xếp ảnh hợp nhất lên đầu, link Google Hình ảnh. Hàm thuần — không gọi mạng.
// Máy không tự gán ảnh: thủ thư xem rồi bấm chọn (sách tiếng Việt dễ ra nhầm bìa).
import { boDau } from './taiKhoan'

export const BIA_TOI_DA_LINK = 300                // khớp ràng buộc cột sach.anh_bia
export const BIA_TOI_DA_UNG_VIEN = 12

/** Link ảnh dán tay / tìm được → link sạch, hoặc null nếu không dùng được (chỉ https, ≤ 300 ký tự, không khoảng trắng). */
export function chuanLinkAnh(s) {
  const u = String(s ?? '').trim()
  if (!u || u.length > BIA_TOI_DA_LINK || /\s/.test(u)) return null
  if (!/^https:\/\/[^/?#]+\.[^/?#]+/i.test(u)) return null
  return u
}

/** Chữ thầy cô dán vào ô link → { url } hoặc { loi } (câu dễ hiểu). Nhận cả link trang Google Hình ảnh (lấy imgurl trong đó),
 *  đổi http → https; ảnh "data:" (ảnh nhỏ của Google, không phải link) thì báo cách chép đúng. Trang vẫn cần thử tải ảnh. */
export function docLinkDan(s) {
  let u = String(s ?? '').trim()
  if (!u) return { loi: 'Chưa dán link' }
  if (/^data:/i.test(u)) return { loi: 'Đây là ảnh thu nhỏ, chưa phải link. Bấm vào ảnh cho ảnh hiện to bên phải, rồi chuột phải vào ảnh TO → "Sao chép địa chỉ hình ảnh".' }
  const m = u.match(/[?&]imgurl=([^&]+)/)
  if (m) { try { u = decodeURIComponent(m[1]) } catch { /* giữ nguyên */ } }
  u = u.replace(/^http:\/\//i, 'https://')
  if (u.length > BIA_TOI_DA_LINK) return { loi: 'Link quá dài (quá 300 ký tự). Thử chọn ảnh khác.' }
  const url = chuanLinkAnh(u)
  return url ? { url } : { loi: 'Đây không phải link ảnh. Chuột phải vào ảnh → "Sao chép địa chỉ hình ảnh" (không phải "Sao chép đường liên kết").' }
}

const tuCua = s => boDau(s).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)

/** Độ khớp 0–1 giữa tên sách thư viện và tên tìm được (tỉ lệ chữ của tên thư viện có trong tên tìm được, trừ khi tên tìm được dài hơn nhiều). */
export function doKhopTen(tenSach, tenTimDuoc) {
  const a = tuCua(tenSach), b = new Set(tuCua(tenTimDuoc))
  if (!a.length || !b.size) return 0
  const trung = a.filter(t => b.has(t)).length
  return trung / Math.max(a.length, b.size * 0.75)
}

/** Ứng viên từ máy chủ → bỏ link hỏng / trùng, xếp theo độ khớp tên (+ tác giả), lấy tối đa 12. Mỗi cái thêm `diem`. */
export function xepAnhBia(ungVien, sach) {
  const daCo = new Set()
  const tacGia = tuCua(sach?.tac_gia)
  return (ungVien ?? [])
    .map(u => ({ ...u, anh: chuanLinkAnh(u.anh) }))
    .filter(u => u.anh && !daCo.has(u.anh) && daCo.add(u.anh))
    .map(u => {
      const tg = new Set(tuCua(u.tac_gia))
      const khopTg = tacGia.length && tacGia.filter(t => tg.has(t)).length / tacGia.length
      return { ...u, diem: Math.round((doKhopTen(sach?.ten, u.ten) + 0.3 * (khopTg || 0)) * 100) / 100 }
    })
    .sort((x, y) => y.diem - x.diem)
    .slice(0, BIA_TOI_DA_UNG_VIEN)
}

/** Link mở Google Hình ảnh tìm bìa cuốn này (thủ thư tự chọn, chép địa chỉ ảnh dán vào). */
export function linkTimHinh(sach) {
  const q = ['bìa sách', sach?.ten, sach?.tac_gia].filter(Boolean).join(' ')
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`
}
