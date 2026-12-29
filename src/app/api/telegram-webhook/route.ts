import { NextResponse } from 'next/server';

// Установи этот секрет в настройках BotFather -> Edit Bot -> Bot API Secret Token
const BOT_API_SECRET = process.env.TELEGRAM_BOT_API_SECRET_TOKEN;
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!BOT_API_SECRET || !TELEGRAM_BOT_TOKEN) {
  throw new Error('Не настроены переменные окружения');
}

export async function POST(req: Request) {
  try {
    // Убрали проверку заголовка x-telegram-bot-api-secret-token

    const body = await req.json();

    if (!body.callback_query || !body.callback_query.data) {
      return NextResponse.json({ ok: true }); // Просто подтверждаем получение апдейса
    }

    // ... остальной код обработки кнопок остается прежним ...
    // 2. Проверка структуры тела запроса
    if (!body.callback_query || !body.callback_query.data) {
      return NextResponse.json({ ok: true }); // Просто подтверждаем получение апдейса
    }

    const callbackQuery = body.callback_query;
    const data = callbackQuery.data;
    const chatId = callbackQuery.message.chat.id;
    const messageId = callbackQuery.message.message_id;
    const token = TELEGRAM_BOT_TOKEN;

    let replyText = "";

    if (data.startsWith("accept")) {
      if (data.includes("hug")) {
        replyText = "🤗 Крепко-крепко обнимаю тебя ❤️";
      } else if (data.includes("kiss")) {
        replyText = "💋 Поцеловал тебя. Люблю 😘";
      }
    } else if (data.startsWith("decline")) {
      // Безопасная формулировка
      replyText = "😢 Эх, ну ладно... В следующий раз!";
    } else {
      return NextResponse.json({ ok: true }); // Неизвестная команда
    }

    // Обязательный ответ Телеграму (убирает крутилку)
    const answerRes = await fetch(
      `https://api.telegram.org/bot${token}/answerCallbackQuery`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callback_query_id: callbackQuery.id }),
      }
    );

    if (!answerRes.ok) {
      console.error('Failed to answer callback query:', await answerRes.text());
      // Можно продолжить выполнение, но лучше залогировать ошибку
    }

    // Отправка сообщения в чат
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: replyText,
        reply_to_message_id: messageId,
      }),
    });

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error('Webhook error:', error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}