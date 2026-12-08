// Tìm ảnh bìa sách trên mạng (Google Books + Open Library) theo tên + tác giả. CHỈ nhân viên (thủ thư / quản trị) gọi được.
// Vào: { ten, tac_gia? }. Ra: { ung_vien: [{ nguon, ten, tac_gia, anh }], canh_bao? }. Không lưu gì — thủ thư chọn ảnh rồi
// trang lưu link vào sach.anh_bia (RLS: chỉ nhân viên sửa được). Khoá Google Books (không bắt buộc) ở secret GOOGLE_BOOKS_KEY.
import { json, laOptions, nguoiGoi, quanTriSupabase } from '../_shared/chung.ts'

const KHOA = Deno.env.get('GOOGLE_BOOKS_KEY') ?? ''
const CHO = 8000                                     // ms, mỗi nguồn
type UngVien = { nguon: string; ten: string; tac_gia: string; anh: string }

const layJson = async (url: string) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(CHO), headers: { 'User-Agent': 'NhatKyDocSach/1.0 (thu vien truong hoc)' } })
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

// Ảnh Google: đổi sang https, bỏ mép giấy cong (edge=curl)
const anhGoogle = (u?: string) => (u ? u.replace(/^http:/, 'https:').replace(/&edge=curl/, '') : '')

async function google(ten: string, tacGia: string): Promise<UngVien[]> {
  // Hỏi thường (không intitle / inauthor): sách tiếng Việt ra nhiều hơn hẳn; trang tự xếp ảnh khớp tên lên đầu (xepAnhBia)
  const q = encodeURIComponent(tacGia ? `${ten} ${tacGia}` : ten)
  const url = `https://www.googleapis.com/books/v1/volumes?q=${q}&maxResults=20&printType=books`
    + '&fields=items(volumeInfo(title,authors,imageLinks))' + (KHOA ? `&key=${KHOA}` : '')
  const d = await layJson(url)
  return (d.items ?? []).map((i: { volumeInfo: { title?: string; authors?: string[]; imageLinks?: { thumbnail?: string } } }) => ({
    nguon: 'Google Books', ten: i.volumeInfo.title ?? '', tac_gia: (i.volumeInfo.authors ?? []).join(', '),
    anh: anhGoogle(i.volumeInfo.imageLinks?.thumbnail),
  }))
}

async function openLibrary(ten: string, tacGia: string): Promise<UngVien[]> {
  const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(ten)}`
    + (tacGia ? `&author=${encodeURIComponent(tacGia)}` : '') + '&limit=20&fields=title,author_name,cover_i'
  const d = await layJson(url)
  return (d.docs ?? []).map((x: { title?: string; author_name?: string[]; cover_i?: number }) => ({
    nguon: 'Open Library', ten: x.title ?? '', tac_gia: (x.author_name ?? []).join(', '),
    anh: x.cover_i ? `https://covers.openlibrary.org/b/id/${x.cover_i}-L.jpg` : '',
  }))
}

Deno.serve(async (req) => {
  const o = laOptions(req)
  if (o) return o
  try {
    const toi = await nguoiGoi(req, quanTriSupabase())
    if (!toi) return json({ error: 'Không có quyền' }, 403)
    const { ten, tac_gia } = await req.json()
    const t = String(ten ?? '').trim(), a = String(tac_gia ?? '').trim()
    if (!t || t.length > 200 || a.length > 150) return json({ error: 'Tên sách không hợp lệ' }, 400)

    const [g, ol] = await Promise.allSettled([google(t, a), openLibrary(t, a)])
    const ung_vien = [g, ol].flatMap(k => (k.status === 'fulfilled' ? k.value : [])).filter(u => u.anh)
    const canh_bao = g.status === 'rejected'
      ? (g.reason?.message === '429' ? 'Google Books đang hết lượt tìm miễn phí (cần khoá GOOGLE_BOOKS_KEY).' : 'Không gọi được Google Books.')
      : undefined
    return json({ ung_vien: ung_vien.slice(0, 40), canh_bao })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
