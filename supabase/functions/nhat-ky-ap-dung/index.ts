// Nhật ký áp dụng sáng kiến: ảnh + trang chỉ xem cho hội đồng. Đưa lên với --no-verify-jwt (trang xem không đăng nhập);
// mọi việc KHÁC 'xem' đều tự kiểm người gọi là nhân viên (nguoiGoi), Neon kiểm lại lần nữa bằng thẻ của chính họ.
//   { viec: 'xem', ma }               → { ds, so, link: { đường dẫn ảnh: link tạm } } | { loi: 'link_sai' }   (ai có link)
//   { viec: 'ds' }                    → { ds, link }                                                          (nhân viên)
//   { viec: 'tai_anh', anh: base64 }  → { duong, link }   (JPEG ≤ 1,5 MB, trình duyệt đã thu nhỏ)
//   { viec: 'luu', id?, ngay, viec_da_lam, lop, noi_dung, anh } → { id }
//   { viec: 'xoa', id }               → { id }
// Kho ảnh "ap-dung" RIÊNG TƯ (tự tạo ở lần tải ảnh đầu tiên): chỉ xem được qua link tạm 6 giờ do hàm này cấp. Đổi link hội đồng → không xin được link ảnh mới.
import { neon as neonSql } from 'npm:@neondatabase/serverless@0.10.4'
import { json, laOptions, neon, nguoiGoi, quanTriSupabase } from '../_shared/chung.ts'

const KHO = 'ap-dung', HAN_LINK = 6 * 3600, TOI_DA = 1.5 * 1024 * 1024
type Sb = ReturnType<typeof quanTriSupabase>

async function linkAnh(sb: Sb, ds: { anh: string[] }[]) {
  const duong = [...new Set(ds.flatMap(b => b.anh))]
  const link: Record<string, string> = {}
  for (let i = 0; i < duong.length; i += 500) {
    const { data } = await sb.storage.from(KHO).createSignedUrls(duong.slice(i, i + 500), HAN_LINK)
    for (const x of data ?? []) if (x.path && x.signedUrl) link[x.path] = x.signedUrl
  }
  return link
}

// Dữ liệu đã lưu xong mới dọn ảnh thừa; dọn lỗi thì chỉ còn sót ảnh trong kho riêng tư, không báo lỗi cho người dùng.
async function boAnh(sb: Sb, ds: string[]) {
  if (ds.length) await sb.storage.from(KHO).remove(ds).catch(() => {})
}

Deno.serve(async (req) => {
  const o = laOptions(req)
  if (o) return o
  try {
    const b = await req.json().catch(() => ({}))
    const sb = quanTriSupabase()

    if (b?.viec === 'xem') {
      const ma = String(b.ma ?? '')
      if (!/^[0-9a-f]{20}$/.test(ma)) return json({ loi: 'link_sai' })
      const url = Deno.env.get('NEON_PIN_URL')
      if (!url) return json({ error: 'Thiếu secret NEON_PIN_URL' }, 500)
      const [{ kq }] = await neonSql(url)`select public.xem_ap_dung(${ma}) kq`
      return kq ? json({ ...kq, link: await linkAnh(sb, kq.ds) }) : json({ loi: 'link_sai' })
    }

    const toi = await nguoiGoi(req, sb)
    if (!toi) return json({ error: 'forbidden' }, 403)
    const rpc = (ham: string, thamSo = {}) => neon(`rpc/${ham}`, toi.token, { method: 'POST', body: JSON.stringify(thamSo) })

    if (b.viec === 'ds') {
      const ds = await rpc('ds_ap_dung')
      return json({ ds, link: await linkAnh(sb, ds) })
    }
    if (b.viec === 'tai_anh') {
      const chu = String(b.anh ?? '')
      if (!chu || chu.length > TOI_DA * 1.4) return json({ error: 'sai_anh' }, 400)
      let tep: Uint8Array
      try { tep = Uint8Array.from(atob(chu), c => c.charCodeAt(0)) } catch { return json({ error: 'sai_anh' }, 400) }
      if (tep.length > TOI_DA || tep[0] !== 0xff || tep[1] !== 0xd8 || tep[2] !== 0xff) return json({ error: 'sai_anh' }, 400)
      const duong = `${toi.id}/${crypto.randomUUID()}.jpg`
      const tai = () => sb.storage.from(KHO).upload(duong, tep, { contentType: 'image/jpeg', cacheControl: '21600' })
      let { error } = await tai()
      if (error && /bucket not found/i.test(error.message)) {        // lần đầu dùng: tự tạo kho RIÊNG TƯ (chỉ JPEG ≤ 1,5 MB)
        await sb.storage.createBucket(KHO, { public: false, fileSizeLimit: TOI_DA, allowedMimeTypes: ['image/jpeg'] })
        ;({ error } = await tai())
      }
      if (error) throw new Error('Chưa tải được ảnh: ' + error.message)
      return json({ duong, link: (await linkAnh(sb, [{ anh: [duong] }]))[duong] })
    }
    if (b.viec === 'luu') {
      const kq = await rpc('luu_ap_dung', { p_id: b.id ?? null, p_ngay: b.ngay, p_viec: b.viec_da_lam, p_lop: b.lop, p_noi_dung: b.noi_dung, p_anh: b.anh })
      await boAnh(sb, kq.anh_bo)
      return json({ id: kq.id })
    }
    if (b.viec === 'xoa') {
      const kq = await rpc('xoa_ap_dung', { p_id: b.id })
      await boAnh(sb, kq.anh_bo)
      return json({ id: kq.id })
    }
    return json({ error: 'Không rõ việc cần làm' }, 400)
  } catch (e) {
    const t = (e as Error).message
    return json({ error: t }, t === 'forbidden' ? 403 : 500)
  }
})
