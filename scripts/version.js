// A release tag like v1.2.3 gives version name 1.2.3 and versionCode 10203 (major·10000 + minor·100 + patch), so
// codes always increase. Minor and patch stay below 100, and codes must exceed 3 (the hand-numbered builds before
// tags) or Android refuses the update.
function versionFromTag(tag) {
  const m = /^v(\d+)\.(\d+)\.(\d+)(-[0-9A-Za-z.]+)?$/.exec(tag);
  if (!m) throw new Error(`Not a release tag like v1.2.3: ${tag}`);
  const [major, minor, patch] = m.slice(1, 4).map(Number);
  if (minor > 99 || patch > 99) throw new Error(`Minor and patch must be below 100: ${tag}`);
  const code = major * 10000 + minor * 100 + patch;
  if (code <= 3) throw new Error(`Version code ${code} would not update installed builds (3): ${tag}`);
  return { name: tag.slice(1), code };
}

module.exports = { versionFromTag };

// `node scripts/version.js v1.2.3` prints "1.2.3 10203" for the release workflow.
if (require.main === module) {
  const { name, code } = versionFromTag(process.argv[2]);
  console.log(`${name} ${code}`);
}
