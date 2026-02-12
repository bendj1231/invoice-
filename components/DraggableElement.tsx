import React, { useState, useRef, useEffect } from 'react';
import { InvoiceElement, InvoiceItem } from '../types';

interface DraggableElementProps {
  element: InvoiceElement;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onUpdate: (id: string, updates: Partial<InvoiceElement>) => void;
  canvasRef: React.RefObject<HTMLDivElement>;
  currency: string;
  isEditable?: boolean;
  isDraggingDisabled?: boolean;
}

const DraggableElement: React.FC<DraggableElementProps> = ({ 
  element, 
  isSelected, 
  onSelect, 
  onUpdate, 
  canvasRef,
  currency,
  isEditable = true,
  isDraggingDisabled = false
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const elementStartPos = useRef({ x: 0, y: 0 });

  const startDrag = (clientX: number, clientY: number) => {
    if (!isEditable || isDraggingDisabled) return;
    onSelect(element.id);
    setIsDragging(true);
    dragStartPos.current = { x: clientX, y: clientY };
    elementStartPos.current = { x: element.x, y: element.y };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!isEditable) return;
    e.stopPropagation();
    startDrag(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isEditable) return;
    e.stopPropagation();
    const touch = e.touches[0];
    startDrag(touch.clientX, touch.clientY);
  };

  useEffect(() => {
    const handleMove = (clientX: number, clientY: number) => {
      if (!isDragging || !canvasRef.current || !isEditable || isDraggingDisabled) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const dx = ((clientX - dragStartPos.current.x) / rect.width) * 100;
      const dy = ((clientY - dragStartPos.current.y) / rect.height) * 100;

      const elementWidth = element.width || 0;
      const maxPossibleX = 100 - elementWidth;

      onUpdate(element.id, {
        x: Math.max(0, Math.min(maxPossibleX, elementStartPos.current.x + dx)),
        y: Math.max(0, Math.min(99, elementStartPos.current.y + dy))
      });
    };

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (isDragging) {
        e.preventDefault();
        const touch = e.touches[0];
        handleMove(touch.clientX, touch.clientY);
      }
    };

    const handleEnd = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', handleEnd);
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', handleEnd);
    }

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging, canvasRef, element.id, onUpdate, isEditable, isDraggingDisabled, element.width]);

  const renderContent = () => {
    switch (element.type) {
      case 'text':
        const contentStr = element.content as string;
        const hasBg = contentStr.startsWith('[BG:');
        const bgColor = hasBg ? contentStr.split(']')[0].replace('[BG:', '') : 'transparent';
        const displayContent = hasBg ? contentStr.split(']').slice(1).join(']') : contentStr;

        return (
          <div 
            style={{ 
              fontSize: `${element.style?.fontSize || 12}px`,
              fontWeight: element.style?.fontWeight || '400',
              textAlign: element.style?.textAlign || 'left',
              color: element.style?.color || '#000',
              lineHeight: '1.4',
              backgroundColor: bgColor,
              padding: hasBg ? '1.5rem 1rem' : '0',
              width: '100%',
              boxSizing: 'border-box',
              overflowWrap: 'break-word',
              wordBreak: 'break-word'
            }}
            className="whitespace-pre-wrap outline-none border-none w-full"
          >
            {displayContent}
          </div>
        );
      case 'image':
        return (
          <img 
            src={element.content} 
            alt="Invoice element" 
            className="max-w-full pointer-events-none select-none block"
            style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
          />
        );
      case 'table':
        const items = (element.content.items as InvoiceItem[]) || [];
        const isDual = element.content.enableDualCurrency;
        const secCurrency = element.content.secondaryCurrency || 'PHP';
        const rate = element.content.exchangeRate || 1;
        
        let subtotal = 0;
        let subtotalSec = 0;
        
        const rows = items.map((item, idx) => {
          const taxableAmt = item.quantity * item.price;
          
          // Use manual secondary price if set, otherwise use exchange rate
          const taxableAmtSec = (item.priceSec && item.priceSec > 0) 
            ? item.quantity * item.priceSec 
            : taxableAmt * rate;
          
          const payableAmt = taxableAmt;
          
          subtotal += taxableAmt;
          subtotalSec += taxableAmtSec;

          return (
            <tr key={item.id || idx} className="border-b border-gray-200">
              <td className={`px-1 py-3 border-r border-gray-200 text-[9px] text-gray-800 font-medium text-center`}>10163709</td>
              <td className={`px-2 py-3 border-r border-gray-200 text-[9px] text-gray-800 break-words leading-tight font-medium whitespace-pre-wrap`}>
                {item.description}
              </td>
              <td className={`px-1 py-3 border-r border-gray-200 text-center text-[9px] text-gray-800 tabular-nums`}>{item.quantity}</td>
              <td className={`px-1 py-3 border-r border-gray-200 text-right text-[9px] text-gray-800 tabular-nums`}>{item.price.toFixed(2)}</td>
              <td className={`px-2 py-3 ${isDual ? 'border-r border-gray-200' : ''} text-right font-bold text-[9px] text-gray-900 tabular-nums`}>{payableAmt.toFixed(2)}</td>
              {isDual && (
                 <td className="px-2 py-3 text-right font-bold text-[9px] text-gray-900 tabular-nums">{taxableAmtSec.toFixed(2)}</td>
              )}
            </tr>
          );
        });

        const grandTotal = subtotal;
        const grandTotalSec = subtotalSec;

        // Column widths configuration
        const colWidths = isDual 
          ? ['10%', '30%', '10%', '10%', '20%', '20%'] 
          : ['15%', '45%', '10%', '15%', '15%'];

        return (
          <div className="w-full bg-white">
            <div className="w-full overflow-hidden">
              <table className="w-full text-left text-sm border-collapse table-fixed border border-gray-200">
                <thead>
                  <tr className="bg-[#7b1161] text-white">
                    <th style={{ width: colWidths[0] }} className="px-1 py-3 text-[8px] font-bold border-r border-white/20 uppercase text-center">Item No.</th>
                    <th style={{ width: colWidths[1] }} className="px-2 py-3 text-[8px] font-bold border-r border-white/20 uppercase text-center leading-tight">Product Description</th>
                    <th style={{ width: colWidths[2] }} className="px-1 py-3 text-[8px] font-bold border-r border-white/20 text-center uppercase">Qty.</th>
                    <th style={{ width: colWidths[3] }} className="px-1 py-3 text-[8px] font-bold border-r border-white/20 text-right uppercase leading-tight">Unit<br/>Price</th>
                    <th style={{ width: colWidths[4] }} className={`px-2 py-3 text-[8px] font-bold ${isDual ? 'border-r border-white/20' : ''} text-right uppercase leading-tight`}>Amount<br/>({currency})</th>
                    {isDual && (
                      <th style={{ width: colWidths[5] }} className="px-2 py-3 text-[8px] font-bold text-right uppercase leading-tight">Amount<br/>({secCurrency})</th>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {rows.length > 0 ? rows : (
                    <tr>
                      <td colSpan={isDual ? 6 : 5} className="px-3 py-6 text-center text-gray-300 italic text-xs">No items</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {element.content.showTotal && (
              <div className="flex flex-col">
                <div className="w-full border-x border-b border-gray-200">
                  {/* Total Amount Row */}
                  <div className="flex bg-[#f5f5f5] border-b border-gray-200 h-10 items-center px-4">
                    <div className="flex-[4] text-[10px] text-gray-800 font-bold uppercase">Total Amount</div>
                    <div className="flex-1 text-right text-[10px] font-bold text-gray-500 tabular-nums">{subtotal.toFixed(2)}</div>
                  </div>
                  {/* Grand Total Row */}
                  <div className="flex bg-[#e8e8e8] h-12 items-center px-4">
                    <div className="flex-[4] text-[11px] font-black text-slate-900 uppercase">Total Invoice Value ({currency})</div>
                    <div className="flex-1 text-right text-[13px] font-black text-black tabular-nums">{grandTotal.toFixed(2)}</div>
                  </div>
                  {isDual && (
                    <div className="flex bg-[#e8e8e8] h-12 items-center px-4 border-t border-gray-300">
                      <div className="flex-[4] text-[11px] font-black text-slate-900 uppercase">Total Invoice Value ({secCurrency})</div>
                      <div className="flex-1 text-right text-[13px] font-black text-black tabular-nums">{grandTotalSec.toFixed(2)}</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      case 'signature':
        return (
          <div className="flex flex-col items-center min-w-[120px] max-w-full">
            <div className="w-full border-b border-slate-300 h-8 mb-2"></div>
            <div className="text-[9px] font-black text-gray-500 uppercase tracking-widest text-center break-words w-full">
              {element.content || "Authorized Signature"}
            </div>
          </div>
        );
      case 'divider':
        return <div className="h-[1px] w-full bg-slate-200 my-4 no-print" />;
      default:
        return null;
    }
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      className={`absolute transition-all duration-75 ${isEditable && !isDraggingDisabled ? 'cursor-move group ring-offset-2 ring-transparent' : 'cursor-default'} ${isSelected && isEditable ? 'ring-2 ring-blue-500 z-50 shadow-2xl' : isEditable ? 'hover:ring-1 hover:ring-blue-100' : ''}`}
      style={{
        left: `${element.x}%`,
        top: `${element.y}%`,
        zIndex: isSelected ? 50 : 10,
        width: element.width ? `${element.width}%` : (element.type === 'table' ? '100%' : 'auto'),
        maxWidth: '100%',
        boxSizing: 'border-box',
        pointerEvents: isDraggingDisabled ? 'none' : 'auto'
      }}
    >
      <div className="relative w-full overflow-hidden rounded-sm">
        {renderContent()}
        {isSelected && isEditable && !isDraggingDisabled && (
          <div className="absolute -top-7 left-0 bg-blue-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded shadow no-print whitespace-nowrap z-50 uppercase tracking-tighter">
            {element.type}
          </div>
        )}
      </div>
    </div>
  );
};

export default DraggableElement;