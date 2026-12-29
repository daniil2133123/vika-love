import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const { action, target } = data;

    // 1. Валидация входных данных
    if (!action || !target) {
      return NextResponse.json({ error: 'Отсутствуют обязательные поля: action или target' }, { status: 400 });
    }

    if (action !== 'hug' && action !== 'kiss') {
      return NextResponse.json({ error: 'Недопустимое действие' }, { status: 400 });
    }

    if (target !== 'vika' && target !== 'danya') {
      return NextResponse.json({ error: 'Неверный получатель' }, { status: 400 });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const vikaId = process.env.VIKA_CHAT_ID;
    const danyaId = process.env.DANYA_CHAT_ID;

    // 2. Проверка конфигурации сервера
    if (!token || !vikaId || !danyaId) {
      console.error('Не настроены переменные окружения TELEGRAM_BOT_TOKEN, VIKA_CHAT_ID или DANYA_CHAT_ID');
      return NextResponse.json({ error: 'Ошибка конфигурации сервера' }, { status: 500 });
    }

    const chatId = target === 'vika' ? vikaId : danyaId;
    const senderName = target === 'vika' ? "Вика" : "Даня";

    const text = action === "hug"
      ? `❤️ ${senderName} хочет тебя крепко обнять! Тыкай на кнопку ниже, чтобы принять.`
      : `😘 ${senderName} хочет тебя поцеловать! Тыкай на кнопку ниже.`;

    const replyMarkup = {
      inline_keyboard: [
        [
          { text: action === "hug" ? "🤗 Принять обнимашки" : "💋 Принять поцелуй", callback_data: `accept_${action}` },
          { text: "❌ Отклонить", callback_data: `decline_${action}` }
        ]
      ]
    };

    // 3. Отправка с таймаутом и проверкой ответа API
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, reply_markup: replyMarkup }),
      signal: controller.signal
    });

    clearTimeout(timeoutId); // Таймер нужно очищать всегда

    if (!res.ok) {
      // Логируем реальную ошибку от Telegram для отладки
      const errorData = await res.text();
      console.error(`Telegram API Error: ${res.status} - ${errorData}`);
      return NextResponse.json({ error: 'Не удалось отправить сообщение в Telegram' }, { status: 502 });
    }

    return NextResponse.json({ success: true });

  } catch (error: any) {
    // Если ошибка вызвана abort() — это таймаут
    if (error.name === 'AbortError') {
      return NextResponse.json({ error: 'Запрос к Telegram превысил время ожидания' }, { status: 504 });
    }
    
    console.error('Ошибка в обработчике:', error);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}