import assert from 'node:assert/strict';
import test from 'node:test';
import {
    filterCharacterWorldBookEntries,
    formatCharacterWorldBookEntries,
    loadCharacterWorldBookEntries,
    readCharacterWorldBook,
} from '../worldbook.mjs';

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

test('浏览目录保留来源、标题、关键词和对象键，并排除停用或空条目', async () => {
    const entries = await loadCharacterWorldBookEntries({
        character_book: {
            entries: [
                { comment: '月港', keys: ['港口', '议会'], content: '月港由议会治理。', enabled: true },
                { comment: '停用', content: '不应出现。', enabled: false },
                null,
            ],
        },
        world: '灰潮世界',
    }, async () => ({
        entries: {
            'entry-42': { title: '潮汐', key: ['灰潮'], content: '每七日涨落。' },
            ignored: { content: '禁用', disable: true },
        },
    }));

    assert.deepEqual(entries.map(entry => entry.id), ['0:0', '1:entry-42']);
    assert.equal(entries[0].sourceName, '角色卡内嵌世界书');
    assert.equal(entries[0].title, '月港');
    assert.deepEqual(entries[0].keys, ['港口', '议会']);
    assert.equal(entries[1].sourceName, '角色绑定世界书「灰潮世界」');
    assert.equal(entries[1].title, '潮汐');
});

test('搜索匹配来源、标题、关键词和正文，空查询返回全部', async () => {
    const entries = await loadCharacterWorldBookEntries({
        character_book: { entries: [
            { comment: '月港议会', keys: ['议会'], content: '港口的法律由议会制定。' },
            { comment: '潮汐', keys: ['灰潮'], content: '每七日涨落。' },
        ] },
    }, null);

    assert.deepEqual(filterCharacterWorldBookEntries(entries, '议会').map(entry => entry.id), ['0:0']);
    assert.deepEqual(filterCharacterWorldBookEntries(entries, '七日').map(entry => entry.id), ['0:1']);
    assert.deepEqual(filterCharacterWorldBookEntries(entries, '内嵌').map(entry => entry.id), ['0:0', '0:1']);
    assert.equal(filterCharacterWorldBookEntries(entries, '没有结果').length, 0);
    assert.equal(filterCharacterWorldBookEntries(entries, '').length, 2);
});

test('分析文本只包含选中条目，未选择时为空，并保留来源分组', async () => {
    const entries = await loadCharacterWorldBookEntries({
        character_book: { entries: [
            { comment: '月港', content: '月港由议会治理。' },
            { comment: '灯塔', content: '灯塔每夜点亮。' },
        ] },
        world: '灰潮世界',
    }, async () => ({ entries: { 'tide': { comment: '潮汐', content: '灰潮每七日涨落。' } } }));

    assert.equal(formatCharacterWorldBookEntries(entries, new Set()), '');
    const selected = formatCharacterWorldBookEntries(entries, new Set(['0:1', '1:tide']));
    assert.doesNotMatch(selected, /月港由议会治理/);
    assert.match(selected, /灯塔每夜点亮/);
    assert.match(selected, /灰潮每七日涨落/);
    assert.match(selected, /### 角色卡内嵌世界书/);
    assert.match(selected, /### 角色绑定世界书「灰潮世界」/);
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
