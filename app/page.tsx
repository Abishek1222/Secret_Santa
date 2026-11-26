'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const [tab, setTab] = useState<'organizer' | 'teammate'>('organizer');
  const [joinLink, setJoinLink] = useState('');
  const [lastEventId, setLastEventId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Check for last event ID in localStorage
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('ss_org_'));
    if (keys.length > 0) {
      const id = keys[keys.length - 1].replace('ss_org_', '');
      setLastEventId(id);
    }
  }, []);

  function handleJoin() {
    const trimmed = joinLink.trim();
    if (!trimmed) return;

    // Extract event ID from link
    // Supports: /join/abc123 or just abc123
    const match = trimmed.match(/\/join\/([a-z0-9_-]+)/i) || trimmed.match(/^([a-z0-9_-]{4,20})$/i);
    if (match) {
      router.push(`/join/${match[1]}`);
    } else {
      alert('Could not find an event ID in that link. Please paste the full link.');
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-3 leading-tight">
            Are you ready to find your<br />Secret Santa? 🎅
          </h1>
          <p className="text-white/80 text-lg">
            🎄 🎁 ❄️ Pick your role to begin 🎁 🎄
          </p>
        </div>

        {/* Card */}
        <div className="card p-6">
          {/* Tabs */}
          <div className="flex gap-2 mb-6 p-1 bg-gray-100 rounded-xl">
            <button
              className={`tab-btn ${tab === 'organizer' ? 'tab-active' : 'tab-inactive'}`}
              onClick={() => setTab('organizer')}
              aria-selected={tab === 'organizer'}
            >
              🧑‍🎄 I&apos;m the Organizer
            </button>
            <button
              className={`tab-btn ${tab === 'teammate' ? 'tab-active' : 'tab-inactive'}`}
              onClick={() => setTab('teammate')}
              aria-selected={tab === 'teammate'}
            >
              🎄 I&apos;m a Team mate
            </button>
          </div>

          {/* Organizer Tab */}
          {tab === 'organizer' && (
            <div className="space-y-4">
              <p className="text-gray-600 text-sm">
                Set up a Secret Santa event for your team and share the link!
              </p>
              <a href="/organizer/new" className="btn btn-primary w-full">
                Create my Secret Santa 🎁
              </a>
              {lastEventId && (
                <a
                  href={`/organizer/${lastEventId}`}
                  className="btn btn-secondary w-full"
                >
                  Open my last event 📋
                </a>
              )}
            </div>
          )}

          {/* Teammate Tab */}
          {tab === 'teammate' && (
            <div className="space-y-4">
              <p className="text-gray-600 text-sm">
                Paste the link your organizer shared to find your Secret Santa match!
              </p>
              <div>
                <label htmlFor="join-link" className="block text-sm font-semibold text-gray-700 mb-2">
                  Event Link
                </label>
                <input
                  id="join-link"
                  type="url"
                  className="input"
                  placeholder="https://your-app.vercel.app/join/abc123"
                  value={joinLink}
                  onChange={(e) => setJoinLink(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                  aria-label="Paste the event link here"
                />
              </div>
              <button className="btn btn-primary w-full" onClick={handleJoin}>
                Find my Secret Santa 🔍
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-white/50 text-xs mt-6">
          🔒 Assignments are always private — not even the organizer can see them
        </p>
      </div>
    </div>
  );
}
