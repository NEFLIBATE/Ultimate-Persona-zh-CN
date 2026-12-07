export function addBackgroundItem(items, value) {
    const normalizedValue = String(value ?? '').trim();
    const normalizedItems = Array.isArray(items)
        ? items.map(item => String(item ?? '').trim()).filter(Boolean)
        : [];
    if (normalizedValue && !normalizedItems.includes(normalizedValue)) {
        normalizedItems.push(normalizedValue);
    }
    return normalizedItems;
}

export function removeBackgroundItemAt(items, index) {
    const normalizedItems = Array.isArray(items)
        ? items.map(item => String(item ?? '').trim()).filter(Boolean)
        : [];
    if (!Number.isInteger(index) || index < 0 || index >= normalizedItems.length) {
        return normalizedItems;
    }
    return normalizedItems.filter((_, itemIndex) => itemIndex !== index);
}

export function combineBackgroundValues(presetValue, customItems = []) {
    const values = [presetValue, ...(Array.isArray(customItems) ? customItems : [])]
        .map(value => String(value ?? '').trim())
        .filter(Boolean);
    return [...new Set(values)].join('、');
}
