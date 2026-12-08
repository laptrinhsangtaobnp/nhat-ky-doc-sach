// Tìm bìa hàng loạt (nhân viên): mỗi lần 1 cuốn chưa có ảnh, máy tự tìm trên mạng, thầy cô bấm đúng ảnh hoặc Bỏ qua.
import HopThoai from '../ui/HopThoai'
import BiaSach from './BiaSach'
import ChonAnhBia from './ChonAnhBia'
import { useBiaHangLoat } from '../../hooks/useBiaHangLoat'

export default function TimBiaHangLoat({ onCapNhat, onDong }) {
  const b = useBiaHangLoat(onCapNhat)
  const s = b.sach

  return (
    <HopThoai tieuDe="Tìm ảnh bìa cho sách chưa có bìa" onDong={onDong}>
      <p className="text-sm text-stone-600" role="status">
        {b.conLai === null ? 'Đang tải…' : `Còn ${Math.max(b.conLai - b.daDat, 0)} cuốn chưa có bìa · đã đặt ${b.daDat} ảnh lần này`}
      </p>

      {(b.het || b.conLai === 0) && (
        <p className="rounded-lg bg-emerald-50 p-4 text-center text-emerald-800">
          {b.conLai === 0 ? 'Sách nào cũng đã có ảnh bìa.' : 'Đã đi hết danh sách. Cuốn nào "Bỏ qua" sẽ còn lại cho lần sau.'}
        </p>
      )}

      {s && !b.het && (
        <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
          <div className="space-y-1">
            <div className="mx-auto w-24 sm:w-full"><BiaSach sach={s} /></div>
            <p className="text-center font-mono text-xs text-stone-500">{s.ma_sach}</p>
          </div>
          <div className="space-y-2">
            <div>
              <h3 className="font-semibold">{s.ten}</h3>
              {s.tac_gia && <p className="text-sm text-stone-600">{s.tac_gia}</p>}
            </div>
            <ChonAnhBia key={s.id} sach={s} anh={null} tuTim onChon={b.chon} />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onDong} className="rounded-lg border px-3 py-2 text-sm">Xong</button>
              <button type="button" onClick={b.boQua} disabled={b.dangLuu} className="rounded-lg bg-stone-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {b.dangLuu ? 'Đang lưu…' : 'Bỏ qua cuốn này'}
              </button>
            </div>
          </div>
        </div>
      )}
    </HopThoai>
  )
}
