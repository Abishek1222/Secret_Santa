'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Member {
  id: number;
  name: string;
}

export default function OrganizerNewPage() {
  const router = useRouter();
  const [title, setTitle] = useState('Team Secret Santa 🎅');
  const [budget, setBudget] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [pinnedGiver, setPinnedGiver] = useState('');
  const [pinnedReceiver, setPinnedReceiver] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  let nextId = members.length + 1;

  function addName(raw: string) {
    const names = raw.split(',').map((n) => n.trim()).filter(Boolean);
    const toAdd: Member[] = [];
    const errors: string[] = [];

    for (const name of names) {
      if (name.length > 30) {
        errors.push(`"${name}" is too long (max 30 chars)`);
        continue;
      }
      const dup = members.find((m) => m.name.toLowerCase() === name.toLowerCase()) ||
        toAdd.find((m) => m.name.toLowerCase() === name.toLowerCase());
      if (dup) {
        errors.push(`"${name}" is already added`);
        continue;
      }
      toAdd.push({ id: nextId++, name });
    }

    if (toAdd.length > 0) setMembers((prev) => [...prev, ...toAdd]);
    if (errors.length > 0) setError(errors.join('; '));
    else setError('');
    setNameInput('');
  }

  function removeMember(id: number) {
    setMembers((prev) => {
      const removed = prev.find((m) => m.id === id);
      if (!removed) return prev;
      // Clear pinned pair if the removed member was involved
      if (pinnedGiver === removed.name) setPinnedGiver('');
      if (pinnedReceiver === removed.name) setPinnedReceiver('');
      return prev.filter((m) => m.id !== id);
    });
  }

  function handleNameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (nameInput.trim()) addName(nameInput);
    }
  }

  async function handleCreate() {
    setError('');

    if (!title.trim()) { setError('Event name is required'); return; }
    if (title.trim().length > 60) { setError('Event name max 60 chars'); return; }
    if (members.length < 3) { setError('Add at least 3 names'); return; }

    // Validate pinned pair
    let pair: { giver: string; receiver: string } | undefined;
    if (pinnedGiver || pinnedReceiver) {
      if (!pinnedGiver || !pinnedReceiver) {
        setError('Select both giver and receiver for the pinned pair');
        return;
      }
      if (pinnedGiver === pinnedReceiver) {
        setError('Pinned pair giver and receiver must be different people');
        return;
      }
      pair = { giver: pinnedGiver, receiver: pinnedReceiver };
    }

    setLoading(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          budget: budget.trim() || null,
          members: members.map((m) => m.name),
          pair,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to create event');
        return;
      }

      // Store organizer token
      localStorage.setItem(`ss_org_${data.id}`, data.organizerToken);

      router.push(`/organizer/${data.id}`);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const memberNames = members.map((m) => m.name);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white mb-1">Create your Secret Santa 🎅</h1>
          <p className="text-white/70 text-sm">Set up the event and invite your team</p>
        </div>

        <div className="card p-6 space-y-5">
          {/* Event Name */}
          <div>
            <label htmlFor="event-title" className="block font-semibold text-sm mb-1 text-gray-700">
              Event Name *
            </label>
            <input
              id="event-title"
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={60}
              placeholder="Team Secret Santa 🎅"
              aria-required="true"
            />
          </div>

          {/* Budget */}
          <div>
            <label htmlFor="budget" className="block font-semibold text-sm mb-1 text-gray-700">
              Budget (optional)
            </label>
            <input
              id="budget"
              type="text"
              className="input"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              maxLength={30}
              placeholder="e.g. ₹500"
            />
          </div>

          {/* Add Names */}
          <div>
            <label htmlFor="name-input" className="block font-semibold text-sm mb-1 text-gray-700">
              Team Names * <span className="font-normal text-gray-500">(min 3)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="name-input"
                type="text"
                className="input"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={handleNameKeyDown}
                placeholder="Type a name and press Enter"
                maxLength={35}
                aria-describedby="name-hint"
              />
              <button
                type="button"
                className="btn btn-secondary whitespace-nowrap"
                onClick={() => { if (nameInput.trim()) addName(nameInput); }}
              >
                Add
              </button>
            </div>
            <p id="name-hint" className="text-xs text-gray-500 mt-1">
              Press Enter or comma to add. You can paste multiple comma-separated names.
            </p>

            {/* Name chips */}
            {members.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {members.map((m) => (
                  <div key={m.id} className="chip">
                    {m.name}
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => removeMember(m.id)}
                      aria-label={`Remove ${m.name}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-500 mt-1">{members.length} name(s) added</p>
          </div>

          {/* Pinned Pair */}
          {members.length >= 3 && (
            <div>
              <label className="block font-semibold text-sm mb-1 text-gray-700">
                Pin ONE pair <span className="font-normal text-gray-500">(optional)</span>
              </label>
              <p className="text-xs text-gray-500 mb-2">
                Guarantee that one specific person gifts another.
              </p>
              <div className="flex gap-2 items-center flex-wrap">
                <select
                  className="input flex-1 min-w-[120px]"
                  value={pinnedGiver}
                  onChange={(e) => setPinnedGiver(e.target.value)}
                  aria-label="Pinned pair giver"
                >
                  <option value="">Giver…</option>
                  {memberNames.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <span className="text-gray-600 font-bold">→ gifts →</span>
                <select
                  className="input flex-1 min-w-[120px]"
                  value={pinnedReceiver}
                  onChange={(e) => setPinnedReceiver(e.target.value)}
                  aria-label="Pinned pair receiver"
                >
                  <option value="">Receiver…</option>
                  {memberNames
                    .filter((n) => n !== pinnedGiver)
                    .map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                </select>
                {(pinnedGiver || pinnedReceiver) && (
                  <button
                    type="button"
                    className="btn btn-ghost text-sm px-3 py-2"
                    onClick={() => { setPinnedGiver(''); setPinnedReceiver(''); }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm" role="alert">
              ⚠️ {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="button"
            className="btn btn-primary w-full text-lg"
            onClick={handleCreate}
            disabled={loading || members.length < 3}
            aria-busy={loading}
          >
            {loading ? 'Creating…' : 'Create & get WhatsApp link 🔗'}
          </button>
        </div>
      </div>
    </div>
  );
}
