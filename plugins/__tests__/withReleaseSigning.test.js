const fs = require('fs');
const path = require('path');
const { addReleaseSigning } = require('../withReleaseSigning');

// The app/build.gradle that `expo prebuild` generates (SDK 58), as the plugin receives it.
const generated = fs.readFileSync(path.join(__dirname, 'build.gradle.fixture'), 'utf8');

test('release builds are signed with the key named in gradle properties', () => {
  const out = addReleaseSigning(generated);
  expect(out).toMatch(/signingConfigs \{[\s\S]*release \{[\s\S]*findProperty\('AZAYN_RELEASE_STORE_FILE'\)/);
  for (const key of ['AZAYN_RELEASE_STORE_PASSWORD', 'AZAYN_RELEASE_KEY_ALIAS', 'AZAYN_RELEASE_KEY_PASSWORD']) {
    expect(out).toContain(`findProperty('${key}')`);
  }
  const release = out.slice(out.indexOf('buildTypes {'));
  expect(release).toMatch(/release \{[\s\S]*?signingConfig signingConfigs\.release/);
  expect(release.slice(release.indexOf('release {'))).not.toMatch(/^\s*signingConfig signingConfigs\.debug/m);
});

test('a release build without the key stops instead of using the public debug key', () => {
  const out = addReleaseSigning(generated);
  expect(out).toMatch(/taskGraph\.whenReady[\s\S]*Release[\s\S]*GradleException/);
});

test('debug builds keep the debug key, and applying twice changes nothing more', () => {
  const once = addReleaseSigning(generated);
  expect(once).toMatch(/debug \{\s*signingConfig signingConfigs\.debug/);
  expect(addReleaseSigning(once)).toBe(once);
});

test('no password or key path is written into the file', () => {
  expect(addReleaseSigning(generated)).not.toMatch(/azayn-release\.jks|storePassword '[^']+'(?![\s\S]*androiddebugkey)/);
});
