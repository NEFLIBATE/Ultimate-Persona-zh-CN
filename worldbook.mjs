const DEFAULT_MAX_CHARACTERS = 50_000;
const DEFAULT_MAX_ENTRIES = 100;

function getEntries(book) {
    const entries = book?.entries;
    if (Array.isArray(entries)) return entries;
    if (entries && typeof entries === 'object') return Object.values(entries);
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
        label: labels.join('；') || '未命名条目',
    };
}

/**
 * Load and format enabled entries from a character card's embedded book and
 * the character's linked primary World Info book.
 * @param {object} character Character data selected by the extension.
 * @param {(name: string) => Promise<object|null>} loadWorldInfo SillyTavern context loader.
 * @param {object} options Formatting and error handling options.
 * @returns {Promise<string>} Formatted world-book reference text, or an empty string.
 */
export async function readCharacterWorldBook(character, loadWorldInfo, {
    maxCharacters = DEFAULT_MAX_CHARACTERS,
    maxEntries = DEFAULT_MAX_ENTRIES,
    onLoadError = () => {},
} = {}) {
    const sources = [];
    const embeddedBook = character?.character_book;
    const embeddedEntries = getEntries(embeddedBook);
    if (embeddedEntries.length) {
        sources.push({ name: '角色卡内嵌世界书', entries: embeddedEntries });
    }

    const worldName = String(character?.world ?? '').trim();
    if (worldName && typeof loadWorldInfo === 'function') {
        try {
            const linkedBook = await loadWorldInfo(worldName);
            const linkedEntries = getEntries(linkedBook);
            if (linkedEntries.length) {
                sources.push({ name: `角色绑定世界书「${worldName}」`, entries: linkedEntries });
            }
        } catch (error) {
            onLoadError(error, worldName);
        }
    }

    const seenContent = new Set();
    const sections = [];
    let includedEntries = 0;
    let truncated = false;

    for (const source of sources) {
        const formattedEntries = [];
        for (const rawEntry of source.entries) {
            const entry = normalizeEntry(rawEntry);
            if (!entry || seenContent.has(entry.content)) continue;
            if (includedEntries >= maxEntries) {
                truncated = true;
                break;
            }
            seenContent.add(entry.content);
            includedEntries += 1;
            formattedEntries.push(`- ${entry.label}\n${entry.content}`);
        }

        if (formattedEntries.length) {
            sections.push(`### ${source.name}\n${formattedEntries.join('\n\n')}`);
        }
        if (truncated) break;
    }

    if (!includedEntries) return '';

    let text = sections.join('\n\n');
    if (text.length > maxCharacters) {
        text = `${Array.from(text).slice(0, maxCharacters).join('')}\n[世界书内容过长，后续内容未纳入分析。]`;
        truncated = true;
    }
    if (truncated && !text.includes('后续内容未纳入分析')) {
        text += '\n[世界书条目数量过多，后续条目未纳入分析。]';
    }

    return text;
}
