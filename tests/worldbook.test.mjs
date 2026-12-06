import assert from 'node:assert/strict';
import test from 'node:test';
import { readCharacterWorldBook } from '../worldbook.mjs';

test('读取内嵌与角色绑定世界书的启用条目', async () => {
    let loadedName = '';
    const text = await readCharacterWorldBook({
        character_book: {
            entries: [
                { keys: ['月港'], content: '月港由议会治理。', enabled: true },
                { keys: ['废弃'], content: '这条已停用。', enabled: false },
                { keys: ['空白'], content: '   ', enabled: true },
            ],
        },
        world: '灰潮世界',
    }, async name => {
        loadedName = name;
        return {
            entries: {
                '1': { key: ['灰潮'], comment: '潮汐规律', content: '灰潮每七日涨落一次。', enabled: true },
                '2': { key: ['隐藏'], content: '隐藏条目不应读取。', enabled: false },
                '3': { key: ['停用'], content: '原生停用条目不应读取。', disable: true },
            },
        };
    });

    assert.equal(loadedName, '灰潮世界');
    assert.match(text, /角色卡内嵌世界书/);
    assert.match(text, /角色绑定世界书「灰潮世界」/);
    assert.match(text, /月港由议会治理/);
    assert.match(text, /灰潮每七日涨落一次/);
    assert.doesNotMatch(text, /这条已停用|隐藏条目不应读取|原生停用条目不应读取/);
});

test('世界书加载失败时保留内嵌内容并回报错误', async () => {
    const failures = [];
    const text = await readCharacterWorldBook({
        character_book: { entries: [{ content: '仍可使用的内嵌资料。' }] },
        world: '缺失的世界书',
    }, async () => {
        throw new Error('not found');
    }, {
        onLoadError: (error, name) => failures.push([error.message, name]),
    });

    assert.match(text, /仍可使用的内嵌资料/);
    assert.deepEqual(failures, [['not found', '缺失的世界书']]);
});

test('没有可用条目时返回空字符串', async () => {
    assert.equal(await readCharacterWorldBook({}, null), '');
    assert.equal(await readCharacterWorldBook({
        character_book: { entries: [{ enabled: false, content: '停用' }] },
    }, null), '');
});

test('相同正文只保留一次，且超限时标记被省略的内容', async () => {
    const text = await readCharacterWorldBook({
        character_book: { entries: [{ content: '相同正文' }, { content: '乙'.repeat(100) }] },
        world: '同一世界书',
    }, async () => ({
        entries: { '1': { content: '相同正文' }, '2': { content: '丙'.repeat(100) } },
    }), { maxCharacters: 80 });

    assert.equal(text.match(/相同正文/g)?.length, 1);
    assert.match(text, /后续内容未纳入分析/);
});
