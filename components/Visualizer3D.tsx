import React, { useEffect, useRef, useMemo } from 'react';
import { User } from '../types';

interface Visualizer3DProps {
  users: User[];
  isSpinning: boolean;
  theme?: 'light' | 'dark';
}

const Visualizer3D: React.FC<Visualizer3DProps> = ({ users, isSpinning, theme = 'dark' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const rotationRef = useRef({ x: 0, y: 0 });

  // Calculate positions on a sphere
  const tags = useMemo(() => {
    const phi = Math.PI * (3 - Math.sqrt(5)); // Golden angle
    return users.map((user, i) => {
      const y = 1 - (i / (users.length - 1)) * 2; // y goes from 1 to -1
      const radius = Math.sqrt(1 - y * y);
      const theta = phi * i;

      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      return { user, x, y, z };
    });
  }, [users]);

  useEffect(() => {
    let startTime = performance.now();

    const animate = (time: number) => {
      if (!containerRef.current) return;

      const delta = time - startTime;
      const baseSpeed = 0.003; 
      const speedMultiplier = isSpinning ? 20 : 1;
      
      rotationRef.current.y += baseSpeed * speedMultiplier;
      rotationRef.current.x += (baseSpeed / 3) * speedMultiplier;

      const items = containerRef.current.children;
      const rY = rotationRef.current.y;
      const rX = rotationRef.current.x;

      const cx = Math.cos(rX);
      const sx = Math.sin(rX);
      const cy = Math.cos(rY);
      const sy = Math.sin(rY);

      const R = 280; 

      for (let i = 0; i < tags.length; i++) {
        const item = items[i] as HTMLElement;
        const { x, y, z } = tags[i];

        // Rotation matrix application
        let rx1 = x * cy + z * sy;
        let ry1 = y;
        let rz1 = -x * sy + z * cy;

        let rx2 = rx1;
        let ry2 = ry1 * cx - rz1 * sx;
        let rz2 = ry1 * sx + rz1 * cx;

        const scale = 600 / (600 - rz2 * R);
        const alpha = (rz2 * R + R) / (2 * R);
        
        item.style.transform = `translate3d(${rx2 * R}px, ${ry2 * R}px, ${rz2 * R}px) scale(${scale})`;
        item.style.opacity = `${0.2 + 0.8 * alpha}`; 
        item.style.zIndex = `${Math.floor(alpha * 100)}`;
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [tags, isSpinning]);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden perspective-1000">
      {/* Background Gradient */}
      <div className={`
        absolute inset-0 transition-colors duration-500
        ${theme === 'dark' 
            ? 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-800/30 via-zinc-950 to-zinc-950' 
            : 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/10 via-zinc-50 to-zinc-50'}
      `} />
      
      {/* 3D Container */}
      <div 
        ref={containerRef} 
        className="relative w-0 h-0 transform-style-3d"
      >
        {tags.map((tag) => (
          <div
            key={tag.user.id}
            className="absolute left-0 top-0 w-24 h-10 -ml-12 -mt-5 flex items-center justify-center text-center transform-style-3d will-change-transform"
          >
            {/* Tag Styling */}
            <div className={`
              px-2 py-1 rounded w-full truncate border shadow-sm transition-all duration-300
              ${isSpinning 
                 ? 'bg-primary border-primary text-white scale-110' 
                 : theme === 'dark'
                    ? 'bg-zinc-900 border-zinc-700 text-zinc-400'
                    : 'bg-white border-zinc-200 text-zinc-600 shadow-zinc-200/50'
              }
              text-xs font-bold
            `}>
              {tag.user.name}
            </div>
          </div>
        ))}
      </div>
      
      {users.length === 0 && (
        <div className="absolute z-50 text-zinc-400 dark:text-zinc-600 text-xl font-light tracking-widest uppercase">
          No Data
        </div>
      )}
    </div>
  );
};

export default Visualizer3D;