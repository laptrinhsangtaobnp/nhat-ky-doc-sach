// Đọc tệp Excel người dùng chọn (trang tính đầu tiên) thành mảng các dòng. Đọc ngay trong trình duyệt, không gửi đi đâu.
import { readSheet } from 'read-excel-file/browser'

/** Đọc tệp .xlsx → mảng dòng (mỗi dòng là mảng ô). */
export async function docTepExcel(tep) {
  if (!/\.xlsx$/i.test(tep.name)) throw new Error('Chỉ nhận tệp Excel .xlsx (Excel → Lưu thành → .xlsx)')
  if (tep.size > 5 * 1024 * 1024) throw new Error('Tệp quá lớn (tối đa 5 MB)')
  return readSheet(tep)
}

/** Ghi tệp .xls nhiều trang ([{ sheet, data, columns: [{ width }] }]) và tải về. Dùng kiểu .xls (Excel 97–2003) vì máy thư viện
 *  chạy Excel 2003, không mở được .xlsx; Excel mới vẫn mở bình thường. Thư viện chỉ tải khi bấm (không làm nặng trang). */
export async function taiVeExcel(cacTrang, tenTep) {
  const { utils, writeFile } = await import('xlsx')
  const tep = utils.book_new()
  for (const t of cacTrang) {
    const trang = utils.aoa_to_sheet(t.data.map(d => d.map(o => o?.value ?? o)))     // ô { value, fontWeight } → value (.xls không giữ chữ đậm)
    trang['!cols'] = t.columns.map(c => ({ wch: c.width }))
    utils.book_append_sheet(tep, trang, t.sheet)
  }
  writeFile(tep, tenTep, { bookType: 'biff8' })
}
