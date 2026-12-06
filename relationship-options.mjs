export const RELATIONSHIP_PROFILES = Object.freeze({
    single_character: Object.freeze({
        heading: '关系模式',
        summaryLabel: '关系模式：',
        question: '你的用户人设应当如何与这位角色相处？',
        options: Object.freeze({
            complement: Object.freeze({
                label: '互补',
                description: '让你的人设与核心角色彼此理解、互相支撑；可因性格或能力互补，也可因价值观相近而合拍。',
            }),
            friction: Object.freeze({
                label: '冲突',
                description: '以立场、目标或性格差异制造张力；从针锋相对、宿敌到逐渐理解或联手，发展有来有回的关系。',
            }),
        }),
    }),
    multiple_characters: Object.freeze({
        heading: '群像互动',
        summaryLabel: '互动倾向：',
        question: '你的用户人设如何融入这组人物及其关系？',
        options: Object.freeze({
            complement: Object.freeze({
                label: '协作共鸣',
                description: '让你的人设与其中一位或多位角色互补协作；保留各自立场、能力和关系，不把群像写成同一个人。',
            }),
            friction: Object.freeze({
                label: '群像张力',
                description: '借由阵营、目标或既有关系的分歧制造张力；你的人设可卷入、调和或激化矛盾，并推动人物关系变化。',
            }),
        }),
    }),
    world_lore: Object.freeze({
        heading: '世界参与方式',
        summaryLabel: '参与方式：',
        question: '你的用户人设将以什么立场与方式置身于这个世界？',
        options: Object.freeze({
            complement: Object.freeze({
                label: '融入世界',
                description: '让人设与世界规则、氛围或势力关系自然契合，找到可信的身份、位置与行动方式；不必与所有人一致。',
            }),
            friction: Object.freeze({
                label: '置身张力',
                description: '围绕设定中的阵营利益、规则代价或核心矛盾展开；让人设卷入、挑战或改变局势，而不是把整个世界当成对手。',
            }),
        }),
    }),
});

export function getRelationshipTargets(analysis) {
    const seen = new Set();
    return (Array.isArray(analysis?.subjects) ? analysis.subjects : [])
        .map(subject => ({
            name: String(subject?.name || '').trim(),
            role: String(subject?.role || '').trim(),
        }))
        .filter(subject => {
            if (!subject.name) return false;
            const key = subject.name.toLocaleLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
}

export function getRelationshipProfile(cardType, relationshipTarget = '') {
    const profile = RELATIONSHIP_PROFILES[cardType] || RELATIONSHIP_PROFILES.single_character;
    const target = String(relationshipTarget || '').trim();
    if (cardType !== 'multiple_characters' || !target) return profile;

    return {
        heading: '人物关系',
        summaryLabel: '关系对象与模式：',
        question: `你的用户人设将如何与「${target}」建立关系？`,
        options: {
            complement: {
                label: '互补关系',
                description: `让你的人设与「${target}」彼此理解、互相支撑；可以性格或能力互补，也可以价值观相近、自然合拍。其他角色作为故事背景，保留群像差异。`,
            },
            friction: {
                label: '人物张力',
                description: `让你的人设与「${target}」因立场、目标或性格差异产生张力，可从对立、竞争或误解发展出理解或合作；其他角色仍保持各自身份。`,
            },
        },
    };
}
