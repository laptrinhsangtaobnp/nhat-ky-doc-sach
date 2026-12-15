// Danh sách nhật ký áp dụng gộp theo tháng (dùng chung cho trang thủ thư và trang chỉ xem); bấm ảnh để phóng to.
import { useState } from 'react'
import { apDungTheoThang, nhanLopApDung, tenViec } from '../../domain/apDung'
import { chuNgay } from '../../domain/ngay'

function Bai({ bai, link, onAnh, nut }) {
  const ngay = chuNgay(bai.ngay, '')
  return (
    <article className="break-inside-avoid space-y-2 rounded-2xl bg-white p-4 shadow-sm print:border print:shadow-none">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <b className="text-lg">{ngay}</b>
        <span className="mr-auto text-sm text-stone-600">{[bai.nguoi, nhanLopApDung(bai.lop)].filter(Boolean).join(' · ')}</span>
        {nut}
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {bai.viec.map(v => <li key={v} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-sm text-emerald-800">{tenViec(v)}</li>)}
      </ul>
      <p className="whitespace-pre-line break-words">{bai.noi_dung}</p>
      {bai.anh.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {bai.anh.filter(a => link[a]).map((a, i) => (
          <button key={a} onClick={() => onAnh(link[a])} aria-label={`Phóng to ảnh ${i + 1}`} className="cursor-zoom-in overflow-hidden rounded-lg border border-stone-200">
            <img src={link[a]} alt={`Ảnh áp dụng ngày ${ngay}`} loading="lazy" className="h-36 w-full object-cover sm:h-44" />
          </button>))}
      </div>}
    </article>
  )
}

export default function DsApDung({ ds, link, nutCua = () => null }) {
  const [anh, setAnh] = useState(null)
  return <>
    {apDungTheoThang(ds).map(t => (
      <section key={t.thang} className="space-y-3">
        <h2 className="text-lg font-semibold text-emerald-800">{t.ten} <span className="text-sm font-normal text-stone-500">({t.ds.length} lần ghi)</span></h2>
        {t.ds.map(b => <Bai key={b.id} bai={b} link={link} onAnh={setAnh} nut={nutCua(b)} />)}
      </section>
    ))}
    {anh && <button onClick={() => setAnh(null)} aria-label="Đóng ảnh" className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4 print:hidden">
      <img src={anh} alt="Ảnh phóng to" className="max-h-full max-w-full rounded-lg" />
    </button>}
  </>
}
