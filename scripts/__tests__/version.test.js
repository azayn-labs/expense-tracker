const { versionFromTag } = require('../version');

test.each([
  ['v1.2.3', '1.2.3', 10203],
  ['v1.0.0', '1.0.0', 10000],
  ['v0.9.0-rc.1', '0.9.0-rc.1', 900],
  ['v12.34.56', '12.34.56', 123456],
])('%s gives version %s, code %i', (tag, name, code) => expect(versionFromTag(tag)).toEqual({ name, code }));

test('a version code always grows past the builds already installed (3)', () => {
  expect(versionFromTag('v0.1.0').code).toBeGreaterThan(3);
});

test.each(['1.2.3', 'v1.2', 'vx.y.z', 'v1.100.0', 'v0.0.1'])('refuses %j', (tag) => expect(() => versionFromTag(tag)).toThrow());
