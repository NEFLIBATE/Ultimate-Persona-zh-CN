import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureFullCharacterAtIndex } from '../character-loading.mjs';
import { getCharacterOpeningMessages } from '../opening-selection.mjs';

test('non-shallow characters are returned without loading', async () => {
    const character = { name: '已加载角色', first_mes: '主开场白' };
    let loadCount = 0;

    const result = await ensureFullCharacterAtIndex([character], 0, async () => { loadCount += 1; });

    assert.equal(result, character);
    assert.equal(loadCount, 0);
});

test('shallow characters load by avatar and use the refreshed array item', async () => {
    const fullCharacter = {
        name: '霖州修仙指南',
        first_mes: '【GameStart】',
        data: { alternate_greetings: ['备用一', '备用二'] },
    };
    const characters = [{ shallow: true, name: fullCharacter.name, avatar: '霖州修仙指南.png', data: { name: fullCharacter.name } }];
    const loadedAvatars = [];

    const result = await ensureFullCharacterAtIndex(characters, '0', async avatar => {
        loadedAvatars.push(avatar);
        characters[0] = fullCharacter;
    });

    assert.deepEqual(loadedAvatars, ['霖州修仙指南.png']);
    assert.equal(result, fullCharacter);
    assert.equal(result.data.alternate_greetings.length, 2);
    assert.deepEqual(getCharacterOpeningMessages(result).map(opening => opening.id), ['first_mes', 'alternate-0', 'alternate-1']);
});

test('missing loader and failed hydration report clear errors', async () => {
    const shallow = { shallow: true, avatar: 'card.png' };
    await assert.rejects(() => ensureFullCharacterAtIndex([shallow], 0), /无法加载完整角色卡/);
    await assert.rejects(
        () => ensureFullCharacterAtIndex([shallow], 0, async () => {}),
        /未返回完整角色卡/,
    );
});

test('invalid indices return null without attempting a load', async () => {
    let loadCount = 0;
    assert.equal(await ensureFullCharacterAtIndex([], 0, async () => { loadCount += 1; }), null);
    assert.equal(await ensureFullCharacterAtIndex([{ name: '角色' }], -1, async () => { loadCount += 1; }), null);
    assert.equal(loadCount, 0);
});
