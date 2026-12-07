import { ArrowLeftRight, CalendarDays, Check as Tick, ChevronLeft, ChevronRight, Flame, TrendingUp, Trophy } from 'lucide-react';
import { asDate, dateLabel, dateRange, habitLabel, habits, members, percent, shiftDay, shiftMonth, shortDate, weekStart, weekdays, type Habit, type Member } from '../lib/devotion';

type Lookup = (habit: Habit, day: string, member: Member) => boolean;
const weeklyDayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function MonthControls({ month, setMonth }: { month: string; setMonth: (month: string) => void }) {
  return <div className="dev-month-controls">
    <button type="button" aria-label="이전 달" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={17} /></button>
    <strong>{month.slice(0, 4)}년 {Number(month.slice(5, 7))}월</strong>
    <button type="button" aria-label="다음 달" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={17} /></button>
  </div>;
}

export function WeeklyTracker({ name, role, member, days, has, ready, pending, toggle }: {
  name: string; role: string; member: Member; days: string[]; has: Lookup; ready: boolean;
  pending: (habit: Habit, day: string) => boolean; toggle: (habit: Habit, day: string, next: boolean) => void;
}) {
  const rates = habits.map(habit => percent(days.filter(day => has(habit.id, day, member)).length, habit.goal));
  return <section className="dev-card">
    <div className="dev-card-heading"><div className="dev-tracker-title"><h2>{name} 님의 경건 트래커</h2><span className="dev-role">{role}</span></div><div className="dev-score">주간 종합 달성률<strong>{ready ? `${Math.round(rates.reduce((a, b) => a + b, 0) / habits.length)}%` : '—'}</strong></div></div>
    <p className="dev-week-scroll-hint"><ArrowLeftRight size={14} aria-hidden="true" />요일 칸을 좌우로 밀어 보세요</p>
    <div className="dev-table-wrap dev-week-table-wrap" role="region" aria-label="주간 경건 체크표" tabIndex={0}><table className="dev-table dev-week-table">
      <thead><tr><th scope="col">경건 항목</th>{days.map((day, i) => <th key={day} scope="col" className={i === 0 ? 'dev-sunday' : i === 6 ? 'dev-saturday' : ''}><span lang="en" translate="no">{weeklyDayLabels[i]}</span><small>{shortDate(day)}</small></th>)}</tr></thead>
      <tbody>{habits.map((habit, i) => {
        const label = habitLabel(habit, member);
        return <tr key={habit.id}><th scope="row">{label}<span className="dev-rate"><span aria-hidden="true"><i style={{ width: `${rates[i]}%` }} /></span>{ready ? `${rates[i]}%` : '—'}</span></th>
          {days.map((day, j) => <td key={day}><label className="dev-check"><input type="checkbox" aria-label={`${label} ${shortDate(day)} ${weekdays[j]}요일`} checked={has(habit.id, day, member)} disabled={!ready || pending(habit.id, day)} onChange={e => toggle(habit.id, day, e.target.checked)} /><span aria-hidden="true"><Tick size={15} strokeWidth={3} /></span></label></td>)}
        </tr>;
      })}</tbody>
    </table></div>
  </section>;
}

export function TeamStatus({ day, today, has, ready, selectDay, month, setMonth }: {
  day: string; today: string; has: Lookup; ready: boolean; selectDay: (index: number) => void; month: string; setMonth: (month: string) => void;
}) {
  const index = asDate(day).getUTCDay();
  const statusHabits = ['bible', 'qt', 'prayer', 'worship', 'dawn'].map(id => habits.find(habit => habit.id === id)!);
  const dailyHabits = statusHabits.slice(0, 3);
  const weekDays = dateRange(weekStart(day), 7);
  const rows = members.map(member => statusHabits.map(habit => has(habit.id, day, member.id)));
  const dailyDone = members.reduce((sum, member) => sum + dailyHabits.filter(habit => has(habit.id, day, member.id)).length, 0);
  const average = percent(dailyDone, dailyHabits.length * members.length);
  const dailyRates = members.map(member => percent(dailyHabits.filter(habit => has(habit.id, day, member.id)).length, dailyHabits.length));
  const weeklyRates = members.map(member => {
    const done = weekDays.reduce((sum, value) => sum + statusHabits.filter(habit => has(habit.id, value, member.id)).length, 0);
    return percent(done, weekDays.length * statusHabits.length);
  });
  const last = shiftDay(shiftMonth(month, 1), -1);
  const monthDays = dateRange(month, Number(last.slice(8)));
  const elapsedDays = monthDays.filter(value => value <= today);
  const dailyTotals = monthDays.map(value => members.reduce((sum, member) => sum + habits.filter(habit => has(habit.id, value, member.id)).length, 0));
  const calendarDailyTotals = monthDays.map(value => members.reduce((sum, member) => sum + dailyHabits.filter(habit => has(habit.id, value, member.id)).length, 0));
  const done = dailyTotals.slice(0, elapsedDays.length).reduce((sum, value) => sum + value, 0);
  const possible = elapsedDays.length * members.length * habits.length;
  const dailyPossible = members.length * dailyHabits.length;
  const leading = asDate(month).getUTCDay();
  return <section className="dev-card">
    <div className="dev-card-heading"><div><h2>조성희 고을 경건현황</h2><p className="dev-muted">당일 기준: {dateLabel(day)} ({weekdays[index]}){day === today ? ' · 오늘' : ''}</p></div><div className="dev-score">당일 팀 평균<strong>{ready ? `${average}%` : '—'}</strong></div></div>
    <div className="dev-status-days" role="group" aria-label="현황 날짜 선택">{weekdays.map((label, i) => <button type="button" key={label} aria-pressed={i === index} onClick={() => selectDay(i)}>{label}<small>{shortDate(shiftDay(day, i - index))}</small></button>)}</div>
    <div className="dev-table-wrap"><table className="dev-table dev-status-table"><thead><tr><th scope="col">이름</th>{statusHabits.map(habit => <th scope="col" key={habit.id} title={habit.name}>{habit.short}</th>)}<th scope="col" className="dev-status-rate-start">당일 %</th><th scope="col">주간 %</th></tr></thead>
      <tbody>{members.map((member, i) => <tr key={member.id}><th scope="row">{member.name}</th>{rows[i].map((checked, j) => <td key={statusHabits[j].id}><span aria-label={!ready ? '불러오는 중' : checked ? '완료' : '미완료'}>{checked ? <Tick className="dev-status-tick" size={18} aria-hidden="true" /> : <span aria-hidden="true">–</span>}</span></td>)}<td className="dev-status-rate-start"><strong>{ready ? `${dailyRates[i]}%` : '—'}</strong></td><td><strong>{ready ? `${weeklyRates[i]}%` : '—'}</strong></td></tr>)}</tbody>
    </table></div>
    <section className="dev-team-month" aria-labelledby="team-month-title">
      <div className="dev-team-calendar-layout">
        <div className="dev-team-calendar-main">
          <div className="dev-team-calendar-heading"><MonthControls month={month} setMonth={setMonth} /></div>
          <div className="dev-team-calendar" aria-label="전체 인원 월별 경건생활 달성 달력">
            <div className="dev-team-calendar-row dev-team-calendar-head">{weekdays.map((label, i) => <span key={label} className={i === 0 ? 'dev-sunday' : i === 6 ? 'dev-saturday' : ''}>{label}</span>)}</div>
            <div className="dev-team-calendar-row">
              {Array.from({ length: leading }, (_, i) => <span key={`blank-${i}`} aria-hidden="true" />)}
              {monthDays.map((value, i) => <span key={value} className="dev-team-day" data-level={ready ? Math.min(4, Math.floor((calendarDailyTotals[i] / dailyPossible) * 4.99)) : 0} style={{ background: ready && value <= today ? `color-mix(in srgb, var(--dev-accent) ${percent(calendarDailyTotals[i], dailyPossible)}%, white)` : undefined }} title={`${dateLabel(value)}: ${value > today ? '예정' : `${calendarDailyTotals[i]} / ${dailyPossible}개 완료 (성경·QT·기도)`}`}><strong>{Number(value.slice(8))}</strong><small>{value > today || !ready ? '—' : `${percent(calendarDailyTotals[i], dailyPossible)}%`}</small></span>)}
            </div>
          </div>
        </div>
        <div className="dev-team-total-rate"><span>전체 달성률</span><strong>{ready && possible ? `${percent(done, possible)}%` : '—'}</strong><small>선택한 달 1일부터 오늘까지, 전체 인원의 성경·QT·기도·공예배·새기 5가지 항목 완료율이에요.</small></div>
      </div>
    </section>
  </section>;
}

export function MonthlyProgress({ month, setMonth, today, name, member, has, ready }: {
  month: string; setMonth: (month: string) => void; today: string; name: string; member: Member; has: Lookup; ready: boolean;
}) {
  const last = shiftDay(shiftMonth(month, 1), -1);
  const days = dateRange(month, Number(last.slice(8)));
  const elapsed = days.filter(day => day <= today);
  const leading = asDate(month).getUTCDay();
  const weekEnd = elapsed.at(-1) ?? shiftDay(month, 6);
  const weekDays = dateRange(shiftDay(weekEnd, -6), 7);
  return <section className="dev-month" aria-labelledby="monthly-title">
    <div className="dev-card-heading dev-month-heading"><div><h2 id="monthly-title"><CalendarDays size={21} aria-hidden="true" /> 월별 진행 현황</h2><p className="dev-muted">{name} 님의 습관별 체크 기록이에요.</p></div><MonthControls month={month} setMonth={setMonth} /></div>
    <div className="dev-month-grid">{habits.map(habit => {
      const label = habitLabel(habit, member);
      let streak = 0;
      let best = 0;
      let count = 0;
      for (const day of elapsed) {
        if (has(habit.id, day, member)) { count++; streak++; best = Math.max(streak, best); }
        else if (day !== today) streak = 0;
      }
      const marks = weekDays.map(day => ({ day, state: day < month ? '다른 달' : day > today ? '예정' : !ready ? '불러오는 중' : has(habit.id, day, member) ? '완료' : '미완료' }));
      const markLabel = (day: string, state: string) => `${shortDate(day)} ${state}`;
      return <article key={habit.id} className="dev-card dev-habit-card">
        <div className="dev-habit-heading">
          <h3><span aria-hidden="true" />{label}</h3>
          <div className="dev-week-bars" role="img" aria-label={`${label} 최근 7일: ${marks.map(({ day, state }) => markLabel(day, state)).join(', ')}`}>
            {marks.map(({ day, state }) => <span key={day} aria-hidden="true" data-state={state} title={markLabel(day, state)} />)}
          </div>
        </div>
        <dl className="dev-metrics">
          <div><dt><Flame size={16} aria-hidden="true" />지금 연속</dt><dd>{ready && elapsed.length ? `${streak}일` : '—'}</dd></div>
          <div><dt><Trophy size={16} aria-hidden="true" />최고 연속</dt><dd>{ready && elapsed.length ? `${best}일` : '—'}</dd></div>
          <div><dt><TrendingUp size={16} aria-hidden="true" />{elapsed.length ? `${elapsed.length}일 달성률` : '달성률'}</dt><dd>{ready && elapsed.length ? `${percent(count, elapsed.length)}%` : '—'}</dd></div>
        </dl>
        <div className="dev-calendar"><div className="dev-calendar-row" aria-hidden="true">{weekdays.map((label, i) => <span key={label} className={i === 0 ? 'dev-sunday' : i === 6 ? 'dev-saturday' : ''}>{label}</span>)}</div>
          <ol className="dev-calendar-row" aria-label={`${label} 월간 체크 달력`}>
            {Array.from({ length: leading }, (_, i) => <li key={`empty-${i}`} aria-hidden="true" className="dev-empty" />)}
            {days.map(day => {
              const done = has(habit.id, day, member);
              const mark = !ready ? '불러오는 중' : done ? '완료' : day > today ? '예정' : '미완료';
              return <li key={day} data-state={mark} data-today={day === today || undefined} aria-label={`${dateLabel(day)} ${mark}`} title={`${dateLabel(day)} ${mark}`}><span aria-hidden="true">{Number(day.slice(8))}{done && <Tick size={13} />}</span></li>;
            })}
          </ol>
        </div>
        <p className="dev-muted">{ready ? `이달에 ${count}일 체크했어요.` : '월간 기록을 불러오는 중이에요.'}</p>
      </article>;
    })}</div>
    <p className="dev-month-note">오른쪽 막대는 선택한 달의 최근 7일이에요. 체크한 날은 진하게 표시해요. 연속 일수와 달성률은 선택한 달 안에서 오늘까지 계산해요.</p>
  </section>;
}
