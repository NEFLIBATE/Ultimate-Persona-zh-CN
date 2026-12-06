export const PERSONA_SECTIONS = Object.freeze([
    { id: 'identity', label: '身份与年龄', aliases: ['身份与年龄', '身份', '基本信息', 'Identity', 'Identity and Age'] },
    { id: 'appearance', label: '外貌', aliases: ['外貌', '外观', '外表', 'Appearance'] },
    { id: 'personality', label: '性格', aliases: ['性格', '性格特质', 'Personality'] },
    { id: 'background', label: '背景', aliases: ['背景', '背景故事', 'Background', 'Backstory'] },
    { id: 'relationship', label: '关系与互动', aliases: ['关系与互动', '互动方式', '关系', 'Interaction Style', 'Relationship'] },
    { id: 'hooks', label: '故事钩子', aliases: ['故事钩子', '剧情引子', '剧情钩子', 'Story Hooks', 'Plot Hooks'] },
]);

const sectionByAlias = new Map(PERSONA_SECTIONS.flatMap((section) =>
    section.aliases.map((alias) => [normalizeHeading(alias), section.id]),
));

function normalizeHeading(value) {
    return String(value || '')
        .replace(/^\s*#{1,6}\s*/, '')
        .replace(/^\s*\*{1,2}|\*{1,2}\s*$/g, '')
        .replace(/[：:]\s*$/, '')
        .trim()
        .toLowerCase();
}

export function createIdentitySection({ age = '', gender = '', genderLabel = '', vibe = '', profession = '' } = {}) {
    const details = [
        age ? `年龄：${age}` : '',
        (genderLabel || gender) ? `性别：${genderLabel || gender}` : '',
        profession ? `职业：${profession}` : '',
        vibe ? `气质：${vibe}` : '',
    ].filter(Boolean);
    return details.join('\n') || '根据角色卡与所选背景自然补全身份信息。';
}

/** Parse legacy Markdown profile output into stable editable sections without losing unstructured text. */
export function parsePersonaSections(description, { age, gender, genderLabel, vibe, profession, hooks = [] } = {}) {
    const result = Object.fromEntries(PERSONA_SECTIONS.map(({ id }) => [id, '']));
    const buckets = Object.fromEntries(PERSONA_SECTIONS.map(({ id }) => [id, []]));
    let currentId = null;
    let recognized = false;
    const preamble = [];

    for (const line of String(description || '').split(/\r?\n/)) {
        const heading = line.match(/^\s*#{1,6}\s*(.*?)\s*#*\s*$/)?.[1]
            || line.match(/^\s*\*\*(.*?)\*\*\s*$/)?.[1];
        const sectionId = heading ? sectionByAlias.get(normalizeHeading(heading)) : null;
        if (sectionId) {
            currentId = sectionId;
            recognized = true;
            continue;
        }
        if (currentId) buckets[currentId].push(line);
        else preamble.push(line);
    }

    if (recognized) {
        for (const { id } of PERSONA_SECTIONS) {
            result[id] = buckets[id].join('\n').trim();
        }
        const leading = preamble.join('\n').trim();
        if (leading && !result.identity) result.identity = leading;
    } else {
        // Keep custom-prompt output intact even when it does not use recognizable headings.
        result.background = String(description || '').trim();
    }

    if (!result.identity) result.identity = createIdentitySection({ age, gender, genderLabel, vibe, profession });
    result.hooks = Array.isArray(hooks) ? hooks.filter((item) => typeof item === 'string' && item.trim()).join('\n\n') : String(hooks || '').trim();
    return result;
}

export function getRegenerableSections(locks = {}, selectedIds = null) {
    const requested = selectedIds == null
        ? PERSONA_SECTIONS.map(({ id }) => id)
        : [...new Set((Array.isArray(selectedIds) ? selectedIds : [selectedIds]).filter((id) => sectionById.has(id)))];
    return requested.filter((id) => !locks[id]);
}

const sectionById = new Map(PERSONA_SECTIONS.map((section) => [section.id, section]));

/** Merge only requested, currently unlocked, non-empty candidate values. */
export function mergeSectionCandidate(current = {}, candidate = {}, locks = {}, requestedIds = null) {
    const allowed = new Set(getRegenerableSections(locks, requestedIds));
    const merged = Object.fromEntries(PERSONA_SECTIONS.map(({ id }) => [id, String(current[id] || '')]));
    for (const id of allowed) {
        if (typeof candidate[id] === 'string' && candidate[id].trim()) merged[id] = candidate[id].trim();
    }
    return merged;
}

export function serializeHookItems(hooks = []) {
    return (Array.isArray(hooks) ? hooks : []).filter((item) => typeof item === 'string' && item.trim()).join('\n\n');
}

export function parseHookItems(value) {
    return String(value || '')
        .split(/\n\s*\n|\n(?=\s*(?:[-*•]|\d+[.)、]))/)
        .map((item) => item.replace(/^\s*(?:[-*•]|\d+[.)、])\s*/, '').trim())
        .filter(Boolean);
}

export function buildPersonaDescription(sections = {}) {
    return PERSONA_SECTIONS
        .filter(({ id }) => id !== 'hooks' && String(sections[id] || '').trim())
        .map(({ id, label }) => `## ${label}\n\n${String(sections[id]).trim()}`)
        .join('\n\n');
}
