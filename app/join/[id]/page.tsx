'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import GiftCard from '@/components/GiftCard';
import EmojiB from '@/components/EmojiBurst';

interface EventPublic {
  id: string;
  title: string;
  budget: string | null;
  members: string[];
  drawn: boolean;
  claimedNames: string[];
}

type Step = 'welcome' | 'picker' | 'claimed' | 'reveal';

interface BubblePos {
  x: number;
  y: number;
  animDuration: number;
  animDelay: number;
}

export default function JoinPage() {
  const params = useParams();
  const id = params.id as string;

  const [event, setEvent] = useState<EventPublic | null>(null);
  const [notFoundError, setNotFoundError] = useState(false);
  const [step, setStep] = useState<Step>('welcome');
  const [claimedNames, setClaimedNames] = useState<string[]>([]);
  const [myName, setMyName] = useState('');
  const [myToken, setMyToken] = useState('');
  const [receiver, setReceiver] = useState('');
  const [drawReady, setDrawReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmingName, setConfirmingName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBurst, setShowBurst] = useState(false);
  const [bubblePositions, setBubblePositions] = useState<BubblePos[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchEvent = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${id}`);
      if (!res.ok) {
        if (res.status === 404) setNotFoundError(true);
        return;
      }
      const data: EventPublic = await res.json();
      setEvent(data);
      setClaimedNames(data.claimedNames);
    } catch {
      // silent
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  // Restore session from localStorage
  useEffect(() => {
    const token = localStorage.getItem(`ss_member_${id}`);
    if (token) {
      setMyToken(token);
      // Try to fetch my info
      fetch(`/api/events/${id}/me`, {
        headers: { 'x-member-token': token },
      }).then((res) => res.json()).then((data) => {
        if (data.name) {
          setMyName(data.name);
          if (data.receiver) {
            setReceiver(data.receiver);
            setDrawReady(true);
            setStep('reveal');
          } else if (data.drawn === false) {
            setStep('claimed');
          } else {
            setStep('claimed');
          }
        }
      }).catch(() => {});
    }
  }, [id]);

  // Generate bubble positions after event loads
  useEffect(() => {
    if (!event) return;
    const positions: BubblePos[] = event.members.map((_, i) => ({
      x: 5 + ((i * 23 + 7) % 85),
      y: 5 + ((i * 17 + 11) % 70),
      animDuration: 3 + (i % 3) * 1.5,
      animDelay: (i * 0.7) % 3,
    }));
    setBubblePositions(positions);
  }, [event]);

  // Poll claimed names when in picker step
  useEffect(() => {
    if (step !== 'picker') return;
    const interval = setInterval(fetchEvent, 5000);
    return () => clearInterval(interval);
  }, [step, fetchEvent]);

  async function handleClaim(name: string) {
    setLoading(true);
    setError('');
    setConfirmingName('');

    try {
      const res = await fetch(`/api/events/${id}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setError(data.error || 'Someone just picked that name!');
          fetchEvent();
        } else {
          setError(data.error || 'Failed to claim name');
        }
        return;
      }

      const token = data.token;
      localStorage.setItem(`ss_member_${id}`, token);
      setMyToken(token);
      setMyName(name);

      // Fire emoji burst
      setShowBurst(true);
      setTimeout(() => setShowBurst(false), 1500);

      setStep('claimed');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReveal() {
    if (!myToken) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/events/${id}/me`, {
        headers: { 'x-member-token': myToken },
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to reveal');
        return;
      }

      if (!data.drawn) {
        setDrawReady(false);
        setError('');
        // Show "hold tight" message
        setStep('claimed');
        return;
      }

      setReceiver(data.receiver);
      setDrawReady(true);

      // Fire emoji burst
      setShowBurst(true);
      setTimeout(() => setShowBurst(false), 2000);

      setStep('reveal');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (notFoundError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="card p-8 max-w-sm w-full text-center">
          <div className="text-5xl mb-4">❄️</div>
          <h2 className="text-xl font-bold mb-2">Event Not Found</h2>
          <p className="text-gray-600 text-sm mb-5">
            This Secret Santa link may be invalid or expired.
          </p>
          <a href="/" className="btn btn-primary w-full">
            Go Home 🏠
          </a>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">🎄 Loading…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      {showBurst && <EmojiB />}

      <div className="w-full max-w-md">

        {/* STEP: Welcome */}
        {step === 'welcome' && (
          <div className="card p-6 text-center">
            <div className="text-5xl mb-4">🎄</div>
            <h1 className="text-2xl font-bold mb-1">Welcome to</h1>
            <h2 className="text-xl font-bold text-forest-green mb-4">{event.title} 🎅</h2>
            {event.budget && (
              <p className="text-gray-600 mb-4">🎁 Budget: {event.budget}</p>
            )}
            <p className="text-gray-600 mb-5 text-sm">Here are all your team members:</p>

            <div className="flex flex-wrap gap-2 justify-center mb-6">
              {event.members.map((m) => (
                <span key={m} className="chip">{m}</span>
              ))}
            </div>

            <button
              className="btn btn-primary w-full text-lg"
              onClick={() => setStep('picker')}
            >
              Yes, I&apos;m ready! 🎅
            </button>
          </div>
        )}

        {/* STEP: Name Picker */}
        {step === 'picker' && (
          <div className="card p-6">
            <h2 className="text-xl font-bold text-center mb-1">Pick your name! 🎅</h2>
            <p className="text-gray-600 text-sm text-center mb-4">
              Tap your own name to claim it.
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm mb-4" role="alert">
                {error}
              </div>
            )}

            {/* Search bar */}
            <div className="mb-4">
              <label htmlFor="name-search" className="sr-only">
                Search your name
              </label>
              <input
                id="name-search"
                type="search"
                className="input"
                placeholder="🔍 Search your name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search your name"
              />
            </div>

            {/* Bubble container */}
            <div
              ref={containerRef}
              className="bubble-container mb-2"
            >
              {(() => {
                const q = searchQuery.trim().toLowerCase();
                const filtered = event.members
                  .map((name, i) => ({ name, originalIndex: i }))
                  .filter(({ name }) => !q || name.toLowerCase().includes(q));

                if (filtered.length === 0) {
                  return (
                    <div className="text-center text-white/85 py-6">
                      <p className="text-sm mb-3">No name matching &ldquo;{searchQuery}&rdquo; ❄️</p>
                      <button
                        type="button"
                        className="btn btn-gold text-sm px-4 py-2"
                        onClick={() => setSearchQuery('')}
                      >
                        Show all names
                      </button>
                    </div>
                  );
                }

                const colorClasses = ['bubble-free-red', 'bubble-free-gold', 'bubble-free-green'];

                return filtered.map(({ name, originalIndex }) => {
                  const isTaken = claimedNames.includes(name);
                  const pos = bubblePositions[originalIndex] || { animDuration: 3, animDelay: 0 };
                  const colorCls = colorClasses[originalIndex % colorClasses.length];

                  return (
                    <button
                      key={name}
                      className={`bubble ${isTaken ? 'bubble-taken' : `bubble-free ${colorCls}`}`}
                      style={{
                        animationDuration: `${pos.animDuration}s`,
                        animationDelay: `${pos.animDelay}s`,
                      }}
                      onClick={() => {
                        if (!isTaken && !loading) setConfirmingName(name);
                      }}
                      disabled={isTaken || loading}
                      aria-label={isTaken ? `${name} - taken` : `Pick ${name}`}
                      title={isTaken ? `🔒 ${name} (Taken)` : name}
                    >
                      {isTaken ? `🔒 ${name}` : name}
                    </button>
                  );
                });
              })()}
            </div>
          </div>
        )}

        {/* STEP: Claimed */}
        {step === 'claimed' && (
          <div className="card p-6 text-center">
            <div className="text-5xl mb-4">🎉</div>
            <h2 className="text-xl font-bold mb-2">
              {myName}, your name is locked!
            </h2>
            <p className="text-gray-600 mb-6">
              Now let&apos;s see who you&apos;re gifting!
            </p>

            {!drawReady && (
              <div className="bg-blue-50 border border-blue-200 text-blue-700 rounded-xl p-4 mb-5 text-sm">
                ⏳ Hold tight! The organizer hasn&apos;t run the draw yet.
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm mb-4" role="alert">
                {error}
              </div>
            )}

            <button
              className="btn btn-primary w-full text-lg mb-3"
              onClick={handleReveal}
              disabled={loading}
            >
              {loading ? 'Checking…' : 'Reveal my Secret Santa match 🎁'}
            </button>
            <p className="text-xs text-gray-500">Check again 🔄 if the draw hasn&apos;t happened yet</p>
          </div>
        )}

        {/* STEP: Reveal */}
        {step === 'reveal' && receiver && (
          <div className="space-y-4">
            {/* Gift card reveal */}
            <div className="gift-card">
              <div className="text-4xl mb-4">🎁</div>
              <p className="text-white/80 text-sm mb-1">Hi {myName} 👋 you are gifting</p>
              <div className="text-4xl font-bold my-4 text-gold">{receiver}</div>
              <p className="text-white/60 text-sm">🤫 Keep it secret!</p>
            </div>

            {/* Shareable Gift Card */}
            <GiftCard
              eventTitle={event.title}
              giver={myName}
              receiver={receiver}
            />
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmingName && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm name">
          <div className="card p-6 w-full max-w-sm text-center">
            <div className="text-4xl mb-3">🎅</div>
            <h3 className="text-xl font-bold mb-2">
              Is this you, {confirmingName}?
            </h3>
            <p className="text-gray-600 text-sm mb-6">
              Once you confirm, this name is locked for everyone else.
            </p>
            <div className="flex gap-3">
              <button
                className="btn btn-ghost flex-1"
                onClick={() => setConfirmingName('')}
              >
                Go back
              </button>
              <button
                className="btn btn-primary flex-1"
                onClick={() => handleClaim(confirmingName)}
                disabled={loading}
              >
                {loading ? 'Claiming…' : 'Yes, that\'s me ✅'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
