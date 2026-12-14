const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const ts = require('typescript');
const source = fs.readFileSync('src/utils/search-error.ts', 'utf8');
const context = { exports: {}, Error };
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, context);
const { explainSearchError } = context.exports;

test('explains actionable search failures in both languages', () => {
  for (const [message, nl, en] of [
    ['HTTP 401', /Log opnieuw in/, /Log in again/],
    ['Spotify is not configured on the server yet.', /beheerder/, /administrator/],
    ['Spotify authorization failed. Check the server credentials.', /instellingen herstellen/, /fix the settings/],
    ['HTTP 404', /niet gevonden/, /not found/],
    ['Spotify is busy. Try again in 42 seconds.', /42 seconden/, /42 seconds/],
    ['HTTP 403', /weigert toegang/, /refused access/],
    ['timeout', /niet op tijd/, /not respond in time/],
    ['Unable to reach the music service.', /internetverbinding/, /internet connection/],
    ['The music service returned an unexpected response.', /niet kan lezen/, /cannot read/],
    ['HTTP 502', /serverfout/, /server error/],
  ]) {
    assert.match(explainSearchError(new Error(message), 'nl'), nl);
    assert.match(explainSearchError(new Error(message), 'en'), en);
  }
});
test('unknown errors do not claim a cause or expose raw diagnostics', () => {
  assert.match(explainSearchError(new Error('private diagnostic'), 'nl'), /geen herkenbare oorzaak/);
  assert.doesNotMatch(explainSearchError('private diagnostic', 'en'), /private diagnostic/);
});
test('keeps the server-sanitized Spotify denial explanation', () => {
  assert.match(explainSearchError('Spotify denied access: App access restricted', 'nl'), /Spotify: App access restricted/);
});
