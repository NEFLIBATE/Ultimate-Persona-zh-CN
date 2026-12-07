import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getSettingDataKey, getSettingOptions, SETTING_LABELS, SETTING_OPTIONS } from '../setting-options.mjs';

const offlineData = JSON.parse(readFileSync(new URL('../data.json', import.meta.url), 'utf8'));

test('背景/时代选项 id 唯一且中文标签齐全', () => {
    const ids = SETTING_OPTIONS.map(option => option.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(SETTING_OPTIONS.length, 19);
    for (const option of SETTING_OPTIONS) {
        assert.ok(option.label, `${option.id} 应有中文标签`);
        assert.ok(option.icon, `${option.id} 应有图标`);
        assert.equal(SETTING_LABELS[option.id], option.label);
    }
});

test('背景/时代包含调整后的古代、仙侠和民国选项，不再显示已移除选项', () => {
    assert.equal(SETTING_LABELS.ancient, '古代');
    assert.equal(SETTING_LABELS.xianxia, '仙侠');
    assert.equal(SETTING_LABELS.republic, '民国');
    for (const id of ['steampunk', 'nearfuture', 'prehistoric', 'noir']) {
        assert.ok(!SETTING_OPTIONS.some(option => option.id === id), `${id} 不应再作为背景/时代选项显示`);
    }
});

test('所有背景/时代都能提供服装与职业预设', () => {
    for (const option of SETTING_OPTIONS) {
        assert.ok(getSettingOptions(offlineData, 'clothing', option.id).length > 0, `${option.label} 缺少服装预设`);
        assert.ok(getSettingOptions(offlineData, 'professions', option.id).length > 0, `${option.label} 缺少职业预设`);
    }
});

test('新增时代的专属服装都能生成英文绘图标签', () => {
    for (const setting of ['medieval', 'victorian', 'western', 'prehistoric']) {
        for (const clothing of offlineData.clothing[setting]) {
            assert.ok(offlineData.booruTagMappings.clothingStyles[clothing], `${clothing} 缺少英文映射`);
        }
    }
});

test('新设定使用专属预设或明确回退到相关时代分类', () => {
    assert.equal(getSettingDataKey('cyberpunk'), 'scifi');
    assert.equal(getSettingDataKey('urbanfantasy'), 'fantasy');
    assert.equal(getSettingDataKey('xianxia'), 'wuxia');
    assert.equal(getSettingDataKey('republic'), 'modern');
    assert.equal(getSettingDataKey('victorian'), 'victorian');
    assert.equal(getSettingDataKey('western'), 'western');
    assert.equal(getSettingDataKey('unknown-setting'), 'unknown-setting');
});
