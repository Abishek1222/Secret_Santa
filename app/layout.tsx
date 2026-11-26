import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Secret Santa 🎅',
  description: 'Find out who you\'re gifting this Secret Santa!',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="christmas-bg" aria-hidden="true">
          <div className="falling-emojis">
            {['🎄', '🎅', '🎁', '❄️', '⭐', '🦌', '🔔', '⛄', '🍪', '🧦',
              '🎄', '🎁', '❄️', '🎅', '⭐', '🔔', '🎄', '🎁', '🦌', '⛄'].map((emoji, i) => (
              <span
                key={i}
                className="falling-emoji"
                style={{
                  left: `${(i * 5.3) % 100}%`,
                  animationDelay: `${(i * 1.1) % 8}s`,
                  animationDuration: `${6 + (i % 4) * 2}s`,
                  fontSize: `${1.2 + (i % 3) * 0.4}rem`,
                }}
              >
                {emoji}
              </span>
            ))}
          </div>
        </div>
        <main className="relative z-10 min-h-screen">
          {children}
        </main>
      </body>
    </html>
  );
}
