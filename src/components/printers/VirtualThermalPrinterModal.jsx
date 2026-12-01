import React, { useState } from 'react';
import { X, Printer, Copy, Check, Download, ExternalLink } from 'lucide-react';
import { printService } from '../../services/printService';

export default function VirtualThermalPrinterModal({ ticket, onClose }) {
  if (!ticket) return null;

  const [copied, setCopied] = useState(false);
  const [showHexDump, setShowHexDump] = useState(false);

  const escposBuffer = printService.createEscPosBuffer(ticket.content);

  const handleCopyText = () => {
    navigator.clipboard.writeText(ticket.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleBrowserPrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>${ticket.type} - ${ticket.tableName}</title>
          <style>
            body { font-family: 'Courier New', monospace; font-size: 13px; margin: 0; padding: 10px; width: ${ticket.paperWidth === '58mm' ? '58mm' : '80mm'}; }
            pre { margin: 0; white-space: pre-wrap; word-break: break-all; }
          </style>
        </head>
        <body>
          <pre>${ticket.content}</pre>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Convert buffer to readable hex view
  const hexView = Array.from(escposBuffer)
    .slice(0, 120)
    .map(b => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] border border-slate-700">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between text-white">
          <div className="flex items-center space-x-2">
            <Printer className="w-5 h-5 text-orange-400" />
            <div>
              <h3 className="font-bold text-sm">Visual Thermal Receipt ({ticket.paperWidth})</h3>
              <p className="text-[11px] text-slate-400">
                Target: {ticket.targetPrinter?.name || 'Thermal Printer'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Paper Simulation Body */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col items-center bg-slate-950">
          <div className={`bg-white text-slate-900 shadow-2xl rounded-sm p-4 relative font-receipt text-xs leading-relaxed transition-all ${
            ticket.paperWidth === '58mm' ? 'w-64' : 'w-80'
          }`}>
            {/* Top Paper Tear Decoration */}
            <div className="receipt-tear-top absolute -top-2 left-0 right-0" />

            {/* Receipt Text */}
            <pre className="font-receipt whitespace-pre-wrap select-all font-semibold">
              {ticket.content}
            </pre>

            {/* Bottom Paper Tear Decoration */}
            <div className="receipt-tear-bottom absolute -bottom-2 left-0 right-0" />
          </div>

          {/* Hex Dump Toggle */}
          <div className="mt-6 w-full text-left space-y-1">
            <button
              onClick={() => setShowHexDump(!showHexDump)}
              className="text-[11px] text-slate-400 hover:text-slate-200 underline font-mono"
            >
              {showHexDump ? '▾ Sembunyikan ESC/POS Byte Buffer' : '▸ Lihat Byte Buffer ESC/POS (Hardware Output)'}
            </button>
            {showHexDump && (
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-[10px] font-mono text-emerald-400 break-all leading-normal">
                <span className="text-slate-400 block mb-1">Preview 120 Bytes Pertama:</span>
                {hexView} ... ({escposBuffer.length} bytes total)
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-850 border-t border-slate-800 flex items-center justify-between space-x-3">
          <button
            onClick={handleCopyText}
            className="px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl flex items-center space-x-1.5 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
          </button>

          <button
            onClick={handleBrowserPrint}
            className="flex-1 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-extrabold py-2 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md transition"
          >
            <Printer className="w-4 h-4" />
            <span>Tes Cetak Browser</span>
          </button>
        </div>
      </div>
    </div>
  );
}
