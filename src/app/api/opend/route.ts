// app/api/opened/route.ts
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const data = await req.json();
  console.log('Mini-app opened:', data); // Сюда прилетит user info из initDataUnsafe

  return NextResponse.json({ status: 'ok' });
}