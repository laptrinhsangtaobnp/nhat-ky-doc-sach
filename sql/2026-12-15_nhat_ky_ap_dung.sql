-- CHẠY TRÊN NEON (node scripts/chay-sql.mjs sql/2026-12-15_nhat_ky_ap_dung.sql). Chạy lại được. Chạy SAU 2026-11-19_dang_nhap_pin.sql.
-- NHẬT KÝ ÁP DỤNG sáng kiến: thủ thư / quản trị ghi mỗi lần áp dụng app (ngày, lớp, việc, vài dòng, ≤ 6 ảnh).
-- Hội đồng chấm xem bằng 1 LINK CHỈ XEM không cần đăng nhập (Edge Function nhat-ky-ap-dung → xem_ap_dung, vai trò dang_nhap_pin).
--   Nhân viên đọc chung; chỉ sửa / xoá bài CỦA MÌNH. HS, GVCN, người lạ: không đọc được gì ở đây.
--   Ảnh nằm ở Supabase Storage (kho riêng tư "ap-dung"); bảng chỉ giữ đường dẫn "<id người tải>/<tên ngẫu nhiên>.jpg".
--   Link chỉ QUẢN TRỊ tạo / đổi; đổi link → link cũ hết dùng ngay. Trang xem không có tên học sinh.
-- Sau khi chạy: Neon → Data API → Refresh schema cache.

create extension if not exists pgcrypto;

create table if not exists public.ap_dung (
  id         bigint generated always as identity primary key,
  nguoi_id   uuid references public.ho_so(id) on delete set null,      -- xoá tài khoản vẫn giữ minh chứng
  ngay       date not null,
  viec       text[] not null check (cardinality(viec) between 1 and 9),
  lop        text not null default '' check (length(lop) <= 40),
  noi_dung   text not null check (length(noi_dung) between 10 and 1500),
  anh        text[] not null default '{}' check (cardinality(anh) <= 6),
  tao_luc    timestamptz not null default now(),
  sua_luc    timestamptz
);
create index if not exists ap_dung_ngay_idx on public.ap_dung (ngay desc, id desc);
create index if not exists ap_dung_nguoi_idx on public.ap_dung (nguoi_id);

create table if not exists public.link_ap_dung (
  id       smallint primary key default 1 check (id = 1),              -- 1 trường, 1 link
  ma       text not null check (ma ~ '^[0-9a-f]{20}$'),
  tao_luc  timestamptz not null default now()
);

alter table public.ap_dung enable row level security;                  -- không policy, không cấp quyền: chỉ qua hàm
alter table public.link_ap_dung enable row level security;
revoke all on public.ap_dung, public.link_ap_dung from public, anonymous, authenticated;

-- ───────────── Nhân viên ─────────────
-- Danh sách (mới nhất trước, 300 bài gần nhất) → [{ id, ngay, viec, lop, noi_dung, anh, nguoi, cua_toi }]
create or replace function public.ds_ap_dung() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.la_nhan_vien() then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'ngay', a.ngay, 'viec', a.viec, 'lop', a.lop, 'noi_dung', a.noi_dung,
      'anh', a.anh, 'nguoi', coalesce(h.ho_ten, ''), 'cua_toi', a.nguoi_id is not distinct from public.toi()) order by a.ngay desc, a.id desc)
    from (select * from public.ap_dung order by ngay desc, id desc limit 300) a left join public.ho_so h on h.id = a.nguoi_id), '[]'::jsonb);
end $$;

-- Ghi mới (p_id null) hoặc sửa bài của mình. Trả { id, anh_bo: [ảnh không còn dùng → Edge Function xoá khỏi kho] }.
-- Ảnh phải do chính người gọi tải lên (đường dẫn bắt đầu bằng id của họ) → không gắn rồi xoá được ảnh của người khác.
create or replace function public.luu_ap_dung(p_id bigint, p_ngay date, p_viec text[], p_lop text, p_noi_dung text, p_anh text[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_toi uuid := public.toi(); v_cu text[] := '{}'; v_id bigint := p_id; v_nd text := trim(coalesce(p_noi_dung, ''));
  v_viec text[] := (select array_agg(distinct x) from unnest(p_viec) x);
  v_anh text[] := (select coalesce(array_agg(x order by t), '{}') from (select x, min(t) t from unnest(p_anh) with ordinality u(x, t) group by x) y);
begin
  if not public.la_nhan_vien() then raise exception 'forbidden'; end if;
  if p_ngay is null or p_ngay > public.hom_nay() or p_ngay < public.hom_nay() - 730 then raise exception 'sai_ngay'; end if;
  if v_viec is null or not v_viec <@ array['mt', 'dm', 'ts', 'nk', 'gt', 'tt', 'gd', 'dl', 'kh'] then raise exception 'sai_viec'; end if;
  if length(v_nd) < 10 or length(v_nd) > 1500 then raise exception 'sai_noi_dung'; end if;
  if cardinality(v_anh) > 6 or exists (select 1 from unnest(v_anh) x
      where x is null or x !~ ('^' || v_toi || '/[0-9a-f-]{36}\.jpg$')) then raise exception 'sai_anh'; end if;
  if p_id is null then
    if (select count(*) from public.ap_dung where nguoi_id = v_toi and tao_luc > now() - interval '1 day') >= 30 then raise exception 'qua_nhieu'; end if;
    insert into public.ap_dung (nguoi_id, ngay, viec, lop, noi_dung, anh)
    values (v_toi, p_ngay, v_viec, left(trim(coalesce(p_lop, '')), 40), v_nd, v_anh) returning id into v_id;
  else
    select anh into v_cu from public.ap_dung where id = p_id and nguoi_id = v_toi for update;
    if not found then raise exception 'khong_phai_cua_ban'; end if;
    update public.ap_dung set ngay = p_ngay, viec = v_viec, lop = left(trim(coalesce(p_lop, '')), 40), noi_dung = v_nd, anh = v_anh, sua_luc = now()
    where id = p_id;
  end if;
  return jsonb_build_object('id', v_id, 'anh_bo', (select coalesce(jsonb_agg(x), '[]'::jsonb) from unnest(v_cu) x where x <> all (v_anh)));
end $$;

-- Xoá bài của mình. Trả { id, anh_bo }.
create or replace function public.xoa_ap_dung(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_anh text[];
begin
  if not public.la_nhan_vien() then raise exception 'forbidden'; end if;
  delete from public.ap_dung where id = p_id and nguoi_id = public.toi() returning anh into v_anh;
  if not found then raise exception 'khong_phai_cua_ban'; end if;
  return jsonb_build_object('id', p_id, 'anh_bo', to_jsonb(v_anh));
end $$;

-- ───────────── Link cho hội đồng (chỉ quản trị) ─────────────
create or replace function public.lay_link_ap_dung() returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if public.vai_tro_cua_toi() is distinct from 'quan_tri' then raise exception 'forbidden'; end if;
  return (select ma from public.link_ap_dung where id = 1);
end $$;

create or replace function public.doi_link_ap_dung() returns text
language plpgsql security definer set search_path = public as $$
declare v_ma text := encode(gen_random_bytes(10), 'hex');
begin
  if public.vai_tro_cua_toi() is distinct from 'quan_tri' then raise exception 'forbidden'; end if;
  insert into public.link_ap_dung (id, ma) values (1, v_ma) on conflict (id) do update set ma = excluded.ma, tao_luc = now();
  return v_ma;
end $$;

-- ───────────── Trang chỉ xem: CHỈ vai trò dang_nhap_pin (Edge Function) ─────────────
-- Sai link → null. Đúng → { ds: [...], so: { chỉ số đếm } }. Không id người dùng, không tên học sinh.
create or replace function public.xem_ap_dung(p_ma text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.link_ap_dung where id = 1 and ma = p_ma) then return null; end if;
  return jsonb_build_object(
    'ds', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'ngay', a.ngay, 'viec', a.viec, 'lop', a.lop, 'noi_dung', a.noi_dung,
        'anh', a.anh, 'nguoi', coalesce(h.ho_ten, '')) order by a.ngay desc, a.id desc)
      from (select * from public.ap_dung order by ngay desc, id desc limit 300) a left join public.ho_so h on h.id = a.nguoi_id), '[]'::jsonb),
    'so', jsonb_build_object(
      'sach', (select count(*) from public.sach where not an),
      'muon', (select count(*) from public.luot_muon where ngay_muon is not null),
      'nhat_ky', (select count(*) from public.nhat_ky),
      'doc_xong', (select count(*) from public.doc_xong),
      'gioi_thieu', (select count(*) from public.review where trang_thai = 'da_duyet')));
end $$;

-- ───────────── Quyền ─────────────
revoke all on function public.ds_ap_dung(), public.luu_ap_dung(bigint, date, text[], text, text, text[]), public.xoa_ap_dung(bigint),
  public.lay_link_ap_dung(), public.doi_link_ap_dung() from public, anonymous;
grant execute on function public.ds_ap_dung(), public.luu_ap_dung(bigint, date, text[], text, text, text[]), public.xoa_ap_dung(bigint),
  public.lay_link_ap_dung(), public.doi_link_ap_dung() to authenticated;
revoke all on function public.xem_ap_dung(text) from public, anonymous, authenticated;
grant execute on function public.xem_ap_dung(text) to dang_nhap_pin;
