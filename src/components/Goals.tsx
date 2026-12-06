import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Save, Target, Trash2 } from 'lucide-react';
import type { Goal } from '../lib/devotion';

export function Goals({ goals, ready, add, toggle, edit, remove }: {
  goals: Goal[]; ready: boolean;
  add: (message: string) => Promise<void>;
  toggle: (goal: Goal, done: boolean) => Promise<void>;
  edit: (goal: Goal, message: string) => Promise<void>;
  remove: (goal: Goal) => Promise<void>;
}) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message) return;
    setBusy(true); setError(''); setSaved(false);
    try { await add(message); setDraft(''); setSaved(true); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  async function saveEdit(goal: Goal) {
    if (!editDraft.trim()) { setError('목표를 입력해 주세요.'); return; }
    setBusy(true); setError('');
    try { await edit(goal, editDraft.trim()); setEditingId(null); setEditDraft(''); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  async function deleteGoal(goal: Goal) {
    if (!window.confirm('이 목표를 삭제할까요?')) return;
    setBusy(true); setError('');
    try { await remove(goal); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="dev-card dev-goals" aria-labelledby="goals-title">
    <h2 id="goals-title"><Target size={20} aria-hidden="true" />2027 조성희 고을 목표</h2>
    <p className="dev-muted">함께 세운 목표를 모두가 보고, 이루어 가는 과정을 체크해요. 등록된 목표는 누구나 수정하거나 삭제할 수 있어요.</p>
    <form className="dev-goal-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="goal-draft">함께 이루고 싶은 목표</label>
      <input id="goal-draft" value={draft} onChange={event => { setDraft(event.target.value); setError(''); setSaved(false); }} placeholder="함께하고 싶은 모든 것을 다 작성해주세요" maxLength={300} disabled={!ready || busy} required />
      <button className="dev-primary" disabled={!ready || busy || !draft.trim()}><Plus size={16} />{busy ? '저장 중…' : '목표 추가'}</button>
    </form>
    {error && <p className="dev-error" role="alert">{error}</p>}
    {saved && <p className="dev-feedback" role="status">목표를 함께 볼 수 있도록 저장했어요.</p>}
    <ul className="dev-goal-list">
      {goals.map(goal => <li key={goal.id} data-done={goal.done || undefined}>
        {editingId === goal.id ? <div className="dev-goal-edit"><textarea value={editDraft} onChange={event => setEditDraft(event.target.value)} rows={3} maxLength={300} aria-label="목표 수정" /><div className="dev-form-actions"><button type="button" className="dev-outline" disabled={busy} onClick={() => { setEditingId(null); setEditDraft(''); }}>취소</button><button type="button" className="dev-primary" disabled={busy || !editDraft.trim()} onClick={() => void saveEdit(goal)}><Save size={14} />저장</button></div></div> :
          <><label><input type="checkbox" checked={goal.done} onChange={event => { void toggle(goal, event.target.checked).catch(err => setError((err as Error).message)); }} disabled={!ready || busy} /><span className="dev-goal-check"><Check size={16} /></span><span>{goal.message}</span></label><div className="dev-item-actions"><button type="button" className="dev-outline" disabled={!ready || busy} onClick={() => { setEditingId(goal.id); setEditDraft(goal.message); setError(''); }}><Pencil size={13} />수정</button><button type="button" className="dev-outline" disabled={!ready || busy} onClick={() => void deleteGoal(goal)}><Trash2 size={13} />삭제</button></div></>}
      </li>)}
      {!goals.length && <li className="dev-goal-empty">{ready ? '아직 작성된 목표가 없어요. 첫 번째 목표를 적어 주세요.' : '공유 목표를 불러오는 중이에요.'}</li>}
    </ul>
    <p className="dev-muted">목표와 체크 상태는 이 사이트를 방문하는 모든 사람에게 공유됩니다.</p>
  </section>;
}
