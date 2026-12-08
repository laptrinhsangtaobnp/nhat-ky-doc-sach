// Tìm bìa hàng loạt: đi lần lượt các cuốn chưa có ảnh bìa (30 cuốn / lần tải, hết thì tải tiếp sau cuốn cuối).
// Chọn ảnh → lưu ngay 1 cột anh_bia, báo trang cập nhật tại chỗ; Bỏ qua → cuốn sau (lần mở sau vẫn còn trong danh sách).
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { datAnhBia, laySachChuaBia } from '../data/sach'

export function useBiaHangLoat(onCapNhat) {
  const [ds, setDs] = useState([])
  const [viTri, setViTri] = useState(0)
  const [conLai, setConLai] = useState(null)       // tổng số chưa có bìa lúc tải (null = đang tải)
  const [daDat, setDaDat] = useState(0)
  const [dangLuu, setDangLuu] = useState(false)
  const [het, setHet] = useState(false)

  const tai = useCallback(sauId => laySachChuaBia(sauId).then(({ data, count, error }) => {
    if (error) return toast.error('Không tải được danh sách sách')
    if (sauId === 0) setConLai(count ?? 0)
    if (!data.length) return setHet(true)
    setDs(data); setViTri(0)
  }), [])

  useEffect(() => { tai(0) }, [tai])

  const sach = ds[viTri] ?? null
  const tiep = useCallback(() => {
    if (viTri + 1 < ds.length) setViTri(v => v + 1)
    else tai(ds[ds.length - 1]?.id ?? 0)
  }, [viTri, ds, tai])

  const chon = useCallback(async (anh) => {
    if (!sach || !anh) return
    setDangLuu(true)
    try {
      const moi = await datAnhBia(sach.id, anh)
      onCapNhat?.({ ...sach, anh_bia: moi.anh_bia })
      setDaDat(n => n + 1)
      tiep()
    } catch {
      toast.error('Không lưu được ảnh bìa')
    }
    setDangLuu(false)
  }, [sach, tiep, onCapNhat])

  return { sach, conLai, daDat, dangLuu, het, chon, boQua: tiep }
}
