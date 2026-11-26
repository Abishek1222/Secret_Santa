'use client';

import { useRef, useState } from 'react';

interface GiftCardProps {
  eventTitle: string;
  giver: string;
  receiver: string;
}

export default function GiftCard({ eventTitle, giver, receiver }: GiftCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [generating, setGenerating] = useState(false);

  function drawCanvas(): Promise<Blob | null> {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) { resolve(null); return; }

      const W = 1080;
      const H = 1350;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0a3d1f');
      grad.addColorStop(0.4, '#1a5c2e');
      grad.addColorStop(0.7, '#2d1a1a');
      grad.addColorStop(1, '#6b1a20');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Decorative circles (bokeh)
      const circles = [
        { x: 100, y: 150, r: 120, opacity: 0.08 },
        { x: 950, y: 300, r: 180, opacity: 0.06 },
        { x: 200, y: 1100, r: 200, opacity: 0.07 },
        { x: 900, y: 1200, r: 160, opacity: 0.05 },
        { x: 540, y: 200, r: 100, opacity: 0.06 },
      ];
      circles.forEach((c) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${c.opacity})`;
        ctx.fill();
      });

      // Top emojis
      ctx.font = '80px serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎅🎄🎁', W / 2, 160);

      // Event title
      ctx.font = 'bold 48px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText(eventTitle, W / 2, 260);

      // Divider line
      ctx.beginPath();
      ctx.moveTo(W * 0.15, 310);
      ctx.lineTo(W * 0.85, 310);
      ctx.strokeStyle = 'rgba(245,197,66,0.5)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // "Secret Santa" badge
      const badgeY = 420;
      ctx.fillStyle = 'rgba(245,197,66,0.15)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 200, badgeY - 50, 400, 70, 35);
      ctx.fill();
      ctx.font = 'bold 36px -apple-system, sans-serif';
      ctx.fillStyle = '#f5c542';
      ctx.fillText('🎁 Secret Santa Match 🎁', W / 2, badgeY);

      // Giver label
      ctx.font = '44px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(`🎁 ${giver} is gifting 🎁`, W / 2, 580);

      // Receiver name (big)
      ctx.font = 'bold 110px -apple-system, sans-serif';
      ctx.fillStyle = '#f5c542';

      // Handle long names by wrapping
      const maxWidth = W * 0.85;
      let fontSize = 110;
      ctx.font = `bold ${fontSize}px -apple-system, sans-serif`;
      while (ctx.measureText(receiver).width > maxWidth && fontSize > 50) {
        fontSize -= 8;
        ctx.font = `bold ${fontSize}px -apple-system, sans-serif`;
      }
      ctx.fillText(receiver, W / 2, 760);

      // Shadow/glow on receiver name
      ctx.shadowColor = 'rgba(245,197,66,0.4)';
      ctx.shadowBlur = 40;
      ctx.fillText(receiver, W / 2, 760);
      ctx.shadowBlur = 0;

      // Divider
      ctx.beginPath();
      ctx.moveTo(W * 0.25, 820);
      ctx.lineTo(W * 0.75, 820);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Secret note
      ctx.font = 'bold 52px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText('🤫 Shh… keep it secret!', W / 2, 940);

      // Bottom decorations
      ctx.font = '60px serif';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillText('❄️ ⭐ 🔔 ❄️ ⭐ 🔔 ❄️', W / 2, 1100);

      // Watermark
      ctx.font = '32px -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillText('Secret Santa App', W / 2, 1280);

      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  }

  async function handleDownload() {
    setGenerating(true);
    try {
      const blob = await drawCanvas();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `secret-santa-${giver.toLowerCase().replace(/\s+/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setGenerating(false);
    }
  }

  async function handleShare() {
    setGenerating(true);
    try {
      const blob = await drawCanvas();
      if (!blob) return;

      const file = new File([blob], 'secret-santa.png', { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'My Secret Santa Match!',
          text: `🎅 I know my Secret Santa match! 🤫`,
          files: [file],
        });
      } else {
        // Fallback: download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `secret-santa-${giver.toLowerCase().replace(/\s+/g, '-')}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error('Share failed:', err);
      }
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="card p-5">
      <h3 className="font-bold text-gray-700 mb-3 text-center">📸 Save your gift card</h3>
      <p className="text-gray-500 text-xs text-center mb-4">
        Download a beautiful gift card to remember (and keep secret) your match!
      </p>

      {/* Hidden canvas for rendering */}
      <canvas ref={canvasRef} style={{ display: 'none' }} aria-hidden="true" />

      <div className="flex gap-3">
        <button
          className="btn btn-secondary flex-1"
          onClick={handleDownload}
          disabled={generating}
          aria-label="Save gift card as PNG image"
        >
          {generating ? '⏳ Generating…' : '📸 Save as picture'}
        </button>
        <button
          className="btn btn-primary flex-1"
          onClick={handleShare}
          disabled={generating}
          aria-label="Share gift card"
        >
          {generating ? '⏳ Generating…' : '📤 Share'}
        </button>
      </div>
    </div>
  );
}
