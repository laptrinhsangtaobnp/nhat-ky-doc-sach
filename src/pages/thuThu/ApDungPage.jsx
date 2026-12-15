// Nhật ký áp dụng sáng kiến: thủ thư / quản trị ghi mỗi lần dùng app (ảnh + vài dòng) làm minh chứng; chỉ sửa / xoá bài của mình.
import { useState } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { useApDung } from '../../hooks/useApDung'
import { baiApDungMoi, loiApDung } from '../../domain/apDung'
import { chuNgay, ngayVN } from '../../domain/ngay'
import DsApDung from '../../components/apDung/DsApDung'
import GhiApDungModal from '../../components/apDung/GhiApDungModal'
import LinkHoiDong from '../../components/apDung/LinkHoiDong'

export default function ApDungPage() {
  const { hoSo } = useAuth()
  const t = useApDung(hoSo.ho_ten)
  const [sua, setSua] = useState(null)           // bài đang ghi / sửa

  async function xoa(b) {
    if (!confirm(`Xoá hẳn bài ngày ${chuNgay(b.ngay, '')}${b.anh.length ? ` cùng ${b.anh.length} ảnh` : ''}? Không lấy lại được.`)) return
    try { await t.xoa(b.id); toast.success('Đã xoá') } catch (e) { toast.error(loiApDung(e)) }
  }
  const nutCua = b => b.cua_toi && (
    <span className="flex gap-3 text-sm">
      <button onClick={() => setSua(b)} className="underline">Sửa</button>
      <button onClick={() => xoa(b)} className="text-rose-700 underline">Xoá</button>
    </span>
  )

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">Nhật ký áp dụng</h1>
        <button onClick={() => setSua(baiApDungMoi(ngayVN()))} disabled={!t.ds}
          className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">✍️ Ghi nhật ký</button>
      </div>
      <p className="text-stone-600">Mỗi lần dùng app ở thư viện hoặc với một lớp, hãy ghi vài dòng và thêm ảnh. Đây là minh chứng áp dụng trong hồ sơ sáng kiến.</p>
      {hoSo.vai_tro === 'quan_tri' && <LinkHoiDong />}
      {t.ds === undefined && <p role="status" className="text-stone-500">Đang tải…</p>}
      {t.ds === null && <p className="rounded-xl bg-rose-50 p-3 text-rose-800">Chưa tải được nhật ký. Kiểm tra mạng rồi mở lại trang nhé.</p>}
      {t.ds?.length === 0 && <p className="rounded-2xl bg-white p-6 text-center text-stone-600">Chưa có bài nào. Bấm "Ghi nhật ký" để ghi lần đầu.</p>}
      {t.ds && <DsApDung ds={t.ds} link={t.link} nutCua={nutCua} />}
      {sua && <GhiApDungModal bai={sua} link={t.link} onLuu={t.luu} onTaiAnh={t.taiAnh} onDong={() => setSua(null)} />}
    </div>
  )
}
