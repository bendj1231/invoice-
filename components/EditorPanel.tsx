import React from 'react';
import { InvoiceElement, InvoiceItem } from '../types';
import { improveText } from '../services/geminiService';

interface EditorPanelProps {
  element: InvoiceElement | null;
  onUpdate: (id: string, updates: Partial<InvoiceElement>) => void;
  onDelete: (id: string) => void;
}

const PropRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid grid-cols-[120px_1fr] gap-4 items-center py-2">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</label>
    <div className="w-full">{children}</div>
  </div>
);

const EditorPanel: React.FC<EditorPanelProps> = ({ element, onUpdate, onDelete }) => {
  if (!element) {
    return (
      <div className="p-12 text-slate-400 text-center flex flex-col items-center justify-center h-full">
        <div className="bg-slate-50 p-8 rounded-full mb-6 ring-8 ring-slate-50/50">
          <svg className="w-12 h-12 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
        </div>
        <p className="text-base font-bold text-slate-600">No Element Selected</p>
      </div>
    );
  }

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    onUpdate(element.id, { content: e.target.value });
  };

  const handleTableItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    if (element.type !== 'table') return;
    const newItems = [...element.content.items];
    newItems[index] = { ...newItems[index], [field]: value };
    onUpdate(element.id, { content: { ...element.content, items: newItems } });
  };

  const addTableItem = () => {
    if (element.type !== 'table') return;
    const newItem: InvoiceItem = { id: Date.now().toString(), description: 'New Service Item', quantity: 1, price: 0, priceSec: 0 };
    onUpdate(element.id, { content: { ...element.content, items: [...element.content.items, newItem] } });
  };

  const removeTableItem = (index: number) => {
    if (element.type !== 'table') return;
    const newItems = element.content.items.filter((_: any, i: number) => i !== index);
    onUpdate(element.id, { content: { ...element.content, items: newItems } });
  };

  return (
    <div className="p-6 space-y-8 bg-white h-full overflow-y-auto no-scrollbar pb-32">
      <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-2">
        <h3 className="text-xl font-black text-slate-900 tracking-tight capitalize">{element.type} Settings</h3>
        <button onClick={() => onDelete(element.id)} className="text-rose-500 hover:bg-rose-50 p-2 rounded-xl transition-all">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>

      {element.type === 'text' && (
        <div className="space-y-4">
          <textarea
            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-blue-100 text-sm font-medium text-black h-32 resize-none transition-all shadow-inner"
            value={element.content}
            onChange={handleTextChange}
          />
          <PropRow label="Font Size">
            <input type="number" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm font-bold" value={element.style?.fontSize || 14} onChange={(e) => onUpdate(element.id, { style: { ...element.style, fontSize: parseInt(e.target.value) } })} />
          </PropRow>
        </div>
      )}

      {element.type === 'table' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-slate-50 pb-2">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Line Items</h4>
            <button onClick={addTableItem} className="text-[10px] font-black bg-slate-900 text-white px-3 py-1.5 rounded-lg">+ ADD ITEM</button>
          </div>
          
          <div className="space-y-4">
            {element.content.items.map((item: InvoiceItem, idx: number) => (
              <div key={item.id} className="group relative bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all space-y-3 shadow-sm">
                <button onClick={() => removeTableItem(idx)} className="absolute -top-2 -right-2 bg-white text-rose-500 rounded-full shadow-lg border border-slate-100 p-1 opacity-0 group-hover:opacity-100 transition-all z-10">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                
                <div className="w-full">
                  <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block">Description (Multi-line)</label>
                  <textarea 
                    className="w-full text-[11px] font-bold text-black p-2.5 bg-white border border-slate-100 rounded-xl focus:ring-2 focus:ring-blue-100 shadow-sm resize-none h-24" 
                    value={item.description} 
                    onChange={(e) => handleTableItemChange(idx, 'description', e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block">Qty</label>
                    <input type="number" className="w-full text-[11px] font-bold text-black p-2 bg-white border border-slate-100 rounded-lg text-center" value={item.quantity} onChange={(e) => handleTableItemChange(idx, 'quantity', parseFloat(e.target.value))} />
                  </div>
                  <div>
                    <label className="text-[8px] font-black text-blue-500 uppercase mb-1 block">AED Unit</label>
                    <input type="number" className="w-full text-[11px] font-bold text-blue-700 p-2 bg-blue-50/30 border border-blue-100 rounded-lg text-right" value={item.price} onChange={(e) => handleTableItemChange(idx, 'price', parseFloat(e.target.value))} />
                  </div>
                  {element.content.enableDualCurrency && (
                    <div>
                      <label className="text-[8px] font-black text-purple-500 uppercase mb-1 block">{element.content.secondaryCurrency || 'PHP'} Unit</label>
                      <input type="number" className="w-full text-[11px] font-bold text-purple-700 p-2 bg-purple-50/30 border border-purple-100 rounded-lg text-right" value={item.priceSec || 0} onChange={(e) => handleTableItemChange(idx, 'priceSec', parseFloat(e.target.value))} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 space-y-4 shadow-inner">
             <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200 pb-2">Global Table Settings</h5>
             <PropRow label="Secondary Currency">
               <input className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold uppercase" value={element.content.secondaryCurrency || 'PHP'} onChange={(e) => onUpdate(element.id, { content: { ...element.content, secondaryCurrency: e.target.value.toUpperCase() } })} maxLength={3} />
             </PropRow>
             <PropRow label="Exchange Rate">
               <input type="number" step="0.0001" className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold" value={element.content.exchangeRate || 1} onChange={(e) => onUpdate(element.id, { content: { ...element.content, exchangeRate: parseFloat(e.target.value) } })} />
             </PropRow>
             <div className="flex gap-2">
                <button onClick={() => onUpdate(element.id, { content: { ...element.content, enableDualCurrency: !element.content.enableDualCurrency } })} className={`flex-1 py-2 text-[10px] font-black rounded-xl border transition-all ${element.content.enableDualCurrency ? 'bg-purple-600 text-white' : 'bg-white text-slate-400'}`}>
                  {element.content.enableDualCurrency ? 'DUAL CURRENCY ON' : 'DUAL CURRENCY OFF'}
                </button>
                <button onClick={() => onUpdate(element.id, { content: { ...element.content, showTotal: !element.content.showTotal } })} className={`flex-1 py-2 text-[10px] font-black rounded-xl border transition-all ${element.content.showTotal ? 'bg-blue-600 text-white' : 'bg-white text-slate-400'}`}>
                  {element.content.showTotal ? 'TOTALS ON' : 'TOTALS OFF'}
                </button>
             </div>
          </div>
        </div>
      )}

      {element.type === 'signature' && (
        <PropRow label="Signer Title">
          <input className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm font-bold" value={element.content} onChange={handleTextChange} />
        </PropRow>
      )}

      {element.type === 'image' && (
        <PropRow label="Width %">
          <input type="range" min="5" max="100" value={element.width || 30} onChange={(e) => onUpdate(element.id, { width: parseInt(e.target.value) })} className="w-full" />
        </PropRow>
      )}
    </div>
  );
};

export default EditorPanel;