import React, { useEffect, useRef, useState } from 'react';

interface Whey3DShowcaseProps {
  productName: string;
}

const MODEL_URL = 'https://cdn.mint.gg/owned-artifacts/5fca3987c51a6525b5d3cda09c2047bc22ceb61be05ad7746e825078a681fbba';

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
        const THREE_URL = 'https://esm.sh/three@0.180.0';
        const LOADER_URL = 'https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js';
        const THREE: any = await import(/* @vite-ignore */ THREE_URL);
        const { GLTFLoader }: any = await import(/* @vite-ignore */ LOADER_URL);
        if (disposed || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
        camera.position.set(0, 0.1, 4.6);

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
        renderer.toneMappingExposure = 1.2;

        scene.add(new THREE.HemisphereLight(0xffffff, 0x252a2d, 2.1));
        const key = new THREE.DirectionalLight(0xffffff, 3.2);
        key.position.set(-3, 5, 5);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xc8ff3d, 2.2);
        rim.position.set(4, 2, -4);
        scene.add(rim);
        const fill = new THREE.DirectionalLight(0xffffff, 1.25);
        fill.position.set(4, 0, 5);
        scene.add(fill);

        const product = new THREE.Group();
        scene.add(product);

        const loader = new GLTFLoader();
        const gltf = await loader.loadAsync(MODEL_URL);
        if (disposed) {
          gltf.scene.traverse((object: any) => {
            if (object.geometry) object.geometry.dispose();
          });
          return;
        }

        const model = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        model.position.sub(center);
        const maxDimension = Math.max(size.x, size.y, size.z);
        model.scale.setScalar(2.65 / maxDimension);
        model.traverse((object: any) => {
          if (!object.isMesh) return;
          object.castShadow = true;
          object.receiveShadow = true;
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material: any) => {
              material.needsUpdate = true;
            });
          }
        });
        product.add(model);

        // Printed JUMO wrap label: generated locally as a crisp canvas texture.
        const labelCanvas = document.createElement('canvas');
        labelCanvas.width = 2048;
        labelCanvas.height = 1024;
        const ctx = labelCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#080b08';
          ctx.fillRect(0, 0, 2048, 1024);
          ctx.fillStyle = '#c8ff3d';
          ctx.fillRect(0, 0, 2048, 30);
          ctx.fillRect(0, 994, 2048, 30);
          ctx.strokeStyle = '#c8ff3d';
          ctx.lineWidth = 5;
          ctx.strokeRect(28, 28, 1992, 968);
          ctx.fillStyle = '#c8ff3d';
          ctx.font = '900 110px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('JUMO', 1024, 190);
          ctx.fillStyle = '#f4f5f2';
          ctx.font = '700 34px Arial, sans-serif';
          ctx.letterSpacing = '12px';
          ctx.fillText('SPORTS NUTRITION', 1024, 245);
          ctx.fillStyle = '#f4f5f2';
          ctx.font = '900 190px Arial, sans-serif';
          ctx.letterSpacing = '2px';
          ctx.fillText('WHEY', 1024, 465);
          ctx.font = '900 120px Arial, sans-serif';
          ctx.fillText('PROTEIN', 1024, 590);
          ctx.fillStyle = '#c8ff3d';
          ctx.fillRect(560, 625, 928, 82);
          ctx.fillStyle = '#080b08';
          ctx.font = '900 48px Arial, sans-serif';
          ctx.fillText('PREMIUM PROTEIN POWDER', 1024, 683);
          ctx.fillStyle = '#f4f5f2';
          ctx.font = '700 34px Arial, sans-serif';
          ctx.fillText('TRAIN HARD  •  RECOVER STRONG', 1024, 790);
          ctx.strokeStyle = '#657044';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(180, 840); ctx.lineTo(1868, 840); ctx.stroke();
          ctx.fillStyle = '#c8ff3d';
          ctx.font = '700 30px Arial, sans-serif';
          ctx.fillText('FLAVOR: __________________', 1024, 910);
          ctx.fillStyle = '#c8ff3d';
          ctx.font = '700 26px Arial, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('JUMO • SPORTS SERIES', 90, 930);
          ctx.textAlign = 'right';
          ctx.fillText('NET WT: ______', 1958, 930);
        }
        const labelTexture = new THREE.CanvasTexture(labelCanvas);
        labelTexture.colorSpace = THREE.SRGBColorSpace;
        labelTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const printedWrap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.895, 0.895, 0.84, 160, 1, true),
          new THREE.MeshStandardMaterial({
            map: labelTexture,
            roughness: 0.72,
            metalness: 0.04,
            side: THREE.DoubleSide,
            transparent: false,
            depthWrite: false,
          })
        );
        printedWrap.rotation.y = Math.PI / 2;
        printedWrap.position.y = -0.02;
        printedWrap.renderOrder = 2;
        product.add(printedWrap);

        product.rotation.y = -0.42;
        product.rotation.x = -0.035;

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
          const step = event.shiftKey ? 0.3 : 0.13;
          if (event.key === 'ArrowLeft') { event.preventDefault(); product.rotation.y -= step; }
          else if (event.key === 'ArrowRight') { event.preventDefault(); product.rotation.y += step; }
          else if (event.key === 'ArrowUp') { event.preventDefault(); product.rotation.x = THREE.MathUtils.clamp(product.rotation.x - 0.07, -0.38, 0.38); }
          else if (event.key === 'ArrowDown') { event.preventDefault(); product.rotation.x = THREE.MathUtils.clamp(product.rotation.x + 0.07, -0.38, 0.38); }
          else if (event.key === 'Home') { event.preventDefault(); product.rotation.set(-0.035, -0.42, 0); }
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
          product.rotation.y += velocityX;
          product.rotation.x = THREE.MathUtils.clamp(product.rotation.x + velocityY, -0.38, 0.38);
          lastX = event.clientX;
          lastY = event.clientY;
        };
        const up = () => {
          pointerDown = false;
          setDragging(false);
        };
        const wheel = (event: WheelEvent) => {
          event.preventDefault();
          camera.position.z = THREE.MathUtils.clamp(camera.position.z + event.deltaY * 0.003, 3.1, 7);
        };
        canvas.addEventListener('keydown', keydown);
        canvas.addEventListener('pointerdown', down);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerup', up);
        canvas.addEventListener('pointercancel', up);
        canvas.addEventListener('wheel', wheel, { passive: false });

        const animate = () => {
          if (disposed) return;
          frame = requestAnimationFrame(animate);
          if (!pointerDown) {
            product.rotation.y += 0.002 + velocityX * 0.5;
            product.rotation.x *= 0.997;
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
          canvas.removeEventListener('wheel', wheel);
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
  }, []);

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[560px] items-center justify-center">
      <canvas
        ref={canvasRef}
        className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
        role="img"
        aria-label={`Modèle 3D réaliste du pot de protéine ${productName}. Faites glisser pour examiner toutes ses faces.`}
        tabIndex={0}
        style={{ background: 'transparent', touchAction: 'pan-y' }}
      />
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center text-center text-sm text-[#A5ABB0]">
          Impossible de charger le modèle 3D. Vérifiez la connexion puis rechargez la page.
        </div>
      )}
      <div className="pointer-events-none absolute bottom-2 left-0 right-0 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C8FF3D]">Véritable modèle 3D GLB</p>
        <p className="mt-1 text-xs text-white/55">{dragging ? 'Examinez le pot sous tous les angles' : 'Glissez pour tourner · Molette pour zoomer · 360°'}</p>
      </div>
    </div>
  );
};
