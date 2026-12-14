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

// Keep the card snapshot separate from the editable primary book. A valid
// empty book must stay empty even when the snapshot has enabled entries.
export async function loadCharacterWorldBookSources(character, loadWorldInfo, {
    onLoadError = () => {},
} = {}) {
    const sources = [];
    const addSource = (name, book) => {
        const entries = [];
        const sourceIndex = sources.length;
        for (const [entryKey, rawEntry] of getEntries(book)) {
            const entry = normalizeEntry(rawEntry);
            if (entry) entries.push({ id: `${sourceIndex}:${entryKey}`, sourceName: name, entryKey, ...entry });
        }
        sources.push({ name, entries });
    };

    const embeddedBook = character?.character_book;
    if (getEntries(embeddedBook).length) addSource('角色卡内嵌世界书', embeddedBook);

    const worldName = String(character?.world ?? '').trim();
    if (worldName && typeof loadWorldInfo === 'function') {
        try {
            const linkedBook = await loadWorldInfo(worldName);
            if (linkedBook?.entries && typeof linkedBook.entries === 'object') {
                addSource(`角色绑定世界书「${worldName}」`, linkedBook);
            }
        } catch (error) {
            onLoadError(error, worldName);
        }
    }
    // Show the editable book first, preserving the existing IDs for both sources.
    return sources.reverse();
}

function contentKey(entry) {
    return entry.content.replace(/\r\n?/g, '\n');
}

// The first source takes precedence for cross-book duplicates. Keep all
// entries within a book, even if two entries share a title or body.
export function mergeWorldBookSources(sources) {
    if (sources.length < 2) return sources[0]?.entries ?? [];
    const [primary, secondary] = sources;
    const primaryContent = new Set(primary.entries.map(contentKey));
    return [
        ...primary.entries,
        ...secondary.entries.filter(entry => !primaryContent.has(contentKey(entry))),
    ];
}

/** Compatibility API for callers requesting a combined catalogue. */
export async function loadCharacterWorldBookEntries(character, loadWorldInfo, options = {}) {
    const sources = await loadCharacterWorldBookSources(character, loadWorldInfo, options);
    // Legacy callers expect embedded entries first. The wizard uses linked-first order.
    return mergeWorldBookSources(sources.reverse());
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
        if (!selected.has(entry.id) || !entry.content) continue;
        const key = contentKey(entry);
        if (seenContent.has(key)) continue;
        if (includedEntries >= maxEntries) {
            truncated = true;
            break;
        }
        seenContent.add(key);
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
