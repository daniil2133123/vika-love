import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = body.chat_id || process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      return NextResponse.json(
        { error: "Нет TELEGRAM_BOT_TOKEN или chat_id" },
        { status: 500 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;

    const heartUrl = body.url || `${origin.replace(/\/$/, "")}/heart`;

    const apiBase =
      process.env.TELEGRAM_PROXY_URL?.replace(/\/$/, "") ||
      "https://api.telegram.org";

    const res = await fetch(`${apiBase}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: body.text || "кое-что важное для тебя ❤️",
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "ОТКРЫТЬ ❤️",
                web_app: { url: heartUrl },
              },
            ],
          ],
        },
      }),
    });

    const data = (await res.json()) as any;

    if (!res.ok || !data.ok) {
      console.error("TG error:", data);
      return NextResponse.json(
        { error: data.description || "Ошибка Telegram" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, heartUrl });
  } catch (err: any) {
    console.error("send-heart error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}