import React, { useRef, useState, useEffect, useCallback } from 'react';
import { WhiteboardBlock, WhiteboardDrawingElement } from '../../../types/document';
import { Pen, Square, Circle, MoveRight, Eraser, Trash2, Maximize2 } from 'lucide-react';

interface WhiteboardBlockViewProps {
  block: WhiteboardBlock;
  onChange: (updated: WhiteboardBlock) => void;
  onDelete: () => void;
  onExpandToBoard?: () => void;
}

const BLOCK_SWATCHES = [
  { hex: '#286482', label: 'Ink blue' },
  { hex: '#059669', label: 'Emerald' },
  { hex: '#bf4520', label: 'Editorial coral' },
  { hex: '#d97706', label: 'Amber' },
  { hex: '#18181b', label: 'Charcoal' },
];

export const WhiteboardBlockView: React.FC<WhiteboardBlockViewProps> = ({
  block,
  onChange,
  onDelete,
  onExpandToBoard,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeTool, setActiveTool] = useState<'pen' | 'rect' | 'circle' | 'arrow' | 'eraser'>('pen');
  const [activeColor, setActiveColor] = useState('#286482');
  const [strokeWidth] = useState(2);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle 20px (4px-grid aligned) technical dot grid
    ctx.fillStyle = '#e2e8f0';
    for (let x = 20; x < canvas.width; x += 20) {
      for (let y = 20; y < canvas.height; y += 20) {
        ctx.beginPath();
        ctx.arc(x, y, 0.9, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    // Draw saved elements
    for (const el of block.elements) {
      ctx.strokeStyle = el.color;
      ctx.lineWidth = el.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.fillStyle = el.fillColor || 'transparent';

      if (el.type === 'rect') {
        const x = el.x || 0;
        const y = el.y || 0;
        const w = el.width || 100;
        const h = el.height || 60;
        const r = Math.min(6, w / 4, h / 4);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
        if (el.fillColor) ctx.fill();
        ctx.stroke();

        if (el.text) {
          ctx.fillStyle = el.color;
          ctx.font = '600 12px Geist, ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(el.text, x + w / 2, y + h / 2 + 4);
        }
      } else if (el.type === 'circle') {
        const rx = (el.width || 80) / 2;
        const ry = (el.height || 80) / 2;
        const cx = (el.x || 0) + rx;
        const cy = (el.y || 0) + ry;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
        if (el.fillColor) ctx.fill();
        ctx.stroke();

        if (el.text) {
          ctx.fillStyle = el.color;
          ctx.font = '600 12px Geist, ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(el.text, cx, cy + 4);
        }
      } else if (el.type === 'arrow' && el.points && el.points.length >= 2) {
        const p1 = el.points[0];
        const p2 = el.points[el.points.length - 1];
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p2.x - 10 * Math.cos(angle - Math.PI / 6), p2.y - 10 * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(p2.x - 10 * Math.cos(angle + Math.PI / 6), p2.y - 10 * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fillStyle = el.color;
        ctx.fill();
      } else if (el.type === 'path' && el.points && el.points.length > 0) {
        ctx.beginPath();
        el.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
      }
    }
  }, [block.elements]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const coords = getCanvasCoords(e);
    setIsDrawing(true);
    setStartPoint(coords);

    if (activeTool === 'pen') {
      setCurrentPath([coords]);
    } else if (activeTool === 'eraser') {
      const filtered = block.elements.filter((el) => {
        if (el.x !== undefined && el.y !== undefined && el.width !== undefined && el.height !== undefined) {
          return !(
            coords.x >= el.x &&
            coords.x <= el.x + el.width &&
            coords.y >= el.y &&
            coords.y <= el.y + el.height
          );
        }
        return true;
      });
      onChange({ ...block, elements: filtered });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const coords = getCanvasCoords(e);

    if (activeTool === 'pen') {
      const nextPath = [...currentPath, coords];
      setCurrentPath(nextPath);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx && nextPath.length >= 2) {
        ctx.strokeStyle = activeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const pPrev = nextPath[nextPath.length - 2];
        ctx.moveTo(pPrev.x, pPrev.y);
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const coords = getCanvasCoords(e);

    if (activeTool === 'pen' && currentPath.length > 1) {
      const newEl: WhiteboardDrawingElement = {
        id: 'pen-' + Date.now(),
        type: 'path',
        points: currentPath,
        color: activeColor,
        strokeWidth,
      };
      onChange({ ...block, elements: [...block.elements, newEl] });
      setCurrentPath([]);
    } else if (startPoint && (activeTool === 'rect' || activeTool === 'circle' || activeTool === 'arrow')) {
      const x = Math.min(startPoint.x, coords.x);
      const y = Math.min(startPoint.y, coords.y);
      const w = Math.abs(coords.x - startPoint.x);
      const h = Math.abs(coords.y - startPoint.y);

      if (activeTool === 'rect' && w > 5 && h > 5) {
        const newEl: WhiteboardDrawingElement = {
          id: 'rect-' + Date.now(),
          type: 'rect',
          x,
          y,
          width: w,
          height: h,
          color: activeColor,
          fillColor: `${activeColor}15`,
          strokeWidth,
        };
        onChange({ ...block, elements: [...block.elements, newEl] });
      } else if (activeTool === 'circle' && w > 5 && h > 5) {
        const newEl: WhiteboardDrawingElement = {
          id: 'circle-' + Date.now(),
          type: 'circle',
          x,
          y,
          width: w,
          height: h,
          color: activeColor,
          fillColor: `${activeColor}15`,
          strokeWidth,
        };
        onChange({ ...block, elements: [...block.elements, newEl] });
      } else if (activeTool === 'arrow') {
        const newEl: WhiteboardDrawingElement = {
          id: 'arrow-' + Date.now(),
          type: 'arrow',
          points: [startPoint, coords],
          color: activeColor,
          strokeWidth,
        };
        onChange({ ...block, elements: [...block.elements, newEl] });
      }
    }
    setStartPoint(null);
  };

  const clearCanvas = () => {
    onChange({ ...block, elements: [] });
  };

  const toolItems: { id: 'pen' | 'rect' | 'circle' | 'arrow' | 'eraser'; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'pen', label: 'Pen and stylus', icon: Pen },
    { id: 'rect', label: 'Rectangle', icon: Square },
    { id: 'circle', label: 'Circle', icon: Circle },
    { id: 'arrow', label: 'Arrow', icon: MoveRight },
    { id: 'eraser', label: 'Eraser', icon: Eraser },
  ];

  return (
    <div className="group relative my-4 border border-slate-200 rounded-[10px] overflow-hidden bg-white">
      {/* Canvas Header & Drawing Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <input
            type="text"
            aria-label="Embedded whiteboard title"
            value={block.title || ''}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            placeholder="Canvas title…"
            className="font-semibold text-zinc-800 bg-transparent rounded-[4px] px-1 min-w-0 max-w-[160px]"
          />

          {/* Tools */}
          <div
            role="toolbar"
            aria-label="Embedded whiteboard tools"
            className="flex items-center gap-0.5 border-l border-slate-200 pl-2"
          >
            {toolItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTool(id)}
                aria-label={label}
                aria-pressed={activeTool === id}
                title={label}
                className={`pressable p-1.5 rounded-[6px] cursor-pointer ${
                  activeTool === id
                    ? 'bg-[#edf5f9] text-[#1d4c63]'
                    : 'hover:bg-slate-200/70 text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            ))}
          </div>

          {/* Color Palette */}
          <div
            role="group"
            aria-label="Embedded whiteboard stroke color"
            className="flex items-center gap-1 border-l border-slate-200 pl-2"
          >
            {BLOCK_SWATCHES.map((swatch) => {
              const active = activeColor === swatch.hex;
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => setActiveColor(swatch.hex)}
                  aria-label={`Set stroke color to ${swatch.label}`}
                  aria-pressed={active}
                  title={swatch.label}
                  className="pressable w-3.5 h-3.5 rounded-full border border-white cursor-pointer"
                  style={{
                    backgroundColor: swatch.hex,
                    boxShadow: active ? '0 0 0 1.5px #18181b' : '0 0 0 1px rgba(15,23,42,0.2)',
                  }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-mono text-slate-500 tabular-nums hidden sm:inline">
            {block.elements.length} {block.elements.length === 1 ? 'item' : 'items'}
          </span>
          <button
            type="button"
            onClick={clearCanvas}
            disabled={block.elements.length === 0}
            aria-label="Clear embedded whiteboard"
            className="pressable px-2 py-1 rounded-[6px] bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            Clear
          </button>
          {onExpandToBoard && (
            <button
              type="button"
              onClick={onExpandToBoard}
              aria-label="Expand to full whiteboard"
              title="Expand to full whiteboard"
              className="pressable p-1.5 rounded-[6px] text-slate-500 hover:text-[#286482] hover:bg-slate-200/70 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete whiteboard block"
            title="Delete whiteboard block"
            className="pressable p-1.5 rounded-[6px] text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative w-full overflow-hidden bg-white">
        <canvas
          ref={canvasRef}
          aria-label={`Embedded whiteboard canvas: ${block.title || 'Untitled'}`}
          width={block.width || 650}
          height={block.height || 240}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="w-full h-auto cursor-crosshair touch-none select-none block"
        />
      </div>
    </div>
  );
};
