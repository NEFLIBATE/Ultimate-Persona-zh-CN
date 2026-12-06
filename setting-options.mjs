export const SETTING_OPTIONS = Object.freeze([
    { id: 'modern', label: '现代', icon: 'fa-city', dataKey: 'modern' },
    { id: 'fantasy', label: '奇幻', icon: 'fa-hat-wizard', dataKey: 'fantasy' },
    { id: 'scifi', label: '科幻', icon: 'fa-rocket', dataKey: 'scifi' },
    { id: 'ancient', label: '古风', icon: 'fa-scroll', dataKey: 'ancient' },
    { id: 'wuxia', label: '武侠', icon: 'fa-khanda', dataKey: 'wuxia' },
    { id: 'steampunk', label: '蒸汽朋克', icon: 'fa-gears', dataKey: 'steampunk' },
    { id: 'postapoc', label: '末世', icon: 'fa-radiation', dataKey: 'postapoc' },
    { id: 'medieval', label: '中世纪', icon: 'fa-chess-knight', dataKey: 'medieval' },
    { id: 'victorian', label: '维多利亚', icon: 'fa-gem', dataKey: 'victorian' },
    { id: 'cyberpunk', label: '赛博朋克', icon: 'fa-microchip', dataKey: 'scifi' },
    { id: 'urbanfantasy', label: '都市奇幻', icon: 'fa-wand-magic-sparkles', dataKey: 'fantasy' },
    { id: 'supernatural', label: '灵异超自然', icon: 'fa-ghost', dataKey: 'modern' },
    { id: 'horror', label: '恐怖惊悚', icon: 'fa-skull', dataKey: 'modern' },
    { id: 'western', label: '西部荒野', icon: 'fa-hat-cowboy', dataKey: 'western' },
    { id: 'ageofsail', label: '大航海', icon: 'fa-ship', dataKey: 'fantasy' },
    { id: 'mythology', label: '神话传说', icon: 'fa-dragon', dataKey: 'fantasy' },
    { id: 'alternatehistory', label: '架空历史', icon: 'fa-clock-rotate-left', dataKey: 'modern' },
    { id: 'school', label: '校园青春', icon: 'fa-graduation-cap', dataKey: 'modern' },
    { id: 'nearfuture', label: '近未来', icon: 'fa-satellite', dataKey: 'scifi' },
    { id: 'prehistoric', label: '史前部落', icon: 'fa-bone', dataKey: 'prehistoric' },
    { id: 'noir', label: '黑色侦探', icon: 'fa-user-secret', dataKey: 'modern' },
].map(option => Object.freeze(option)));

export const SETTING_LABELS = Object.freeze(
    Object.fromEntries(SETTING_OPTIONS.map(({ id, label }) => [id, label])),
);

export function getSettingDataKey(setting) {
    return SETTING_OPTIONS.find(option => option.id === setting)?.dataKey || setting;
}

export function getSettingOptions(data, category, setting) {
    const categoryData = data?.[category] || {};
    const directOptions = categoryData[setting];
    if (Array.isArray(directOptions) && directOptions.length) return directOptions;
    const fallbackOptions = categoryData[getSettingDataKey(setting)];
    return Array.isArray(fallbackOptions) ? fallbackOptions : [];
}
