// searcher.js
function getGoogleImageUrl(itemDescription, style, gender) {
    const genderRu = {
        male: 'мужчина',
        female: 'женщина',
        unisex: 'человек'
    }[gender] || 'человек';
    
    const styleRu = {
        casual: 'повседневный',
        elegant: 'элегантный',
        sporty: 'спортивный',
        business: 'деловой',
        bohemian: 'бохо'
    }[style] || style;

    // Точное совпадение предмета в кавычках + стиль + пол
    const query = `"${itemDescription}" ${styleRu} ${genderRu}`;
    return `https://www.google.com/search?q=${encodeURIComponent(query)}&tbm=isch`;
}

module.exports = { getGoogleImageUrl };