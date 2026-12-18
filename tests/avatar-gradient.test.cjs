const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const ts = require('typescript');
const cache = new Map();
function load(path) {
  if (cache.has(path)) return cache.get(path);
  const context = { exports: {}, require(name) {
    if (name === 'react-native') return { Platform: { select: values => values.default } };
    if (name.startsWith('@/')) return load(`src/${name.slice(2)}.ts`);
    throw new Error(`Unexpected dependency ${name}`);
  } };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, context);
  cache.set(path, context.exports);
  return context.exports;
}
const { avatarPalette, avatarGradient } = load('src/utils/avatar-gradient.ts');
const { MUSIC_MOODS } = load('src/constants/music-moods.ts');
const { musicGradient, suggestMusicMood } = load('src/utils/music-gradient.ts');
const music = (musicMood) => ({ category: 'muziek', musicMood });
function near(a, b) { assert.ok(Math.abs(a - b) < 1e-10); }

test('empty favorites give a starter palette with three musical moods', () => {
  const palette = avatarPalette([]);
  assert.equal(palette.length, 3);
  assert.ok(palette.every(({ key }) => key.startsWith('muziek:')));
  palette.forEach(({ weight }) => near(weight, 1 / 3));
  assert.match(avatarGradient([]).backgroundImage, /radial-gradient/);
  assert.doesNotMatch(avatarGradient([]).backgroundImage, /linear-gradient/);
});
test('avatar uses only one dominant color per mood, excluding accent colors', () => {
  const palette = avatarPalette([music('love')]);
  assert.equal(palette.length, 1);
  assert.equal(palette[0].color, MUSIC_MOODS.love.dominant);
  assert.equal(palette[0].weight, 1);
  const gradient = avatarGradient([music('love')]).backgroundImage;
  assert.ok(gradient.includes(MUSIC_MOODS.love.dominant));
  assert.ok(!gradient.includes(MUSIC_MOODS.love.accent));
  assert.match(gradient, /radial-gradient/); // Still shaded with only one mood.
});
test('multiple music moods contribute in proportion to favorites', () => {
  const palette = avatarPalette([music('love'), music('love'), music('calm'), { category: 'boeken' }]);
  near(palette.find(({ key }) => key === 'muziek:love').weight, 0.5);
  near(palette.find(({ key }) => key === 'muziek:calm').weight, 0.25);
  near(palette.find(({ key }) => key === 'boeken').weight, 0.25);
});
test('reordering favorites does not change the avatar', () => {
  const items = [music('love'), music('calm'), { category: 'films' }];
  assert.equal(avatarGradient(items).backgroundImage, avatarGradient([...items].reverse()).backgroundImage);
});
test('changing a saved mood updates both the post and the avatar', () => {
  assert.notEqual(avatarGradient([music('love')]).backgroundImage, avatarGradient([music('dark')]).backgroundImage);
  assert.notEqual(musicGradient(music('love'), true).backgroundImage, musicGradient(music('dark'), true).backgroundImage);
});
test('love posts contain pink and red while books and films are unchanged', () => {
  const gradient = musicGradient(music('love'), true).backgroundImage;
  assert.ok(gradient.includes(MUSIC_MOODS.love.dominant));
  assert.ok(gradient.includes(MUSIC_MOODS.love.accent));
  assert.equal(musicGradient({ category: 'boeken' }), undefined);
  assert.equal(musicGradient({ category: 'films' }), undefined);
});
test('text suggestions prioritize heartbreak, match words, and respect explicit choices', () => {
  assert.equal(suggestMusicMood('Love song'), 'love');
  assert.equal(suggestMusicMood('Lost love'), 'melancholy');
  assert.equal(suggestMusicMood('Onbekend', 'Een liefdesliedje'), 'love');
  assert.equal(suggestMusicMood('Clover'), 'neutral');
  assert.equal(suggestMusicMood('Unknown'), 'neutral');
  const overridden = { ...music('calm'), title: 'Love song' };
  assert.equal(avatarPalette([overridden])[0].color, MUSIC_MOODS.calm.dominant);
});
test('invalid legacy mood values safely fall back to a suggestion', () => {
  for (const musicMood of ['unknown', '__proto__', null, 123]) {
    assert.equal(avatarPalette([{ category: 'muziek', title: 'Love song', musicMood }])[0].color, MUSIC_MOODS.love.dominant);
  }
});
test('saved music mood survives JSON storage', () => {
  const item = { ...music('love'), id: 'song', title: 'A song', name: 'Artist' };
  const restored = JSON.parse(JSON.stringify(item));
  assert.equal(musicGradient(restored, true).backgroundImage, musicGradient(item, true).backgroundImage);
  assert.equal(avatarGradient([restored]).backgroundImage, avatarGradient([item]).backgroundImage);
});
