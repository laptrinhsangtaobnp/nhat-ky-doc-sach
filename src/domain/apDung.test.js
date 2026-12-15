import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'fs'
import { AP_DUNG_TOI_DA_CHU, VIEC_AP_DUNG, apDungTheoThang, baiApDungMoi, kiemApDung, loiApDung, nhanLopApDung, soLieuApDung, tenViec, tomTatApDung } from './apDung'

const NAY = '2026-12-15'
const bai = (o = {}) => ({ id: 1, ngay: '2026-12-10', viec: ['mt'], lop: '3A', noi_dung: 'Cho lớp 3A mượn sách trên app.', anh: [], nguoi: 'Cô Lan', ...o })

describe('kiemApDung', () => {
  it('bài đủ thì qua, kể cả ghi đúng hôm nay', () => {
    expect(kiemApDung(bai(), NAY)).toBeNull()
    expect(kiemApDung(bai({ ngay: NAY }), NAY)).toBeNull()
  })
  it('chặn ngày tương lai, thiếu việc, ngắn / dài quá, nhiều ảnh', () => {
    expect(kiemApDung(baiApDungMoi(''), NAY)).toMatch(/ngày/)
    expect(kiemApDung(bai({ ngay: '2026-12-16' }), NAY)).toMatch(/sau hôm nay/)
    expect(kiemApDung(bai({ viec: [] }), NAY)).toMatch(/1 việc/)
    expect(kiemApDung(bai({ noi_dung: '   ngắn     ' }), NAY)).toMatch(/vài dòng/)
    expect(kiemApDung(bai({ noi_dung: 'a'.repeat(AP_DUNG_TOI_DA_CHU + 1) }), NAY)).toMatch(/dài quá/)
    expect(kiemApDung(bai({ anh: Array(7).fill('x') }), NAY)).toMatch(/6 ảnh/)
  })
})

it('danh sách việc khớp với danh sách máy chủ nhận (SQL)', () => {
  const tep = readdirSync('sql').filter(t => readFileSync('sql/' + t, 'utf8').includes('function public.luu_ap_dung')).sort().at(-1)
  const [, ds] = readFileSync('sql/' + tep, 'utf8').match(/v_viec <@ array\[([^\]]+)\]/)
  expect(ds.match(/\w+/g)).toEqual(VIEC_AP_DUNG.map(v => v.ma))
})

it('gộp theo tháng, mới nhất trước; cùng ngày thì bài ghi sau lên trước', () => {
  const kq = apDungTheoThang([bai({ id: 1, ngay: '2026-11-30' }), bai({ id: 2 }), bai({ id: 3 })])
  expect(kq.map(t => [t.ten, t.ds.map(b => b.id)])).toEqual([['Tháng 12/2026', [3, 2]], ['Tháng 11/2026', [1]]])
})

it('tóm tắt đếm đúng, danh sách trống không lỗi', () => {
  const t = tomTatApDung([bai({ anh: ['a', 'b'] }), bai({ id: 2, ngay: '2026-11-01', viec: ['mt', 'nk'], nguoi: '' })])
  expect(t).toMatchObject({ lan: 2, anh: 2, nguoi: ['Cô Lan'], tu: '2026-11-01', den: '2026-12-10' })
  expect(t.viec.map(v => [v.ma, v.so])).toEqual([['mt', 2], ['nk', 1]])
  expect(tomTatApDung([])).toMatchObject({ lan: 0, tu: null, den: null, viec: [] })
})

it('nhãn lớp, tên việc, số liệu, lỗi', () => {
  expect(['3A', 'Khối 4', ' ', null].map(nhanLopApDung)).toEqual(['Lớp 3A', 'Khối 4', '', ''])
  expect(tenViec('mt')).toBe('Mượn – trả sách trên app')
  expect(soLieuApDung({ sach: 499, muon: 0 })).toEqual([{ ma: 'sach', ten: 'đầu sách trong danh mục', so: 499 }])
  expect(loiApDung(new Error('Neon 400: {"message":"khong_phai_cua_ban"}'))).toMatch(/bài của mình/)
  expect(loiApDung(new Error('lạ'))).toMatch(/thử lại/)
})
