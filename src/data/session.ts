export interface Snap {
  data?: Record<string, any>;
  fromCache: boolean;
  pending: boolean;
}

export type Status =
  | { status: 'loading' | 'signedOut' | 'connecting' }
  | { status: 'noFamily'; removed?: true }
  | { status: 'ready'; familyId: string };

/** `undefined` means "not known yet"; `uid === null` means signed out. */
export function sessionStatus(uid: string | null | undefined, user: Snap | undefined, member: Snap | undefined): Status {
  if (uid === undefined) return { status: 'loading' };
  if (uid === null) return { status: 'signedOut' };
  if (!user) return { status: 'loading' };
  const familyId = user.data?.familyId as string | undefined;
  if (!familyId) return { status: user.fromCache ? 'connecting' : 'noFamily' };
  if (!member) return { status: 'loading' };
  // Listening to a family before the server has accepted the membership would be refused for good.
  if (member.pending || (!member.data && member.fromCache)) return { status: 'connecting' };
  if (member.data?.active === true) return { status: 'ready', familyId };
  // The member record stays readable to its own user after removal (firestore.rules), so removal is known for sure.
  return member.data?.active === false ? { status: 'noFamily', removed: true } : { status: 'noFamily' };
}
