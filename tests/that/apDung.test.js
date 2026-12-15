// Thử quyền THẬT cho nhật ký áp dụng: người lạ, HS, GVCN bị chặn; không ai đọc thẳng bảng; thủ thư ghi / sửa / xoá bài của mình,
// không gắn được ảnh người khác, không lấy được link hội đồng; trang xem chỉ mở với mã đúng, không lộ id người dùng.
// Chạy SAU khi đã chạy SQL + đưa Edge Function + tạo kho ảnh. Không đổi link hội đồng đang dùng. Dọn bài + ảnh thử.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { DU, lay, nguoiLa, sqlChu, vao } from './_chung.js'

const HAM = 'nhat-ky-ap-dung', DAU = 'THU-AP-DUNG'
// JPEG 1 điểm ảnh
const JPG = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z'

describe.skipIf(!DU)('quyền nhật ký áp dụng thật', () => {
  let hs, tt, gv, maCu
  const goi = async (ai, body) => {
    const { data, error } = await ai.sb.functions.invoke(HAM, { body })
    return error ? { loi: (await error.context.json()).error } : data
  }
  const bai = (o = {}) => ({ viec: 'luu', ngay: '2026-12-01', viec_da_lam: ['mt'], lop: '3THU', noi_dung: DAU + ' ghi chép thử', anh: [], ...o })

  beforeAll(async () => {
    ;[hs, tt] = await Promise.all([vao('THU_HS1'), vao('THU_THU_THU')])
    if (lay('THU_GV')) gv = await vao('THU_GV')
    maCu = (await sqlChu('select ma from public.link_ap_dung'))[0]?.ma
    if (!maCu) await sqlChu("insert into public.link_ap_dung (ma) values ('00000000000000000000')")
  })
  afterAll(async () => {
    for (const { id } of await sqlChu('select id from public.ap_dung where noi_dung like $1', [DAU + '%'])) await goi(tt, { viec: 'xoa', id })
    if (!maCu) await sqlChu("delete from public.link_ap_dung where ma = '00000000000000000000'")
  })

  it('HS, GVCN, người lạ bị chặn; không ai đọc thẳng bảng hay gọi hàm xem', async () => {
    for (const ai of [hs, gv].filter(Boolean)) {
      for (const b of [{ viec: 'ds' }, bai(), { viec: 'tai_anh', anh: JPG }, { viec: 'xoa', id: 1 }]) expect((await goi(ai, b)).loi).toBe('forbidden')
      expect((await ai.db.rpc('ds_ap_dung')).error.message).toBe('forbidden')
    }
    expect((await nguoiLa().rpc('ds_ap_dung')).error).toBeTruthy()
    for (const ai of [hs, tt]) {
      for (const b of ['ap_dung', 'link_ap_dung']) expect((await ai.db.from(b).select('*').limit(1)).error).toBeTruthy()
      expect((await ai.db.rpc('xem_ap_dung', { p_ma: maCu ?? '0'.repeat(20) })).error).toBeTruthy()
      expect((await ai.db.rpc('lay_link_ap_dung')).error.message).toBe('forbidden')
      expect((await ai.db.rpc('doi_link_ap_dung')).error.message).toBe('forbidden')
    }
  })

  it('thủ thư: tải ảnh, ghi, sửa, xoá; ảnh sai / của người khác bị chặn', async () => {
    expect((await goi(tt, { viec: 'tai_anh', anh: btoa('<svg onload=alert(1)>') })).loi).toBe('sai_anh')
    const a = await goi(tt, { viec: 'tai_anh', anh: JPG })
    expect(a.duong.startsWith(tt.id + '/')).toBe(true)
    expect((await fetch(a.link)).status).toBe(200)
    expect((await goi(tt, bai({ anh: [`${hs.id}/${crypto.randomUUID()}.jpg`] }))).loi).toContain('sai_anh')
    expect((await goi(tt, bai({ ngay: '2099-01-01' }))).loi).toContain('sai_ngay')

    const { id } = await goi(tt, bai({ anh: [a.duong] }))
    const { ds, link } = await goi(tt, { viec: 'ds' })
    expect(ds.find(b => b.id === id)).toMatchObject({ cua_toi: true, anh: [a.duong] })
    expect(link[a.duong]).toBeTruthy()

    const x = await goi({ sb: tt.sb }, { viec: 'xem', ma: maCu ?? '0'.repeat(20) })
    expect(x.ds.some(b => b.id === id)).toBe(true)
    expect(Object.keys(x.ds[0])).not.toContain('nguoi_id')

    expect((await goi(tt, bai({ id, anh: [] }))).id).toBe(id)                // bỏ ảnh → ảnh bị xoá khỏi kho
    expect((await goi(tt, { viec: 'ds' })).link[a.duong]).toBeUndefined()
    expect((await goi(tt, { viec: 'xoa', id })).id).toBe(id)
    expect((await goi(tt, { viec: 'xoa', id })).loi).toContain('khong_phai_cua_ban')
  })

  it('mã link sai không ra gì', async () => {
    for (const ma of ['', 'f'.repeat(20), "' or 1=1 --"]) expect(await goi(tt, { viec: 'xem', ma })).toEqual({ loi: 'link_sai' })
  })
})
