import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { previousChapters, teamCategories } from '../data/team';
import type { TeamCategory, TeamMember } from '../data/team';
import { isSafeTeamImage, isSafeTeamLink } from '../data/teamValidation';
import { useTeamStore } from '../hooks/useTeamStore';
import { TeamPortrait } from '../components/TeamPortrait';

type Form = { name: string; role: string; category: TeamCategory; bio: string; imageUrl: string; profileUrl: string; linkedin: string; instagram: string; github: string; isCurrent: boolean; chapter: string };
const blank: Form = { name: '', role: '', category: 'Organiser', bio: '', imageUrl: '', profileUrl: '', linkedin: '', instagram: '', github: '', isCurrent: true, chapter: previousChapters[0].id };
const formFor = (m: TeamMember): Form => ({ name: m.name, role: m.role, category: m.category, bio: m.bio || '', imageUrl: m.imageUrl || '', profileUrl: m.profileUrl || '', linkedin: m.social?.linkedin || '', instagram: m.social?.instagram || '', github: m.social?.github || '', isCurrent: m.isCurrent, chapter: m.chapter || previousChapters[0].id });

export default function TeamDemo() {
  const { members, warning, saveMember, removeMember, resetTeam } = useTeamStore();
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [view, setView] = useState<'current' | 'previous'>('current');
  const [message, setMessage] = useState('');
  const update = (change: Partial<Form>) => setForm(current => current ? { ...current, ...change } : current);

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const links = [form.profileUrl, form.linkedin, form.instagram, form.github];
    if (links.some(link => !isSafeTeamLink(link.trim())) || !isSafeTeamImage(form.imageUrl.trim())) {
      setMessage('Use valid HTTPS links and an HTTPS image URL or local image path.'); return;
    }
    const name = form.name.trim();
    const member: TeamMember = {
      ...editing,
      id: editing?.id || `member-${crypto.randomUUID()}`,
      name, role: form.role.trim(), category: form.category, bio: form.bio.trim(),
      imageUrl: form.imageUrl.trim(), profileUrl: form.profileUrl.trim(),
      imageCrop: editing?.imageUrl === form.imageUrl.trim() ? editing?.imageCrop : undefined,
      initials: name.split(/\s+/).slice(0, 2).map(word => word[0].toUpperCase()).join(''),
      avatarColor: editing?.avatarColor || '#4285F4', isCurrent: form.isCurrent,
      chapter: form.isCurrent ? undefined : form.chapter,
      social: { ...editing?.social, linkedin: form.linkedin.trim(), instagram: form.instagram.trim(), github: form.github.trim() },
    };
    const error = saveMember(member);
    if (error) { setMessage(error); return; }
    setView(member.isCurrent ? 'current' : 'previous'); setForm(null); setEditing(null); setMessage(`${name} saved in this browser.`);
  };

  const upload = (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 500000) {
      setMessage('Choose a JPG, PNG, or WebP image smaller than 500 KB.'); return;
    }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') { update({ imageUrl: reader.result }); setMessage('Photo ready to save.'); } };
    reader.onerror = () => setMessage('The photo could not be read.');
    reader.readAsDataURL(file);
  };

  return (
    <main className="section" style={{ minHeight: '100vh', background: 'var(--gray-100)' }}>
      <div className="section-container" style={{ maxWidth: '1000px' }}>
        <Link to="/admin/login">← Admin sign-in</Link>
        <div className="section-head" style={{ marginTop: '1.5rem' }}>
          <div><div className="section-label">Frontend demo</div><h1>Team management</h1></div>
          <Link to="/team" className="btn btn-secondary">View team page</Link>
        </div>
        <p style={{ marginBottom: '1.5rem' }}>Changes are saved only in this browser on this device. They are not shared or published. This demo has no authentication; anyone using this browser can edit it.</p>
        {warning && <p role="alert">{warning}</p>}
        {message && <p role="status" style={{ marginBottom: '1rem' }}>{message}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem', marginBottom: '1.5rem' }}>
          <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ ...blank, isCurrent: view === 'current' }); setMessage(''); }}>+ Add member</button>
          <button className="btn btn-secondary" onClick={() => { if (window.confirm('Restore the original roster in this browser? Your local edits will be removed.')) setMessage(resetTeam() || 'Original roster restored in this browser.'); }}>Reset demo roster</button>
        </div>
        {form && <form onSubmit={save} className="neo-card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.3rem', marginBottom: '1rem' }}>{editing ? `Edit ${editing.name}` : 'Add a team member'}</h2>
          <div className="admin-form-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '1rem' }}>
            <label className="neo-label">Name *<input required maxLength={80} className="neo-input" value={form.name} onChange={e => update({ name: e.target.value })} /></label>
            <label className="neo-label">Role *<input required maxLength={100} className="neo-input" value={form.role} onChange={e => update({ role: e.target.value })} /></label>
            <label className="neo-label">Category<select className="neo-input" value={form.category} onChange={e => update({ category: e.target.value as TeamCategory })}>{teamCategories.map(category => <option key={category}>{category}</option>)}</select></label>
            <label className="neo-label">Team<select className="neo-input" value={form.isCurrent ? 'current' : 'previous'} onChange={e => update({ isCurrent: e.target.value === 'current' })}><option value="current">Current</option><option value="previous">Previous</option></select></label>
            {!form.isCurrent && <label className="neo-label">Previous chapter<select className="neo-input" value={form.chapter} onChange={e => update({ chapter: e.target.value })}>{previousChapters.map(chapter => <option key={chapter.id} value={chapter.id}>{chapter.label}</option>)}</select></label>}
            <label className="neo-label">Photo URL<input className="neo-input" maxLength={2048} value={form.imageUrl.startsWith('data:') ? '' : form.imageUrl} onChange={e => update({ imageUrl: e.target.value })} placeholder="https://… or /assets/…" /></label>
            <label className="neo-label">Upload photo (max 500 KB)<input className="neo-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => upload(e.target.files?.[0])} /></label>
            <label className="neo-label">Community profile URL<input className="neo-input" maxLength={2048} value={form.profileUrl} onChange={e => update({ profileUrl: e.target.value })} placeholder="https://…" /></label>
            {(['linkedin', 'instagram', 'github'] as const).map(key => <label key={key} className="neo-label">{key} URL<input className="neo-input" maxLength={2048} value={form[key]} onChange={e => update({ [key]: e.target.value })} placeholder="https://…" /></label>)}
            <label className="neo-label" style={{ gridColumn: '1 / -1' }}>Bio<textarea className="neo-input" maxLength={1000} rows={3} value={form.bio} onChange={e => update({ bio: e.target.value })} /></label>
          </div>
          {form.imageUrl && isSafeTeamImage(form.imageUrl) && <div style={{ marginTop: '1rem' }}>{editing && editing.imageUrl === form.imageUrl ? <TeamPortrait member={editing} style={{ width: 80, height: 80 }} /> : <img src={form.imageUrl} alt="Photo preview" style={{ width: 80, height: 80, objectFit: 'cover' }} />}</div>}
          <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem', flexWrap: 'wrap' }}><button type="submit" className="btn btn-ink">Save member</button><button type="button" className="btn btn-secondary" onClick={() => { setForm(null); setEditing(null); setMessage(''); }}>Cancel</button></div>
        </form>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem', marginBottom: '1rem' }}>
          {(['current', 'previous'] as const).map(v => <button key={v} className={`filter-pill ${view === v ? 'filter-pill-active' : ''}`} aria-pressed={view === v} onClick={() => setView(v)}>{v === 'current' ? 'Current' : 'Previous'} team ({members.filter(m => m.isCurrent === (v === 'current')).length})</button>)}
        </div>
        <div style={{ display: 'grid', gap: '.75rem' }}>
          {members.filter(m => m.isCurrent === (view === 'current')).map(member => <article key={member.id} className="neo-card" style={{ padding: '1rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
            {member.imageUrl && <TeamPortrait member={member} style={{ width: 52, height: 52, objectFit: 'cover', border: '2px solid var(--ink)' }} />}
            <div style={{ flex: '1 1 160px' }}><strong>{member.name}</strong><p>{member.role}{!member.isCurrent && ` · ${member.chapter}`}</p></div>
            <button className="btn btn-secondary btn-sm" aria-label={`Edit ${member.name}`} onClick={() => { setEditing(member); setForm(formFor(member)); setMessage(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
            <button className="btn btn-secondary btn-sm" aria-label={`Remove ${member.name}`} onClick={() => { if (window.confirm(`Remove ${member.name} from this browser's demo roster?`)) setMessage(removeMember(member.id) || `${member.name} removed from this browser.`); }}>Remove</button>
          </article>)}
        </div>
      </div>
    </main>
  );
}
