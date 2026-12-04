// The addresses allowed to found a family are personal, so they are not in this public repository: firestore.rules
// holds an empty placeholder, and `npm run deploy:rules` fills in the list from `.founders.json` (git-ignored).

const PLACEHOLDER = /function founders\(\) \{ return \[[^\]]*\]; \}/;
const EMAIL = /^[^\s@"'\\/;]+@[^\s@"'\\/;]+\.[^\s@"'\\/;]+$/;

function withFounders(rules, founders) {
  if (!PLACEHOLDER.test(rules)) throw new Error('founders() placeholder not found in firestore.rules');
  const list = founders.map((f) => String(f).trim().toLowerCase());
  if (list.length === 0) throw new Error('No founders: nobody could start a family');
  for (const f of list) if (!EMAIL.test(f)) throw new Error(`Not an email address: ${f}`);
  return rules.replace(PLACEHOLDER, `function founders() { return ${JSON.stringify(list)}; }`);
}

module.exports = { withFounders };
