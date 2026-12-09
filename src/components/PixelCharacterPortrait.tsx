import React, { useEffect, useRef } from 'react';
import { SubjectId, ClassId } from '../game/types';
import { PlayerSpriteManager } from '../game/playerSprite';

interface PixelCharacterPortraitProps {
  subject: SubjectId;
  charClass?: ClassId;
  size?: number;
  animated?: boolean;
  className?: string;
}

const sharedSpriteManager = new PlayerSpriteManager();

export const PixelCharacterPortrait: React.FC<PixelCharacterPortraitProps> = ({
  subject,
  charClass = 'wizard',
  size = 64,
  animated = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;

    const drawCurrent = (f: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      sharedSpriteManager.drawPlayer(
        ctx,
        Math.round(canvas.width / 2),
        Math.round(canvas.height / 2),
        subject,
        charClass,
        false,
        f,
        false,
        false,
        false,
        'd'
      );
    };

    drawCurrent(0);
    if (!animated) return;

    const intervalId = window.setInterval(() => {
      frame = (frame + 1) % 4;
      drawCurrent(frame);
    }, 180);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [subject, charClass, animated]);

  return (
    <canvas
      ref={canvasRef}
      width={52}
      height={52}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        imageRendering: 'pixelated',
      }}
      className={`block shrink-0 ${className}`}
    />
  );
};
