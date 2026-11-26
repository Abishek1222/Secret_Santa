'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';

interface MemberStatus {
  name: string;
  status: 'not_picked' | 'picked' | 'revealed';
}

interface EventData {
  id: string;
  title: string;
  budget: string | null;
  drawn: boolean;
  locked: boolean;
  memberStatuses: MemberStatus[];
}

function statusLabel(s: MemberStatus['status']) {
  if (s === 'not_picked') return { icon: '⏳', label: 'Not yet', cls: 'status-not-picked' };
  if (s === 'picked') return { icon: '✅', label: 'Picked name', cls: 'status-picked' };
  return { icon: '🎁', label: 'Revealed', cls: 'status-revealed' };
}

export default function OrganizerDashboard() {
  const params = useParams();
  const id = params.id as string;

  const [event, setEvent] = useState<EventData | null>(null);
  const [error, setError] = useState('');
  const [drawLoading, setDrawLoading] = useState(false);
  const [drawMessage, setDrawMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [noToken, setNoToken] = useState(false);

  const eventLink = typeof window !== 'undefined'
    ? `${window.location.origin}/join/${id}`
    : `/join/${id}`;

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem(`ss_org_${id}`);
    if (!token) {
      setNoToken(true);
      return;
    }

    try {
      const res = await fetch(`/api/events/${id}/manage`, {
        headers: { 'x-organizer-token': token },
      });
      if (!res.ok) {
        if (res.status === 401) { setNoToken(true); return; }
        return;
      }
      const data = await res.json();
      setEvent(data);
    } catch {
      // silently fail on poll
    }
  }, [id]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, [fetchData]);

  async function handleDraw() {
    setDrawLoading(true);
    setDrawMessage('');
    const token = localStorage.getItem(`ss_org_${id}`);
    if (!token) return;

    try {
      const res = await fetch(`/api/events/${id}/draw`, {
        method: 'POST',
        headers: { 'x-organizer-token': token },
      });
      const data = await res.json();
      if (!res.ok) {
        setDrawMessage(`❌ ${data.error}`);
      } else {
        setDrawMessage('🎉 Draw complete! Team members can now reveal their matches.');
        fetchData();
      }
    } catch {
      setDrawMessage('❌ Network error. Try again.');
    } finally {
      setDrawLoading(false);
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(eventLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function shareWhatsApp() {
    const msg = encodeURIComponent(
      `🎅🎄 ${event?.title ?? 'Secret Santa'} is live! Find out who you're gifting 🎁 👉 ${eventLink}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  }

  if (noToken) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="card p-8 max-w-sm w-full text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h2 className="text-xl font-bold mb-2">Device Not Recognized</h2>
          <p className="text-gray-600">This event was created on another device. Only the organizer can manage the event.</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">Loading…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="card p-8 max-w-sm w-full text-center">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  const allPicked = event.memberStatuses.every((m) => m.status !== 'not_picked');

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white mb-1">{event.title}</h1>
          {event.budget && <p className="text-white/70">🎁 Budget: {event.budget}</p>}
        </div>

        {/* Share card */}
        <div className="card p-5 mb-4">
          <h2 className="font-bold text-gray-700 mb-2">📢 Share with your team</h2>
          <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-600 break-all mb-3 font-mono">
            {eventLink}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-secondary flex-1" onClick={copyLink}>
              {copied ? '✅ Copied!' : '📋 Copy link'}
            </button>
            <button className="btn btn-primary flex-1" onClick={shareWhatsApp}>
              💬 Share on WhatsApp
            </button>
          </div>
        </div>

        {/* Draw button */}
        <div className="card p-5 mb-4">
          <h2 className="font-bold text-gray-700 mb-3">🎲 Secret Santa Draw</h2>
          {event.locked ? (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3 text-sm mb-3">
              🔒 Draw locked — someone has already revealed their match
            </div>
          ) : !allPicked && !event.drawn ? (
            <div className="bg-blue-50 border border-blue-200 text-blue-700 rounded-xl p-3 text-sm mb-3">
              💡 You can run the draw any time, even before everyone picks their name
            </div>
          ) : null}

          <button
            className="btn btn-gold w-full text-lg"
            onClick={handleDraw}
            disabled={drawLoading || event.locked}
            aria-busy={drawLoading}
          >
            {drawLoading ? '🎲 Drawing…' : event.drawn ? '🔄 Re-run draw' : 'Run the Secret Santa draw 🎲'}
          </button>

          {drawMessage && (
            <p className="mt-3 text-sm text-center text-gray-700">{drawMessage}</p>
          )}
        </div>

        {/* Team progress */}
        <div className="card p-5 mb-4">
          <h2 className="font-bold text-gray-700 mb-3">👥 Team Progress</h2>
          <div className="space-y-2">
            {event.memberStatuses.map((m) => {
              const { icon, label, cls } = statusLabel(m.status);
              return (
                <div key={m.name} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <span className="font-medium text-gray-800">{m.name}</span>
                  <span className={`status-badge ${cls}`}>
                    {icon} {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Privacy note */}
        <div className="text-center text-white/60 text-sm px-4">
          🔒 Assignments are never shown here, not even to you.
        </div>
      </div>
    </div>
  );
}
