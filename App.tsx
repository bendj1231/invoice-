
import React, { useState, useRef, useCallback } from 'react';
import { InvoiceElement, ElementType, InvoiceItem } from './types';
import DraggableElement from './components/DraggableElement';
import EditorPanel from './components/EditorPanel';
import { generateInvoiceDraft } from './services/geminiService';

type EditorMode = 'edit' | 'view';

const INITIAL_ELEMENTS: InvoiceElement[] = [
  {
    id: 'header-bar',
    type: 'text',
    x: 0,
    y: 0,
    width: 100,
    content: '[BG:#01579b] AJBC INVOICE - Benjamin Bowler',
    style: { fontSize: 32, fontWeight: 'bold', color: '#ffffff', textAlign: 'center' }
  },
  {
    id: 'invoice-date-large',
    type: 'text',
    x: 0,
    y: 12,
    width: 100,
    content: 'Invoice Date: February 13 26',
    style: { fontSize: 20, fontWeight: 'bold', color: '#000', textAlign: 'center' }
  },
  {
    id: 'created-by',
    type: 'text',
    x: 0,
    y: 18,
    width: 100,
    content: 'Created by Benjamin Bowler',
    style: { fontSize: 12, fontWeight: 'medium', color: '#444', textAlign: 'center' }
  },
  {
    id: 'recipient-details',
    type: 'text',
    x: 0,
    y: 24,
    width: 100,
    content: 'Recipient: Andrew Bowler',
    style: { fontSize: 14, fontWeight: 'bold', color: '#000', textAlign: 'center' }
  },
  {
    id: 'draft-email',
    type: 'text',
    x: 5,
    y: 30,
    width: 90,
    content: 'Dear AJBC,\n\nHere is the invoice below regarding the Pilot Ground Instructor Course.',
    style: { fontSize: 12, fontWeight: '400', color: '#333', textAlign: 'left' }
  },
  {
    id: 'exchange-rate-info',
    type: 'text',
    x: 5,
    y: 38,
    width: 90,
    content: '[BG:#f8fafc] DATA INFORMATION: Current Exchange Rate 1.00 AED = 15.25 PHP (Philippine Peso)',
    style: { fontSize: 9, fontWeight: 'bold', color: '#64748b', textAlign: 'left' }
  },
  {
    id: 'main-table',
    type: 'table',
    x: 0,
    y: 45,
    width: 100,
    content: {
      items: [
        { 
          id: '1', 
          description: 'Pilot Ground Instructor Course\nProfessional Certification Training\nCourse Reference: PGIC-2025-02', 
          quantity: 1, 
          price: 113.33, 
          priceSec: 1728.28 // Manual input value for PHP
        },
      ],
      showTotal: true,
      taxRate: 5,
      enableDualCurrency: true,
      secondaryCurrency: 'PHP',
      exchangeRate: 15.25
    }
  },
  {
    id: 'footer-notes-en',
    type: 'text',
    x: 5,
    y: 88,
    width: 45,
    content: 'Thank you for your business.\nRefer to our Terms and Conditions on our website.\nWM pilot group\nPO Box 0000, Dubai, UAE\nCall Centre: +639670481890',
    style: { fontSize: 7, color: '#666' }
  },
  {
    id: 'footer-notes-ar',
    type: 'text',
    x: 55,
    y: 88,
    width: 40,
    content: 'شكرا لتعاملكم معنا\nراجع الشروط والأحكام الخاصة بنا على موقعنا\nمجموعة دبليو إم بايلوت\nصندوق بريد 0000، دبي، الامارات العربية المتحدة\nالرقم المجاني +639670481890',
    style: { fontSize: 7, textAlign: 'right', color: '#666' }
  }
];

const App: React.FC = () => {
  const [elements, setElements] = useState<InvoiceElement[]>(INITIAL_ELEMENTS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [currency, setCurrency] = useState('AED');
  const [isGenerating, setIsGenerating] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<EditorMode>('edit');
  
  const canvasRef = useRef<HTMLDivElement>(null);

  const addElement = (type: ElementType) => {
    if (mode === 'view') return;
    const id = Date.now().toString();
    let newElement: InvoiceElement;

    switch (type) {
      case 'text':
        newElement = { id, type, x: 10, y: 10, width: 30, content: 'New Text Block', style: { fontSize: 14 } };
        break;
      case 'image':
        newElement = { id, type, x: 10, y: 10, content: 'https://picsum.photos/200/100', width: 20 };
        break;
      case 'table':
        newElement = { 
          id, type, x: 0, y: 30, width: 100,
          content: { 
            items: [{ id: '1', description: 'New Product', quantity: 1, price: 0, priceSec: 0 }], 
            showTotal: true, 
            taxRate: 5,
            enableDualCurrency: true,
            secondaryCurrency: 'PHP',
            exchangeRate: 15.25
          } 
        };
        break;
      case 'divider':
        newElement = { id, type, x: 0, y: 20, width: 100, content: null };
        break;
      case 'signature':
        newElement = { id, type, x: 70, y: 80, width: 25, content: "Authorized Signature" };
        break;
      default:
        return;
    }

    setElements([...elements, newElement]);
    setSelectedId(id);
    setIsEditorOpen(true);
  };

  const updateElement = useCallback((id: string, updates: Partial<InvoiceElement>) => {
    setElements(prev => prev.map(el => {
      if (el.id === id) {
        const updated = { ...el, ...updates };
        if (updated.width !== undefined && updated.x + updated.width > 100) {
           updated.x = Math.max(0, 100 - updated.width);
        }
        return updated;
      }
      return el;
    }));
  }, []);

  const deleteElement = (id: string) => {
    setElements(elements.filter(el => el.id !== id));
    setSelectedId(null);
    setIsEditorOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const id = Date.now().toString();
        const newElement: InvoiceElement = {
          id,
          type: 'image',
          x: 5,
          y: 5,
          content: event.target?.result as string,
          width: 20
        };
        setElements([...elements, newElement]);
        setSelectedId(id);
        setIsEditorOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAIGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const data = await generateInvoiceDraft(prompt);
      const newElements: InvoiceElement[] = data.elements.map((el: any, i: number) => {
        const width = el.width || (el.type === 'table' ? 100 : 30);
        const x = Math.min(el.x, 100 - width);
        return {
          id: `ai-${Date.now()}-${i}`,
          type: el.type,
          x: Math.max(0, x),
          y: Math.max(0, el.y),
          width: width,
          content: el.type === 'table' ? { 
            items: el.tableData ? el.tableData.map((it: any) => ({ ...it, id: Math.random().toString(), priceSec: 0 })) : [{ id: '1', description: 'Item', quantity: 1, price: 100, priceSec: 0 }], 
            showTotal: true, 
            taxRate: 5 
          } : el.content,
          style: el.style || { fontSize: 14 },
        };
      });
      setElements(newElements);
    } catch (error) {
      console.error("Failed to generate:", error);
    } finally {
      setIsGenerating(false);
      setPrompt('');
    }
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (mode === 'edit' && e.target === e.currentTarget && !isEditorOpen) {
      setSelectedId(null);
    }
  };

  const selectedElement = elements.find(el => el.id === selectedId) || null;

  return (
    <div className="flex flex-col h-screen bg-[#e2e8f0] overflow-hidden font-sans">
      <header className="bg-white border-b border-slate-300 px-4 py-2 flex items-center justify-between no-print shadow-md z-[70]">
        <div className="flex items-center gap-3">
          <div className="bg-[#01579b] p-2 rounded-xl">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-lg font-black text-slate-900 tracking-tight leading-none">VisiInvoice</h1>
          </div>
          
          <div className="ml-4 flex items-center bg-slate-100 rounded-lg p-1 shadow-inner">
            <button 
              onClick={() => { setMode('edit'); setIsEditorOpen(false); }}
              className={`px-3 py-1 rounded text-xs font-bold transition-all ${mode === 'edit' ? 'bg-white shadow text-blue-600' : 'text-slate-400'}`}
            >
              Edit
            </button>
            <button 
              onClick={() => { setMode('view'); setIsEditorOpen(false); setSelectedId(null); }}
              className={`px-3 py-1 rounded text-xs font-bold transition-all ${mode === 'view' ? 'bg-white shadow text-blue-600' : 'text-slate-400'}`}
            >
              Preview
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-1 justify-end max-w-xl">
          {mode === 'edit' && (
            <div className="relative flex items-center bg-slate-100 border border-slate-200 rounded-2xl px-3 py-1.5 transition-all w-full max-w-sm focus-within:ring-2 focus-within:ring-blue-100">
              <input 
                className="bg-transparent border-none focus:ring-0 text-xs w-full text-slate-700 font-medium placeholder-slate-400"
                placeholder="Suggest layout..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAIGenerate()}
              />
              <button 
                onClick={handleAIGenerate}
                disabled={isGenerating}
                className={`ml-2 p-1.5 rounded-xl transition-all ${isGenerating ? 'animate-pulse bg-slate-300' : 'bg-[#01579b] text-white hover:scale-110 active:scale-95'}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </button>
            </div>
          )}

          <button 
            onClick={() => window.print()} 
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-2xl hover:bg-black transition-all text-xs font-bold shadow-lg"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Print</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {mode === 'edit' && (
          <aside className="no-print bg-white border-t md:border-t-0 md:border-r border-slate-300 flex md:flex-col items-center justify-around md:justify-start py-4 md:py-10 px-4 md:px-0 gap-4 md:gap-10 z-40 order-last md:order-first w-full md:w-24 shadow-xl">
            <button onClick={() => addElement('text')} className="flex flex-col items-center gap-1.5 group">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl group-active:scale-90 transition-all border border-blue-100 shadow-sm group-hover:bg-[#01579b] group-hover:text-white group-hover:shadow-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5L6 9v3m4-7L8.5 7M7 19l-4-4m0 0l4-4m-4 4h18" /></svg>
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-blue-600">Text</span>
            </button>

            <button onClick={() => addElement('table')} className="flex flex-col items-center gap-1.5 group">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl group-active:scale-90 transition-all border border-purple-100 shadow-sm group-hover:bg-[#8e24aa] group-hover:text-white group-hover:shadow-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-purple-600">Table</span>
            </button>

            <button onClick={() => addElement('signature')} className="flex flex-col items-center gap-1.5 group">
              <div className="p-3 bg-slate-50 text-slate-600 rounded-2xl group-active:scale-90 transition-all border border-slate-200 shadow-sm group-hover:bg-slate-800 group-hover:text-white group-hover:shadow-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-slate-800">Sign</span>
            </button>

            <label className="flex flex-col items-center gap-1.5 group cursor-pointer">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-active:scale-90 transition-all border border-emerald-100 shadow-sm group-hover:bg-emerald-600 group-hover:text-white group-hover:shadow-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-emerald-600">Logo</span>
              <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
            </label>
          </aside>
        )}

        <main 
          className={`flex-1 overflow-auto bg-[#cbd5e1] flex flex-col items-center no-scrollbar relative transition-all duration-300 ${mode === 'view' ? 'bg-[#f1f5f9]' : ''}`}
        >
          <div className="w-full h-fit flex justify-center pb-32 pt-4 px-4 sm:px-0" onClick={handleCanvasClick}>
             <div 
              ref={canvasRef}
              className={`invoice-canvas relative overflow-hidden transition-all duration-500 ${mode === 'view' ? 'shadow-2xl' : ''}`}
            >
              <div className={`absolute inset-0 opacity-[0.03] pointer-events-none no-print transition-opacity ${mode === 'view' ? 'opacity-0' : ''}`} 
                style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '40px 40px' }} 
              />
              
              <div className="print-area relative w-full h-full">
                {elements.map((element) => (
                  <DraggableElement 
                    key={element.id}
                    element={element}
                    isSelected={selectedId === element.id}
                    onSelect={setSelectedId}
                    onUpdate={updateElement}
                    canvasRef={canvasRef}
                    currency={currency}
                    isEditable={mode === 'edit'}
                    isDraggingDisabled={isEditorOpen}
                  />
                ))}
              </div>
            </div>
          </div>

          {mode === 'edit' && selectedId && !isEditorOpen && (
             <div className="fixed bottom-24 md:bottom-12 left-1/2 -translate-x-1/2 z-50 animate-bounce no-print">
                <button 
                  onClick={() => setIsEditorOpen(true)}
                  className="bg-blue-600 text-white px-8 py-3 rounded-full shadow-2xl font-bold text-sm flex items-center gap-2 hover:bg-blue-700 active:scale-95 transition-all ring-4 ring-white"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" /></svg>
                  Edit Element Details
                </button>
             </div>
          )}
        </main>

        {isEditorOpen && (
          <div 
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[55] no-print transition-opacity duration-300"
            onClick={() => setIsEditorOpen(false)}
          />
        )}

        <aside className={`
          no-print bg-white border-l border-slate-300 shadow-2xl overflow-y-auto z-[60]
          fixed bottom-0 right-0 left-0 md:left-auto md:top-0 md:w-[450px] h-[80vh] md:h-full transition-transform duration-500 ease-in-out transform
          ${isEditorOpen ? 'translate-y-0 translate-x-0' : 'translate-y-full md:translate-y-0 md:translate-x-full'}
        `}>
          <div className="flex flex-col items-center py-3 border-b border-slate-100 bg-white sticky top-0 z-10" onClick={() => setIsEditorOpen(false)}>
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mb-2 md:hidden" />
            <div className="flex items-center justify-between w-full px-6">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {isEditorOpen ? 'Active Editor' : ''}
              </span>
              <button 
                onClick={() => setIsEditorOpen(false)}
                className="text-slate-400 hover:text-slate-900 transition-colors p-2 rounded-full hover:bg-slate-50"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          </div>

          <EditorPanel 
            element={selectedElement}
            onUpdate={updateElement}
            onDelete={deleteElement}
          />
        </aside>
      </div>
    </div>
  );
};

export default App;
