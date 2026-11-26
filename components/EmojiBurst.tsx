'use client';

const BURST_EMOJIS = ['🎅', '🎄', '🎁', '❄️', '⭐', '🔔', '🎊', '✨'];

export default function EmojiBurst() {
  const count = 12;
  const items = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 360;
    const dist = 80 + Math.random() * 120;
    const tx = Math.cos((angle * Math.PI) / 180) * dist;
    const ty = Math.sin((angle * Math.PI) / 180) * dist;
    const emoji = BURST_EMOJIS[i % BURST_EMOJIS.length];
    return { tx, ty, emoji, delay: i * 0.05 };
  });

  return (
    <div className="emoji-burst" aria-hidden="true">
      {items.map((item, i) => (
        <span
          key={i}
          className="burst-emoji"
          style={{
            left: '50%',
            top: '40%',
            // @ts-expect-error CSS custom properties
            '--tx': `${item.tx}px`,
            '--ty': `${item.ty}px`,
            animationDelay: `${item.delay}s`,
          }}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}
