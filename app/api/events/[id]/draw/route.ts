import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { runDraw } from '@/lib/draw';

export async function POST(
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
      .select('id, members, pair, drawn, locked, organizer_token')
      .eq('id', id)
      .eq('organizer_token', organizerToken)
      .single();

    if (eventError || !event) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Refuse if anyone has viewed their match (draw is locked)
    if (event.locked) {
      return NextResponse.json(
        { error: 'Draw is locked because someone has already revealed their match' },
        { status: 409 }
      );
    }

    // Run the draw
    const pinnedPair = event.pair
      ? { giver: event.pair.giver, receiver: event.pair.receiver }
      : undefined;

    const drawResult = runDraw(event.members, pinnedPair);

    // Delete existing assignments (if re-running)
    await supabase.from('assignments').delete().eq('event_id', id);

    // Insert new assignments
    const assignments = drawResult.map((r) => ({
      event_id: id,
      giver: r.giver,
      receiver: r.receiver,
    }));

    const { error: insertError } = await supabase.from('assignments').insert(assignments);

    if (insertError) {
      console.error('DB error inserting assignments:', insertError);
      return NextResponse.json({ error: 'Failed to save draw' }, { status: 500 });
    }

    // Mark event as drawn
    const { error: updateError } = await supabase
      .from('events')
      .update({ drawn: true })
      .eq('id', id);

    if (updateError) {
      console.error('DB error updating event:', updateError);
      return NextResponse.json({ error: 'Failed to update event status' }, { status: 500 });
    }

    return NextResponse.json({ success: true, count: drawResult.length });
  } catch (err) {
    if (err instanceof Error && err.message.includes('Failed to find valid draw')) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error('Error running draw:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
