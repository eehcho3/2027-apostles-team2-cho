import { useState, type FormEvent } from 'react';
import { ChevronDown, HandHeart, Megaphone, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { members, type Member, type NoticeRecord, type Prayer } from '../lib/devotion';

export function Notice({ notices, ready, add, edit, remove }: {
  notices: NoticeRecord[]; ready: boolean;
  add: (message: string) => Promise<void>;
  edit: (notice: NoticeRecord, message: string) => Promise<void>;
  remove: (notice: NoticeRecord) => Promise<void>;
}) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const current = notices[0];
  const editingNotice = notices.find(item => item.id === editingId);

  function beginNew() { setCreating(true); setEditingId(null); setDraft(''); setError(''); setSaved(false); }
  function beginEdit(notice: NoticeRecord) { setCreating(false); setEditingId(notice.id); setDraft(notice.message); setError(''); setSaved(false); }
  function cancelEdit() { setCreating(false); setEditingId(null); setDraft(''); setError(''); }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const message = draft.trim();
    if (!message) { setError('공지 내용을 입력해 주세요.'); return; }
    setBusy(true); setError('');
    try {
      if (creating) await add(message);
      else if (editingNotice) await edit(editingNotice, message);
      setCreating(false); setEditingId(null); setDraft(''); setSaved(true);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  async function deleteNotice(notice: NoticeRecord) {
    if (!window.confirm('이 공지사항을 삭제할까요?')) return;
    setBusy(true); setError('');
    try { await remove(notice); if (editingId === notice.id) cancelEdit(); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  function dateText(value: string) {
    return new Date(value).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  }
  function renderNotice(notice: NoticeRecord, archived = false) {
    return <article key={notice.id} className={archived ? 'dev-notice-archive-item' : 'dev-notice-current'}>
      <p className="dev-notice-date">작성일 · {dateText(notice.created_at)}</p>
      <p className="dev-notice-text">{notice.message}</p>
      <div className="dev-notice-item-actions">
        <button type="button" className="dev-outline" disabled={!ready || busy} onClick={() => beginEdit(notice)}><Pencil size={13} aria-hidden="true" /> 수정</button>
        <button type="button" className="dev-outline" disabled={!ready || busy} onClick={() => void deleteNotice(notice)}><Trash2 size={13} aria-hidden="true" /> 삭제</button>
      </div>
    </article>;
  }

  return <section className="dev-notice" aria-labelledby="notice-title">
    <div className="dev-notice-heading">
      <h2 id="notice-title"><Megaphone size={18} aria-hidden="true" /> 공지사항</h2>
      <div className="dev-notice-heading-actions">
        {notices.length > 1 && <button type="button" className="dev-outline dev-notice-toggle" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? '이전 공지 접기' : `이전 공지 ${notices.length - 1}개`} <ChevronDown size={15} aria-hidden="true" /></button>}
        <button type="button" className="dev-outline" disabled={!ready || busy} onClick={beginNew}><Plus size={14} aria-hidden="true" /> 새 공지</button>
      </div>
    </div>
    {creating || editingId ? <form className="dev-notice-form" onSubmit={submit}>
      <p className="dev-muted" id="notice-edit-help">{creating ? '새 공지를 등록하면 이전 공지는 목록 안에 보관돼요.' : '공지 내용을 수정해 주세요.'}</p>
      <label htmlFor="notice-message">공지 내용</label>
      <textarea id="notice-message" name="message" autoComplete="off" aria-describedby="notice-edit-help" rows={3} maxLength={1200} value={draft} onChange={event => { setDraft(event.target.value); setError(''); }} required />
      {error && <p className="dev-error" role="alert">{error}</p>}
      <div className="dev-form-actions"><button type="button" className="dev-outline" disabled={busy} onClick={cancelEdit}>취소</button><button className="dev-primary" disabled={busy || !draft.trim()}>{busy ? '저장 중…' : creating ? '공지 등록' : '수정 저장'}</button></div>
    </form> : <>
      {current ? renderNotice(current) : <p className="dev-notice-text">{ready ? '아직 등록된 공지가 없어요.' : '공지를 불러오는 중이에요.'}</p>}
      {expanded && notices.length > 1 && <div className="dev-notice-archive" aria-label="이전 공지사항">{notices.slice(1).map(notice => renderNotice(notice, true))}</div>}
    </>}
    {error && !(creating || editingId) && <p className="dev-error" role="alert">{error}</p>}
    {saved && <p className="dev-feedback" role="status">공지를 저장했어요.</p>}
  </section>;
}

export function PrayerList({ member, prayers, ready, add, edit, remove }: {
  member: Member; prayers: Prayer[]; ready: boolean;
  add: (message: string) => Promise<void>;
  edit: (prayer: Prayer, message: string) => Promise<void>;
  remove: (prayer: Prayer) => Promise<void>;
}) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft.trim()) { setError('기도제목을 입력해 주세요.'); return; }
    setBusy(true); setError(''); setSaved(false);
    try { await add(draft.trim()); setDraft(''); setSaved(true); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  async function saveEdit(prayer: Prayer) {
    if (!editDraft.trim()) { setError('기도제목을 입력해 주세요.'); return; }
    setBusy(true); setError('');
    try { await edit(prayer, editDraft.trim()); setEditingId(null); setEditDraft(''); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  async function deletePrayer(prayer: Prayer) {
    if (!window.confirm('이 기도제목을 삭제할까요?')) return;
    setBusy(true); setError('');
    try { await remove(prayer); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="dev-card dev-prayers" aria-labelledby="prayer-title">
    <h2 id="prayer-title"><HandHeart size={20} aria-hidden="true" /> 이번 주 나의 기도제목</h2>
    <form className="dev-prayer-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="prayer-draft">새 기도제목</label><input id="prayer-draft" name="prayer" autoComplete="off" placeholder="새로운 기도제목을 입력해 주세요" value={draft} onChange={e => { setDraft(e.target.value); setError(''); setSaved(false); }} maxLength={300} required disabled={!ready || busy} />
      <button className="dev-primary" disabled={!ready || busy || !draft.trim()}><Plus size={16} aria-hidden="true" /> {busy ? '저장 중…' : '추가'}</button>
    </form>
    {error && <p className="dev-error" role="alert">{error}</p>}
    {saved && <p className="dev-feedback" role="status">기도제목을 저장했어요.</p>}
    <div className="dev-shared-prayers"><h3>함께 기도하는 고을 기도제목</h3><p className="dev-muted">추가한 내용은 이 화면을 보는 사람과 공유돼요. 내가 선택한 구성원으로 올린 기도제목은 수정하거나 삭제할 수 있어요.</p>
      {prayers.length ? <ul>{prayers.map(prayer => {
        const own = prayer.member === member;
        const editing = editingId === prayer.id;
        return <li key={prayer.id} className="dev-prayer-item">
          <div className="dev-prayer-meta"><strong>{members.find(item => item.id === prayer.member)?.name}{own && <span className="dev-own">나</span>}</strong>
            {own && !editing && <div className="dev-item-actions"><button type="button" className="dev-outline" disabled={!ready || busy} onClick={() => { setEditingId(prayer.id); setEditDraft(prayer.message); setError(''); }}><Pencil size={13} />수정</button><button type="button" className="dev-outline" disabled={!ready || busy} onClick={() => void deletePrayer(prayer)}><Trash2 size={13} />삭제</button></div>}
          </div>
          {editing ? <div className="dev-inline-edit"><textarea value={editDraft} onChange={e => setEditDraft(e.target.value)} rows={3} maxLength={300} aria-label="기도제목 수정" /><div className="dev-form-actions"><button type="button" className="dev-outline" disabled={busy} onClick={() => { setEditingId(null); setEditDraft(''); }}>취소</button><button type="button" className="dev-primary" disabled={busy || !editDraft.trim()} onClick={() => void saveEdit(prayer)}><Save size={14} />저장</button></div></div> : <p>{prayer.message}</p>}
        </li>;
      })}</ul> : <p className="dev-prayer-empty">{ready ? '등록된 이번 주 기도제목이 없어요.' : '기도제목을 불러오는 중이에요.'}</p>}
    </div>
  </section>;
}
