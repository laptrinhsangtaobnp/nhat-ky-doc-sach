// Trang CHỈ XEM nhật ký áp dụng cho hội đồng chấm sáng kiến: mở bằng link, không đăng nhập. Không có tên học sinh.
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { xemApDung } from '../data/apDung'
import { soLieuApDung, tomTatApDung } from '../domain/apDung'
import { chuNgay } from '../domain/ngay'
import DsApDung from '../components/apDung/DsApDung'

const O = ({ so, ten }) => (
  <div className="rounded-xl bg-stone-50 p-3 text-center">
    <div className="text-2xl font-bold text-emerald-700">{so.toLocaleString('vi-VN')}</div>
    <div className="text-sm text-stone-600">{ten}</div>
  </div>
)

function NoiDung({ d }) {
  const [viec, setViec] = useState(null)         // null = tất cả
  const t = tomTatApDung(d.ds)
  const ds = viec ? d.ds.filter(b => b.viec.includes(viec)) : d.ds
  const loc = t.lan ? [{ ma: null, ten: 'Tất cả', so: t.lan }, ...t.viec] : []
  return <>
    <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">Tóm tắt việc áp dụng</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <O so={t.lan} ten="lần ghi nhật ký áp dụng" />
        <O so={t.anh} ten="ảnh minh chứng" />
        {soLieuApDung(d.so).map(x => <O key={x.ma} so={x.so} ten={x.ten} />)}
      </div>
      {t.tu && <p className="text-sm text-stone-600">Từ {chuNgay(t.tu, '')} đến {chuNgay(t.den, '')}. Người ghi: {t.nguoi.join(', ') || 'thư viện trường'}.</p>}
    </section>
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {loc.map(v => (
        <button key={v.ma ?? 'tat_ca'} aria-pressed={viec === v.ma} onClick={() => setViec(v.ma)}
          className={`rounded-full border px-3 py-1 text-sm ${viec === v.ma ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-stone-300 bg-white'}`}>{v.ten} ({v.so})</button>))}
      <button onClick={() => print()} className="ml-auto rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm">🖨 In / lưu PDF</button>
    </div>
    {ds.length ? <DsApDung ds={ds} link={d.link} /> : <p className="text-stone-600">Chưa có bài nhật ký nào.</p>}
  </>
}

export default function XemApDungPage() {
  const { ma } = useParams()
  const [d, setD] = useState(undefined)
  useEffect(() => {
    let huy = false
    xemApDung(ma).then(x => { if (!huy) setD(x) }, () => { if (!huy) setD({ loi: 'mang' }) })
    return () => { huy = true }
  }, [ma])
  return (
    <div className="min-h-screen">
      <header className="bg-emerald-700 text-white print:bg-white print:text-black">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <h1 className="flex items-center gap-2 text-2xl font-bold"><BookOpen size={26} aria-hidden /> Nhật ký áp dụng sáng kiến</h1>
          <p className="mt-1 text-sm">Ứng dụng Nhật ký đọc sách · Thư viện Trường Tiểu học Nguyễn Tri Phương · Trang chỉ xem</p>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-5">
        {d === undefined && <p role="status" className="text-stone-500">Đang mở nhật ký…</p>}
        {d?.loi && <p className="rounded-2xl bg-white p-5">{d.loi === 'link_sai' ? 'Link này đã cũ hoặc chưa đúng. Xin liên hệ người gửi để lấy link mới.' : 'Chưa mở được trang. Xin kiểm tra mạng rồi tải lại.'}</p>}
        {d?.ds && <NoiDung d={d} />}
      </main>
    </div>
  )
}
