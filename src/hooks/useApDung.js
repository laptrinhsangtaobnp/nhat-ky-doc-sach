// Trang Nhật ký áp dụng: danh sách bài + link ảnh tạm; lưu / xoá xong cập nhật tại chỗ, không tải lại cả danh sách.
import { useEffect, useState } from 'react'
import { layDsApDung, luuApDung, taiAnhApDung, xoaApDung } from '../data/apDung'

export function useApDung(tenToi) {
  const [ds, setDs] = useState(undefined)        // undefined = đang tải, null = lỗi
  const [link, setLink] = useState({})

  useEffect(() => {
    let huy = false
    layDsApDung().then(d => { if (!huy) { setDs(d.ds); setLink(d.link) } }, () => { if (!huy) setDs(null) })
    return () => { huy = true }
  }, [])

  async function luu(bai) {
    const { id } = await luuApDung(bai)
    const moi = { ...bai, id, noi_dung: bai.noi_dung.trim(), lop: bai.lop.trim(), nguoi: tenToi, cua_toi: true }
    setDs(d => [moi, ...(d ?? []).filter(b => b.id !== id)])
  }

  async function xoa(id) {
    await xoaApDung(id)
    setDs(d => d.filter(b => b.id !== id))
  }

  /** Tải 1 ảnh → đường dẫn để gắn vào bài. */
  async function taiAnh(tep) {
    const a = await taiAnhApDung(tep)
    setLink(l => ({ ...l, [a.duong]: a.link }))
    return a.duong
  }

  return { ds, link, luu, xoa, taiAnh }
}
