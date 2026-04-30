const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
const { generateOutfitImage } = require('./generator');
const { getGoogleImageUrl } = require('./searcher');
require('dotenv').config();

const app = express();
const port = 3000;

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });

const userStates = new Map();

function getStyleKeyboard() {
    return {
        reply_markup: {
            inline_keyboard: [
                [{ text: "👕 Кэжуал", callback_data: "style_casual" }, { text: "👔 Элегантный", callback_data: "style_elegant" }],
                [{ text: "🏃 Спортивный", callback_data: "style_sporty" }, { text: "💼 Деловой", callback_data: "style_business" }],
                [{ text: "🌿 Бохо", callback_data: "style_bohemian" }]
            ]
        }
    };
}

function getGenderKeyboard() {
    return {
        reply_markup: {
            inline_keyboard: [
                [{ text: "👨 Мужской", callback_data: "gender_male" }, { text: "👩 Женский", callback_data: "gender_female" }],
                [{ text: "🧑 Унисекс", callback_data: "gender_unisex" }]
            ]
        }
    };
}

bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    userStates.delete(chatId);
    bot.sendMessage(chatId,
        "👗 *AI Стилист — генерация + поиск реальных образов*\n\n" +
        "Отправь мне фото любой одежды. Затем **напиши текстом**, что это за вещь (цвет и тип).\n" +
        "Например: *'черные брюки'*, *'розовая рубашка'*, *'белая футболка'*.\n\n" +
        "👇 Пришли фото"
    , { parse_mode: "Markdown" });
});

bot.on("photo", async (msg) => {
    const chatId = msg.chat.id;
    userStates.delete(chatId);
    const waitMsg = await bot.sendMessage(chatId, "📸 Фото получено. Теперь **напиши текстом**, что это за вещь (цвет и тип).\nНапример: красное платье, синие джинсы.");

    userStates.set(chatId, { photoMsgId: waitMsg.message_id });
});

bot.on("message", async (msg) => {
    const chatId = msg.chat.id;
    if (!msg.text || msg.photo) return;

    const userData = userStates.get(chatId);
    if (!userData || !userData.photoMsgId) return;

    const itemDescription = msg.text.trim().toLowerCase();
    if (!itemDescription.match(/[а-яё]+\s+[а-яё]+/)) {
        return bot.sendMessage(chatId, "❌ Пожалуйста, напиши в формате: цвет + тип (например, 'черные брюки').");
    }

    userData.itemDescription = itemDescription;
    userStates.set(chatId, userData);

    await bot.deleteMessage(chatId, userData.photoMsgId).catch(()=>{});
    await bot.sendMessage(chatId, `✅ *${itemDescription}*\n\nВыбери стиль:`, {
        parse_mode: "Markdown",
        ...getStyleKeyboard()
    });
});

bot.on('callback_query', async (callbackQuery) => {
    const chatId = callbackQuery.message.chat.id;
    const messageId = callbackQuery.message.message_id;
    const data = callbackQuery.data;
    let userData = userStates.get(chatId);
    if (!userData || !userData.itemDescription) {
        await bot.answerCallbackQuery(callbackQuery.id);
        await bot.sendMessage(chatId, "⏳ Начни сначала: /start и отправь фото.");
        return;
    }

    if (data.startsWith("style_")) {
        const styleMap = { style_casual: "casual", style_elegant: "elegant", style_sporty: "sporty", style_business: "business", style_bohemian: "bohemian" };
        userData.style = styleMap[data];
        userStates.set(chatId, userData);
        await bot.editMessageText(`Стиль: *${userData.style}*\n\nВыбери пол:`, {
            chat_id: chatId, message_id: messageId, parse_mode: "Markdown", ...getGenderKeyboard()
        });
        await bot.answerCallbackQuery(callbackQuery.id);
    }
    else if (data.startsWith("gender_")) {
        const genderMap = { gender_male: "male", gender_female: "female", gender_unisex: "unisex" };
        userData.gender = genderMap[data];
        const finalItem = userData.itemDescription;
        const finalStyle = userData.style;
        const finalGender = userData.gender;
        userStates.delete(chatId);
        
        await bot.editMessageText(`🎨 Генерирую AI-образ... (20–40 сек)\nЗатем пришлю ссылку на реальные фото.`, {
            chat_id: chatId, message_id: messageId
        });
        await bot.answerCallbackQuery(callbackQuery.id);

        // Генерация картинки
        try {
            const imageBuffer = await generateOutfitImage(finalItem, finalStyle, finalGender);
            await bot.sendPhoto(chatId, imageBuffer, { caption: "✨ Сгенерированный AI образ (может быть неточным)." });
        } catch (genErr) {
            console.error(genErr);
            await bot.sendMessage(chatId, `😥 Ошибка генерации: ${genErr.message}`);
        }

        // Поиск реальных фото
        try {
            const url = getGoogleImageUrl(finalItem, finalStyle, finalGender);
            const genderWord = finalGender === 'male' ? 'мужчина' : finalGender === 'female' ? 'женщина' : 'человек';
            await bot.sendMessage(chatId,
                `🔎 *Реальные образы:*\n"${finalItem}" + ${finalStyle} + ${genderWord}\n\n[🔍 Смотреть в Google](${url})`,
                { parse_mode: "Markdown", disable_web_page_preview: true }
            );
        } catch (searchErr) {
            console.error(searchErr);
        }
        await bot.deleteMessage(chatId, messageId).catch(()=>{});
    }
});

app.listen(port, () => console.log(`Сервер на порту ${port}`));
console.log("✅ Бот запущен: ручной ввод описания");