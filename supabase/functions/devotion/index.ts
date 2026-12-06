const headers = {
  'access-control-allow-origin': 'https://eehcho3.github.io',
  'access-control-allow-methods': 'GET, PUT, POST, PATCH, DELETE, OPTIONS',
  'access-control-allow-headers': 'Content-Type, apikey, Authorization',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex',
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers });
const bad = (error: string, status = 400) => json({ error }, status);
const members = ['seonghee', 'yena', 'juhyeon', 'hyosang', 'taeyeon'];
const habits = ['bible', 'worship', 'dawn', 'qt', 'prayer'];
const has = (list: string[], value: unknown): value is string => typeof value === 'string' && list.includes(value);
const date = (value: string) => new Date(`${value}T00:00:00Z`);
const iso = (value: Date) => value.toISOString().slice(0, 10);
const validDate = (value: unknown): value is string => typeof value === 'string' && /^20\d\d-\d\d-\d\d$/.test(value) && Number.isFinite(+date(value)) && iso(date(value)) === value;
const validWeek = (value: unknown): value is string => validDate(value) && date(value).getUTCDay() === 0;
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';

async function db(path: string, method = 'GET', body?: unknown, prefer?: string) {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const origin = Deno.env.get('SUPABASE_URL');
  if (!key || !origin) throw new Error('Missing storage configuration');
  const response = await fetch(`${origin}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Storage returned ${response.status}`);
  return response.status === 204 || prefer?.includes('return=minimal') ? null : await response.json();
}

async function readBody(req: Request): Promise<Record<string, unknown> | Response> {
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return bad('입력 내용을 다시 확인해 주세요.', 415);
  const stream = req.body?.getReader();
  if (!stream) return bad('입력 내용을 다시 확인해 주세요.');
  const buffer = new Uint8Array(8192);
  let length = 0;
  while (true) {
    const { value, done } = await stream.read();
    if (done) break;
    if (length + value.byteLength > buffer.length) { await stream.cancel(); return bad('내용이 너무 길어요.', 413); }
    buffer.set(value, length); length += value.byteLength;
  }
  try {
    const value = JSON.parse(new TextDecoder().decode(buffer.subarray(0, length)));
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch { /* Don't log user input. */ }
  return bad('입력 내용을 다시 확인해 주세요.');
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/(?:functions\/v1\/)?devotion(?=\/|$)/, '');
  const route = `${req.method} ${path}`;
  try {
    if (route === 'GET /api/devotion') {
      const week = url.searchParams.get('week');
      const month = url.searchParams.get('month');
      if (!validWeek(week) || !validDate(month) || !month.endsWith('-01')) return bad('조회 날짜를 다시 골라 주세요.');
      const monthEnd = date(month); monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);
      const weekEnd = iso(new Date(+date(week) + 7 * 86_400_000));
      const [checks, prayers, notices, goals] = await Promise.all([
        db(`devotion_checks?select=member,day,habit&or=(and(day.gte.${week},day.lt.${weekEnd}),and(day.gte.${month},day.lt.${iso(monthEnd)}))`),
        db(`devotion_prayers?select=id,member,message&week=eq.${week}&order=created_at.asc,id.asc`),
        db('devotion_notices?select=id,message,created_at,updated_at&order=created_at.desc,id.desc'),
        db('devotion_goals?select=id,message,done,created_at&order=created_at.asc,id.asc'),
      ]);
      return json({ checks, prayers, notices, goals });
    }
    if (route === 'POST /api/devotion/goals') {
      const body = await readBody(req); if (body instanceof Response) return body;
      const message = text(body.message);
      if (!message || message.length > 300) return bad('목표를 300자 이내로 적어 주세요.');
      const rows = await db('devotion_goals?select=id,message,done,created_at', 'POST', { message }, 'return=representation');
      return json({ goal: rows[0] }, 201);
    }
    if (route === 'PUT /api/devotion/goals') {
      const body = await readBody(req); if (body instanceof Response) return body;
      if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id) || typeof body.done !== 'boolean') return bad('목표 상태를 다시 확인해 주세요.');
      await db(`devotion_goals?id=eq.${body.id}`, 'PATCH', { done: body.done }, 'return=minimal');
      return json({ ok: true });
    }
    if (route === 'PATCH /api/devotion/prayers' || route === 'DELETE /api/devotion/prayers') {
      const body = await readBody(req); if (body instanceof Response) return body;
      if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id) || !has(members, body.member)) return bad('기도제목 정보를 다시 확인해 주세요.');
      const filter = `devotion_prayers?id=eq.${body.id}&member=eq.${body.member}&select=id,member,message`;
      if (route === 'PATCH /api/devotion/prayers') {
        const message = text(body.message);
        if (!message || message.length > 300) return bad('기도제목을 300자 이내로 적어 주세요.');
        const rows = await db(filter, 'PATCH', { message }, 'return=representation');
        if (!rows[0]) return bad('수정할 기도제목을 찾지 못했어요.', 404);
        return json({ prayer: rows[0] });
      }
      const rows = await db(filter, 'DELETE', undefined, 'return=representation');
      if (!rows[0]) return bad('삭제할 기도제목을 찾지 못했어요.', 404);
      return json({ ok: true });
    }
    if (route === 'PATCH /api/devotion/goals' || route === 'DELETE /api/devotion/goals') {
      const body = await readBody(req); if (body instanceof Response) return body;
      if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id)) return bad('목표 정보를 다시 확인해 주세요.');
      const filter = `devotion_goals?id=eq.${body.id}&select=id,message,done,created_at`;
      if (route === 'PATCH /api/devotion/goals') {
        const message = text(body.message);
        if (!message || message.length > 300) return bad('목표를 300자 이내로 적어 주세요.');
        const rows = await db(filter, 'PATCH', { message }, 'return=representation');
        if (!rows[0]) return bad('수정할 목표를 찾지 못했어요.', 404);
        return json({ goal: rows[0] });
      }
      const rows = await db(filter, 'DELETE', undefined, 'return=representation');
      if (!rows[0]) return bad('삭제할 목표를 찾지 못했어요.', 404);
      return json({ ok: true });
    }
    if (!['PUT /api/devotion/check', 'POST /api/devotion/prayers', 'POST /api/devotion/notices', 'PATCH /api/devotion/notices', 'DELETE /api/devotion/notices'].includes(route)) return bad('찾을 수 없어요.', 404);
    const body = await readBody(req); if (body instanceof Response) return body;
    if (route === 'PUT /api/devotion/check') {
      const { day, member, habit, checked } = body;
      const today = iso(new Date(Date.now() + 9 * 3_600_000));
      if (!validDate(day) || day > today || !has(members, member) || !has(habits, habit) || typeof checked !== 'boolean') return bad('선택한 경건 항목과 날짜를 다시 확인해 주세요.');
      if (checked) await db('devotion_checks?on_conflict=day,member,habit', 'POST', { day, member, habit }, 'resolution=ignore-duplicates,return=minimal');
      else await db(`devotion_checks?day=eq.${day}&member=eq.${member}&habit=eq.${habit}`, 'DELETE');
      return json({ ok: true });
    }
    const message = text(body.message);
    if (route === 'POST /api/devotion/prayers') {
      const { week, member } = body;
      if (!validWeek(week) || !has(members, member) || !message || message.length > 300) return bad('기도제목을 300자 이내로 적어 주세요.');
      const prayer = await db('rpc/devotion_add_prayer', 'POST', { p_week: week, p_member: member, p_message: message });
      return prayer ? json({ prayer }, 201) : bad('한 사람당 한 주에 30개까지 추가할 수 있어요.', 409);
    }
    if (route === 'POST /api/devotion/notices') {
      if (!message || message.length > 1200) return bad('공지 내용을 1,200자 이내로 적어 주세요.');
      const rows = await db('devotion_notices?select=id,message,created_at,updated_at', 'POST', { message }, 'return=representation');
      return json({ notice: rows[0] }, 201);
    }
    if (route === 'PATCH /api/devotion/notices' || route === 'DELETE /api/devotion/notices') {
      if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id)) return bad('공지 정보를 다시 확인해 주세요.');
      const filter = `devotion_notices?id=eq.${body.id}&select=id,message,created_at,updated_at`;
      if (route === 'PATCH /api/devotion/notices') {
        if (!message || message.length > 1200) return bad('공지 내용을 1,200자 이내로 적어 주세요.');
        const rows = await db(filter, 'PATCH', { message, updated_at: new Date().toISOString() }, 'return=representation');
        if (!rows[0]) return bad('수정할 공지를 찾지 못했어요.', 404);
        return json({ notice: rows[0] });
      }
      const rows = await db(filter, 'DELETE', undefined, 'return=representation');
      if (!rows[0]) return bad('삭제할 공지를 찾지 못했어요.', 404);
      return json({ ok: true });
    }
  } catch (error) {
    console.error('Devotion storage request failed:', error instanceof Error ? error.name : 'unknown');
    return bad('잠시 뒤 다시 시도해 주세요.', 500);
  }
});
