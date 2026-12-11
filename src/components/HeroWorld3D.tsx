import { RefObject, useEffect, useMemo, useRef } from 'react';
import { resolveMediaUrl } from '../services/storageService';

interface FloatingFrameItem {
  id: string;
  imageUrl: string;
  title: string;
}

interface HeroWorld3DProps {
  frames: FloatingFrameItem[];
  isEntering: boolean;
  reducedMotion?: boolean;
  mobileStageRef?: RefObject<HTMLDivElement | null>;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function projectPoint(
  p: Vec3,
  cam: Vec3,
  width: number,
  height: number,
  fovScale: number
): { x: number; y: number; scale: number; depth: number } | null {
  const dx = p.x - cam.x;
  const dy = p.y - cam.y;
  const dz = p.z - cam.z;
  const depth = -dz;
  if (depth <= 0.35) return null;
  const scale = fovScale / depth;
  return {
    x: width * 0.5 + dx * scale,
    y: height * 0.5 - dy * scale,
    scale,
    depth,
  };
}

function rotateY(p: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
}

function rotateX(p: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
}

export function HeroWorld3D({
  frames,
  isEntering,
  reducedMotion = false,
  mobileStageRef,
}: HeroWorld3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const enteringRef = useRef(isEntering);
  enteringRef.current = isEntering;
  const stageRef = useRef(mobileStageRef);
  stageRef.current = mobileStageRef;

  const displayFrames = useMemo(() => frames.slice(0, 6), [frames]);
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());

  // Preload frame photographs safely (supports both remote URLs and local idb:// blobs)
  useEffect(() => {
    let active = true;
    for (const frame of displayFrames) {
      if (!frame.imageUrl) continue;
      const loadSrc = (src: string) => {
        if (!active || !src) return;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (active) loadedImagesRef.current.set(frame.id, img);
        };
        img.src = src;
      };

      if (frame.imageUrl.startsWith('idb://')) {
        resolveMediaUrl(frame.imageUrl).then(loadSrc);
      } else {
        loadSrc(frame.imageUrl);
      }
    }
    return () => {
      active = false;
    };
  }, [displayFrames]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let mobileStageCenterY: number | null = null;
    let effectActive = true;

    const measureMobileStage = () => {
      const stageEl = stageRef.current?.current;
      const viewW = canvas.clientWidth || window.innerWidth;
      if (!stageEl || viewW >= 1024) {
        mobileStageCenterY = null;
        return;
      }
      const canvasRect = canvas.getBoundingClientRect();
      const stageRect = stageEl.getBoundingClientRect();
      if (stageRect.height > 0) {
        mobileStageCenterY = stageRect.top - canvasRect.top + stageRect.height * 0.5;
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measureMobileStage();
    };

    resize();
    window.addEventListener('resize', resize);
    const stageEl = stageRef.current?.current;
    const observeTarget = stageEl?.parentElement || stageEl;
    const stageObserver =
      observeTarget && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measureMobileStage())
        : null;
    if (stageObserver && observeTarget) {
      stageObserver.observe(observeTarget);
    }
    const fontMeasureTimer = window.setTimeout(measureMobileStage, 120);
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (effectActive) measureMobileStage();
      });
    }

    const pointer = { x: 0, y: 0 };
    const handleMouseMove = (e: MouseEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Generate Fibonacci globe points
    const globePoints: Vec3[] = [];
    const globeCount = 240;
    const globeRadius = 1.68;
    for (let i = 0; i < globeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / globeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      globePoints.push({
        x: globeRadius * Math.sin(phi) * Math.cos(theta),
        y: globeRadius * Math.sin(phi) * Math.sin(theta),
        z: globeRadius * Math.cos(phi),
      });
    }

    // Generate 3D dust particles
    const dustPoints: (Vec3 & { size: number; phase: number })[] = [];
    for (let i = 0; i < 300; i++) {
      dustPoints.push({
        x: (Math.random() - 0.5) * 16,
        y: (Math.random() - 0.5) * 10,
        z: (Math.random() - 0.5) * 10 - 1.5,
        size: 0.8 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const cam: Vec3 = { x: 0, y: 0, z: 7.2 };
    const startTime = performance.now();

    const draw = (now: number) => {
      const t = reducedMotion ? 0 : (now - startTime) * 0.001;
      const entering = enteringRef.current;

      // Smooth camera rig interpolation
      const targetCamX = entering ? 0.55 : (reducedMotion ? 0 : pointer.x * 0.42);
      const targetCamY = entering ? 0 : (reducedMotion ? 0 : pointer.y * 0.25);
      const targetCamZ = entering ? 1.8 : 7.2;

      cam.x += (targetCamX - cam.x) * 0.05;
      cam.y += (targetCamY - cam.y) * 0.05;
      cam.z += (targetCamZ - cam.z) * (entering ? 0.065 : 0.05);

      ctx.clearRect(0, 0, width, height);

      const isMobile = width < 1024;
      const isPhone = width < 640;
      const fovScale = Math.min(width, height) * (isPhone ? 0.92 : 0.95);
      const globeZ = isPhone ? -1.55 : isMobile ? -1.35 : -1.15;
      const globeDepth = cam.z - globeZ;
      // On mobile/tablet, anchor the 3D globe directly inside the measured stage box right above the text
      const targetScreenY =
        mobileStageCenterY !== null ? mobileStageCenterY : height * (isPhone ? 0.28 : 0.26);
      const mobileTopWorldY = ((height * 0.5 - targetScreenY) / fovScale) * globeDepth;
      const globeCenter: Vec3 = {
        x: isMobile ? 0 : 2.1,
        y: isMobile ? mobileTopWorldY : 0.62,
        z: globeZ,
      };

      // 1. Background 3D Golden Dust Field
      for (const d of dustPoints) {
        const rotated = rotateY(
          {
            x: d.x,
            y: d.y + Math.sin(t * 0.35 + d.phase) * 0.12,
            z: d.z,
          },
          t * 0.015
        );
        const proj = projectPoint(rotated, cam, width, height, fovScale);
        if (!proj) continue;
        const alpha = Math.max(0.06, Math.min(0.62, (proj.scale / fovScale) * 2.2));
        const r = Math.max(0.8, d.size * (proj.scale / fovScale) * 5.2);

        const grad = ctx.createRadialGradient(proj.x, proj.y, 0, proj.x, proj.y, r * 2.4);
        grad.addColorStop(0, `rgba(235, 208, 155, ${alpha})`);
        grad.addColorStop(0.45, `rgba(214, 174, 104, ${alpha * 0.35})`);
        grad.addColorStop(1, 'rgba(214, 174, 104, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Sculptural Atmospheric Midnight Globe
      const globeProj = projectPoint(globeCenter, cam, width, height, fovScale);
      if (globeProj) {
        const screenRadius = globeRadius * globeProj.scale;

        // Outer ambient golden aura
        const aura = ctx.createRadialGradient(
          globeProj.x,
          globeProj.y,
          screenRadius * 0.55,
          globeProj.x,
          globeProj.y,
          screenRadius * 1.65
        );
        aura.addColorStop(0, 'rgba(26, 44, 82, 0.25)');
        aura.addColorStop(0.55, 'rgba(214, 174, 104, 0.08)');
        aura.addColorStop(1, 'rgba(5, 7, 11, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(globeProj.x, globeProj.y, screenRadius * 1.65, 0, Math.PI * 2);
        ctx.fill();

        // Core translucent midnight glass sphere shading so background subject breathes through
        const sphereGrad = ctx.createRadialGradient(
          globeProj.x - screenRadius * 0.32,
          globeProj.y - screenRadius * 0.28,
          screenRadius * 0.1,
          globeProj.x,
          globeProj.y,
          screenRadius
        );
        sphereGrad.addColorStop(0, 'rgba(26, 42, 78, 0.36)');
        sphereGrad.addColorStop(0.55, 'rgba(10, 16, 29, 0.52)');
        sphereGrad.addColorStop(1, 'rgba(5, 7, 11, 0.65)');
        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(globeProj.x, globeProj.y, screenRadius, 0, Math.PI * 2);
        ctx.fill();

        // Subtle golden rim highlight
        ctx.strokeStyle = 'rgba(214, 174, 104, 0.22)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(globeProj.x, globeProj.y, screenRadius, 0, Math.PI * 2);
        ctx.stroke();

        // 3D Meridian Lattice Lines
        const spinY = t * 0.085;
        const tiltX = 0.22 + Math.sin(t * 0.2) * 0.05;

        ctx.lineWidth = 0.8;
        for (let m = 0; m < 8; m++) {
          const lon = (m / 8) * Math.PI + spinY;
          ctx.beginPath();
          let started = false;
          for (let s = 0; s <= 40; s++) {
            const lat = (s / 40) * Math.PI * 2;
            const local: Vec3 = {
              x: globeRadius * Math.sin(lat) * Math.cos(lon),
              y: globeRadius * Math.cos(lat),
              z: globeRadius * Math.sin(lat) * Math.sin(lon),
            };
            const tilted = rotateX(local, tiltX);
            if (tilted.z < -0.15) {
              started = false;
              continue;
            }
            const p = projectPoint(
              {
                x: tilted.x + globeCenter.x,
                y: tilted.y + globeCenter.y,
                z: tilted.z + globeCenter.z,
              },
              cam,
              width,
              height,
              fovScale
            );
            if (!p) continue;
            if (!started) {
              ctx.moveTo(p.x, p.y);
              started = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          }
          ctx.strokeStyle = 'rgba(214, 174, 104, 0.13)';
          ctx.stroke();
        }

        // Orbital Halo Rings
        const drawHaloRing = (ringRadius: number, rx: number, rz: number, color: string) => {
          ctx.beginPath();
          let first = true;
          for (let i = 0; i <= 72; i++) {
            const a = (i / 72) * Math.PI * 2 + t * 0.04;
            let p3: Vec3 = {
              x: Math.cos(a) * ringRadius,
              y: 0,
              z: Math.sin(a) * ringRadius,
            };
            p3 = rotateX(p3, rx);
            p3 = rotateY(p3, rz);
            const p2 = projectPoint(
              {
                x: p3.x + globeCenter.x,
                y: p3.y + globeCenter.y,
                z: p3.z + globeCenter.z,
              },
              cam,
              width,
              height,
              fovScale
            );
            if (!p2) continue;
            if (first) {
              ctx.moveTo(p2.x, p2.y);
              first = false;
            } else {
              ctx.lineTo(p2.x, p2.y);
            }
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = 1;
          ctx.stroke();
        };

        drawHaloRing(2.22, 1.25, 0.35, 'rgba(214, 174, 104, 0.28)');
        drawHaloRing(1.94, 0.92, -0.45, 'rgba(237, 229, 216, 0.14)');

        // Globe Constellation Points
        for (const gp of globePoints) {
          let p3 = rotateY(gp, spinY);
          p3 = rotateX(p3, tiltX);
          const worldP: Vec3 = {
            x: p3.x + globeCenter.x,
            y: p3.y + globeCenter.y,
            z: p3.z + globeCenter.z,
          };
          const proj = projectPoint(worldP, cam, width, height, fovScale);
          if (!proj) continue;
          const frontFactor = (p3.z + globeRadius) / (globeRadius * 2);
          const alpha = 0.12 + frontFactor * 0.72;
          ctx.fillStyle = `rgba(235, 208, 155, ${alpha})`;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, 1.1 + frontFactor * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Orbiting 3D Memory Photograph Frames (Depth-Sorted)
      const isCompact = width < 1024;
      const projectedFrames = displayFrames
        .map((frame, index) => {
          const baseAngle = (index / Math.max(displayFrames.length, 1)) * Math.PI * 2 + 0.4;
          const orbitAngle = baseAngle + t * 0.075;
          const orbitRadius = (isPhone ? 2.15 : isCompact ? 2.65 : 3.05) + (index % 2) * (isPhone ? 0.28 : isCompact ? 0.35 : 0.55);
          const worldPos: Vec3 = {
            x: globeCenter.x + Math.cos(orbitAngle) * orbitRadius,
            y:
              globeCenter.y +
              ((index % 3) - 1) * (isPhone ? 0.38 : isCompact ? 0.52 : 0.78) +
              Math.sin(t * 0.65 + index) * 0.14,
            z: globeCenter.z + Math.sin(orbitAngle) * (orbitRadius * 0.72),
          };
          const proj = projectPoint(worldPos, cam, width, height, fovScale);
          return proj ? { frame, proj, orbitAngle, worldPos } : null;
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort((a, b) => b.proj.depth - a.proj.depth);

      for (const item of projectedFrames) {
        const { frame, proj, orbitAngle } = item;
        const cardH = Math.min(isPhone ? 96 : isCompact ? 138 : 184, Math.max(52, proj.scale * 1.0));
        const foreshorten = 0.55 + Math.abs(Math.cos(orbitAngle + 0.3)) * 0.45;
        const cardW = cardH * 0.78 * foreshorten;
        const depthAlpha = Math.max(0.28, Math.min(isCompact ? 0.78 : 0.95, 5.2 / proj.depth));

        ctx.save();
        ctx.globalAlpha = depthAlpha;
        ctx.translate(proj.x, proj.y);
        ctx.rotate(Math.sin(orbitAngle) * 0.045);

        // Soft shadow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;

        // Card backing
        ctx.fillStyle = '#0A101D';
        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
        ctx.fill();

        ctx.shadowColor = 'transparent';

        // Draw photograph inside clipped rounded frame
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-cardW / 2 + 2, -cardH / 2 + 2, cardW - 4, cardH - 4, 8);
        ctx.clip();

        const img = loadedImagesRef.current.get(frame.id);
        if (img && img.complete && img.naturalWidth > 0) {
          const imgAspect = img.naturalWidth / img.naturalHeight;
          const boxAspect = cardW / cardH;
          let drawW = cardW;
          let drawH = cardH;
          if (imgAspect > boxAspect) {
            drawW = cardH * imgAspect;
          } else {
            drawH = cardW / imgAspect;
          }
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        } else {
          const fallbackGrad = ctx.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
          fallbackGrad.addColorStop(0, '#13203A');
          fallbackGrad.addColorStop(1, '#1C1711');
          ctx.fillStyle = fallbackGrad;
          ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
        }

        // Subtle dark vignette at bottom of 3D photo frame
        const vig = ctx.createLinearGradient(0, 0, 0, cardH / 2);
        vig.addColorStop(0, 'rgba(5, 7, 11, 0)');
        vig.addColorStop(1, 'rgba(5, 7, 11, 0.72)');
        ctx.fillStyle = vig;
        ctx.fillRect(-cardW / 2, 0, cardW, cardH / 2);
        ctx.restore();

        // Delicate golden metallic frame border
        ctx.strokeStyle = 'rgba(214, 174, 104, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
        ctx.stroke();

        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      effectActive = false;
      cancelAnimationFrame(rafId);
      window.clearTimeout(fontMeasureTimer);
      stageObserver?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [displayFrames, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-0 h-full w-full pointer-events-none"
    />
  );
}
