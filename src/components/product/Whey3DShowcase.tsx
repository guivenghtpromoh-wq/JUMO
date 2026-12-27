import React, { useEffect, useRef, useState } from 'react';

interface Whey3DShowcaseProps {
  productName: string;
  imageUrl?: string;
}


export const Whey3DShowcase: React.FC<Whey3DShowcaseProps> = ({ productName }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let disposed = false;
    let frame = 0;
    let renderer: any;
    let observer: ResizeObserver | undefined;
    let cleanup: (() => void) | undefined;

    const boot = async () => {
      try {
        // Load Three.js as an ESM module so the storefront does not need a heavy bundled dependency.
        const moduleUrl = 'https://esm.sh/three@0.180.0';
        const THREE: any = await import(/* @vite-ignore */ moduleUrl);
        if (disposed || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
        camera.position.set(0, 0.15, 7.8);

        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x242a2d, 2.0));
        const key = new THREE.DirectionalLight(0xffffff, 3.4);
        key.position.set(-4, 6, 7);
        key.castShadow = true;
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xc8ff3d, 2.1);
        rim.position.set(4, 2, -5);
        scene.add(rim);
        const fill = new THREE.PointLight(0xffffff, 28, 12);
        fill.position.set(4, 1, 5);
        scene.add(fill);

        const pot = new THREE.Group();
        scene.add(pot);

        const darkPlastic = new THREE.MeshPhysicalMaterial({
          color: 0x171b1d,
          roughness: 0.27,
          metalness: 0.12,
          clearcoat: 0.72,
          clearcoatRoughness: 0.2,
        });
        const capMaterial = new THREE.MeshPhysicalMaterial({
          color: 0x202629,
          roughness: 0.23,
          metalness: 0.18,
          clearcoat: 0.8,
        });
        const accentMaterial = new THREE.MeshStandardMaterial({
          color: 0xc8ff3d,
          roughness: 0.36,
          metalness: 0.08,
        });

        // A continuous lathed shell gives the container real volume and curved shoulders.
        const profile = [
          new THREE.Vector2(0.0, -2.05),
          new THREE.Vector2(0.86, -2.05),
          new THREE.Vector2(0.94, -1.98),
          new THREE.Vector2(0.96, -1.84),
          new THREE.Vector2(0.96, 1.28),
          new THREE.Vector2(0.94, 1.43),
          new THREE.Vector2(0.88, 1.56),
          new THREE.Vector2(0.72, 1.72),
          new THREE.Vector2(0.69, 1.82),
          new THREE.Vector2(0.69, 1.94),
          new THREE.Vector2(0.0, 1.94),
        ];
        const shell = new THREE.Mesh(new THREE.LatheGeometry(profile, 96), darkPlastic);
        shell.castShadow = true;
        shell.receiveShadow = true;
        pot.add(shell);

        // Bottom rolled rim and neck ring.
        const base = new THREE.Mesh(new THREE.TorusGeometry(0.91, 0.055, 16, 96), capMaterial);
        base.rotation.x = Math.PI / 2;
        base.position.y = -1.96;
        pot.add(base);
        const neck = new THREE.Mesh(new THREE.TorusGeometry(0.695, 0.045, 14, 80), accentMaterial);
        neck.rotation.x = Math.PI / 2;
        neck.position.y = 1.78;
        pot.add(neck);

        // Screw cap with a beveled profile and individually modeled grip ribs.
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.72, 0.72, 0.48, 96, 1, false),
          capMaterial,
        );
        cap.position.y = 2.12;
        cap.castShadow = true;
        pot.add(cap);
        const capTop = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.72, 0.09, 96, 1, false),
          darkPlastic,
        );
        capTop.position.y = 2.405;
        pot.add(capTop);
        for (let i = 0; i < 48; i += 1) {
          const angle = (i / 48) * Math.PI * 2;
          const rib = new THREE.Mesh(
            new THREE.BoxGeometry(0.018, 0.29, 0.025),
            darkPlastic,
          );
          rib.position.set(Math.sin(angle) * 0.716, 2.12, Math.cos(angle) * 0.716);
          rib.rotation.y = angle;
          pot.add(rib);
        }

        // A real curved label surface follows the cylindrical body, rather than showing a flat photo.
        const labelCanvas = document.createElement('canvas');
        labelCanvas.width = 1024;
        labelCanvas.height = 768;
        const ctx = labelCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#111719';
          ctx.fillRect(0, 0, 1024, 768);
          const sideShade = ctx.createLinearGradient(0, 0, 1024, 0);
          sideShade.addColorStop(0, '#0c1012');
          sideShade.addColorStop(0.18, '#252d30');
          sideShade.addColorStop(0.5, '#1a2225');
          sideShade.addColorStop(0.82, '#252d30');
          sideShade.addColorStop(1, '#0c1012');
          ctx.fillStyle = sideShade;
          ctx.fillRect(0, 0, 1024, 768);
          ctx.fillStyle = '#c8ff3d';
          ctx.fillRect(0, 0, 1024, 18);
          ctx.fillRect(0, 748, 1024, 20);
          ctx.fillStyle = '#c8ff3d';
          ctx.font = '800 62px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('JUMO', 512, 145);
          ctx.fillStyle = '#f5f5f5';
          ctx.font = '800 54px Arial, sans-serif';
          const words = productName.toUpperCase().split(/\s+/);
          let line = '';
          let y = 330;
          for (const word of words) {
            const next = line ? line + ' ' + word : word;
            if (ctx.measureText(next).width > 850 && line) {
              ctx.fillText(line, 512, y);
              line = word;
              y += 68;
            } else line = next;
          }
          if (line) ctx.fillText(line, 512, y);
          ctx.fillStyle = '#c8ff3d';
          ctx.font = '700 28px Arial, sans-serif';
          ctx.fillText('SPORTS NUTRITION', 512, 590);
          ctx.fillStyle = '#c8cfd1';
          ctx.font = '500 22px Arial, sans-serif';
          ctx.fillText('FUEL YOUR POTENTIAL', 512, 650);
        }
        const labelTexture = new THREE.CanvasTexture(labelCanvas);
        labelTexture.colorSpace = THREE.SRGBColorSpace;
        labelTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const labelMaterial = new THREE.MeshStandardMaterial({
          map: labelTexture,
          roughness: 0.48,
          metalness: 0.02,
          side: THREE.DoubleSide,
        });
        const label = new THREE.Mesh(
          new THREE.CylinderGeometry(0.967, 0.967, 2.22, 128, 1, true, 0, Math.PI * 2),
          labelMaterial,
        );
        label.position.y = -0.25;
        pot.add(label);

        // Fine label borders and molded seams add physical detail.
        for (const y of [-1.37, 0.86]) {
          const seam = new THREE.Mesh(new THREE.TorusGeometry(0.965, 0.012, 8, 128), accentMaterial);
          seam.rotation.x = Math.PI / 2;
          seam.position.y = y;
          pot.add(seam);
        }

        pot.rotation.y = -0.42;
        pot.rotation.x = -0.045;

        const resize = () => {
          const width = canvas.clientWidth || 520;
          const height = canvas.clientHeight || 520;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        };
        observer = new ResizeObserver(resize);
        observer.observe(canvas);
        resize();

        let pointerDown = false;
        let lastX = 0;
        let lastY = 0;
        let velocityX = 0;
        let velocityY = 0;
        const keydown = (event: KeyboardEvent) => {
          const step = event.shiftKey ? 0.32 : 0.14;
          if (event.key === 'ArrowLeft') { event.preventDefault(); pot.rotation.y -= step; }
          else if (event.key === 'ArrowRight') { event.preventDefault(); pot.rotation.y += step; }
          else if (event.key === 'ArrowUp') { event.preventDefault(); pot.rotation.x = THREE.MathUtils.clamp(pot.rotation.x - 0.08, -0.42, 0.42); }
          else if (event.key === 'ArrowDown') { event.preventDefault(); pot.rotation.x = THREE.MathUtils.clamp(pot.rotation.x + 0.08, -0.42, 0.42); }
          else if (event.key === 'Home') { event.preventDefault(); pot.rotation.set(-0.045, -0.42, 0); }
        };
        const down = (event: PointerEvent) => {
          pointerDown = true;
          lastX = event.clientX;
          lastY = event.clientY;
          velocityX = 0;
          velocityY = 0;
          canvas.setPointerCapture(event.pointerId);
          setDragging(true);
        };
        const move = (event: PointerEvent) => {
          if (!pointerDown) return;
          const dx = event.clientX - lastX;
          const dy = event.clientY - lastY;
          velocityX = dx * 0.008;
          velocityY = dy * 0.004;
          pot.rotation.y += velocityX;
          pot.rotation.x = THREE.MathUtils.clamp(pot.rotation.x + velocityY, -0.42, 0.42);
          lastX = event.clientX;
          lastY = event.clientY;
        };
        const up = () => {
          pointerDown = false;
          setDragging(false);
        };
        canvas.addEventListener('keydown', keydown);
        canvas.addEventListener('pointerdown', down);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerup', up);
        canvas.addEventListener('pointercancel', up);

        const animate = () => {
          if (disposed) return;
          frame = requestAnimationFrame(animate);
          if (!pointerDown) {
            pot.rotation.y += 0.0022 + velocityX * 0.55;
            pot.rotation.x *= 0.995;
            velocityX *= 0.94;
            velocityY *= 0.94;
          }
          renderer.render(scene, camera);
        };
        animate();

        cleanup = () => {
          cancelAnimationFrame(frame);
          observer?.disconnect();
          canvas.removeEventListener('keydown', keydown);
          canvas.removeEventListener('pointerdown', down);
          canvas.removeEventListener('pointermove', move);
          canvas.removeEventListener('pointerup', up);
          canvas.removeEventListener('pointercancel', up);
          scene.traverse((object: any) => {
            if (object.geometry) object.geometry.dispose();
            if (object.material) {
              const materials = Array.isArray(object.material) ? object.material : [object.material];
              materials.forEach((material: any) => {
                if (material.map) material.map.dispose();
                material.dispose();
              });
            }
          });
          renderer.dispose();
        };
      } catch {
        if (!disposed) setLoadError(true);
      }
    };

    void boot();
    return () => {
      disposed = true;
      cleanup?.();
      if (renderer) renderer.dispose();
    };
  }, [productName]);

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[560px] items-center justify-center">
      <canvas
        ref={canvasRef}
        className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
        role="img"
        aria-label={`Modèle 3D volumétrique du pot ${productName}. Faites glisser pour le tourner.`}
        tabIndex={0}
        style={{ background: 'transparent', touchAction: 'pan-y' }}
      />
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center text-center text-sm text-[#A5ABB0]">
          Le modèle 3D nécessite une connexion pour charger son moteur graphique.
        </div>
      )}
      <div className="pointer-events-none absolute bottom-2 left-0 right-0 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C8FF3D]">Modèle 3D volumétrique</p>
        <p className="mt-1 text-xs text-white/55">{dragging ? 'Faites glisser pour examiner le pot' : 'Glissez pour tourner · 360°'}</p>
      </div>
    </div>
  );
};
