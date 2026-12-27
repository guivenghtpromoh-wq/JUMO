import React, { useRef, useState } from 'react';

interface Whey3DShowcaseProps {
  productName: string;
  imageUrl: string;
}

export const Whey3DShowcase: React.FC<Whey3DShowcaseProps> = ({ productName, imageUrl }) => {
  const [rotation, setRotation] = useState(-18);
  const [tilt, setTilt] = useState(-4);
  const [dragging, setDragging] = useState(false);
  const pointer = useRef<{ id: number; x: number; y: number; rotation: number; tilt: number } | null>(null);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 30 : 12;
    if (event.key === 'ArrowLeft') { event.preventDefault(); setRotation((value) => value - step); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); setRotation((value) => value + step); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setTilt((value) => Math.max(-17, value - 4)); }
    else if (event.key === 'ArrowDown') { event.preventDefault(); setTilt((value) => Math.min(17, value + 4)); }
    else if (event.key === 'Home') { event.preventDefault(); setRotation(-18); setTilt(-4); }
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, rotation, tilt };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointer.current || pointer.current.id !== event.pointerId) return;
    const dx = event.clientX - pointer.current.x;
    const dy = event.clientY - pointer.current.y;
    setRotation(pointer.current.rotation + dx * 0.85);
    setTilt(Math.max(-17, Math.min(17, pointer.current.tilt - dy * 0.22)));
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    setDragging(false);
  };

  return (
    <div className="jumo-whey-showcase relative isolate flex aspect-[5/5.2] select-none flex-col items-center justify-center overflow-hidden rounded-[28px] border border-white/10 bg-[#15191C] shadow-2xl"
      aria-label={`Présentation 3D de ${productName}. Faites glisser pour tourner le produit.`}>
      <div className="jumo-whey-glow pointer-events-none absolute inset-0" />
      <div className="jumo-whey-ring pointer-events-none absolute h-[76%] w-[76%] rounded-full border border-[#C8FF3D]/10" />
      <div className="jumo-whey-ring jumo-whey-ring-secondary pointer-events-none absolute h-[58%] w-[58%] rounded-full border border-white/[0.06]" />
      <div className="jumo-whey-floor pointer-events-none absolute bottom-[13%] h-[14%] w-[60%] rounded-[50%]" />
      <div className={`jumo-whey-interaction relative z-10 flex h-[76%] w-full cursor-grab items-center justify-center touch-pan-y ${dragging ? 'is-dragging cursor-grabbing' : ''}`}
        role="group" tabIndex={0}
        aria-label={`Contrôle du produit ${productName}. Utilisez les flèches pour le faire pivoter, Maj plus flèche pour un mouvement plus rapide, et Début pour réinitialiser.`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        style={{ touchAction: 'pan-y' }}>
        <div className={`jumo-whey-object ${dragging ? 'is-dragging' : ''}`} style={{ transform: `rotateX(${tilt}deg) rotateY(${rotation}deg)` }}>
          <div className="jumo-whey-back-face" />
          <div className="jumo-whey-side-face jumo-whey-side-left" />
          <div className="jumo-whey-side-face jumo-whey-side-right" />
          <div className="jumo-whey-front-face">
            <img src={imageUrl} alt={productName} draggable={false} />
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-6 pb-6 pt-16 text-center">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.24em] text-[#C8FF3D]">Produit en vedette</p>
        <p className="mt-2 text-xl font-extrabold text-white sm:text-2xl">{productName}</p>
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A5ABB0]">{dragging ? 'Déplacez pour faire pivoter' : 'Glissez pour tourner à 360°'}</p>
      </div>
      <span className="pointer-events-none absolute right-5 top-5 z-20 rounded-full border border-white/10 bg-black/35 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-white/65">3D interactif</span>
    </div>
  );
};
