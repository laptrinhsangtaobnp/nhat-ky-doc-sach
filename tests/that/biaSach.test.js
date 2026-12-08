// Ảnh bìa: Edge Function tim-bia-sach chỉ nhân viên gọi được; HS không sửa được anh_bia.
import { describe, it, expect } from 'vitest'
import { createClient } from '@supabase/supabase-js'
import { DU, lay, vao } from './_chung.js'

const goi = async (sb, body = { ten: 'Dế Mèn phiêu lưu ký', tac_gia: 'Tô Hoài' }) => {
  const { data, error } = await sb.functions.invoke('tim-bia-sach', { body })
  return { data, trangThai: error?.context?.status ?? 200 }
}

describe.skipIf(!DU)('ảnh bìa', () => {
  it('người lạ bị chặn', async () => {
    const la = createClient(lay('VITE_SUPABASE_URL'), lay('VITE_SUPABASE_ANON_KEY'), { auth: { persistSession: false } })
    expect((await goi(la)).trangThai).toBeGreaterThanOrEqual(401)
  })

  it('học sinh, giáo viên bị chặn (403)', async () => {
    expect((await goi((await vao('THU_HS1')).sb)).trangThai).toBe(403)
    if (lay('THU_GV')) expect((await goi((await vao('THU_GV')).sb)).trangThai).toBe(403)
  })

  it('thủ thư tìm được; tên sai thì 400', async () => {
    const { sb } = await vao('THU_THU_THU')
    const kq = await goi(sb)
    expect(kq.trangThai).toBe(200)
    expect(Array.isArray(kq.data.ung_vien)).toBe(true)
    for (const u of kq.data.ung_vien) expect(u.anh).toMatch(/^https:\/\//)
    expect((await goi(sb, { ten: '' })).trangThai).toBe(400)
    expect((await goi(sb, { ten: 'x'.repeat(201) })).trangThai).toBe(400)
  })

  it('học sinh không sửa được anh_bia', async () => {
    const { db } = await vao('THU_HS1')
    const { data } = await db.from('sach').update({ anh_bia: 'https://vi-du.com/a.jpg' }).gt('id', 0).select('id')
    expect(data ?? []).toEqual([])
  })
})
