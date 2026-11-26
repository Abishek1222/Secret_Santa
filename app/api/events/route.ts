import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { generateId, generateToken } from '@/lib/crypto';
import { canDraw } from '@/lib/draw';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, budget, members, pair } = body;

    // Validate title
    if (!title || typeof title !== 'string') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }
    const trimmedTitle = title.trim();
    if (trimmedTitle.length === 0 || trimmedTitle.length > 60) {
      return NextResponse.json({ error: 'Title must be 1-60 characters' }, { status: 400 });
    }

    // Validate budget
    if (budget !== undefined && budget !== null && budget !== '') {
      if (typeof budget !== 'string' || budget.length > 30) {
        return NextResponse.json({ error: 'Budget must be max 30 characters' }, { status: 400 });
      }
    }

    // Validate members
    if (!Array.isArray(members) || members.length < 3 || members.length > 100) {
      return NextResponse.json(
        { error: 'Need between 3 and 100 members' },
        { status: 400 }
      );
    }

    // Normalize and deduplicate names
    const normalizedMembers = members.map((m: unknown) => {
      if (typeof m !== 'string') throw new Error('Invalid member name');
      return m.trim();
    });

    for (const m of normalizedMembers) {
      if (m.length === 0 || m.length > 30) {
        return NextResponse.json(
          { error: `Name "${m}" must be 1-30 characters` },
          { status: 400 }
        );
      }
    }

    // Check uniqueness (case-insensitive)
    const lowerMembers = normalizedMembers.map((m) => m.toLowerCase());
    const uniqueCheck = new Set(lowerMembers);
    if (uniqueCheck.size !== normalizedMembers.length) {
      return NextResponse.json({ error: 'Duplicate names are not allowed' }, { status: 400 });
    }

    // Validate pinned pair
    let validatedPair: { giver: string; receiver: string } | null = null;
    if (pair && pair.giver && pair.receiver) {
      const giver = normalizedMembers.find(
        (m) => m.toLowerCase() === pair.giver.toLowerCase()
      );
      const receiver = normalizedMembers.find(
        (m) => m.toLowerCase() === pair.receiver.toLowerCase()
      );

      if (!giver || !receiver) {
        return NextResponse.json(
          { error: 'Pinned pair members must be in the members list' },
          { status: 400 }
        );
      }
      if (giver.toLowerCase() === receiver.toLowerCase()) {
        return NextResponse.json(
          { error: 'Pinned pair giver and receiver must be different' },
          { status: 400 }
        );
      }
      validatedPair = { giver, receiver };
    }

    // Verify a valid draw is possible
    if (!canDraw(normalizedMembers, validatedPair ?? undefined)) {
      return NextResponse.json(
        { error: 'Cannot create a valid draw with these members/pair' },
        { status: 400 }
      );
    }

    // Generate IDs
    const id = generateId(10);
    const organizerToken = generateToken(32);

    // Insert into database
    const { error } = await supabase.from('events').insert({
      id,
      title: trimmedTitle,
      budget: budget?.trim() || null,
      members: normalizedMembers,
      pair: validatedPair,
      organizer_token: organizerToken,
      drawn: false,
      locked: false,
    });

    if (error) {
      console.error('DB error creating event:', error);
      return NextResponse.json(
        { error: `Failed to create event: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ id, organizerToken }, { status: 201 });
  } catch (err) {
    console.error('Error creating event:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
