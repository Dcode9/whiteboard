import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Pen,
  Square,
  Circle,
  Triangle,
  Minus,
  MoveRight,
  Eraser,
  Undo,
  Redo,
  Trash2,
  Download,
  FileText,
  Hand,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WhiteboardDrawingElement } from '../../types/document';
import type { WorkspaceTheme } from '../../App';

interface WhiteboardViewProps {
  onInsertToDocument?: (elements: WhiteboardDrawingElement[], title: string) => void;
  theme?: WorkspaceTheme;
}

type ToolId = 'pan' | 'pen' | 'rect' | 'circle' | 'triangle' | 'line' | 'arrow' | 'eraser';

const COLOR_SWATCHES = [
  { hex: '#286482', label: 'Ink blue' },
  { hex: '#059669', label: 'Emerald' },
  { hex: '#bf4520', label: 'Editorial coral' },
  { hex: '#d97706', label: 'Amber' },
  { hex: '#0f766e', label: 'Teal' },
  { hex: '#18181b', label: 'Charcoal' },
];

const STROKE_WIDTHS = [
  { value: 2, label: 'Fine stroke (2px)' },
  { value: 3, label: 'Medium stroke (3px)' },
  { value: 5, label: 'Bold stroke (5px)' },
];

export const WhiteboardView: React.FC<WhiteboardViewProps> = ({
  onInsertToDocument,
  theme = 'light',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [tool, setTool] = useState<ToolId>('pen');
  const [color, setColor] = useState('#286482');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [elements, setElements] = useState<WhiteboardDrawingElement[]>([]);
  const [history, setHistory] = useState<WhiteboardDrawingElement[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Zoom & Pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Save history state
  const saveState = useCallback(
    (newElements: WhiteboardDrawingElement[]) => {
      const nextHistory = history.slice(0, historyIndex + 1);
      nextHistory.push(newElements);
      setHistory(nextHistory);
      setHistoryIndex(nextHistory.length - 1);
      setElements(newElements);
      setConfirmClear(false);
    },
    [history, historyIndex]
  );

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      setElements(history[prevIdx]);
      setConfirmClear(false);
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setElements(history[nextIdx]);
      setConfirmClear(false);
    }
  }, [history, historyIndex]);

  // Keyboard shortcuts (safe when typing in inputs/textareas/contentEditable)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key.toLowerCase()) {
        case 'h':
        case 'v':
          setTool('pan');
          break;
        case 'p':
          setTool('pen');
          break;
        case 'r':
          setTool('rect');
          break;
        case 'o':
          setTool('circle');
          break;
        case 't':
          setTool('triangle');
          break;
        case 'l':
          setTool('line');
          break;
        case 'a':
          setTool('arrow');
          break;
        case 'e':
          setTool('eraser');
          break;
        case '=':
        case '+':
          setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))));
          break;
        case '-':
          setZoom((z) => Math.max(0.2, Number((z - 0.1).toFixed(2))));
          break;
        case '0':
          setZoom(1);
          setPan({ x: 0, y: 0 });
          break;
        case 'escape':
          setConfirmClear(false);
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const canvasBg = theme === 'dark' ? '#181b20' : '#ffffff';
    const dotColor = theme === 'dark' ? '#333b48' : '#cbd5e1';

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Canvas background
    ctx.fillStyle = canvasBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Apply pan & zoom
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // Draw 24px (4px-grid aligned) editorial dot grid
    ctx.fillStyle = dotColor;
    const gridSize = 24;
    const startX = -pan.x / zoom;
    const startY = -pan.y / zoom;
    const endX = startX + canvas.width / zoom;
    const endY = startY + canvas.height / zoom;

    for (let x = Math.floor(startX / gridSize) * gridSize; x < endX; x += gridSize) {
      for (let y = Math.floor(startY / gridSize) * gridSize; y < endY; y += gridSize) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    // Draw elements
    for (const el of elements) {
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
      } else if (el.type === 'circle') {
        const rx = (el.width || 80) / 2;
        const ry = (el.height || 80) / 2;
        const cx = (el.x || 0) + rx;
        const cy = (el.y || 0) + ry;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
        if (el.fillColor) ctx.fill();
        ctx.stroke();
      } else if (el.type === 'triangle') {
        const x = el.x || 0;
        const y = el.y || 0;
        const w = el.width || 100;
        const h = el.height || 80;
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x, y + h);
        ctx.lineTo(x + w, y + h);
        ctx.closePath();
        if (el.fillColor) ctx.fill();
        ctx.stroke();
      } else if (el.type === 'line' && el.points && el.points.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(el.points[0].x, el.points[0].y);
        ctx.lineTo(el.points[1].x, el.points[1].y);
        ctx.stroke();
      } else if (el.type === 'arrow' && el.points && el.points.length >= 2) {
        const p1 = el.points[0];
        const p2 = el.points[1];
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p2.x - 12 * Math.cos(angle - Math.PI / 6), p2.y - 12 * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(p2.x - 12 * Math.cos(angle + Math.PI / 6), p2.y - 12 * Math.sin(angle + Math.PI / 6));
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

    ctx.restore();
  }, [elements, zoom, pan, theme]);

  // Adjust canvas size to window/container
  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      draw();
    };
    resize();
    window.addEventListener('resize', resize);
    const observer = new ResizeObserver(resize);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => {
      window.removeEventListener('resize', resize);
      observer.disconnect();
    };
  }, [draw]);

  useEffect(() => {
    draw();
  }, [draw]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - pan.x) / zoom,
      y: (e.clientY - rect.top - pan.y) / zoom,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Stylus auto-switch to pen
    if (e.pointerType === 'pen' && tool !== 'pen' && tool !== 'eraser') {
      setTool('pen');
    }

    if (tool === 'pan' || e.button === 1 || e.shiftKey) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const coords = getCanvasCoords(e);
    setIsDrawing(true);
    setStartPoint(coords);

    if (tool === 'pen') {
      setCurrentPath([coords]);
    } else if (tool === 'eraser') {
      const filtered = elements.filter((el) => {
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
      saveState(filtered);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoords(e);
    setCursorCoords({ x: Math.round(coords.x), y: Math.round(coords.y) });

    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      return;
    }

    if (!isDrawing) return;

    if (tool === 'pen') {
      const next = [...currentPath, coords];
      setCurrentPath(next);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx && next.length >= 2) {
        ctx.save();
        ctx.translate(pan.x, pan.y);
        ctx.scale(zoom, zoom);
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const p1 = next[next.length - 2];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (!isDrawing) return;
    setIsDrawing(false);
    const coords = getCanvasCoords(e);

    if (tool === 'pen' && currentPath.length > 1) {
      const newEl: WhiteboardDrawingElement = {
        id: 'pen-' + Date.now(),
        type: 'path',
        points: currentPath,
        color,
        strokeWidth,
      };
      saveState([...elements, newEl]);
      setCurrentPath([]);
    } else if (startPoint) {
      const x = Math.min(startPoint.x, coords.x);
      const y = Math.min(startPoint.y, coords.y);
      const w = Math.abs(coords.x - startPoint.x);
      const h = Math.abs(coords.y - startPoint.y);

      if (tool === 'rect' && w > 4 && h > 4) {
        saveState([
          ...elements,
          {
            id: 'rect-' + Date.now(),
            type: 'rect',
            x,
            y,
            width: w,
            height: h,
            color,
            fillColor: `${color}15`,
            strokeWidth,
          },
        ]);
      } else if (tool === 'circle' && w > 4 && h > 4) {
        saveState([
          ...elements,
          {
            id: 'circle-' + Date.now(),
            type: 'circle',
            x,
            y,
            width: w,
            height: h,
            color,
            fillColor: `${color}15`,
            strokeWidth,
          },
        ]);
      } else if (tool === 'triangle' && w > 4 && h > 4) {
        saveState([
          ...elements,
          {
            id: 'tri-' + Date.now(),
            type: 'triangle',
            x,
            y,
            width: w,
            height: h,
            color,
            fillColor: `${color}15`,
            strokeWidth,
          },
        ]);
      } else if (tool === 'line') {
        saveState([
          ...elements,
          {
            id: 'line-' + Date.now(),
            type: 'line',
            points: [startPoint, coords],
            color,
            strokeWidth,
          },
        ]);
      } else if (tool === 'arrow') {
        saveState([
          ...elements,
          {
            id: 'arrow-' + Date.now(),
            type: 'arrow',
            points: [startPoint, coords],
            color,
            strokeWidth,
          },
        ]);
      }
    }
    setStartPoint(null);
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `d-note-whiteboard-${Date.now()}.png`;
    a.click();
  };

  const shapeTools: { id: ToolId; label: string; shortcut: string; icon: React.ComponentType<any> }[] = [
    { id: 'rect', label: 'Rectangle', shortcut: 'R', icon: Square },
    { id: 'circle', label: 'Circle or ellipse', shortcut: 'O', icon: Circle },
    { id: 'triangle', label: 'Triangle', shortcut: 'T', icon: Triangle },
    { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
    { id: 'arrow', label: 'Arrow connector', shortcut: 'A', icon: MoveRight },
  ];

  const toolButtonStyle = (active: boolean) =>
    active
      ? {
          backgroundColor: 'var(--accent-solid)',
          color: 'var(--ink-on-accent)',
        }
      : {
          color: 'var(--ink-secondary)',
        };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: 'var(--canvas-bg)' }}
    >
      {/* Floating Toolbar Dock — concentric radii: outer 14px = inner 8px + 6px padding */}
      <div
        role="toolbar"
        aria-label="Whiteboard drawing tools"
        className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1.5 rounded-[14px] border max-w-[calc(100%-24px)] overflow-x-auto scroll-contain"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-floating)',
        }}
      >
        {/* Pan */}
        <button
          type="button"
          onClick={() => setTool('pan')}
          aria-label="Pan canvas (H or Shift+Drag)"
          aria-pressed={tool === 'pan'}
          title="Pan hand (H or Shift+Drag)"
          className="pressable hover-surface p-2 rounded-[8px] cursor-pointer shrink-0"
          style={toolButtonStyle(tool === 'pan')}
        >
          <Hand className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <div className="w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} aria-hidden="true" />

        {/* Pen */}
        <button
          type="button"
          onClick={() => setTool('pen')}
          aria-label="Pen and stylus (P)"
          aria-pressed={tool === 'pen'}
          title="Pen / Stylus (P)"
          className="pressable hover-surface p-2 rounded-[8px] cursor-pointer shrink-0"
          style={toolButtonStyle(tool === 'pen')}
        >
          <Pen className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        {/* Shapes */}
        {shapeTools.map(({ id, label, shortcut, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTool(id)}
            aria-label={`${label} (${shortcut})`}
            aria-pressed={tool === id}
            title={`${label} (${shortcut})`}
            className="pressable hover-surface p-2 rounded-[8px] cursor-pointer shrink-0"
            style={toolButtonStyle(tool === id)}
          >
            <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        ))}

        <div className="w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} aria-hidden="true" />

        {/* Eraser */}
        <button
          type="button"
          onClick={() => setTool('eraser')}
          aria-label="Eraser (E)"
          aria-pressed={tool === 'eraser'}
          title="Eraser (E)"
          className="pressable hover-surface p-2 rounded-[8px] cursor-pointer shrink-0"
          style={toolButtonStyle(tool === 'eraser')}
        >
          <Eraser className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <div className="w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} aria-hidden="true" />

        {/* Color Palette */}
        <div role="group" aria-label="Stroke color" className="flex items-center gap-1.5 px-1 shrink-0">
          {COLOR_SWATCHES.map((swatch) => {
            const active = color === swatch.hex;
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => setColor(swatch.hex)}
                aria-label={`Set stroke color to ${swatch.label}`}
                aria-pressed={active}
                title={swatch.label}
                className="pressable w-4 h-4 rounded-full cursor-pointer border"
                style={{
                  backgroundColor: swatch.hex,
                  borderColor: active ? 'var(--ink-primary)' : 'var(--border-strong)',
                  boxShadow: active ? '0 0 0 2px var(--surface-elevated), 0 0 0 3.5px var(--accent-solid)' : 'none',
                }}
              />
            );
          })}
        </div>

        <div className="w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} aria-hidden="true" />

        {/* Stroke Width */}
        <div role="group" aria-label="Stroke width" className="hidden md:flex items-center gap-1 px-0.5 shrink-0">
          {STROKE_WIDTHS.map((sw) => {
            const active = strokeWidth === sw.value;
            return (
              <button
                key={sw.value}
                type="button"
                onClick={() => setStrokeWidth(sw.value)}
                aria-label={sw.label}
                aria-pressed={active}
                title={sw.label}
                className="pressable hover-surface w-7 h-7 rounded-[8px] flex items-center justify-center cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--accent-tint)', color: 'var(--accent-ink)' }
                    : { color: 'var(--ink-secondary)' }
                }
              >
                <span
                  className="rounded-full block"
                  style={{
                    width: `${sw.value * 2 + 2}px`,
                    height: `${sw.value * 2 + 2}px`,
                    backgroundColor: 'currentColor',
                  }}
                />
              </button>
            );
          })}
        </div>

        <div className="hidden md:block w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} aria-hidden="true" />

        {/* Undo / Redo */}
        <button
          type="button"
          onClick={undo}
          disabled={historyIndex <= 0}
          aria-label="Undo (Ctrl+Z)"
          title="Undo (Ctrl+Z)"
          className="pressable hover-surface p-2 rounded-[8px] disabled:opacity-40 cursor-pointer shrink-0"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <Undo className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={historyIndex >= history.length - 1}
          aria-label="Redo (Ctrl+Y)"
          title="Redo (Ctrl+Y)"
          className="pressable hover-surface p-2 rounded-[8px] disabled:opacity-40 cursor-pointer shrink-0"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <Redo className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <div className="w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--border-subtle)' }} aria-hidden="true" />

        {/* Clear Board with 2-step confirmation for non-empty canvas */}
        {confirmClear ? (
          <div className="flex items-center gap-1 pl-1 shrink-0">
            <button
              type="button"
              onClick={() => saveState([])}
              className="pressable px-2.5 py-1 rounded-[8px] text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--status-danger-ink)',
                color: '#ffffff',
              }}
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="pressable hover-surface px-2 py-1 rounded-[8px] text-xs font-medium cursor-pointer"
              style={{ color: 'var(--ink-secondary)' }}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (elements.length > 0) setConfirmClear(true);
            }}
            disabled={elements.length === 0}
            aria-label="Clear whiteboard"
            title="Clear whiteboard"
            className="pressable hover-danger p-2 rounded-[8px] disabled:opacity-40 cursor-pointer shrink-0"
            style={{ color: 'var(--ink-muted)' }}
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Empty canvas onboarding cue (vanishes once first element is drawn) */}
      {elements.length === 0 && !isDrawing && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center z-10 px-6"
          aria-hidden="true"
        >
          <div
            className="text-center max-w-xs px-5 py-4 rounded-[12px] border"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink-secondary)',
            }}
          >
            <p className="text-sm font-semibold mb-1" style={{ color: 'var(--ink-primary)' }}>
              Blank whiteboard canvas
            </p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
              Sketch with Pen (P) or shapes (R, O, A). Hold Shift to pan, and use + or − to zoom.
            </p>
          </div>
        </div>
      )}

      {/* Floating Bottom Left Controls: Zoom, Coordinates & Actions */}
      <div className="absolute bottom-4 left-4 z-20 flex flex-wrap items-center gap-2">
        <div
          className="flex items-center gap-0.5 p-1 rounded-[12px] border"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-floating)',
            color: 'var(--ink-primary)',
          }}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.1).toFixed(2))))}
            aria-label="Zoom out"
            title="Zoom out (-)"
            className="pressable hover-surface p-1.5 rounded-[8px] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label={`Current zoom ${Math.round(zoom * 100)} percent. Reset zoom to 100 percent`}
            title="Reset zoom & pan (0)"
            className="pressable hover-surface text-xs font-semibold px-2 py-1 rounded-[6px] min-w-[52px] text-center tabular-nums font-mono cursor-pointer"
            style={{ color: 'var(--ink-primary)' }}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
            aria-label="Zoom in"
            title="Zoom in (+)"
            className="pressable hover-surface p-1.5 rounded-[8px] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Live Coordinates & Element Count (tabular-nums) */}
        <div
          className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-[12px] border text-xs font-mono tabular-nums"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-chrome)',
            color: 'var(--ink-muted)',
          }}
        >
          <span>{elements.length} {elements.length === 1 ? 'item' : 'items'}</span>
          {cursorCoords && (
            <>
              <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>|</span>
              <span>
                {cursorCoords.x}, {cursorCoords.y}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleExportPng}
          aria-label="Export whiteboard as PNG image"
          className="pressable hover-surface flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] border text-xs font-medium cursor-pointer"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--shadow-floating)',
            color: 'var(--ink-primary)',
          }}
        >
          <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} style={{ color: 'var(--accent-solid)' }} aria-hidden="true" />
          <span>Export PNG</span>
        </button>

        {onInsertToDocument && elements.length > 0 && (
          <button
            type="button"
            onClick={() => onInsertToDocument(elements, 'Whiteboard Diagram')}
            className="pressable hover-accent flex items-center gap-1.5 px-3.5 py-1.5 rounded-[12px] text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-solid)',
              color: 'var(--ink-on-accent)',
              boxShadow: 'var(--shadow-floating)',
            }}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Insert into document</span>
          </button>
        )}
      </div>

      {/* Canvas Viewport */}
      <canvas
        ref={canvasRef}
        aria-label="Collaborative drawing whiteboard canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setCursorCoords(null)}
        className={`w-full h-full touch-none select-none block ${
          tool === 'pan' || isPanning ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
        }`}
      />
    </div>
  );
};
