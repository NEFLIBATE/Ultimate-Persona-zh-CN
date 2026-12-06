import assert from 'node:assert/strict';
import test from 'node:test';
import { formatSelectedOpeningMessages, getCharacterOpeningMessages } from '../opening-selection.mjs';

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
