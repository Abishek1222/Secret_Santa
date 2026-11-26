import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const { data: event, error } = await supabase
      .from('events')
      .select('id, title, budget, members, drawn, locked, created_at')
      .eq('id', id)
      .single();

    if (error || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Get claimed names (not tokens, not assignments)
    const { data: claims } = await supabase
      .from('claims')
      .select('name, viewed')
      .eq('event_id', id);

    const claimedNames = (claims || []).map((c) => c.name);
    const revealedNames = (claims || []).filter((c) => c.viewed).map((c) => c.name);

    return NextResponse.json({
      id: event.id,
      title: event.title,
      budget: event.budget,
      members: event.members,
      drawn: event.drawn,
      locked: event.locked,
      claimedNames,
      revealedNames,
    });
  } catch (err) {
    console.error('Error fetching event:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
