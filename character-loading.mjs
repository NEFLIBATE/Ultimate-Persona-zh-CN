export async function ensureFullCharacterAtIndex(characters, index, loadCharacter) {
    const characterIndex = Number(index);
    if (!Array.isArray(characters) || !Number.isInteger(characterIndex) || characterIndex < 0 || characterIndex >= characters.length) {
        return null;
    }

    let character = characters[characterIndex];
    if (!character) return null;
    if (character.shallow !== true) return character;

    if (typeof loadCharacter !== 'function') {
        throw new Error('当前 SillyTavern 无法加载完整角色卡');
    }
    if (typeof character.avatar !== 'string' || !character.avatar) {
        throw new Error('浅层角色卡缺少头像标识，无法加载完整数据');
    }

    await loadCharacter(character.avatar);
    character = characters[characterIndex];
    if (!character) throw new Error('完整角色卡加载后未找到角色');
    if (character.shallow === true) throw new Error('SillyTavern 未返回完整角色卡');

    return character;
}
