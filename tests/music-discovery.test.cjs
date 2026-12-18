const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const ts = require('typescript');
function compile(path, require = () => { throw new Error('Unexpected import'); }) {
  const context = { exports: {}, require };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, context);
  return context.exports;
}
const { discoverySeed, unseenMusic } = compile('src/utils/recommendations.ts');
const track = (id, name = 'Artist', title = id) => ({ id, category: 'muziek', title, name });
test('discovery uses musical favorites and ignores legacy categories', () => {
  assert.equal(discoverySeed([]), undefined);
  assert.equal(discoverySeed([{ ...track('1', 'A'), rating: 5 }, { ...track('2', 'B'), rating: 2 }, { ...track('3', 'B'), rating: 2 }, { ...track('4', 'Book author'), category: 'boeken', rating: 5 }]), 'A');
});
test('discovery excludes saved tracks, metadata duplicates, nonmusic and duplicate results', () => {
  const saved = [track('saved', 'Artist', 'Track')];
  const results = [saved[0], track('alternate', 'artist', ' track '), track('new'), track('new'), { ...track('book'), category: 'boeken' }];
  assert.deepEqual(Array.from(unseenMusic(results, saved), ({ id }) => id), ['new']);
});
test('music-only collection hides legacy data while preserving it on save', async () => {
  const legacy = { id: 'book', category: 'boeken', title: 'Book', name: 'Author' };
  let stored = JSON.stringify([legacy, track('old')]);
  const slots = [], deps = [], effects = [];
  let cursor = 0;
  const react = {
    useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = initial; return [slots[i], next => slots[i] = typeof next === 'function' ? next(slots[i]) : next]; },
    useEffect(effect, next) { const i = cursor++; if (!deps[i] || next.some((v, j) => v !== deps[i][j])) { deps[i] = next; effects.push(effect); } },
  };
  const { useCollection } = compile('src/hooks/use-collection.ts', name => {
    if (name === 'react') return react;
    if (name.includes('async-storage')) return { __esModule: true, default: { async getItem() { return stored; }, async setItem(_, value) { stored = value; } } };
    if (name.endsWith('music-moods')) return { isMusicMood: value => ['calm', 'love'].includes(value) };
    if (name.endsWith('categories')) return { CATEGORY_IDS: ['muziek', 'boeken', 'films'] };
    throw new Error(name);
  });
  const render = () => { cursor = 0; const result = useCollection('user'); effects.splice(0).forEach(effect => effect()); return result; };
  render(); await new Promise(resolve => setImmediate(resolve));
  let collection = render();
  assert.deepEqual(Array.from(collection.items, ({ id }) => id), ['old']);
  collection.add(track('new'), 'A favorite', 5);
  collection = render(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(collection.items.length, 2);
  assert.ok(JSON.parse(stored).some(item => item.id === 'book'));
  collection.add(legacy, 'Should not add books', 5);
  render();
  assert.equal(JSON.parse(stored).filter(item => item.id === 'book').length, 1);
});
