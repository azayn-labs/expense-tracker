export interface Snap {
  data?: Record<string, any>;
  fromCache: boolean;
  pending: boolean;
}

export type FamilyState =
  | { state: 'none' }
  | { state: 'connecting' }
  | { state: 'ready'; familyId: string }
  | { state: 'removed' };

export type Status =
  | { status: 'loading' | 'signedOut' | 'connecting' }
  | { status: 'welcome'; removed?: true }   // no family and no personal space (yet)
  | { status: 'ready'; family: FamilyState; personal: boolean };

function familyState(familyId: string | undefined, member: Snap | undefined): FamilyState | 'loading' {
  if (!familyId) return { state: 'none' };
  if (!member) return 'loading';
  // Listening to a family before the server has accepted the membership would be refused for good.
  if (member.pending || (!member.data && member.fromCache)) return { state: 'connecting' };
  if (member.data?.active === true) return { state: 'ready', familyId };
  // The member record stays readable to its own user after removal (firestore.rules), so removal is known for sure.
  return member.data?.active === false ? { state: 'removed' } : { state: 'none' };
}

/** `undefined` means "not known yet"; `uid === null` means signed out. */
export function sessionStatus(uid: string | null | undefined, user: Snap | undefined, member: Snap | undefined): Status {
  if (uid === undefined) return { status: 'loading' };
  if (uid === null) return { status: 'signedOut' };
  if (!user) return { status: 'loading' };
  if (!user.data) return user.fromCache ? { status: 'connecting' } : { status: 'welcome' };
  const personal = user.data.personalSpace === true;
  const family = familyState(user.data.familyId as string | undefined, member);
  if (family === 'loading') return personal ? { status: 'ready', family: { state: 'connecting' }, personal } : { status: 'loading' };
  if (personal || family.state === 'ready') return { status: 'ready', family, personal };
  if (family.state === 'connecting') return { status: 'connecting' };
  return family.state === 'removed' ? { status: 'welcome', removed: true } : { status: 'welcome' };
}

/** Existing members (from before spaces) get their personal space turned on automatically, even offline. */
export function shouldEnablePersonal(user: Snap | undefined): boolean {
  return !!user?.data?.familyId && user.data.personalSpace !== true;
}

/** What a collection listener has delivered so far. */
export interface Load { loaded: boolean; fromCache: boolean; empty: boolean }

const settled = (l: Load) => l.loaded && (!l.fromCache || !l.empty);

/**
 * Whether to turn the personal space on now: only once the private expenses (and, in a family, its categories)
 * have really loaded, so the categories they use are copied. An empty first answer from the phone's cache is not
 * the real list; a non-empty one is (so an offline update still works).
 */
export function readyToEnablePersonal(user: Snap | undefined, inFamily: boolean, familyCategories: Load, mine: Load): boolean {
  if (!shouldEnablePersonal(user)) return false;
  return settled(mine) && (!inFamily || settled(familyCategories));
}
