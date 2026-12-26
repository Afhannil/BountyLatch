"use client";

import { useEffect, useRef } from "react";

interface PlasmaOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rgb: [number, number, number];
  alpha: number;
  phase: number;
}

interface MeshNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  warm: boolean;
  phase: number;
}

interface SignalPulse {
  from: number;
  to: number;
  t: number;
  speed: number;
  warm: boolean;
}

export function ForgeBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Rich sunset coral, rose berry, royal violet, and electric mint diffused plasma clouds
    const orbs: PlasmaOrb[] = [
      { x: width * 0.14, y: height * 0.20, vx: 0.14, vy: 0.08, r: Math.max(width, height) * 0.46, rgb: [249, 115, 22], alpha: 0.24, phase: 0.3 },
      { x: width * 0.84, y: height * 0.24, vx: -0.13, vy: 0.09, r: Math.max(width, height) * 0.45, rgb: [168, 85, 247], alpha: 0.28, phase: 1.5 },
      { x: width * 0.52, y: height * 0.62, vx: 0.09, vy: -0.10, r: Math.max(width, height) * 0.48, rgb: [244, 63, 94], alpha: 0.20, phase: 2.7 },
      { x: width * 0.22, y: height * 0.82, vx: 0.12, vy: -0.08, r: Math.max(width, height) * 0.40, rgb: [45, 212, 191], alpha: 0.20, phase: 4.1 },
      { x: width * 0.82, y: height * 0.80, vx: -0.10, vy: -0.07, r: Math.max(width, height) * 0.42, rgb: [251, 146, 60], alpha: 0.22, phase: 5.3 },
    ];

    // Commit Graph Constellation Mesh (unique verification node network, zero comets)
    const nodeCount = 34;
    const nodes: MeshNode[] = Array.from({ length: nodeCount }, (_, i) => ({
      x: (((i * 193.7 + 47) % 1000) / 1000) * width,
      y: (((i * 317.3 + 83) % 1000) / 1000) * height,
      vx: Math.cos(i * 1.9) * 0.22,
      vy: Math.sin(i * 1.3) * 0.22,
      r: 2.1 + (i % 3) * 0.85,
      warm: i % 2 === 0,
      phase: i * 0.6,
    }));

    const pulses: SignalPulse[] = Array.from({ length: 10 }, (_, i) => ({
      from: i % nodeCount,
      to: (i * 5 + 3) % nodeCount,
      t: (i * 0.13) % 1,
      speed: 0.0055 + (i % 4) * 0.0014,
      warm: i % 2 === 0,
    }));

    let tick = 0;

    const renderFrame = () => {
      tick += 0.012;

      // Deep Royal Plum to Warm Velvet Indigo Base (non black, non white)
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#1A1030");
      bg.addColorStop(0.45, "#261642");
      bg.addColorStop(0.78, "#311842");
      bg.addColorStop(1, "#221238");
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Multi color warm sunset plasma glow
      ctx.globalCompositeOperation = "screen";
      for (const o of orbs) {
        if (!reduced) {
          o.x += o.vx + Math.sin(tick + o.phase) * 0.15;
          o.y += o.vy + Math.cos(tick * 0.85 + o.phase) * 0.13;
          if (o.x < -o.r * 0.25) o.vx = Math.abs(o.vx);
          if (o.x > width + o.r * 0.25) o.vx = -Math.abs(o.vx);
          if (o.y < -o.r * 0.25) o.vy = Math.abs(o.vy);
          if (o.y > height + o.r * 0.25) o.vy = -Math.abs(o.vy);
        }
        const a = o.alpha * (0.88 + 0.12 * Math.sin(tick * 1.1 + o.phase));
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, `rgba(${o.rgb[0]},${o.rgb[1]},${o.rgb[2]},${a.toFixed(3)})`);
        g.addColorStop(0.5, `rgba(${o.rgb[0]},${o.rgb[1]},${o.rgb[2]},${(a * 0.34).toFixed(3)})`);
        g.addColorStop(1, `rgba(${o.rgb[0]},${o.rgb[1]},${o.rgb[2]},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Move constellation nodes smoothly
      ctx.globalCompositeOperation = "source-over";
      for (const n of nodes) {
        if (!reduced) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 16 || n.x > width - 16) n.vx *= -1;
          if (n.y < 16 || n.y > height - 16) n.vy *= -1;
        }
      }

      // Subtle hairline graph links between nearby nodes
      const maxDist = 185;
      for (let i = 0; i < nodeCount; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodeCount; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.16;
            ctx.strokeStyle =
              (i + j) % 2 === 0
                ? `rgba(253, 186, 116, ${alpha.toFixed(3)})`
                : `rgba(94, 234, 212, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Glowing geometric node vertices (small crisp diamonds and circles)
      for (const n of nodes) {
        const glow = 0.45 + 0.35 * Math.sin(tick * 1.8 + n.phase);
        ctx.fillStyle = n.warm
          ? `rgba(253, 186, 116, ${glow.toFixed(3)})`
          : `rgba(94, 234, 212, ${glow.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle verification signal pulses gliding along connected graph edges
      for (const p of pulses) {
        const src = nodes[p.from];
        const dst = nodes[p.to];
        const dist = Math.hypot(dst.x - src.x, dst.y - src.y);
        if (!reduced) {
          p.t += p.speed;
          if (p.t >= 1 || dist > 380) {
            p.from = p.to;
            // Pick closest neighbor
            let best = (p.from + 1) % nodeCount;
            let bestD = Infinity;
            for (let k = 0; k < nodeCount; k++) {
              if (k === p.from) continue;
              const d = Math.hypot(nodes[k].x - nodes[p.from].x, nodes[k].y - nodes[p.from].y);
              if (d < bestD && d > 45) {
                bestD = d;
                best = k;
              }
            }
            p.to = best;
            p.t = 0;
          }
        }
        if (dist <= 360) {
          const px = src.x + (dst.x - src.x) * p.t;
          const py = src.y + (dst.y - src.y) * p.t;
          const pg = ctx.createRadialGradient(px, py, 0, px, py, 7.5);
          if (p.warm) {
            pg.addColorStop(0, "rgba(255, 247, 237, 0.85)");
            pg.addColorStop(0.45, "rgba(251, 146, 60, 0.45)");
            pg.addColorStop(1, "rgba(251, 146, 60, 0)");
          } else {
            pg.addColorStop(0, "rgba(240, 253, 250, 0.85)");
            pg.addColorStop(0.45, "rgba(94, 234, 212, 0.45)");
            pg.addColorStop(1, "rgba(94, 234, 212, 0)");
          }
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, 7.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
