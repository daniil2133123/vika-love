import { NextResponse } from 'next/server';

// Секрет для проверки подписи вебхука (настрой в BotFather -> /mybots -> твой бот -> Bot API Secret Token)
const BOT_API_SECRET = process.env.TELEGRAM_BOT_API_SECRET_TOKEN;
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

export async function POST(req: Request) {
  try {
    // Проверка секрета безопасности (защита от спама)
    const signature = req.headers.get('x-telegram-bot-api-secret-token');
    if (BOT_API_SECRET && (!signature || signature !== BOT_API_SECRET)) {
      return NextResponse.json({ error: 'Invalid secret' }, { status: 403 });
    }

    if (!TELEGRAM_BOT_TOKEN) {
      console.error('Не задан TELEGRAM_BOT_TOKEN');
      return NextResponse.json({ error: 'Server config error' }, { status: 500 });
    }

    const body = await req.json();

    // Если пришел не callback_query, просто подтверждаем получение
    if (!body.callback_query || !body.callback_query.data) {
      return NextResponse.json({ ok: true });
    }

    const callbackQuery = body.callback_query;
    const data = callbackQuery.data;
    const chatId = callbackQuery.message.chat.id;
    const messageId = callbackQuery.message.message_id;
    const token = TELEGRAM_BOT_TOKEN; // <-- Теперь переменная объявлена один раз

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

    // Обязательный ответ Телеграму (убирает крутилку на кнопке)
    await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: callbackQuery.id }),
    });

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