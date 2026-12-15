// Thu nhỏ ảnh ngay trên máy trước khi tải lên: cạnh dài ≤ 1200 điểm, JPEG. Vẽ lại ảnh cũng bỏ luôn vị trí chụp (GPS) ẩn trong tệp.
const CANH = 1200

/** Tệp ảnh → chuỗi base64 JPEG (không có phần đầu "data:…"). Ném lỗi 'sai_anh' nếu máy không đọc được ảnh. */
export async function thuNhoAnh(tep) {
  let anh
  try { anh = await createImageBitmap(tep, { imageOrientation: 'from-image' }) } catch { throw new Error('sai_anh') }
  const tiLe = Math.min(1, CANH / Math.max(anh.width, anh.height))
  const c = document.createElement('canvas')
  c.width = Math.round(anh.width * tiLe)
  c.height = Math.round(anh.height * tiLe)
  const g = c.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.drawImage(anh, 0, 0, c.width, c.height)
  anh.close()
  return c.toDataURL('image/jpeg', 0.8).split(',')[1]
}
