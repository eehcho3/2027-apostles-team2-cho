import { useState, type FormEvent } from 'react';
import { HandHeart, Megaphone, Pencil, Plus } from 'lucide-react';
import { members, type Member, type Prayer } from '../lib/devotion';

export function Notice({ notice, ready, save }: { notice: string; ready: boolean; save: (message: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const message = String(fields.get('message') ?? '').trim();
    if (!message) { setError('공지 내용을 입력해 주세요.'); return; }
    setBusy(true);
    setError('');
    try {
      await save(message);
      setEditing(false);
      setSaved(true);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="dev-notice" aria-labelledby="notice-title">
    <div className="dev-card-heading"><h2 id="notice-title"><Megaphone size={18} aria-hidden="true" /> 공지사항</h2>
      {!editing && <button className="dev-outline" type="button" disabled={!ready} onClick={() => { setError(''); setSaved(false); setEditing(true); }}><Pencil size={14} aria-hidden="true" /> 공지 수정</button>}
    </div>
    {editing ? <form className="dev-notice-form" onSubmit={submit}>
      <p className="dev-muted" id="notice-edit-help">저장하면 이 화면을 보는 모든 사람에게 바뀐 공지가 보여요.</p>
      <label htmlFor="notice-message">공지 내용</label><textarea id="notice-message" name="message" autoComplete="off" aria-describedby="notice-edit-help" rows={3} maxLength={1200} defaultValue={notice} required onChange={() => setError('')} />
      {error && <p className="dev-error" role="alert">{error}</p>}
      <div className="dev-form-actions"><button type="button" className="dev-outline" disabled={busy} onClick={() => setEditing(false)}>취소</button><button className="dev-primary" disabled={busy}>{busy ? '저장 중…' : '공지 저장'}</button></div>
    </form> : <p className="dev-notice-text">{notice || (ready ? '아직 등록된 공지가 없어요.' : '공지를 불러오는 중이에요.')}</p>}
    {saved && <p className="dev-feedback" role="status">공지를 저장했어요.</p>}
  </section>;
}

export function PrayerList({ member, prayers, ready, add }: { member: Member; prayers: Prayer[]; ready: boolean; add: (message: string) => Promise<void> }) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft.trim()) { setError('기도제목을 입력해 주세요.'); return; }
    setBusy(true);
    setError('');
    setSaved(false);
    try { await add(draft.trim()); setDraft(''); setSaved(true); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="dev-card dev-prayers" aria-labelledby="prayer-title">
    <h2 id="prayer-title"><HandHeart size={20} aria-hidden="true" /> 이번 주 나의 기도제목</h2>
    <form className="dev-prayer-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="prayer-draft">새 기도제목</label><input id="prayer-draft" name="prayer" autoComplete="off" placeholder="새로운 기도제목을 입력해 주세요" value={draft} onChange={e => { setDraft(e.target.value); setError(''); setSaved(false); }} maxLength={300} required disabled={busy} />
      <button className="dev-primary" disabled={!ready || busy}><Plus size={16} aria-hidden="true" /> {busy ? '저장 중…' : '추가'}</button>
    </form>
    {error && <p className="dev-error" role="alert">{error}</p>}
    {saved && <p className="dev-feedback" role="status">기도제목을 저장했어요.</p>}
    <div className="dev-shared-prayers"><h3>함께 기도하는 고을 기도제목</h3><p className="dev-muted">추가한 내용은 이 화면을 보는 사람과 공유돼요.</p>
      {prayers.length ? <ul>{prayers.map(prayer => <li key={prayer.id}><strong>{members.find(item => item.id === prayer.member)?.name}{prayer.member === member && <span className="dev-own">나</span>}</strong><p>{prayer.message}</p></li>)}</ul> : <p className="dev-prayer-empty">{ready ? '등록된 이번 주 기도제목이 없어요.' : '기도제목을 불러오는 중이에요.'}</p>}
    </div>
  </section>;
}
