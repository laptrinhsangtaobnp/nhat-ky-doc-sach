// Chọn ảnh bìa: tìm trên mạng (máy chủ hỏi Google Books + Open Library), bấm ảnh để chọn; hoặc mở Google Hình ảnh rồi dán link.
// Chỉ nhân viên mở được (ô Sửa sách, Tìm bìa hàng loạt); máy chủ cũng chỉ cho nhân viên tìm và sửa ảnh bìa.
import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, ImageOff, Search } from 'lucide-react'
import { timAnhBia } from '../../data/sach'
import { docLinkDan, linkTimHinh, xepAnhBia } from '../../domain/biaSach'

export default function ChonAnhBia({ sach, anh, onChon, tuTim = false }) {
  const [kq, setKq] = useState(null)            // null = chưa tìm
  const [canhBao, setCanhBao] = useState('')
  const [dangTim, setDangTim] = useState(tuTim)
  const [loi, setLoi] = useState('')
  const [hong, setHong] = useState(() => new Set())   // ảnh không tải được thì ẩn
  const [dan, setDan] = useState('')
  const [dangThu, setDangThu] = useState(false)

  const chay = useCallback(() => timAnhBia({ ten: sach.ten, tac_gia: sach.tac_gia }).then(d => {
    setKq(xepAnhBia(d.ung_vien, sach))
    setCanhBao(d.canh_bao ?? '')
    setDangTim(false)
  }, e => {
    setLoi(e.message === 'Không có quyền' ? 'Chỉ thủ thư / quản trị được tìm ảnh bìa' : 'Không tìm được (kiểm tra mạng rồi thử lại)')
    setDangTim(false)
  }), [sach])

  function tim() {
    if (!sach.ten?.trim()) return setLoi('Cần có tên sách để tìm')
    setDangTim(true); setLoi('')
    chay()
  }

  useEffect(() => { if (tuTim) chay() }, [tuTim, chay])   // Tìm hàng loạt: tự tìm khi mở cuốn mới (khung được dựng lại theo key)

  // Thử tải ảnh trước khi nhận: link trang web (không phải ảnh) hoặc trang chặn lấy ảnh → báo ngay, không để bìa trống.
  function dungLink() {
    const { url, loi: sai } = docLinkDan(dan)
    if (sai) return setLoi(sai)
    setDangThu(true); setLoi('')
    const anhThu = new Image()
    anhThu.referrerPolicy = 'no-referrer'
    anhThu.onload = () => { setDangThu(false); setDan(''); onChon(url) }
    anhThu.onerror = () => {
      setDangThu(false)
      setLoi('Không mở được ảnh từ link này (không phải link ảnh, hoặc trang đó chặn). Thử ảnh khác, chuột phải vào ảnh TO → "Sao chép địa chỉ hình ảnh".')
    }
    anhThu.src = url
  }

  const hien = (kq ?? []).filter(u => !hong.has(u.anh))
  const nut = 'flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm hover:bg-stone-50 disabled:opacity-50'

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={tim} disabled={dangTim} className={nut}>
          <Search size={14} aria-hidden /> {dangTim ? 'Đang tìm…' : kq ? 'Tìm lại' : 'Tìm ảnh bìa trên mạng'}
        </button>
        <a href={linkTimHinh(sach)} target="_blank" rel="noreferrer noopener" className={nut}>
          <ExternalLink size={14} aria-hidden /> Google Hình ảnh
        </a>
        {anh && <button type="button" onClick={() => onChon(null)} className="text-sm text-red-600 hover:underline">Bỏ ảnh bìa</button>}
      </div>

      {loi && <p className="text-sm text-red-600" role="alert">{loi}</p>}
      {canhBao && <p className="text-xs text-amber-700">{canhBao}</p>}
      {kq && hien.length === 0 && !dangTim && (
        <p className="flex items-center gap-1.5 text-sm text-stone-500"><ImageOff size={14} aria-hidden /> Không thấy ảnh. Thử Google Hình ảnh rồi dán link bên dưới.</p>
      )}
      {hien.length > 0 && (
        <>
          <p className="text-xs text-stone-500">Bấm vào ảnh đúng bìa sách của thư viện (ảnh trên cùng khớp tên nhất, nhưng vẫn cần thầy cô xem lại).</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {hien.map(u => (
              <button type="button" key={u.anh} onClick={() => onChon(u.anh)} aria-pressed={anh === u.anh}
                title={`${u.ten}${u.tac_gia ? ' — ' + u.tac_gia : ''} (${u.nguon})`}
                className={`overflow-hidden rounded-lg border-2 text-left ${anh === u.anh ? 'border-emerald-600' : 'border-transparent hover:border-stone-300'}`}>
                <img src={u.anh} alt={`Bìa: ${u.ten}`} loading="lazy" referrerPolicy="no-referrer"
                  onError={() => setHong(h => new Set(h).add(u.anh))}
                  className="aspect-[3/4] w-full bg-stone-100 object-cover" />
                <span className="block truncate px-1 py-0.5 text-[11px] text-stone-600">{u.ten}</span>
                <span className="block truncate px-1 pb-0.5 text-[10px] text-stone-400">{u.nguon}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="flex gap-2">
        <input value={dan} onChange={e => setDan(e.target.value)} placeholder="…hoặc dán link ảnh (https://…)" aria-label="Link ảnh bìa"
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); dungLink() } }}
          className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm" />
        <button type="button" onClick={dungLink} disabled={!dan.trim() || dangThu} className={nut}>{dangThu ? 'Đang thử…' : 'Dùng link'}</button>
      </div>
    </div>
  )
}
