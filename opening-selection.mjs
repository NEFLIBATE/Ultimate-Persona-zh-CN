export function getCharacterOpeningMessages(character) {
    const data = character?.data || {};
    const firstMes = String(character?.first_mes || data.first_mes || '').trim();
    const alternateGreetings = Array.isArray(character?.alternate_greetings)
        ? character.alternate_greetings
        : Array.isArray(data.alternate_greetings) ? data.alternate_greetings : [];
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
