import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { rateLimit } from '@/lib/rateLimit';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Rate limit by IP
    const ip = request.headers.get('x-forwarded-for') ?? 'unknown';
    if (!rateLimit(`reveal:${ip}`, 30, 60_000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const memberToken = request.headers.get('x-member-token');
    if (!memberToken) {
      return NextResponse.json({ error: 'Member token required' }, { status: 401 });
    }

    // Look up claim by token
    const { data: claim, error: claimError } = await supabase
      .from('claims')
      .select('event_id, name, viewed')
      .eq('token', memberToken)
      .eq('event_id', id)
      .single();

    if (claimError || !claim) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get event to check if draw has run
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('drawn')
      .eq('id', id)
      .single();

    if (eventError || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    if (!event.drawn) {
      return NextResponse.json({
        name: claim.name,
        drawn: false,
        receiver: null,
      });
    }

    // Get assignment for this person
    const { data: assignment, error: assignError } = await supabase
      .from('assignments')
      .select('receiver')
      .eq('event_id', id)
      .eq('giver', claim.name)
      .single();

    if (assignError || !assignment) {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }

    // Mark as viewed (lock the draw after first reveal)
    if (!claim.viewed) {
      await supabase
        .from('claims')
        .update({ viewed: true })
        .eq('token', memberToken);

      // Lock the event so draw can't be re-run
      await supabase
        .from('events')
        .update({ locked: true })
        .eq('id', id);
    }

    return NextResponse.json({
      name: claim.name,
      drawn: true,
      receiver: assignment.receiver,
    });
  } catch (err) {
    console.error('Error fetching member info:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
