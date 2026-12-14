const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const ts = require('typescript');
const context = { exports: {}, Error };
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/utils/profile.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, context);
const { profileOf, profileUpdate } = context.exports;

test('chosen profile name takes priority over later provider metadata', () => {
  const saved = profileUpdate('  Lisa Marie  ', '  Books & music  ');
  const profile = profileOf({ email: 'test@example.com', user_metadata: { ...saved, full_name: 'Google Name' } });
  assert.equal(profile.fullName, 'Lisa Marie');
  assert.equal(profile.firstName, 'Lisa');
  assert.equal(profile.bio, 'Books & music');
});
test('cleared bio remains empty and differs from an untouched bio', () => {
  assert.equal(profileOf({ user_metadata: profileUpdate('Lisa', '  ') }).bio, '');
  assert.equal(profileOf({ user_metadata: {} }).bio, undefined);
});
test('older Google and email accounts still resolve correctly', () => {
  assert.equal(profileOf({ user_metadata: { name: ' Lisa ' } }).fullName, 'Lisa');
  assert.equal(profileOf({ email: 'test@example.com' }).fullName, undefined);
  assert.equal(profileOf({ user_metadata: { full_name: 42, bio: {} } }).bio, undefined);
});
test('invalid names and oversized bios cannot be submitted', () => {
  assert.throws(() => profileUpdate('   ', 'bio'), /name/);
  assert.throws(() => profileUpdate('a'.repeat(61), ''), /name/);
  assert.throws(() => profileUpdate('Lisa', 'a'.repeat(161)), /bio/);
  assert.equal(profileUpdate('a'.repeat(60), 'a'.repeat(160)).bio.length, 160);
});
test('update contains only profile metadata, leaving auth fields alone', () => {
  assert.equal(Object.keys(profileUpdate('Lisa', 'Bio')).sort().join(','), 'bio,display_name,full_name');
});
