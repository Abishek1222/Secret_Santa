import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { generateToken } from '@/lib/crypto';
import { rateLimit } from '@/lib/rateLimit';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Rate limit by IP
    const ip = request.headers.get('x-forwarded-for') ?? 'unknown';
    if (!rateLimit(`claim:${ip}`, 20, 60_000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    // Verify event exists and get members
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('id, members')
      .eq('id', id)
      .single();

    if (eventError || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Check name is in members list (case-insensitive match)
    const matchedName = event.members.find(
      (m: string) => m.toLowerCase() === name.toLowerCase()
    );

    if (!matchedName) {
      return NextResponse.json({ error: 'Name not found in this event' }, { status: 400 });
    }

    // Generate token
    const token = generateToken(32);

    // Atomic insert - will fail if already claimed (primary key constraint)
    const { error: claimError } = await supabase.from('claims').insert({
      event_id: id,
      name: matchedName,
      token,
      viewed: false,
    });

    if (claimError) {
      // Primary key violation = already claimed
      if (claimError.code === '23505') {
        return NextResponse.json(
          { error: 'Someone just picked that name! Please choose another.' },
          { status: 409 }
        );
      }
      console.error('DB error claiming name:', claimError);
      return NextResponse.json({ error: 'Failed to claim name' }, { status: 500 });
    }

    return NextResponse.json({ token }, { status: 201 });
  } catch (err) {
    console.error('Error claiming name:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
