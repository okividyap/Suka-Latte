import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { OUTLET_CONFIG } from '../../data/seedData';
import { ShieldCheck, Search, Clock, User, Filter } from 'lucide-react';

export default function AuditLogViewer() {
  const { auditLogs } = useApp();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = auditLogs.filter(log =>
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.actor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.details.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-stone-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
              Audit Trail Log Aktivitas
            </h1>
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
              PRD Section 3.1 &amp; 9.2
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Pencatatan 100% perubahan penting: repeat order, konfirmasi, pembatalan, pembayaran, dan stok.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Cari aksi, staf, rincian..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 uppercase font-black tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5">Waktu (WITA)</th>
                <th className="p-3.5">Pelaku (Actor)</th>
                <th className="p-3.5">Aksi (Action)</th>
                <th className="p-3.5">Entitas</th>
                <th className="p-3.5">Rincian Perubahan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 font-sans">
              {filteredLogs.map(log => {
                const timeStr = new Date(log.created_at).toLocaleTimeString('id-ID', {
                  timeZone: OUTLET_CONFIG.timezone,
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit'
                }) + ' WITA';

                return (
                  <tr key={log.id} className="hover:bg-stone-50 transition">
                    <td className="p-3.5 font-mono text-stone-500 whitespace-nowrap">{timeStr}</td>
                    <td className="p-3.5 font-bold text-stone-900 whitespace-nowrap">
                      <div className="flex items-center space-x-1.5">
                        <User className="w-3.5 h-3.5 text-stone-400" />
                        <span>{log.actor_name}</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="text-[10px] font-black bg-stone-100 text-stone-800 px-2 py-0.5 rounded font-mono">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-stone-500">{log.entity_type}</td>
                    <td className="p-3.5 text-stone-700 leading-relaxed">{log.details}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
