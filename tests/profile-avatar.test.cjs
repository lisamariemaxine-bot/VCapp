const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const ts = require('typescript');
function compile(path, require = () => { throw new Error('Unexpected import'); }) {
  const context = { exports: {}, require, Error };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, context);
  return context.exports;
}
const profile = compile('src/utils/profile-avatar.ts');
const photo = { mode: 'photo', uri: 'data:image/jpeg;base64,/9j/AAAA' };
const flush = () => new Promise(resolve => setImmediate(resolve));
function setup(userId, memory = new Map(), failWrite = false) {
  const slots = [];
  let cursor = 0;
  const effects = [];
  const react = {
    useState(initial) {
      const slot = cursor++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], next => { slots[slot] = typeof next === 'function' ? next(slots[slot]) : next; }];
    },
    useRef(initial) {
      const slot = cursor++;
      if (!(slot in slots)) slots[slot] = { current: initial };
      return slots[slot];
    },
    useEffect(effect) {
      const slot = cursor++;
      if (!(slot in slots)) { slots[slot] = true; effects.push(effect); }
    },
  };
  const storage = {
    async getItem(key) { return memory.get(key) ?? null; },
    async setItem(key, value) { if (failWrite) throw new Error('Disk full'); memory.set(key, value); },
  };
  const { useProfileAvatar } = compile('src/hooks/use-profile-avatar.ts', name => {
    if (name === 'react') return react;
    if (name.includes('async-storage')) return { __esModule: true, default: storage };
    if (name === '@/utils/profile-avatar') return profile;
    throw new Error(name);
  });
  function render() {
    cursor = 0;
    const result = useProfileAvatar(userId);
    effects.splice(0).forEach(effect => effect());
    return result;
  }
  return { render, memory };
}

test('photo data survives saving and a fresh account session', async () => {
  const first = setup('alice');
  first.render(); await flush();
  await first.render().save(photo);
  const reopened = setup('alice', first.memory);
  reopened.render(); await flush();
  assert.equal(reopened.render().value.uri, photo.uri);
  assert.equal(reopened.render().loaded, true);
});
test('photo choices are isolated between accounts', async () => {
  const first = setup('alice'); first.render(); await flush(); await first.render().save(photo);
  const second = setup('bob', first.memory); second.render(); await flush();
  assert.equal(second.render().value.mode, 'colors');
});
test('switching back to colors persists and removes saved photo data', async () => {
  const state = setup('alice'); state.render(); await flush();
  await state.render().save(photo);
  await state.render().save({ mode: 'colors' });
  assert.equal(state.render().value.mode, 'colors');
  assert.ok(!state.memory.get(profile.avatarStorageKey('alice')).includes('base64'));
});
test('a storage failure leaves the previously saved avatar unchanged', async () => {
  const memory = new Map([[profile.avatarStorageKey('alice'), JSON.stringify(photo)]]);
  const state = setup('alice', memory, true); state.render(); await flush();
  await assert.rejects(() => state.render().save({ mode: 'colors' }), /Disk full/);
  assert.equal(state.render().value.uri, photo.uri);
  assert.equal(JSON.parse(memory.get(profile.avatarStorageKey('alice'))).uri, photo.uri);
});
test('invalid saved data reports a load error instead of silently overwriting', async () => {
  const state = setup('alice', new Map([[profile.avatarStorageKey('alice'), '{broken']]));
  state.render(); await flush();
  assert.equal(state.render().loadError, true);
  await assert.rejects(() => state.render().save({ mode: 'colors' }));
});
test('temporary file paths, remote links, and oversized photos cannot be stored', () => {
  for (const uri of ['file:///cache/photo.jpg', 'blob:temporary', 'https://example.com/image.jpg', 'data:image/jpeg;base64,' + 'A'.repeat(profile.MAX_AVATAR_DATA_LENGTH)]) {
    assert.equal(profile.isProfileAvatar({ mode: 'photo', uri }), false);
  }
});
