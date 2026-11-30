import { NextResponse } from 'next/server';

// YOMI: rejected upstream device management & 035_user_sessions migration.
export async function GET(_request: Request) {
  return NextResponse.json({ error: 'Device management is disabled in Yomi' }, { status: 404 });
}

export async function DELETE(_request: Request) {
  return NextResponse.json({ error: 'Device management is disabled in Yomi' }, { status: 404 });
}
