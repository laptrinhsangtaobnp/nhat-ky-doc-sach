import { describe, it, expect } from 'vitest'
import { chuanLinkAnh, docLinkDan, doKhopTen, xepAnhBia, linkTimHinh, BIA_TOI_DA_UNG_VIEN } from './biaSach'

describe('chuanLinkAnh', () => {
  it('chỉ nhận https, cắt khoảng trắng đầu cuối', () => {
    expect(chuanLinkAnh('  https://covers.openlibrary.org/b/id/1-L.jpg ')).toBe('https://covers.openlibrary.org/b/id/1-L.jpg')
    expect(chuanLinkAnh('http://a.com/x.jpg')).toBeNull()
    expect(chuanLinkAnh('javascript:alert(1)')).toBeNull()
    expect(chuanLinkAnh('https://localhost/x')).toBeNull()
    expect(chuanLinkAnh('https://a.com/x y.jpg')).toBeNull()
    expect(chuanLinkAnh('')).toBeNull()
    expect(chuanLinkAnh('https://a.com/' + 'x'.repeat(300))).toBeNull()
  })
})

describe('docLinkDan', () => {
  it('link ảnh thường, đổi http sang https', () => {
    expect(docLinkDan(' https://cdn0.fahasa.com/a.jpg ')).toEqual({ url: 'https://cdn0.fahasa.com/a.jpg' })
    expect(docLinkDan('http://a.com/b.jpg')).toEqual({ url: 'https://a.com/b.jpg' })
  })
  it('link trang Google Hình ảnh → lấy imgurl', () => {
    const g = 'https://www.google.com/imgres?imgurl=' + encodeURIComponent('https://salt.tikicdn.com/x.jpg') + '&imgrefurl=https%3A%2F%2Ftiki.vn'
    expect(docLinkDan(g)).toEqual({ url: 'https://salt.tikicdn.com/x.jpg' })
  })
  it('ảnh data:, chữ không phải link, link quá dài → báo lỗi dễ hiểu', () => {
    expect(docLinkDan('data:image/jpeg;base64,AAAA').loi).toMatch(/thu nhỏ/)
    expect(docLinkDan('Dế Mèn').loi).toMatch(/không phải link ảnh/)
    expect(docLinkDan('https://a.com/' + 'x'.repeat(300)).loi).toMatch(/quá dài/)
    expect(docLinkDan('').loi).toBeTruthy()
  })
})

describe('doKhopTen', () => {
  it('không cần dấu, khớp hết = 1', () => {
    expect(doKhopTen('Dế Mèn phiêu lưu ký', 'De men phieu luu ky')).toBe(1)
  })
  it('tên tìm được dài hơn nhiều thì giảm', () => {
    expect(doKhopTen('Dế Mèn', 'Dế Mèn và những người bạn trong rừng xanh')).toBeLessThan(0.5)
  })
  it('không liên quan = 0', () => {
    expect(doKhopTen('Kính vạn hoa', 'Harry Potter')).toBe(0)
    expect(doKhopTen('', 'x')).toBe(0)
  })
})

describe('xepAnhBia', () => {
  const sach = { ten: 'Dế Mèn phiêu lưu ký', tac_gia: 'Tô Hoài' }
  it('xếp khớp tên + tác giả lên đầu, bỏ link hỏng và trùng', () => {
    const kq = xepAnhBia([
      { nguon: 'A', ten: 'Truyện khác', tac_gia: '', anh: 'https://a.com/1.jpg' },
      { nguon: 'B', ten: 'Dế Mèn phiêu lưu ký', tac_gia: 'Tô Hoài', anh: 'https://a.com/2.jpg' },
      { nguon: 'C', ten: 'Dế Mèn phiêu lưu ký', tac_gia: '', anh: 'https://a.com/3.jpg' },
      { nguon: 'D', ten: 'Dế Mèn phiêu lưu ký', tac_gia: 'Tô Hoài', anh: 'https://a.com/2.jpg' },
      { nguon: 'E', ten: 'Dế Mèn phiêu lưu ký', tac_gia: 'Tô Hoài', anh: 'http://a.com/4.jpg' },
    ], sach)
    expect(kq.map(u => u.nguon)).toEqual(['B', 'C', 'A'])
    expect(kq[0].diem).toBe(1.3)
  })
  it('tối đa 12 ảnh, rỗng không lỗi', () => {
    const nhieu = Array.from({ length: 30 }, (_, i) => ({ ten: 'x', anh: `https://a.com/${i}.jpg` }))
    expect(xepAnhBia(nhieu, sach)).toHaveLength(BIA_TOI_DA_UNG_VIEN)
    expect(xepAnhBia(undefined, sach)).toEqual([])
  })
})

describe('linkTimHinh', () => {
  it('Google Hình ảnh, mã hoá tên', () => {
    expect(linkTimHinh({ ten: 'Dế Mèn', tac_gia: 'Tô Hoài' }))
      .toBe('https://www.google.com/search?tbm=isch&q=' + encodeURIComponent('bìa sách Dế Mèn Tô Hoài'))
  })
})
