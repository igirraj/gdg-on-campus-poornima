import { previousChapters, teamCategories } from './team';
import type { TeamMember } from './team';

export function isSafeTeamLink(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}

export function isSafeTeamImage(value: string): boolean {
  return !value || (value.startsWith('/') && !value.startsWith('//') && !/[\\\s]/.test(value)) ||
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value) || isSafeTeamLink(value);
}

/** Browser storage is untrusted input, even in this local-only demo. */
export function isTeamRoster(value: unknown): value is TeamMember[] {
  if (!Array.isArray(value) || value.length > 200) return false;
  const ids = new Set<string>();
  return value.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const m = item as TeamMember;
    const text = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
    const optional = (v: unknown, max: number) => v === undefined || (typeof v === 'string' && v.length <= max);
    if (!text(m.id, 150) || ids.has(m.id) || !text(m.name, 80) || !text(m.role, 100) ||
        !teamCategories.includes(m.category) || typeof m.isCurrent !== 'boolean' ||
        !text(m.initials, 4) || !/^#[0-9a-f]{6}$/i.test(m.avatarColor) || !optional(m.bio, 1000) ||
        !optional(m.profileUrl, 2048) || !isSafeTeamLink(m.profileUrl || '') ||
        !optional(m.imageUrl, 710000) || !isSafeTeamImage(m.imageUrl || '') ||
        (!m.isCurrent && !previousChapters.some(c => c.id === m.chapter))) return false;
    if (m.social !== undefined) {
      if (!m.social || typeof m.social !== 'object' || Array.isArray(m.social)) return false;
      if (Object.entries(m.social).some(([key, url]) => !['linkedin', 'instagram', 'github', 'twitter'].includes(key) ||
          typeof url !== 'string' || url.length > 2048 || !isSafeTeamLink(url))) return false;
    }
    if (m.imageCrop !== undefined) {
      const c = m.imageCrop;
      if (!c || ![c.x, c.y, c.size, c.sourceWidth, c.sourceHeight].every(Number.isFinite) ||
          c.x < 0 || c.y < 0 || c.size <= 0 || c.sourceWidth > 10000 || c.sourceHeight > 10000 ||
          c.x + c.size > c.sourceWidth || c.y + c.size > c.sourceHeight) return false;
    }
    ids.add(m.id);
    return true;
  });
}
