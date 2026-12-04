import { isInviteEmail } from '../email';

test.each(['ana@gmail.com', ' Ana.B+x@Example.co.uk '])('accepts %j', (e) => expect(isInviteEmail(e)).toBe(true));
test.each(['', 'ana', 'ana@gmail', 'ana/x@gmail.com', 'ana @gmail.com', 'a@b@c.com'])('refuses %j', (e) => expect(isInviteEmail(e)).toBe(false));
