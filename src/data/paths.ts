export const userDoc = (uid: string) => `users/${uid}`;
export const familyDoc = (fid: string) => `families/${fid}`;
export const memberDoc = (fid: string, uid: string) => `families/${fid}/members/${uid}`;
export const inviteDoc = (email: string) => `invites/${email.trim().toLowerCase()}`;
export const categoryDoc = (fid: string, id: string) => `families/${fid}/categories/${id}`;
export const sharedExpenses = (fid: string) => `families/${fid}/expenses`;
export const privateExpenses = (uid: string) => `users/${uid}/privateExpenses`;
export const members = (fid: string) => `families/${fid}/members`;
export const categories = (fid: string) => `families/${fid}/categories`;
