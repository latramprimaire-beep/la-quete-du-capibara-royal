import React, { useEffect, useRef } from 'react';
import { DungeonFloor } from '../game/types';

interface MiniMapProps {
  floor: DungeonFloor;
  playerGridX: number;
  playerGridZ: number;
  playerYaw: number;
  exploredSet: Set<string>;
  renderTick: number;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  floor,
  playerGridX,
  playerGridZ,
  playerYaw,
  exploredSet,
  renderTick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 154;
    const cell = size / floor.width;
    ctx.clearRect(0, 0, size, size);

    ctx.fillStyle = '#0f131d';
    ctx.fillRect(0, 0, size, size);

    for (let z = 0; z < floor.height; z++) {
      for (let x = 0; x < floor.width; x++) {
        const key = `${x},${z}`;
        const explored = exploredSet.has(key);
        if (!explored) {
          ctx.fillStyle = '#0b0e17';
          ctx.fillRect(x * cell, z * cell, cell, cell);
          continue;
        }

        const tile = floor.grid[z][x];
        if (tile === 'wall') {
          ctx.fillStyle = '#334155';
        } else if (tile === 'gate') {
          ctx.fillStyle = floor.gateOpen ? '#22c55e' : '#ef4444';
        } else if (tile === 'stairs' || tile === 'sanctuary') {
          ctx.fillStyle = '#eab308';
        } else {
          ctx.fillStyle = '#1e293b';
        }
        ctx.fillRect(x * cell + 0.5, z * cell + 0.5, cell - 1, cell - 1);
      }
    }

    // Key marker
    if (floor.key && !floor.key.collected && exploredSet.has(`${floor.key.gridX},${floor.key.gridZ}`)) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(
        (floor.key.gridX + 0.5) * cell,
        (floor.key.gridZ + 0.5) * cell,
        cell * 0.28,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // Traps / Chests
    for (const trap of floor.traps) {
      if (trap.resolved || !exploredSet.has(`${trap.gridX},${trap.gridZ}`)) continue;
      ctx.fillStyle = trap.kind === 'coffre' ? '#f59e0b' : '#fb923c';
      const cx = (trap.gridX + 0.5) * cell;
      const cy = (trap.gridZ + 0.5) * cell;
      ctx.fillRect(cx - 2.5, cy - 2.5, 5, 5);
    }

    // Enemies
    for (const enemy of floor.enemies) {
      if (enemy.defeated || !exploredSet.has(`${enemy.gridX},${enemy.gridZ}`)) continue;
      ctx.fillStyle = enemy.kind === 'boss' ? '#f43f5e' : '#ef4444';
      ctx.beginPath();
      ctx.arc(
        (enemy.gridX + 0.5) * cell,
        (enemy.gridZ + 0.5) * cell,
        enemy.kind === 'boss' ? cell * 0.34 : cell * 0.24,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // Player directional arrow & view cone
    // In Three.js camera: forward vector when yaw=0 is (0, 0, -1), yaw>0 rotates counter-clockwise around +Y -> (-sin(yaw), 0, -cos(yaw))
    const px = (playerGridX + 0.5) * cell;
    const pz = (playerGridZ + 0.5) * cell;
    const dirX = -Math.sin(playerYaw);
    const dirZ = -Math.cos(playerYaw);
    const angleOnMap = Math.atan2(dirZ, dirX);

    // Subtle field-of-view cone
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.moveTo(px, pz);
    ctx.arc(px, pz, cell * 1.45, angleOnMap - 0.52, angleOnMap + 0.52);
    ctx.closePath();
    ctx.fill();

    // Directional arrow
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(angleOnMap);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cell * 0.42, 0);
    ctx.lineTo(-cell * 0.28, -cell * 0.28);
    ctx.lineTo(-cell * 0.14, 0);
    ctx.lineTo(-cell * 0.28, cell * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [floor, playerGridX, playerGridZ, playerYaw, exploredSet, renderTick]);

  return (
    <div className="rounded-xl border border-white/15 bg-[#141824]/95 p-2 shadow-lg">
      <div className="mb-1 flex items-center justify-between px-0.5 text-[11px] font-medium text-slate-300">
        <span>Carte du donjon</span>
        <span className="tabular-nums text-amber-300">Étage {floor.index + 1}/3</span>
      </div>
      <canvas
        ref={canvasRef}
        width={154}
        height={154}
        className="block rounded-lg border border-white/10"
      />
    </div>
  );
};
