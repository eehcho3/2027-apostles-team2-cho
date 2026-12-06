import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { asDate, dateKey, habits, members, monthStart, shiftDay, shiftMonth, todayKorea, weekStart, type Check, type Goal, type Prayer } from '../src/lib/devotion';
import { bad, describeError, rateLimited, type Bindings } from './lib';

const app = new Hono<{ Bindings: Bindings }>().basePath('/api');
const validDate = (day: unknown): day is string => typeof day === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(day) && Number.isFinite(+asDate(day)) && dateKey(asDate(day)) === day;
const validMember = (member: unknown): member is Check['member'] => members.some(item => item.id === member);
const validHabit = (habit: unknown): habit is Check['habit'] => habits.some(item => item.id === habit);

app.use('*', async (c, next) => { c.header('cache-control', 'no-store'); c.header('x-robots-tag', 'noindex'); await next(); });
app.use('*', cors({ origin: 'https://eehcho3.github.io', allowMethods: ['GET', 'PUT', 'POST', 'OPTIONS'], allowHeaders: ['Content-Type'], maxAge: 600 }));
app.use('/devotion/*', bodyLimit({ maxSize: 8192, onError: c => c.json({ error: '내용이 너무 길어요.' }, 413) }));
app.get('/health', c => c.json({ ok: true }));

app.get('/devotion', async c => {
  const { week, month } = c.req.query();
  if (!validDate(week) || weekStart(week) !== week || !validDate(month) || monthStart(month) !== month) return bad(c, '조회 날짜를 다시 골라 주세요.');
  const db = c.env.DB;
  const [checks, prayers, notice, goals] = await db.batch<Check | Prayer | { message: string } | Goal>([
    db.prepare('SELECT member, day, habit FROM devotion_checks WHERE (day >= ? AND day < ?) OR (day >= ? AND day < ?)').bind(week, shiftDay(week, 7), month, shiftMonth(month, 1)),
    db.prepare('SELECT id, member, message FROM devotion_prayers WHERE week = ? ORDER BY created_at, id').bind(week),
    db.prepare('SELECT message FROM devotion_notice WHERE id = 1'),
    db.prepare('SELECT id, message, done, created_at FROM devotion_goals ORDER BY created_at, id'),
  ]);
  return c.json({ checks: checks.results as Check[], prayers: prayers.results as Prayer[], notice: (notice.results[0] as { message: string } | undefined)?.message ?? '', goals: (goals.results as Goal[]).map(goal => ({ ...goal, done: Boolean(goal.done) })) });
});

app.post('/devotion/goals', async c => {
  const b = await c.req.json<{ message?: unknown }>().catch(() => null);
  const message = typeof b?.message === 'string' ? b.message.trim() : '';
  if (!message || message.length > 300) return bad(c, '목표를 300자 이내로 적어 주세요.');
  if (await rateLimited(c, 'devotion-goal', 20, 60)) return bad(c, '잠시 후 다시 추가해 주세요.', 429);
  const goal: Goal = { id: crypto.randomUUID(), message, done: false };
  await c.env.DB.prepare('INSERT INTO devotion_goals (id, message, done) VALUES (?, ?, 0)').bind(goal.id, goal.message).run();
  return c.json({ goal }, 201);
});
app.put('/devotion/goals', async c => {
  const b = await c.req.json<{ id?: unknown; done?: unknown }>().catch(() => null);
  if (typeof b?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.id) || typeof b.done !== 'boolean') return bad(c, '목표 상태를 다시 확인해 주세요.');
  await c.env.DB.prepare('UPDATE devotion_goals SET done = ? WHERE id = ?').bind(b.done ? 1 : 0, b.id).run();
  return c.json({ ok: true });
});

app.put('/devotion/check', async c => {
  const b = await c.req.json<Partial<Check & { checked: boolean }>>().catch(() => null);
  if (!b || !validDate(b.day) || b.day > todayKorea() || !validMember(b.member) || !validHabit(b.habit) || typeof b.checked !== 'boolean') return bad(c, '선택한 경건 항목과 날짜를 다시 확인해 주세요.');
  const sql = b.checked ? 'INSERT OR IGNORE INTO devotion_checks (day, member, habit) VALUES (?, ?, ?)' : 'DELETE FROM devotion_checks WHERE day = ? AND member = ? AND habit = ?';
  await c.env.DB.prepare(sql).bind(b.day, b.member, b.habit).run();
  return c.json({ ok: true });
});
app.post('/devotion/prayers', async c => {
  const b = await c.req.json<{ week?: unknown; member?: unknown; message?: unknown }>().catch(() => null);
  const message = typeof b?.message === 'string' ? b.message.trim() : '';
  if (!b || !validDate(b.week) || weekStart(b.week) !== b.week || !validMember(b.member) || !message || message.length > 300) return bad(c, '기도제목을 300자 이내로 적어 주세요.');
  if (await rateLimited(c, 'devotion-prayer', 20, 60)) return bad(c, '잠시 후 다시 추가해 주세요.', 429);
  const prayer: Prayer = { id: crypto.randomUUID(), member: b.member, message };
  const result = await c.env.DB.prepare(`INSERT INTO devotion_prayers (id, week, member, message) SELECT ?, ?, ?, ?
    WHERE (SELECT COUNT(*) FROM devotion_prayers WHERE week = ? AND member = ?) < 30`).bind(prayer.id, b.week, b.member, message, b.week, b.member).run();
  return result.meta.changes ? c.json({ prayer }, 201) : bad(c, '한 사람당 한 주에 30개까지 추가할 수 있어요.', 409);
});
app.put('/devotion/notice', async c => {
  const b = await c.req.json<{ message?: unknown }>().catch(() => null);
  const notice = typeof b?.message === 'string' ? b.message.trim() : '';
  if (!notice || notice.length > 1200) return bad(c, '공지 내용을 1,200자 이내로 적어 주세요.');
  if (await rateLimited(c, 'devotion-open-notice', 12, 60)) return bad(c, '공지를 여러 번 수정했어요. 잠시 후 다시 시도해 주세요.', 429);
  await c.env.DB.prepare(`INSERT INTO devotion_notice (id, message) VALUES (1, ?)
    ON CONFLICT(id) DO UPDATE SET message = excluded.message, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`).bind(notice).run();
  return c.json({ notice });
});
app.notFound(c => c.json({ error: '찾을 수 없어요.' }, 404));
app.onError((err, c) => { console.error(`[api] ${c.req.method} ${c.req.path} 500\n${describeError(err)}`); return c.json({ error: '잠시 뒤 다시 시도해 주세요.' }, 500); });
export default app;
