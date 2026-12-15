// Ghi / sửa 1 bài nhật ký áp dụng: ngày, lớp, việc đã làm, ghi chép, ảnh (tự thu nhỏ trước khi tải).
import { useState } from 'react'
import toast from 'react-hot-toast'
import { ImagePlus, X } from 'lucide-react'
import HopThoai from '../ui/HopThoai'
import { AP_DUNG_TOI_DA_ANH, AP_DUNG_TOI_DA_CHU, VIEC_AP_DUNG, kiemApDung, loiApDung } from '../../domain/apDung'
import { ngayVN } from '../../domain/ngay'

const o = 'mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal'

export default function GhiApDungModal({ bai, link, onLuu, onTaiAnh, onDong }) {
  const [b, setB] = useState(bai)
  const [dangTai, setDangTai] = useState(0)      // số ảnh đang tải
  const [dangLuu, setDangLuu] = useState(false)
  const homNay = ngayVN()
  const dat = k => e => setB(x => ({ ...x, [k]: e.target.value }))
  const doiViec = ma => setB(x => ({ ...x, viec: x.viec.includes(ma) ? x.viec.filter(v => v !== ma) : [...x.viec, ma] }))
  const conCho = AP_DUNG_TOI_DA_ANH - b.anh.length - dangTai

  async function chonAnh(e) {
    const chon = [...e.target.files]
    e.target.value = ''
    if (chon.length > conCho) toast(`Mỗi bài tối đa ${AP_DUNG_TOI_DA_ANH} ảnh, chỉ lấy ${conCho} ảnh đầu.`)
    const ds = chon.slice(0, conCho)
    setDangTai(n => n + ds.length)
    for (const tep of ds) {
      try {
        const duong = await onTaiAnh(tep)
        setB(x => ({ ...x, anh: [...x.anh, duong] }))
      } catch (loi) { toast.error(loiApDung(loi)) } finally { setDangTai(n => n - 1) }
    }
  }

  async function luu() {
    const sai = kiemApDung(b, homNay)
    if (sai) { toast.error(sai); return }
    setDangLuu(true)
    try { await onLuu(b); toast.success('Đã lưu nhật ký'); onDong() } catch (loi) { toast.error(loiApDung(loi)); setDangLuu(false) }
  }

  return (
    <HopThoai tieuDe={b.id ? 'Sửa nhật ký áp dụng' : 'Ghi nhật ký áp dụng'} onDong={onDong}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="font-semibold">Ngày <input type="date" value={b.ngay} max={homNay} onChange={dat('ngay')} className={o} /></label>
        <label className="font-semibold">Lớp / khối <input value={b.lop} maxLength={40} onChange={dat('lop')} placeholder="3A, Khối 4 hoặc Toàn trường" className={o} /></label>
      </div>
      <fieldset>
        <legend className="mb-1 font-semibold">Đã làm việc gì? <span className="font-normal text-stone-500">(chọn 1 hoặc nhiều)</span></legend>
        <div className="flex flex-wrap gap-2">
          {VIEC_AP_DUNG.map(v => {
            const chon = b.viec.includes(v.ma)
            return <button key={v.ma} type="button" aria-pressed={chon} onClick={() => doiViec(v.ma)}
              className={`rounded-full border px-3 py-1.5 text-sm ${chon ? 'border-emerald-600 bg-emerald-600 font-semibold text-white' : 'border-stone-300 bg-white hover:bg-stone-50'}`}>{v.ten}</button>
          })}
        </div>
      </fieldset>
      <label className="block font-semibold">Ghi chép <span className="font-normal text-stone-500">({b.noi_dung.length}/{AP_DUNG_TOI_DA_CHU})</span>
        <textarea rows={5} value={b.noi_dung} maxLength={AP_DUNG_TOI_DA_CHU} onChange={dat('noi_dung')} className={o}
          placeholder="Ví dụ: Giờ ra chơi, 15 em lớp 3A đến nhận sách đã đặt trên app. Sách soạn sẵn nên chỉ mất khoảng 5 phút. Nhiều em hỏi mượn thêm truyện cổ tích." />
      </label>
      <div>
        <p className="font-semibold">Ảnh <span className="font-normal text-stone-500">({b.anh.length}/{AP_DUNG_TOI_DA_ANH})</span></p>
        <p className="mb-2 text-sm text-stone-600">Không chụp rõ mặt, không để lộ họ tên học sinh. Nên chụp từ phía sau, chụp kệ sách hoặc màn hình app.</p>
        <div className="flex flex-wrap items-center gap-3">
          {b.anh.map(a => (
            <span key={a} className="relative">
              <img src={link[a]} alt="" className="h-20 w-28 rounded-lg border border-stone-200 object-cover" />
              <button type="button" onClick={() => setB(x => ({ ...x, anh: x.anh.filter(y => y !== a) }))} aria-label="Bỏ ảnh này"
                className="absolute -right-2 -top-2 rounded-full bg-rose-600 p-1 text-white"><X size={14} /></button>
            </span>))}
          {conCho > 0 && <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 hover:bg-stone-50">
            <ImagePlus size={18} aria-hidden /> Thêm ảnh
            <input type="file" accept="image/*" multiple onChange={chonAnh} className="sr-only" /></label>}
          {dangTai > 0 && <span role="status" className="text-sm text-stone-500">Đang tải {dangTai} ảnh…</span>}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button onClick={onDong} className="rounded-lg border border-stone-300 px-4 py-2">Huỷ</button>
        <button onClick={luu} disabled={dangLuu || dangTai > 0} className="rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white disabled:opacity-50">{dangLuu ? 'Đang lưu…' : 'Lưu'}</button>
      </div>
    </HopThoai>
  )
}
