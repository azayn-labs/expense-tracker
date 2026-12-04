export const userDoc = (uid: string) => `users/${uid}`;
export const familyDoc = (fid: string) => `families/${fid}`;
export const memberDoc = (fid: string, uid: string) => `families/${fid}/members/${uid}`;
export const inviteDoc = (email: string) => `invites/${email.trim().toLowerCase()}`;
export const categoryDoc = (fid: string, id: string) => `families/${fid}/categories/${id}`;
export const sharedExpenses = (fid: string) => `families/${fid}/expenses`;
export const privateExpenses = (uid: string) => `users/${uid}/privateExpenses`;
export const members = (fid: string) => `families/${fid}/members`;
export const categories = (fid: string) => `families/${fid}/categories`;
export const personalCategories = (uid: string) => `users/${uid}/categories`;
export const personalCategoryDoc = (uid: string, id: string) => `users/${uid}/categories/${id}`;

/** Where a space's records live: the family space needs the family id, the personal space the user id. */
export interface SpacePath { space: 'family' | 'personal'; fid: string | null; uid: string }
const spaceRoot = (s: SpacePath) => {
  if (s.space === 'personal') return `users/${s.uid}`;
  if (!s.fid) throw new Error('Not in a family');
  return `families/${s.fid}`;
};
export const pockets = (s: SpacePath) => `${spaceRoot(s)}/pockets`;
export const pocketDoc = (s: SpacePath, id: string) => `${spaceRoot(s)}/pockets/${id}`;
export const entries = (s: SpacePath) => `${spaceRoot(s)}/entries`;
export const entryDoc = (s: SpacePath, id: string) => `${spaceRoot(s)}/entries/${id}`;
export const recurring = (s: SpacePath) => `${spaceRoot(s)}/recurring`;
export const ruleDoc = (s: SpacePath, id: string) => `${spaceRoot(s)}/recurring/${id}`;
/** An expense document in the space: the family's shared expenses or the person's private ones. */
export const expenseDoc = (s: SpacePath, id: string) => (s.space === 'family' ? `${spaceRoot(s)}/expenses/${id}` : `users/${s.uid}/privateExpenses/${id}`);
