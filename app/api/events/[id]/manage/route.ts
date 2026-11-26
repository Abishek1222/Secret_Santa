import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const organizerToken = request.headers.get('x-organizer-token');
    if (!organizerToken) {
      return NextResponse.json({ error: 'Organizer token required' }, { status: 401 });
    }

    // Verify organizer token
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('id, title, budget, members, drawn, locked, organizer_token')
      .eq('id', id)
      .eq('organizer_token', organizerToken)
      .single();

    if (eventError || !event) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get claim statuses (name + viewed, NOT tokens or receivers)
    const { data: claims } = await supabase
      .from('claims')
      .select('name, viewed')
      .eq('event_id', id);

    const claimsMap = new Map((claims || []).map((c) => [c.name, c.viewed]));

    const memberStatuses = event.members.map((name: string) => {
      if (!claimsMap.has(name)) return { name, status: 'not_picked' };
      if (claimsMap.get(name)) return { name, status: 'revealed' };
      return { name, status: 'picked' };
    });

    // NEVER return assignments or who-gives-to-whom
    return NextResponse.json({
      id: event.id,
      title: event.title,
      budget: event.budget,
      drawn: event.drawn,
      locked: event.locked,
      memberStatuses,
    });
  } catch (err) {
    console.error('Error fetching manage info:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
