// generator.js
async function generateOutfitImage(itemDescription, style, gender) {
    const styleMap = {
        casual: 'повседневный кэжуал, свободный крой',
        elegant: 'элегантный, строгие линии',
        sporty: 'спортивный, динамичный',
        business: 'деловой, классический',
        bohemian: 'бохо, свободные формы'
    };
    const styleDesc = styleMap[style] || styleMap.casual;
    const genderDesc = gender === 'male' ? 'мужчина' : gender === 'female' ? 'женщина' : 'человек (унисекс)';

    // Жёсткий промпт: сохранить исходную вещь (цвет и тип)
    const prompt = `Реалистичное фото в полный рост ${genderDesc}, одетого в **${itemDescription}**. Эта вещь должна быть точно такой же, как на исходном фото: тот же цвет, тот же фасон. НЕ ЗАМЕНЯТЬ. Дополнительная одежда подобрана в стиле ${styleDesc}. Нейтральный светло-серый фон, естественное освещение, высокое качество. Избегай: текста, водяных знаков, манекенов, отсутствия исходной вещи.`;
    
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&model=flux&nologo=true&seed=${Date.now()}`;
    
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Pollinations error: ${response.status}`);
    const buffer = await response.arrayBuffer();
    return Buffer.from(buffer);
}

module.exports = { generateOutfitImage };