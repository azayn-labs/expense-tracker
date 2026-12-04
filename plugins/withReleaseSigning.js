const { withAppBuildGradle } = require('expo/config-plugins');

// Release builds are signed with the private Azayn key. Its path and passwords live only in
// ~/.gradle/gradle.properties on the build machine (AZAYN_RELEASE_*), never in this repository.
// A release build on a machine without them stops, rather than silently using the public debug key.

const MARK = '// azayn: release signing';

const RELEASE_CONFIG = `
        release { ${MARK}
            if (findProperty('AZAYN_RELEASE_STORE_FILE')) {
                storeFile file(findProperty('AZAYN_RELEASE_STORE_FILE'))
                storePassword findProperty('AZAYN_RELEASE_STORE_PASSWORD')
                keyAlias findProperty('AZAYN_RELEASE_KEY_ALIAS')
                keyPassword findProperty('AZAYN_RELEASE_KEY_PASSWORD')
            }
        }`;

const GUARD = `
${MARK}: refuse to build a release without the private key.
gradle.taskGraph.whenReady { graph ->
    if (graph.allTasks.any { it.name.contains('Release') } && !findProperty('AZAYN_RELEASE_STORE_FILE')) {
        throw new GradleException('Release signing key missing: set AZAYN_RELEASE_STORE_FILE, AZAYN_RELEASE_STORE_PASSWORD, ' +
            'AZAYN_RELEASE_KEY_ALIAS and AZAYN_RELEASE_KEY_PASSWORD in ~/.gradle/gradle.properties (see docs/release.md).')
    }
}
`;

function addReleaseSigning(gradle) {
  if (gradle.includes(MARK)) return gradle;
  // 1. A release signing config next to the debug one.
  const signing = gradle.indexOf('signingConfigs {');
  const debugStart = gradle.indexOf('debug {', signing);
  const debugEnd = gradle.indexOf('}', debugStart) + 1;
  if (signing < 0 || debugStart < 0) throw new Error('withReleaseSigning: signingConfigs block not found');
  let out = gradle.slice(0, debugEnd) + RELEASE_CONFIG + gradle.slice(debugEnd);
  // 2. The release build type uses it.
  const types = out.indexOf('buildTypes {');
  const release = out.indexOf('release {', types);
  const line = out.indexOf('signingConfig signingConfigs.debug', release);
  if (types < 0 || release < 0 || line < 0) throw new Error('withReleaseSigning: release build type not found');
  out = out.slice(0, line) + 'signingConfig signingConfigs.release' + out.slice(line + 'signingConfig signingConfigs.debug'.length);
  return out + GUARD;
}

module.exports = (config) =>
  withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = addReleaseSigning(cfg.modResults.contents);
    return cfg;
  });
module.exports.addReleaseSigning = addReleaseSigning;
