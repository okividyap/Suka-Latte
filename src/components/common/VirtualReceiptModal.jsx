import React, { useState } from 'react';
import { X, Printer, Copy, Check, ExternalLink } from 'lucide-react';
import { printGateway } from '../../services/printGateway';

export default function VirtualReceiptModal({ ticket, onClose }) {
  const [copied, setCopied] = useState(false);
  const [showHex, setShowHex] = useState(false);

  if (!ticket) return null;

  const escposBuffer = printGateway.createEscPosBuffer(ticket.content);

  const handleCopy = () => {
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
          <title>${ticket.job_type} - ${ticket.table_code || 'Receipt'}</title>
          <style>
            body { font-family: 'Courier New', monospace; font-size: 13px; margin: 0; padding: 10px; width: 80mm; }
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

  const hexBytes = Array.from(escposBuffer).slice(0, 100).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-stone-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] border border-stone-800">
        {/* Header */}
        <div className="p-4 border-b border-stone-800 flex items-center justify-between text-white">
          <div className="flex items-center space-x-2">
            <Printer className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="font-bold text-sm">Pratinjau Kertas Thermal (80mm ESC/POS)</h3>
              <p className="text-[11px] text-stone-400">
                Stasiun: {ticket.station_id} • Tipe: {ticket.job_type}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center text-stone-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Paper Simulation */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col items-center bg-stone-950">
          <div className="bg-white text-stone-950 shadow-2xl rounded-xs p-4 relative font-receipt text-xs leading-relaxed w-80">
            {/* Top Tear Cut */}
            <div className="receipt-tear-top absolute -top-2 left-0 right-0" />

            {/* Content */}
            <pre className="font-receipt whitespace-pre-wrap select-all font-semibold">
              {ticket.content}
            </pre>

            {/* Bottom Tear Cut */}
            <div className="receipt-tear-bottom absolute -bottom-2 left-0 right-0" />
          </div>

          {/* Hex Preview */}
          <div className="mt-5 w-full text-left space-y-1">
            <button
              onClick={() => setShowHex(!showHex)}
              className="text-[11px] text-stone-400 hover:text-stone-200 underline font-mono"
            >
              {showHex ? '▾ Sembunyikan ESC/POS Hex Buffer' : '▸ Lihat Byte Buffer ESC/POS (Hardware Port 9100)'}
            </button>
            {showHex && (
              <div className="bg-stone-900 p-3 rounded-xl border border-stone-800 text-[10px] font-mono text-emerald-400 break-all leading-normal">
                <span className="text-stone-500 block mb-1">100 Bytes Pertama:</span>
                {hexBytes} ... ({escposBuffer.length} bytes total)
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-900 border-t border-stone-800 flex items-center justify-between space-x-3">
          <button
            onClick={handleCopy}
            className="px-3 py-2 text-xs font-bold bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl flex items-center space-x-1.5 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
          </button>

          <button
            onClick={handleBrowserPrint}
            className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-extrabold py-2 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow transition"
          >
            <Printer className="w-4 h-4" />
            <span>Tes Cetak Browser</span>
          </button>
        </div>
      </div>
    </div>
  );
}
