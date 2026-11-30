import { NextResponse } from 'next/server';

// YOMI: rejected upstream device-link / QR sign-in (Biblophile auth is used).
export async function POST(_request: Request) {
  return NextResponse.json({ error: 'Device sign-in is disabled in Yomi' }, { status: 404 });
}
