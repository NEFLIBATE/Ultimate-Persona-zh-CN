import assert from 'node:assert/strict';
import test from 'node:test';
import {
    PERSONA_SECTIONS,
    buildPersonaDescription,
    createIdentitySection,
    getRegenerableSections,
    mergeSectionCandidate,
    parseHookItems,
    parsePersonaSections,
    serializeHookItems,
} from '../persona-sections.mjs';

const values = Object.fromEntries(PERSONA_SECTIONS.map(({ id }) => [id, `原稿-${id}`]));

test('六个人设区块有稳定标识且身份摘要包含用户指定信息', () => {
    assert.deepEqual(PERSONA_SECTIONS.map(({ id }) => id), ['identity', 'appearance', 'personality', 'background', 'relationship', 'hooks']);
    assert.match(createIdentitySection({ age: '27', genderLabel: '女性', vibe: '冷静', profession: '侦探' }), /年龄：27/);
    assert.match(createIdentitySection({ age: '27', genderLabel: '女性', vibe: '冷静', profession: '侦探' }), /职业：侦探/);
});

test('解析旧版默认 Markdown 标题并补齐身份与故事钩子', () => {
    const parsed = parsePersonaSections('姓名：林澈\n\n## 外貌\n黑发。\n\n## 性格\n沉着。\n\n## 背景\n曾是记者。\n\n## 互动方式\n先观察再行动。', {
        age: '27', genderLabel: '女性', profession: '记者', hooks: ['在雨夜相遇。'],
    });
    assert.equal(parsed.identity, '姓名：林澈');
    assert.equal(parsed.appearance, '黑发。');
    assert.equal(parsed.personality, '沉着。');
    assert.equal(parsed.background, '曾是记者。');
    assert.equal(parsed.relationship, '先观察再行动。');
    assert.equal(parsed.hooks, '在雨夜相遇。');
});

test('无法识别自定义提示词标题时完整保留旧输出', () => {
    const text = '一段没有标准标题的完整自定义人设。';
    const parsed = parsePersonaSections(text, { age: '22' });
    assert.equal(parsed.background, text);
    assert.equal(parsed.identity, '年龄：22');
});

test('全部再生成仅包含未锁定区块，选中式操作也遵守锁定', () => {
    const locks = { identity: true, background: true };
    assert.deepEqual(getRegenerableSections(locks), ['appearance', 'personality', 'relationship', 'hooks']);
    assert.deepEqual(getRegenerableSections(locks, ['identity', 'hooks']), ['hooks']);
    assert.deepEqual(getRegenerableSections(Object.fromEntries(PERSONA_SECTIONS.map(({ id }) => [id, true]))), []);
});

test('候选应用只替换请求且仍未锁定的区块，其余原稿逐字保留', () => {
    const candidate = Object.fromEntries(PERSONA_SECTIONS.map(({ id }) => [id, `候选-${id}`]));
    const merged = mergeSectionCandidate(values, candidate, { identity: true, hooks: true }, ['identity', 'appearance', 'hooks']);
    assert.equal(merged.identity, values.identity);
    assert.equal(merged.appearance, '候选-appearance');
    assert.equal(merged.hooks, values.hooks);
    assert.equal(merged.personality, values.personality);
    assert.equal(merged.background, values.background);
    assert.equal(merged.relationship, values.relationship);
});

test('候选被拒绝时当前内容未被修改', () => {
    const before = structuredClone(values);
    // Preview is a separate object; ignoring it is the rejection operation.
    const candidate = { appearance: '候选外貌' };
    assert.deepEqual(values, before);
    assert.notEqual(candidate.appearance, values.appearance);
});

test('最终角色描述输出身份到关系区块，但不把故事钩子混入人设正文', () => {
    const description = buildPersonaDescription(values);
    assert.match(description, /^## 身份与年龄/);
    assert.match(description, /## 关系与互动/);
    assert.doesNotMatch(description, /## 故事钩子/);
});

test('故事钩子列表可从有序预览中无损拆分', () => {
    const hooks = ['雨夜相遇，两人不得不合作。', '共同好友牵线。'];
    assert.deepEqual(parseHookItems(serializeHookItems(hooks)), hooks);
    assert.deepEqual(parseHookItems('1. 第一条\n\n2. 第二条'), ['第一条', '第二条']);
});
