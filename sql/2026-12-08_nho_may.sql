-- CHẠY TRÊN NEON (node scripts/chay-sql.mjs sql/2026-12-08_nho_may.sql). Chạy lại được. Chạy SAU 2026-11-19_dang_nhap_pin.sql.
-- Thầy chốt 08/12/2026: giữ PIN nhưng chỉ nhập 1 LẦN trên mỗi máy. Đúng PIN → máy chủ cấp "thẻ máy" (chuỗi ngẫu nhiên 256 bit)
-- lưu ở máy em (localStorage); lần sau bấm tên là vào bằng thẻ đó, không hỏi PIN. Máy khác / người lạ vẫn phải có PIN.
--   Máy chủ chỉ giữ bản băm sha256 của thẻ. Mỗi em tối đa 5 máy (cấp máy thứ 6 → bỏ máy lâu không dùng nhất).
--   Thẻ không dùng 180 ngày → hết hạn. GVCN / nhân viên "Đăng xuất mọi máy" của 1 em (xoa_the_may). Đặt PIN mới cũng xoá thẻ cũ.
-- Sau khi chạy: Neon → Data API → Refresh schema cache.

create extension if not exists pgcrypto;

create table if not exists public.the_may (
  id           bigserial primary key,
  hoc_sinh_id  uuid not null references public.ho_so(id) on delete cascade,
  the_hash     text not null unique,
  tao_luc      timestamptz not null default now(),
  dung_luc     timestamptz not null default now()
);
create index if not exists the_may_hs_idx on public.the_may (hoc_sinh_id);
alter table public.the_may enable row level security;          -- không policy, không grant: chỉ qua hàm
revoke all on public.the_may from anonymous, authenticated;

-- ───────────── Chỉ vai trò dang_nhap_pin (Edge Function), gọi NGAY SAU kiem_pin = 'ok' ─────────────
-- Cấp thẻ máy mới cho em (đã kiểm: em thuộc lớp có mã này, đang hoạt động). Trả thẻ rõ (chỉ 1 lần này).
create or replace function public.cap_the_may(p_ma text, p_hs uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
declare v_the text := encode(gen_random_bytes(32), 'hex');
begin
  if not exists (select 1 from public.lop l join public.ho_so h on h.lop_id = l.id
                 where l.ma_lop = upper(trim(p_ma)) and h.id = p_hs and h.vai_tro = 'hoc_sinh' and h.hoat_dong) then
    return null;
  end if;
  insert into public.the_may (hoc_sinh_id, the_hash) values (p_hs, encode(digest(v_the, 'sha256'), 'hex'));
  delete from public.the_may where id in (
    select id from public.the_may where hoc_sinh_id = p_hs order by dung_luc desc offset 5);
  return v_the;
end $$;

-- Kiểm thẻ máy → 'ok' | 'het' (sai / hết hạn / em bị khoá / đã đăng xuất mọi máy). Đúng thì ghi giờ dùng.
create or replace function public.kiem_the_may(p_hs uuid, p_the text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare v_id bigint;
begin
  if p_the !~ '^[0-9a-f]{64}$' then return 'het'; end if;
  delete from public.the_may where hoc_sinh_id = p_hs and dung_luc < now() - interval '180 days';
  select t.id into v_id from public.the_may t join public.ho_so h on h.id = t.hoc_sinh_id
  where t.hoc_sinh_id = p_hs and t.the_hash = encode(digest(p_the, 'sha256'), 'hex')
    and h.vai_tro = 'hoc_sinh' and h.hoat_dong;
  if v_id is null then return 'het'; end if;
  update public.the_may set dung_luc = now() where id = v_id;
  return 'ok';
end $$;

-- ───────────── GVCN lớp mình / nhân viên ─────────────
-- Đăng xuất 1 em khỏi mọi máy đã nhớ (máy mất, bạn khác dùng ké…). Trả số máy đã xoá.
create or replace function public.xoa_the_may(p_lop_id bigint, p_hs uuid) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.quan_ly_lop(p_lop_id)
     or not exists (select 1 from public.ho_so where id = p_hs and lop_id = p_lop_id and vai_tro = 'hoc_sinh') then
    raise exception 'forbidden';
  end if;
  delete from public.the_may where hoc_sinh_id = p_hs;
  get diagnostics n = row_count;
  return n;
end $$;

-- THAY tinh_trang_pin_lop (2026-11-19_dang_nhap_pin.sql): thêm so_may = số máy đang nhớ em (chưa hết hạn).
create or replace function public.tinh_trang_pin_lop(p_lop_id bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.quan_ly_lop(p_lop_id) then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'ho_ten', h.ho_ten, 'co_pin', p.hoc_sinh_id is not null,
      'bi_khoa', coalesce(p.khoa_den > now(), false),
      'so_may', (select count(*) from public.the_may t where t.hoc_sinh_id = h.id and t.dung_luc >= now() - interval '180 days'))
      order by h.ho_ten)
    from public.ho_so h left join public.pin_hs p on p.hoc_sinh_id = h.id
    where h.lop_id = p_lop_id and h.vai_tro = 'hoc_sinh' and h.hoat_dong), '[]'::jsonb);
end $$;

-- Đặt PIN mới (tao_pin có p_hs) = em quên PIN / bị lộ → xoá luôn thẻ máy cũ của em đó (trigger, không phải sửa tao_pin).
create or replace function public.xoa_the_khi_doi_pin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.pin_hash is distinct from old.pin_hash then delete from public.the_may where hoc_sinh_id = new.hoc_sinh_id; end if;
  return new;
end $$;
drop trigger if exists xoa_the_khi_doi_pin on public.pin_hs;
create trigger xoa_the_khi_doi_pin after update of pin_hash on public.pin_hs for each row execute function public.xoa_the_khi_doi_pin();

-- ───────────── Quyền ─────────────
revoke all on function public.cap_the_may(text, uuid), public.kiem_the_may(uuid, text), public.xoa_the_khi_doi_pin()
  from public, anonymous, authenticated;
grant execute on function public.cap_the_may(text, uuid), public.kiem_the_may(uuid, text) to dang_nhap_pin;
revoke all on function public.xoa_the_may(bigint, uuid) from public, anonymous;
grant execute on function public.xoa_the_may(bigint, uuid) to authenticated;
