import React from 'react';
import { TableBlock } from '../../../types/document';
import { Plus, Trash2, Palette, X } from 'lucide-react';

interface TableBlockViewProps {
  block: TableBlock;
  onChange: (updated: TableBlock) => void;
  onDelete: () => void;
}

const TABLE_HEADER_SWATCHES = [
  { hex: '#286482', label: 'Ink blue' },
  { hex: '#0f766e', label: 'Teal' },
  { hex: '#1e293b', label: 'Charcoal slate' },
  { hex: '#bf4520', label: 'Editorial coral' },
  { hex: '#166534', label: 'Forest green' },
];

export const TableBlockView: React.FC<TableBlockViewProps> = ({ block, onChange, onDelete }) => {
  const { headers, rows, style } = block;

  const handleHeaderChange = (colIndex: number, value: string) => {
    const nextHeaders = [...headers];
    nextHeaders[colIndex] = value;
    onChange({ ...block, headers: nextHeaders });
  };

  const handleCellChange = (rowIndex: number, colIndex: number, value: string) => {
    const nextRows = rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const nextRow = [...r];
      nextRow[colIndex] = value;
      return nextRow;
    });
    onChange({ ...block, rows: nextRows });
  };

  const addRow = () => {
    const emptyRow = new Array(headers.length).fill('');
    onChange({ ...block, rows: [...rows, emptyRow] });
  };

  const addColumn = () => {
    const nextHeaders = [...headers, `Col ${headers.length + 1}`];
    const nextRows = rows.map((r) => [...r, '']);
    onChange({ ...block, headers: nextHeaders, rows: nextRows });
  };

  const removeRow = (rowIndex: number) => {
    if (rows.length <= 1) return;
    const nextRows = rows.filter((_, idx) => idx !== rowIndex);
    onChange({ ...block, rows: nextRows });
  };

  const removeColumn = (colIndex: number) => {
    if (headers.length <= 1) return;
    const nextHeaders = headers.filter((_, idx) => idx !== colIndex);
    const nextRows = rows.map((r) => r.filter((_, idx) => idx !== colIndex));
    onChange({ ...block, headers: nextHeaders, rows: nextRows });
  };

  const toggleZebra = () => {
    onChange({
      ...block,
      style: { ...style, zebra: !style.zebra },
    });
  };

  const changeHeaderColor = (color: string) => {
    onChange({
      ...block,
      style: { ...style, headerBg: color },
    });
  };

  return (
    <div className="group relative my-4 border border-slate-200 rounded-[10px] overflow-hidden bg-white">
      {/* Table Quick Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-zinc-800">Word table</span>
          <button
            type="button"
            onClick={toggleZebra}
            aria-pressed={style.zebra}
            className={`pressable px-2 py-0.5 rounded-[6px] text-xs font-medium cursor-pointer border ${
              style.zebra
                ? 'bg-[#edf5f9] text-[#1d4c63] border-[#b8d5e3]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Zebra striping
          </button>
          <div className="flex items-center gap-1.5" role="group" aria-label="Table header color">
            <Palette className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
            <div className="flex items-center gap-1">
              {TABLE_HEADER_SWATCHES.map((swatch) => {
                const active = style.headerBg.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => changeHeaderColor(swatch.hex)}
                    aria-label={`Set table header color to ${swatch.label}`}
                    aria-pressed={active}
                    title={swatch.label}
                    className="pressable w-3.5 h-3.5 rounded-full border border-white cursor-pointer"
                    style={{
                      backgroundColor: swatch.hex,
                      boxShadow: active ? '0 0 0 1.5px #18181b' : '0 0 0 1px rgba(15,23,42,0.18)',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={addColumn}
            aria-label="Add table column"
            className="pressable flex items-center gap-1 px-2 py-1 rounded-[6px] bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
          >
            <Plus className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" /> Col
          </button>
          <button
            type="button"
            onClick={addRow}
            aria-label="Add table row"
            className="pressable flex items-center gap-1 px-2 py-1 rounded-[6px] bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
          >
            <Plus className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" /> Row
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete table"
            title="Delete table"
            className="pressable p-1 rounded-[6px] text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Render Table */}
      <div className="overflow-x-auto scroll-contain">
        <table className="w-full border-collapse text-left text-xs sm:text-sm tabular-nums">
          <thead>
            <tr style={{ backgroundColor: style.headerBg, color: style.headerTextColor }}>
              {headers.map((h, colIdx) => (
                <th
                  key={colIdx}
                  className="p-2.5 font-semibold border-b border-slate-300 relative group/th"
                >
                  <input
                    type="text"
                    aria-label={`Column ${colIdx + 1} header`}
                    value={h}
                    onChange={(e) => handleHeaderChange(colIdx, e.target.value)}
                    className="w-full bg-transparent rounded-[4px] px-1 pr-5"
                    style={{ color: style.headerTextColor }}
                  />
                  {headers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeColumn(colIdx)}
                      aria-label={`Delete column ${colIdx + 1}`}
                      title="Delete column"
                      className="pressable absolute top-1.5 right-1.5 opacity-0 group-hover/th:opacity-100 group-focus-within/th:opacity-100 p-0.5 rounded-[4px] text-white/80 hover:text-white cursor-pointer transition-opacity duration-150"
                    >
                      <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </th>
              ))}
              {rows.length > 1 && <th className="w-7 p-1 border-b border-slate-300" aria-label="Row actions" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => {
              const isZebraRow = style.zebra && rowIdx % 2 === 1;
              return (
                <tr
                  key={rowIdx}
                  className={`border-b border-slate-200 last:border-b-0 transition-colors duration-150 group/tr ${
                    isZebraRow ? 'bg-slate-50/80' : 'bg-white'
                  }`}
                >
                  {row.map((cell, colIdx) => (
                    <td key={colIdx} className="p-2 border-r border-slate-200 last:border-r-0">
                      <input
                        type="text"
                        aria-label={`Row ${rowIdx + 1}, column ${colIdx + 1}`}
                        value={cell}
                        onChange={(e) => handleCellChange(rowIdx, colIdx, e.target.value)}
                        className="w-full bg-transparent rounded-[4px] px-1 text-zinc-800"
                      />
                    </td>
                  ))}
                  {rows.length > 1 && (
                    <td className="w-7 p-1 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(rowIdx)}
                        aria-label={`Delete row ${rowIdx + 1}`}
                        title="Delete row"
                        className="pressable opacity-0 group-hover/tr:opacity-100 group-focus-within/tr:opacity-100 p-1 rounded-[4px] text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-opacity duration-150"
                      >
                        <X className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
