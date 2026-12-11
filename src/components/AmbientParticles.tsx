import { useEffect, useRef } from 'react';

export function AmbientParticles({ disabled = false }: { disabled?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const embers = Array.from({ length: 75 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.08 - Math.random() * 0.18,
      alpha: 0.12 + Math.random() * 0.32,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (const e of embers) {
        e.x += e.vx;
        e.y += e.vy;
        if (e.y < -10) e.y = height + 10;
        if (e.x < -10) e.x = width + 10;
        if (e.x > width + 10) e.x = -10;

        const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 3);
        grad.addColorStop(0, `rgba(235, 208, 155, ${e.alpha})`);
        grad.addColorStop(1, 'rgba(214, 174, 104, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 h-full w-full pointer-events-none opacity-65"
    />
  );
}
