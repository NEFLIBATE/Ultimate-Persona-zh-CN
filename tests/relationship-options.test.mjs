import assert from 'node:assert/strict';
import test from 'node:test';
import { getRelationshipProfile, getRelationshipTargets, RELATIONSHIP_PROFILES } from '../relationship-options.mjs';

test('三种卡片类型都提供互补与冲突两种适配选项', () => {
    for (const [cardType, profile] of Object.entries(RELATIONSHIP_PROFILES)) {
        assert.ok(profile.heading, `${cardType} 应有专属标题`);
        assert.ok(profile.question, `${cardType} 应有专属引导问题`);
        assert.ok(profile.summaryLabel, `${cardType} 应有适配的摘要标签`);
        assert.deepEqual(Object.keys(profile.options).sort(), ['complement', 'friction']);
        for (const option of Object.values(profile.options)) {
            assert.ok(option.label);
            assert.ok(option.description.length > 20);
        }
    }
});

test('多人卡片强调群像区分与关系互动', () => {
    const profile = getRelationshipProfile('multiple_characters');
    assert.equal(profile.heading, '群像互动');
    assert.match(profile.options.complement.description, /一位或多位角色/);
    assert.match(profile.options.complement.description, /不把群像写成同一个人/);
    assert.match(profile.options.friction.description, /人物关系变化/);
});

test('多人卡片可选择具体人物并获得针对该人物的关系选项', () => {
    const profile = getRelationshipProfile('multiple_characters', '林澈');
    assert.equal(profile.heading, '人物关系');
    assert.match(profile.question, /林澈/);
    assert.match(profile.options.complement.description, /与「林澈」/);
    assert.match(profile.options.friction.description, /与「林澈」/);
});

test('关系对象只列出有名字的人物，并去除重复项', () => {
    const targets = getRelationshipTargets({ subjects: [
        { name: '林澈', role: '侦探' },
        { name: '林澈', role: '重复条目' },
        { name: '', role: '未命名角色' },
        { name: '苏禾', role: '记者' },
    ] });
    assert.deepEqual(targets, [
        { name: '林澈', role: '侦探' },
        { name: '苏禾', role: '记者' },
    ]);
    assert.deepEqual(getRelationshipTargets(null), []);
});

test('世界观卡片引导人设参与局势，而不是把设定本身当成对象', () => {
    const profile = getRelationshipProfile('world_lore');
    assert.equal(profile.heading, '世界参与方式');
    assert.match(profile.options.complement.description, /规则、氛围或势力关系/);
    assert.match(profile.options.friction.description, /不是把整个世界当成对手/);
});

test('未知卡片类型安全回退到单角色文案', () => {
    assert.equal(getRelationshipProfile(undefined), RELATIONSHIP_PROFILES.single_character);
    assert.equal(getRelationshipProfile('unknown'), RELATIONSHIP_PROFILES.single_character);
});
