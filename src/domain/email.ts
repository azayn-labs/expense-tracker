/**
 * An address an owner may invite. It becomes a document id (invites/{email}), so a '/' would make an invalid path,
 * and whitespace or a second '@' can never match a Google account.
 */
export function isInviteEmail(input: string): boolean {
  return /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(input.trim());
}
