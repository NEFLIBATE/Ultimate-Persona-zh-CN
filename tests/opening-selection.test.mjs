import assert from 'node:assert/strict';
import test from 'node:test';
import { formatSelectedOpeningMessages, getCharacterGreetingFields, getCharacterOpeningMessages } from '../opening-selection.mjs';

test('列出主开场白与备用开场白，并保留可辨认的标签', () => {
    const openings = getCharacterOpeningMessages({
        first_mes: '主开场白内容',
        data: { alternate_greetings: ['备用开场白 A', '  ', '备用开场白 C'] },
    });

    assert.deepEqual(openings, [
        { id: 'first_mes', label: '主开场白', text: '主开场白内容' },
        { id: 'alternate-0', label: '备用开场白 1', text: '备用开场白 A' },
        { id: 'alternate-2', label: '备用开场白 3', text: '备用开场白 C' },
    ]);
});

test('读取 SillyTavern v3 data 中的主开场白和备用开场白', () => {
    const openings = getCharacterOpeningMessages({
        spec: 'chara_card_v3',
        data: { first_mes: '【GameStart】', alternate_greetings: ['备用开场白 A', '备用开场白 B'] },
    });

    assert.deepEqual(openings, [
        { id: 'first_mes', label: '主开场白', text: '【GameStart】' },
        { id: 'alternate-0', label: '备用开场白 1', text: '备用开场白 A' },
        { id: 'alternate-1', label: '备用开场白 2', text: '备用开场白 B' },
    ]);
});

test('空的顶层占位值不会屏蔽 data 中的有效开场白', () => {
    const character = {
        first_mes: '  ',
        alternate_greetings: [],
        data: { first_mes: '嵌套主开场白', alternate_greetings: ['嵌套备用开场白'] },
    };
    const fields = getCharacterGreetingFields(character);

    assert.deepEqual(fields, {
        first_mes: '嵌套主开场白',
        alternate_greetings: ['嵌套备用开场白'],
    });
    assert.equal(getCharacterOpeningMessages(character).length, 2);
});

test('没有显式选择时不包含任何开场白正文', () => {
    const openings = getCharacterOpeningMessages({ first_mes: '不得发送的主开场白' });
    const promptText = formatSelectedOpeningMessages(openings);

    assert.equal(promptText, '(No opening messages were selected.)');
    assert.doesNotMatch(promptText, /不得发送的主开场白/);
});

test('仅格式化用户选中的条目，可一次选择多个', () => {
    const openings = getCharacterOpeningMessages({
        first_mes: '主开场白',
        alternate_greetings: ['备用一', '备用二'],
    });
    const promptText = formatSelectedOpeningMessages(openings, new Set(['alternate-1', 'first_mes']));

    assert.match(promptText, /主开场白:\n主开场白/);
    assert.match(promptText, /备用开场白 2:\n备用二/);
    assert.doesNotMatch(promptText, /备用一/);
});

test('兼容无开场白的卡片', () => {
    assert.deepEqual(getCharacterOpeningMessages({}), []);
    assert.equal(formatSelectedOpeningMessages([]), '(No opening messages were selected.)');
});
