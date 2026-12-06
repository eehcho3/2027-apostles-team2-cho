import { useState, type FormEvent } from 'react';
import { Check, Plus, Target } from 'lucide-react';
import type { Goal } from '../lib/devotion';

export function Goals({ goals, ready, add, toggle }: {
  goals: Goal[]; ready: boolean; add: (message: string) => Promise<void>; toggle: (goal: Goal, done: boolean) => Promise<void>;
}) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message) return;
    setBusy(true); setError(''); setSaved(false);
    try { await add(message); setDraft(''); setSaved(true); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  return <section className="dev-card dev-goals" aria-labelledby="goals-title">
    <h2 id="goals-title"><Target size={20} aria-hidden="true" />2027 조성희 고을 목표</h2>
    <p className="dev-muted">함께 세운 목표를 모두가 보고, 이루어 가는 과정을 체크해요.</p>
    <form className="dev-goal-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="goal-draft">함께 이루고 싶은 목표</label>
      <input id="goal-draft" value={draft} onChange={event => { setDraft(event.target.value); setError(''); setSaved(false); }} placeholder="함께하고 싶은 모든 것을 다 작성해주세요" maxLength={300} disabled={!ready || busy} required />
      <button className="dev-primary" disabled={!ready || busy || !draft.trim()}><Plus size={16} />{busy ? '저장 중…' : '목표 추가'}</button>
    </form>
    {error && <p className="dev-error" role="alert">{error}</p>}
    {saved && <p className="dev-feedback" role="status">목표를 함께 볼 수 있도록 저장했어요.</p>}
    <ul className="dev-goal-list">
      {goals.map(goal => <li key={goal.id} data-done={goal.done || undefined}>
        <label><input type="checkbox" checked={goal.done} onChange={event => { void toggle(goal, event.target.checked).catch(err => setError((err as Error).message)); }} disabled={!ready} /><span className="dev-goal-check"><Check size={16} /></span><span>{goal.message}</span></label>
      </li>)}
      {!goals.length && <li className="dev-goal-empty">{ready ? '아직 작성된 목표가 없어요. 첫 번째 목표를 적어 주세요.' : '공유 목표를 불러오는 중이에요.'}</li>}
    </ul>
    <p className="dev-muted">목표와 체크 상태는 이 사이트를 방문하는 모든 사람에게 공유됩니다.</p>
  </section>;
}
