// Nhật ký áp dụng sáng kiến: danh sách việc, kiểm bài trước khi gửi (máy chủ luu_ap_dung kiểm lại), gộp theo tháng, tóm tắt. Hàm thuần.

/** Việc đã áp dụng, viết theo lời thủ thư. Đổi mã → sửa cả danh sách trong luu_ap_dung (SQL). */
export const VIEC_AP_DUNG = [
  { ma: 'mt', ten: 'Mượn – trả sách trên app' },
  { ma: 'dm', ten: 'Cập nhật danh mục, ảnh bìa sách' },
  { ma: 'ts', ten: 'Học sinh tìm và đặt sách' },
  { ma: 'nk', ten: 'Học sinh ghi nhật ký đọc' },
  { ma: 'gt', ten: 'Học sinh giới thiệu sách cho bạn' },
  { ma: 'tt', ten: 'Thử thách lớp, hộ chiếu đọc sách' },
  { ma: 'gd', ten: 'Đọc sách cùng gia đình' },
  { ma: 'dl', ten: 'Điều chỉnh sách, hoạt động theo số liệu' },
  { ma: 'kh', ten: 'Khác' },
]
export const tenViec = ma => VIEC_AP_DUNG.find(v => v.ma === ma)?.ten ?? ma
export const AP_DUNG_TOI_DA_ANH = 6
export const AP_DUNG_TOI_DA_CHU = 1500

/** Bài trống để ghi mới. */
export const baiApDungMoi = homNay => ({ ngay: homNay, viec: [], lop: '', noi_dung: '', anh: [] })

/** Kiểm bài → câu lỗi hoặc null. */
export function kiemApDung(b, homNay) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.ngay ?? '')) return 'Chọn ngày áp dụng.'
  if (b.ngay > homNay) return 'Ngày áp dụng không được sau hôm nay.'
  if (!b.viec?.length) return 'Chọn ít nhất 1 việc đã làm.'
  const dai = (b.noi_dung ?? '').trim().length
  if (dai < 10) return 'Viết vài dòng: đã làm gì, với lớp nào, các em thế nào.'
  if (dai > AP_DUNG_TOI_DA_CHU) return `Ghi chép dài quá (tối đa ${AP_DUNG_TOI_DA_CHU} ký tự).`
  if ((b.anh?.length ?? 0) > AP_DUNG_TOI_DA_ANH) return `Tối đa ${AP_DUNG_TOI_DA_ANH} ảnh mỗi lần ghi.`
  return null
}

const moiTruoc = (a, b) => b.ngay.localeCompare(a.ngay) || b.id - a.id

/** Gộp theo tháng, mới nhất trước → [{ thang: '2026-12', ten: 'Tháng 12/2026', ds }]. */
export function apDungTheoThang(ds) {
  const m = new Map()
  for (const b of [...ds].sort(moiTruoc)) {
    const t = b.ngay.slice(0, 7)
    if (!m.has(t)) m.set(t, [])
    m.get(t).push(b)
  }
  return [...m].map(([thang, d]) => ({ thang, ten: `Tháng ${Number(thang.slice(5))}/${thang.slice(0, 4)}`, ds: d }))
}

/** Tóm tắt đầu trang xem: số lần ghi, người ghi, số ảnh, từ – đến ngày, đếm theo việc (chỉ việc đã có). */
export function tomTatApDung(ds) {
  const ngay = ds.map(b => b.ngay).sort()
  return {
    lan: ds.length, anh: ds.reduce((n, b) => n + b.anh.length, 0), nguoi: [...new Set(ds.map(b => b.nguoi).filter(Boolean))],
    tu: ngay[0] ?? null, den: ngay.at(-1) ?? null,
    viec: VIEC_AP_DUNG.map(v => ({ ...v, so: ds.filter(b => b.viec.includes(v.ma)).length })).filter(v => v.so),
  }
}

/** "3A" → "Lớp 3A"; "Khối 4", "Toàn trường" giữ nguyên; trống → "". */
export function nhanLopApDung(lop) {
  const l = (lop ?? '').trim()
  return /^\d/.test(l) ? `Lớp ${l}` : l
}

/** Số liệu sử dụng cho trang xem: chỉ hiện mục đã có (> 0). */
export const soLieuApDung = so => [
  ['sach', 'đầu sách trong danh mục'], ['muon', 'lượt mượn sách'], ['nhat_ky', 'lần học sinh ghi nhật ký'],
  ['doc_xong', 'lượt đọc xong sách'], ['gioi_thieu', 'bài giới thiệu sách đã duyệt'],
].map(([ma, ten]) => ({ ma, ten, so: so?.[ma] ?? 0 })).filter(x => x.so > 0)

const LOI = {
  forbidden: 'Tài khoản này không được làm việc này.', sai_ngay: 'Ngày áp dụng chưa đúng (không sau hôm nay).',
  sai_viec: 'Chọn ít nhất 1 việc đã làm.', sai_noi_dung: 'Ghi chép từ 10 đến 1500 ký tự.',
  sai_anh: 'Ảnh chưa dùng được, hãy chọn ảnh khác.', khong_phai_cua_ban: 'Chỉ sửa hoặc xoá được bài của mình.',
  qua_nhieu: 'Hôm nay đã ghi 30 bài, mai ghi tiếp nhé.',
}
/** Lỗi máy chủ → câu dễ hiểu. */
export function loiApDung(loi) {
  const ma = Object.keys(LOI).find(m => (loi?.message ?? '').includes(m))
  return ma ? LOI[ma] : 'Chưa làm được, kiểm tra mạng rồi thử lại nhé.'
}
