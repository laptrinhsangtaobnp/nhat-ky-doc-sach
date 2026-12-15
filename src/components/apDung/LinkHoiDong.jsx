// Chỉ quản trị: tạo / chép / đổi link chỉ xem gửi hội đồng chấm sáng kiến.
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { doiLinkApDung, layLinkApDung } from '../../data/apDung'
import { loiApDung } from '../../domain/apDung'

const nut = 'rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm hover:bg-stone-50 disabled:opacity-50'
const nutChinh = 'rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50'

export default function LinkHoiDong() {
  const [ma, setMa] = useState(undefined)        // undefined = đang tải, null = chưa tạo, false = lỗi
  const [dang, setDang] = useState(false)
  useEffect(() => { layLinkApDung().then(setMa, () => setMa(false)) }, [])
  const link = ma && `${location.origin}/ap-dung/${ma}`

  async function tao() {
    if (ma && !confirm('Đổi link? Link cũ hết dùng ngay, phải gửi lại link mới cho hội đồng.')) return
    setDang(true)
    try {
      setMa(await doiLinkApDung())
      toast.success(ma ? 'Đã đổi link' : 'Đã tạo link')
    } catch (e) { toast.error(loiApDung(e)) } finally { setDang(false) }
  }
  const chep = () => navigator.clipboard.writeText(link)
    .then(() => toast.success('Đã chép link'), () => toast.error('Máy chưa cho chép, hãy bôi đen link rồi chép.'))

  return (
    <div className="space-y-2 rounded-2xl border border-sky-200 bg-sky-50 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <b className="mr-1">🔗 Link cho hội đồng chấm</b>
        {ma === undefined && <span className="text-sm text-stone-500">Đang tải…</span>}
        {ma === false && <span className="text-sm text-rose-700">Chưa tải được link, hãy mở lại trang.</span>}
        {ma === null && <button onClick={tao} disabled={dang} className={nutChinh}>Tạo link</button>}
        {link && <>
          <input readOnly value={link} aria-label="Link cho hội đồng" onFocus={e => e.target.select()} className="min-w-0 flex-1 basis-60 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm" />
          <button onClick={chep} className={nutChinh}>Chép link</button>
          <a href={link} target="_blank" rel="noreferrer" className={nut}>Xem thử</a>
          <button onClick={tao} disabled={dang} className={nut}>Đổi link</button>
        </>}
      </div>
      <p className="text-sm text-stone-600">Ai có link đều xem được nhật ký, ảnh và vài số đếm sử dụng app, không cần đăng nhập và không sửa được gì.</p>
    </div>
  )
}
