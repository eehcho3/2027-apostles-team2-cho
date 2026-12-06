import { useEffect, useState, type CSSProperties } from 'react';
import { NavLink, useMatch } from 'react-router';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { content } from '../content';
import { Notice, PrayerList } from '../components/DevotionForms';
import { MonthlyProgress, TeamStatus, WeeklyTracker } from '../components/DevotionViews';
import { api } from '../lib/api';
import { asDate, checkKey, dateLabel, dateRange, leader, members, monthStart, shiftDay, shiftMonth, todayKorea, weekStart, type Check, type DevotionData, type Habit, type Member, type Prayer } from '../lib/devotion';
import { accentStyle, colorModes, initialColorMode, rememberColorMode, type ColorMode } from '../lib/devotionColors';
import './devotion.css';

const empty: DevotionData = { checks: [], prayers: [], notice: '' };
const memberStorage = 'devotion-member:v1';
function initialMember(): Member {
  try { return members.find(item => item.id === localStorage.getItem(memberStorage))?.id ?? leader.id; }
  catch { return leader.id; }
}

export default function Home() {
  const status = Boolean(useMatch('/status'));
  const monthly = Boolean(useMatch('/monthly'));
  const today = todayKorea();
  const [week, setWeek] = useState(() => weekStart(today));
  const [month, setMonth] = useState(() => monthStart(today));
  const [dayIndex, setDayIndex] = useState(() => asDate(today).getUTCDay());
  const [member, setMember] = useState(initialMember);
  const [colorMode, setColorMode] = useState(initialColorMode);
  const [loaded, setLoaded] = useState<{ key: string; data: DevotionData } | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState<Set<string>>(() => new Set());
  const [writeError, setWriteError] = useState('');
  const requestKey = `${week}/${month}`;
  const ready = loaded?.key === requestKey;
  const data = ready ? loaded.data : empty;
  const checks = new Set(data.checks.map(checkKey));
  const days = dateRange(week, 7);
  const selected = members.find(item => item.id === member) ?? leader;
  const last = days[6];

  useEffect(() => {
    const controller = new AbortController();
    void api<DevotionData>(`/api/devotion?week=${week}&month=${month}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setLoaded({ key: requestKey, data }); })
      .catch(() => { if (!controller.signal.aborted) setError('기록을 불러오지 못했어요.'); });
    return () => controller.abort();
  }, [week, month, requestKey, attempt]);

  function updateData(update: (data: DevotionData) => DevotionData) {
    setLoaded(old => old?.key === requestKey ? { ...old, data: update(old.data) } : old);
  }
  function moveWeek(by: number) {
    const next = shiftDay(week, by * 7);
    setWeek(next);
    setDayIndex(next === weekStart(today) ? asDate(today).getUTCDay() : 0);
    setError('');
    setWriteError('');
  }
  function chooseMember(id: Member) {
    setMember(id);
    setWriteError('');
    try { localStorage.setItem(memberStorage, id); } catch { /* 선택은 현재 화면에 유지돼요. */ }
  }
  const has = (habit: Habit, day: string, member: Member) => checks.has(checkKey({ habit, day, member }));
  async function toggle(habit: Habit, day: string, checked: boolean) {
    const item: Check = { habit, day, member };
    const key = checkKey(item);
    setWriteError('');
    setPending(old => new Set(old).add(key));
    try {
      await api('/api/devotion/check', { method: 'PUT', body: JSON.stringify({ ...item, checked }) });
      updateData(old => ({ ...old, checks: checked ? [...old.checks.filter(row => checkKey(row) !== key), item] : old.checks.filter(row => checkKey(row) !== key) }));
    } catch (err) { setWriteError((err as Error).message); }
    finally { setPending(old => { const next = new Set(old); next.delete(key); return next; }); }
  }
  async function add(message: string) {
    const { prayer } = await api<{ prayer: Prayer }>('/api/devotion/prayers', { method: 'POST', body: JSON.stringify({ week, member, message }) });
    updateData(old => ({ ...old, prayers: [...old.prayers, prayer] }));
  }
  async function saveNotice(message: string) {
    const { notice } = await api<{ notice: string }>('/api/devotion/notice', { method: 'PUT', body: JSON.stringify({ message }) });
    updateData(old => ({ ...old, notice }));
  }

  return <div className="dev-page" style={accentStyle(colorMode) as CSSProperties}>
    <a className="sr-only focus:not-sr-only dev-skip" href="#dev-main">본문 바로가기</a>
    <header className="dev-header"><div className="dev-container dev-head-inner">
      <div className="dev-brand"><h1>{content.title}</h1><p translate="no">{content.subtitle} <span>{content.subtitleEmphasis}</span></p></div>
      <div className="dev-head-controls">
        <div className="dev-select"><label className="sr-only" htmlFor="dev-member">구성원</label><select id="dev-member" name="member" value={member} onChange={e => chooseMember(e.target.value as Member)}>{members.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div>
        <div className="dev-select dev-color-mode">
          <label className="sr-only" htmlFor="dev-color-mode">색상 모드</label>
          <span className="dev-mode-swatch" aria-hidden="true" />
          <select id="dev-color-mode" name="color-mode" value={colorMode} translate="no" onChange={e => {
            const mode = e.target.value as ColorMode;
            setColorMode(mode);
            rememberColorMode(mode);
          }}>{colorModes.map(mode => <option key={mode} value={mode}>{mode}</option>)}</select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
      </div>
    </div></header>
    <div className="dev-weekbar"><div className="dev-container dev-week-inner">{monthly ? <>
      <button type="button" onClick={() => { setError(''); setMonth(shiftMonth(month, -1)); }}><ChevronLeft size={18} aria-hidden="true" />이전 달</button>
      <strong aria-live="polite">{month.slice(0, 4)}년 {Number(month.slice(5, 7))}월</strong>
      <button type="button" onClick={() => { setError(''); setMonth(shiftMonth(month, 1)); }}>다음 달<ChevronRight size={18} aria-hidden="true" /></button>
    </> : <>
      <button type="button" onClick={() => moveWeek(-1)}><ChevronLeft size={18} aria-hidden="true" />이전 주</button>
      <strong aria-live="polite">{dateLabel(week)} <span className="dev-range-day">(주일)</span> ~ {dateLabel(last).slice(last.slice(0, 4) === week.slice(0, 4) ? 5 : 0)} <span className="dev-range-day">(토)</span></strong>
      <button type="button" onClick={() => moveWeek(1)}>다음 주<ChevronRight size={18} aria-hidden="true" /></button>
    </>}</div></div>
    <main id="dev-main" className="dev-container dev-main">
      <nav aria-label="경건 메뉴" className="dev-nav"><NavLink to="/" end>경건습관</NavLink><NavLink to="/status">경건현황</NavLink><NavLink to="/monthly">월별 진행 현황</NavLink></nav>
      {error && <div className="dev-notice dev-error" role="alert">{error} <button type="button" className="dev-outline" onClick={() => { setError(''); setAttempt(i => i + 1); }}>다시 불러오기</button></div>}
      {monthly ? <MonthlyProgress month={month} today={today} name={selected.name} member={member} has={has} ready={ready} /> : status ? <TeamStatus day={days[dayIndex]} today={today} has={has} ready={ready} selectDay={setDayIndex} /> : <>
        <Notice notice={data.notice} ready={ready} save={saveNotice} />
        <WeeklyTracker name={selected.name} role={selected.role} member={member} days={days} has={has} ready={ready} pending={(habit, day) => day > today || pending.has(checkKey({ habit, day, member }))} toggle={(habit, day, next) => { void toggle(habit, day, next); }} />
        {writeError && <p className="dev-error" role="alert">{writeError} 다시 체크해 주세요.</p>}
        <PrayerList key={`${week}/${member}`} member={member} prayers={data.prayers} ready={ready} add={add} />
      </>}
    </main>
  </div>;
}
