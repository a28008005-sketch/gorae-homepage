-- ============================================================
-- 슈퍼노바 · 집에서 QR로 공부하기 (학원 계정 없이 '학생 코드'로 접속)
-- Supabase 대시보드 → SQL Editor 에 붙여넣고 [Run] 하세요. 한 번만 하면 됩니다.
-- 다시 실행해도 안전합니다.
--
-- 어떻게 지켜지나요?
--  · 학생 코드(8자리)는 원생관리 [슈퍼노바 → 학생 진도 → 집 접속 QR] 에서 만들고,
--    그 학생의 진도 기록(snplan, id = 'stu_<학생ID>')에 homeCode 로 저장됩니다.
--  · 아래 두 함수만 로그인 없이(anon) 부를 수 있습니다. records 표 자체는 여전히
--    로그인한 학원 계정만 읽고 쓸 수 있습니다(기존 RLS 그대로).
--  · sn_home_get  : 코드가 맞으면 그 학생 한 명의 이름·반, 반/학생 진도 계획,
--                   교재 자료, 그 학생의 슈퍼노바 결과만 돌려줍니다.
--                   학부모 연락처·메모 같은 다른 정보는 돌려주지 않습니다.
--  · sn_home_save : 코드가 맞으면 그 학생 이름으로 슈퍼노바 결과(snwork) 한 건만 저장합니다.
--                   다른 학생 결과는 고칠 수 없고, 선생님 확인 표시도 바꿀 수 없습니다.
--  · 코드를 다시 만들면(새로 만들기) 이전 코드는 바로 못 쓰게 됩니다.
-- ============================================================

create or replace function public.sn_home_student(p_code text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select r.data->>'studentId'
    from public.records r
   where r.kind = 'snplan'
     and not r.deleted
     and length(coalesce(p_code, '')) >= 8
     and r.data->>'homeCode' = upper(p_code)
     and r.data->>'homeOff' is distinct from 'true'
   limit 1
$$;

create or replace function public.sn_home_get(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_sid   text;
  v_stu   public.records%rowtype;
  v_rows  jsonb := '[]'::jsonb;
begin
  v_sid := public.sn_home_student(p_code);
  if v_sid is null then
    return null;
  end if;

  select * into v_stu from public.records where kind = 'student' and id = v_sid and not deleted;
  if not found then
    return null;
  end if;

  -- 학생: 이름·반·재원 여부만
  v_rows := v_rows || jsonb_build_array(jsonb_build_object(
    'kind', 'student', 'id', v_stu.id, 'updatedAt', v_stu.updated_at, 'deleted', false,
    'data', jsonb_build_object('id', v_stu.id, 'name', v_stu.data->'name', 'classId', v_stu.data->'classId',
                               'active', coalesce(v_stu.data->'active', 'true'::jsonb), 'status', v_stu.data->'status')));

  -- 진도 계획(반·학생), 교재 자료, 이 학생 결과
  select v_rows || coalesce(jsonb_agg(jsonb_build_object(
           'kind', r.kind, 'id', r.id, 'updatedAt', r.updated_at, 'deleted', r.deleted,
           'data', case when r.kind = 'snplan' then r.data - 'homeCode' else r.data end)), '[]'::jsonb)
    into v_rows
    from public.records r
   where not r.deleted
     and (
          (r.kind = 'snplan'   and r.id in ('stu_' || v_sid, 'cls_' || coalesce(v_stu.data->>'classId', '')))
       or (r.kind = 'sncontent')
       or (r.kind = 'snwork'   and r.data->>'studentId' = v_sid)
     );

  return jsonb_build_object('student', v_sid, 'rows', v_rows);
end;
$$;

create or replace function public.sn_home_save(p_code text, p_id text, p_data jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_sid  text;
  v_stu  public.records%rowtype;
  v_old  public.records%rowtype;
  v_data jsonb;
begin
  v_sid := public.sn_home_student(p_code);
  if v_sid is null or p_id is null or length(p_id) > 80 then
    return false;
  end if;
  select * into v_stu from public.records where kind = 'student' and id = v_sid and not deleted;
  if not found then
    return false;
  end if;

  -- 이미 있는 결과는 같은 학생 것만 고칠 수 있습니다 (스스로 '같은 뜻' 표시할 때)
  select * into v_old from public.records where kind = 'snwork' and id = p_id;
  if found and v_old.data->>'studentId' is distinct from v_sid then
    return false;
  end if;

  -- 학생이 보낸 값 중 결과에 필요한 칸만 받고, 학생 정보는 서버가 채웁니다
  v_data := jsonb_build_object(
    'id', p_id,
    'studentId', v_sid,
    'studentName', v_stu.data->'name',
    'classId', coalesce(v_stu.data->'classId', '""'::jsonb),
    'book', p_data->'book', 'unit', p_data->'unit', 'step', p_data->'step',
    'score', p_data->'score', 'total', p_data->'total', 'pct', p_data->'pct',
    'wrong', coalesce(p_data->'wrong', '[]'::jsonb),
    'selfOk', p_data->'selfOk',
    'at', p_data->'at',
    'from', 'home',
    'checked', coalesce(v_old.data->'checked', 'false'::jsonb),
    'retry', false,
    'updatedAt', to_jsonb(now())
  );
  if jsonb_typeof(p_data->'wrong') = 'array' and jsonb_array_length(p_data->'wrong') > 60 then
    return false;
  end if;

  insert into public.records (kind, id, data, deleted)
  values ('snwork', p_id, v_data, false)
  on conflict (kind, id) do update set data = excluded.data, deleted = false;
  return true;
end;
$$;

revoke all on function public.sn_home_student(text) from public;
grant execute on function public.sn_home_get(text) to anon, authenticated;
grant execute on function public.sn_home_save(text, text, jsonb) to anon, authenticated;
