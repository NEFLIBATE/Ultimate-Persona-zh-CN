function nonEmptyText(value) {
    const text = String(value ?? '').trim();
    return text || null;
}

export function getCharacterGreetingFields(character) {
    const data = character?.data && typeof character.data === 'object' ? character.data : {};
    const greetingLists = [character?.alternate_greetings, data.alternate_greetings]
        .filter(Array.isArray);
    const alternateGreetings = greetingLists.find(greetings => greetings.some(nonEmptyText))
        ?? greetingLists[0]
        ?? [];

    return {
        first_mes: nonEmptyText(character?.first_mes) ?? nonEmptyText(data.first_mes) ?? '',
        alternate_greetings: alternateGreetings,
    };
}

export function getCharacterOpeningMessages(character) {
    const { first_mes: firstMes, alternate_greetings: alternateGreetings } = getCharacterGreetingFields(character);
    const openings = [];

    if (firstMes) openings.push({ id: 'first_mes', label: '主开场白', text: firstMes });
    alternateGreetings.forEach((greeting, index) => {
        const text = String(greeting ?? '').trim();
        if (text) openings.push({ id: `alternate-${index}`, label: `备用开场白 ${index + 1}`, text });
    });

    return openings;
}

export function formatSelectedOpeningMessages(openings, selectedIds = []) {
    const selected = selectedIds instanceof Set ? selectedIds : new Set(selectedIds || []);
    const chosen = (openings || []).filter(opening => selected.has(opening.id));
    if (!chosen.length) return '(No opening messages were selected.)';

    return chosen.map(opening => `${opening.label}:\n${opening.text}`).join('\n\n');
}
