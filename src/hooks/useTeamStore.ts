import { useSyncExternalStore } from 'react';
import { teamMembers } from '../data/team';
import type { TeamMember } from '../data/team';
import { isTeamRoster } from '../data/teamValidation';

export const TEAM_STORAGE_KEY = 'gdg-team-demo-v1';
type Snapshot = { members: TeamMember[]; warning: string };
function read(): Snapshot {
  try {
    const raw = localStorage.getItem(TEAM_STORAGE_KEY);
    if (!raw) return { members: teamMembers, warning: '' };
    const saved = JSON.parse(raw);
    if (saved.version === 1 && isTeamRoster(saved.members)) return { members: saved.members, warning: '' };
    throw new Error('Invalid roster');
  } catch {
    return { members: teamMembers, warning: 'Saved demo data could not be loaded. Showing the original roster. Browser storage may be unavailable or the saved data may be invalid.' };
  }
}

let snapshot = read();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
const onStorage = (event: StorageEvent) => {
  if (event.key === TEAM_STORAGE_KEY || event.key === null) { snapshot = read(); emit(); }
};
function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}
const getSnapshot = () => snapshot;

function commit(members: TeamMember[]): string | undefined {
  if (!isTeamRoster(members)) return 'Check the member details, links, and chapter. A maximum of 200 members is supported.';
  try {
    localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify({ version: 1, members }));
  } catch {
    return 'Could not save in this browser. Storage may be full or disabled. Try a smaller photo or enable browser storage; your changes have not been saved.';
  }
  snapshot = { members, warning: '' };
  emit();
}

function saveMember(member: TeamMember) {
  const exists = snapshot.members.some(m => m.id === member.id);
  return commit(exists ? snapshot.members.map(m => m.id === member.id ? member : m) : [...snapshot.members, member]);
}
function removeMember(id: string) { return commit(snapshot.members.filter(m => m.id !== id)); }
function resetTeam() {
  try { localStorage.removeItem(TEAM_STORAGE_KEY); }
  catch { return 'Could not reset browser storage. Nothing was changed.'; }
  snapshot = { members: teamMembers, warning: '' };
  emit();
}

export function useTeamStore() {
  const state = useSyncExternalStore(subscribe, getSnapshot);
  return { ...state, saveMember, removeMember, resetTeam };
}
