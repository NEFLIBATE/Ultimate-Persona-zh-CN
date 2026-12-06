const DEFAULT_MAX_CHARACTERS = 50_000;
const DEFAULT_MAX_ENTRIES = 100;

function getEntries(book) {
    const entries = book?.entries;
    if (Array.isArray(entries)) return entries.map((entry, index) => [String(index), entry]);
    if (entries && typeof entries === 'object') return Object.entries(entries);
    return [];
}

function normalizeEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    if (entry.enabled === false || entry.enabled === 0 || String(entry.enabled).toLowerCase() === 'false') return null;
    if (entry.disable === true || entry.disable === 1 || String(entry.disable).toLowerCase() === 'true') return null;

    const content = String(entry.content ?? '').trim();
    if (!content) return null;

    const rawKeys = entry.keys ?? entry.key ?? [];
    const keys = (Array.isArray(rawKeys) ? rawKeys : [rawKeys])
        .map(key => String(key ?? '').trim())
        .filter(Boolean);
    const title = String(entry.comment ?? entry.memo ?? entry.name ?? entry.title ?? '').trim();
    const labels = [title && `标题：${title}`, keys.length && `关键词：${keys.join('、')}`].filter(Boolean);

    return {
        content,
        title,
        keys,
        label: labels.join('；') || '未命名条目',
    };
}

/**
 * Load enabled, non-empty entries from a character card's embedded book and
 * the character's linked primary World Info book. This is a catalogue, not a
 * calculation of which entries SillyTavern currently triggers at runtime.
 * @param {object} character Character data selected by the extension.
 * @param {(name: string) => Promise<object|null>} loadWorldInfo SillyTavern context loader.
 * @param {object} options Loading and error handling options.
 * @returns {Promise<Array<{id: string, sourceName: string, entryKey: string, title: string, keys: string[], label: string, content: string}>>}
 */
export async function loadCharacterWorldBookEntries(character, loadWorldInfo, {
    onLoadError = () => {},
} = {}) {
    const sources = [];
    const embeddedBook = character?.character_book;
    if (getEntries(embeddedBook).length) {
        sources.push({ name: '角色卡内嵌世界书', book: embeddedBook });
    }

    const worldName = String(character?.world ?? '').trim();
    if (worldName && typeof loadWorldInfo === 'function') {
        try {
            const linkedBook = await loadWorldInfo(worldName);
            if (getEntries(linkedBook).length) {
                sources.push({ name: `角色绑定世界书「${worldName}」`, book: linkedBook });
            }
        } catch (error) {
            onLoadError(error, worldName);
        }
    }

    const entries = [];
    sources.forEach((source, sourceIndex) => {
        getEntries(source.book).forEach(([entryKey, rawEntry]) => {
            const entry = normalizeEntry(rawEntry);
            if (!entry) return;
            entries.push({
                id: `${sourceIndex}:${entryKey}`,
                sourceName: source.name,
                entryKey,
                ...entry,
            });
        });
    });
    return entries;
}

/** Filter entries by source, title, keys, or body text. */
export function filterCharacterWorldBookEntries(entries, query = '') {
    const normalizedQuery = String(query ?? '').trim().toLocaleLowerCase();
    if (!normalizedQuery) return [...entries];
    return entries.filter(entry => [
        entry.sourceName,
        entry.title,
        ...(entry.keys || []),
        entry.content,
    ].join('\n').toLocaleLowerCase().includes(normalizedQuery));
}

/** Format only selected entries for the model prompt, preserving source groups. */
export function formatCharacterWorldBookEntries(entries, selectedIds, {
    maxCharacters = DEFAULT_MAX_CHARACTERS,
    maxEntries = DEFAULT_MAX_ENTRIES,
} = {}) {
    const selected = selectedIds instanceof Set ? selectedIds : new Set(selectedIds || []);
    const seenContent = new Set();
    const groups = new Map();
    let includedEntries = 0;
    let truncated = false;

    for (const entry of entries) {
        if (!selected.has(entry.id) || !entry.content || seenContent.has(entry.content)) continue;
        if (includedEntries >= maxEntries) {
            truncated = true;
            break;
        }
        seenContent.add(entry.content);
        includedEntries += 1;
        if (!groups.has(entry.sourceName)) groups.set(entry.sourceName, []);
        groups.get(entry.sourceName).push(`- ${entry.label || '未命名条目'}\n${entry.content}`);
    }

    if (!includedEntries) return '';

    let text = Array.from(groups, ([sourceName, formattedEntries]) =>
        `### ${sourceName}\n${formattedEntries.join('\n\n')}`,
    ).join('\n\n');
    if (text.length > maxCharacters) {
        text = `${Array.from(text).slice(0, maxCharacters).join('')}\n[世界书内容过长，后续内容未纳入分析。]`;
        truncated = true;
    }
    if (truncated && !text.includes('后续内容未纳入分析')) {
        text += '\n[世界书条目数量过多，后续条目未纳入分析。]';
    }

    return text;
}

/**
 * Backwards-compatible helper that formats all currently eligible entries.
 * @param {object} character Character data selected by the extension.
 * @param {(name: string) => Promise<object|null>} loadWorldInfo SillyTavern context loader.
 * @param {object} options Formatting and error handling options.
 * @returns {Promise<string>} Formatted world-book reference text, or an empty string.
 */
export async function readCharacterWorldBook(character, loadWorldInfo, options = {}) {
    const entries = await loadCharacterWorldBookEntries(character, loadWorldInfo, options);
    return formatCharacterWorldBookEntries(entries, new Set(entries.map(entry => entry.id)), options);
}
