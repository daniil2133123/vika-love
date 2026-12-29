import { NextResponse } from "next/server";

const PHRASE = "кое-что есть для тебя\n\nкое-что важное 🤍";

const SITE =
  process.env.NEXT_PUBLIC_SITE_URL || "https://vika-love-nine.vercel.app";

const HEART_URL = `${SITE.replace(/\/$/, "")}/heart`;

async function tg(token: string, method: string, payload: any) {
  const proxy =
    process.env.TELEGRAM_PROXY_URL?.replace(/\/$/, "") ||
    "https://api.telegram.org";

  const res = await fetch(`${proxy}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return res.json();
}

export async function POST(req: Request) {
  try {
    const update = await req.json();
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();

    if (!token) return NextResponse.json({ ok: false });

    // ===== 1. Инлайн-режим: @lovesvika_bot в чате =====
    if (update.inline_query) {
      const iq = update.inline_query;

      let botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim();
      if (!botUsername) {
        const me = await tg(token, "getMe", {});
        botUsername = me?.result?.username;
      }

      // Прямая ссылка на Mini App вида t.me/lovesvika_bot/heart
      const directAppUrl = botUsername
        ? `https://t.me/${botUsername}/heart`
        : HEART_URL;

      const results = [
        {
          type: "article",
          id: "heart-secret",
          title: "Секретное сообщение ❤️",
          description: "кое-что важное для тебя...",
          input_message_content: {
            message_text: PHRASE,
            disable_web_page_preview: true,
          },
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "открыть",
                  url: directAppUrl,
                },
              ],
            ],
          },
        },
      ];

      await tg(token, "answerInlineQuery", {
        inline_query_id: iq.id,
        results,
        cache_time: 0,
      });

      return NextResponse.json({ ok: true });
    }

    // ===== 2. Команды /start, /heart, /secret в личке =====
    if (update.message) {
      const msg = update.message;
      const chatId = msg.chat?.id;
      const text = (msg.text || "").toLowerCase();

      if (
        chatId &&
        (text.startsWith("/start") ||
          text.startsWith("/heart") ||
          text.startsWith("/secret"))
      ) {
        await tg(token, "sendMessage", {
          chat_id: chatId,
          text: PHRASE,
          disable_web_page_preview: true,
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "открыть",
                  url: HEART_URL,
                },
              ],
            ],
          },
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err.message },
      { status: 500 }
    );
  }
}