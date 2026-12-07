import assert from 'node:assert/strict';
import test from 'node:test';
import { addBackgroundItem, combineBackgroundValues, removeBackgroundItemAt } from '../background-items.mjs';

test('背景自定义项可添加、修剪空格并避免重复', () => {
    assert.deepEqual(addBackgroundItem(['孤儿'], '  被收养  '), ['孤儿', '被收养']);
    assert.deepEqual(addBackgroundItem(['孤儿'], ' 孤儿 '), ['孤儿']);
    assert.deepEqual(addBackgroundItem([], '   '), []);
});

test('背景自定义项可按位置移除', () => {
    assert.deepEqual(removeBackgroundItemAt(['失去亲人', '获救', '背叛'], 1), ['失去亲人', '背叛']);
    assert.deepEqual(removeBackgroundItemAt(['失去亲人'], -1), ['失去亲人']);
});

test('预设与多个自定义背景项会合并成提示词兼容的文本', () => {
    assert.equal(combineBackgroundValues('孤儿', ['被收养', '在边境长大']), '孤儿、被收养、在边境长大');
    assert.equal(combineBackgroundValues('', ['秘密经历', '秘密经历']), '秘密经历');
});
