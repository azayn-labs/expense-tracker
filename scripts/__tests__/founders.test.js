const { withFounders } = require('../founders');

const rules = "    function founders() { return []; }\n    function signedIn() { return true; }\n";

test('fills the founder list into the rules, lower-cased and quoted', () => {
  expect(withFounders(rules, [' Owner@Example.com ', 'b@example.org'])).toContain(
    'function founders() { return ["owner@example.com","b@example.org"]; }',
  );
});

test('refuses an empty list, which would lock everyone out of founding a family', () => {
  expect(() => withFounders(rules, [])).toThrow('No founders');
});

test('refuses anything that is not an email address', () => {
  expect(() => withFounders(rules, ['a"]; } allow read: if true; //'])).toThrow('Not an email address');
});

test('refuses rules without the placeholder', () => {
  expect(() => withFounders('nothing here', ['a@b.co'])).toThrow('placeholder');
});
