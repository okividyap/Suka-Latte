// CoffeeFlow POS - Local Print Gateway with PrinterAdapter Interface (PRD Section 7 & 8)
import { OUTLET_CONFIG } from '../data/seedData';

export class PrinterAdapter {
  constructor(config) {
    this.name = config.name;
    this.connectionType = config.connectionType; // 'LAN' or 'WIFI'
    this.ip = config.ip || '192.168.1.200';
    this.port = config.port || 9100;
    this.paperWidth = config.paperWidth || 80;
    this.isOnline = true;
  }

  async send(escposBytes) {
    if (!this.isOnline) {
      throw new Error(`Printer ${this.name} sedang offline/tidak terjangkau.`);
    }
    return { success: true, timestamp: new Date().toISOString() };
  }
}

const STORAGE_GATEWAY_CONFIG = 'coffeeflow_print_gateway_config';

class PrintGatewayService {
  constructor() {
    this.gatewayConfig = this.loadGatewayConfig();
    this.adapters = {
      BAR: new PrinterAdapter(this.gatewayConfig.printers.BAR),
      KITCHEN: new PrinterAdapter(this.gatewayConfig.printers.KITCHEN),
      RECEIPT: new PrinterAdapter(this.gatewayConfig.printers.RECEIPT)
    };

    this.printJobs = this.loadJobs();
  }

  loadGatewayConfig() {
    try {
      const saved = localStorage.getItem(STORAGE_GATEWAY_CONFIG);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      gatewayUrl: import.meta.env.VITE_PRINT_GATEWAY_URL || 'http://sukalatte.id:4000',
      autoSendToBridge: false,
      printers: {
        BAR: {
          name: 'Printer Bar (LAN/Ethernet)',
          connectionType: 'LAN',
          ip: '192.168.1.201',
          port: 9100,
          paperWidth: 80
        },
        KITCHEN: {
          name: 'Printer Kitchen (Wi-Fi/LAN)',
          connectionType: 'WIFI',
          ip: '192.168.1.202',
          port: 9100,
          paperWidth: 80
        },
        RECEIPT: {
          name: 'Printer Kasir Struk (LAN)',
          connectionType: 'LAN',
          ip: '192.168.1.200',
          port: 9100,
          paperWidth: 80
        }
      }
    };
  }

  saveGatewayConfig(newCfg) {
    this.gatewayConfig = newCfg;
    this.adapters = {
      BAR: new PrinterAdapter(newCfg.printers.BAR),
      KITCHEN: new PrinterAdapter(newCfg.printers.KITCHEN),
      RECEIPT: new PrinterAdapter(newCfg.printers.RECEIPT)
    };
    try {
      localStorage.setItem(STORAGE_GATEWAY_CONFIG, JSON.stringify(newCfg));
    } catch (e) {}
    return this.gatewayConfig;
  }

  async checkBridgeHealth() {
    try {
      const res = await fetch(`${this.gatewayConfig.gatewayUrl}/health`, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return { online: true, data };
    } catch (err) {
      return { online: false, error: err.message };
    }
  }

  async sendToBridge(stationKey, content, idempotencyKey) {
    const printer = this.gatewayConfig.printers[stationKey];
    if (!printer) return { ok: false, error: 'Printer tidak ditemukan' };
    try {
      const res = await fetch(`${this.gatewayConfig.gatewayUrl}/api/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          station: stationKey,
          ip: printer.ip,
          port: printer.port,
          content,
          idempotencyKey
        })
      });
      return await res.json();
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async testPhysicalPrinter(stationKey) {
    const printer = this.gatewayConfig.printers[stationKey];
    if (!printer) return { ok: false, error: 'Printer tidak ditemukan' };
    try {
      const res = await fetch(`${this.gatewayConfig.gatewayUrl}/api/test-printer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          station: stationKey,
          ip: printer.ip,
          port: printer.port
        })
      });
      return await res.json();
    } catch (err) {
      return { ok: false, error: `Local Print Gateway tidak aktif di ${this.gatewayConfig.gatewayUrl}. Jalankan: cd print-gateway && node server.js` };
    }
  }

  loadJobs() {
    try {
      const saved = localStorage.getItem('coffeeflow_print_jobs');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  }

  saveJobs() {
    try {
      localStorage.setItem('coffeeflow_print_jobs', JSON.stringify(this.printJobs.slice(0, 150)));
    } catch (e) {}
  }

  formatWitaTime(dateString, tz = OUTLET_CONFIG.timezone) {
    const d = dateString ? new Date(dateString) : new Date();
    return d.toLocaleTimeString('id-ID', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }) + ' WITA';
  }

  formatWitaDateTime(dateString, tz = OUTLET_CONFIG.timezone) {
    const d = dateString ? new Date(dateString) : new Date();
    return d.toLocaleString('id-ID', {
      timeZone: tz,
      dateStyle: 'short',
      timeStyle: 'short'
    }) + ' WITA';
  }

  // Generate Bar Ticket (Drinks only)
  generateBarTicket(order, isReprint = false, outletConfig = OUTLET_CONFIG, itemsSubset = null, isAddon = false) {
    const sourceItems = itemsSubset || order.items;
    const drinkItems = sourceItems.filter(i => i.station_id === 'BAR');
    if (drinkItems.length === 0) return null;

    const cfg = outletConfig || OUTLET_CONFIG;
    const timeStr = this.formatWitaTime(order.confirmed_at || order.submitted_at, cfg.timezone);
    const line = '='.repeat(32);
    const dash = '-'.repeat(32);

    let content = `${line}\n`;
    if (isReprint) {
      content += `       *** [REPRINT / SALINAN] ***     \n`;
    }
    if (isAddon) {
      content += `       *** [TAMBAHAN / ADD-ON] ***     \n`;
    }
    content += `         TIKET PRODUKSI BAR           \n`;
    content += `Outlet: ${cfg.name}\n`;
    content += `TIPE: ${order.order_type === 'TAKEAWAY' ? 'TAKEAWAY (BUNGKUS)' : `DINE-IN (${order.table_code})`}\n`;
    content += `MEJA/NAMA: ${order.table_name}\n`;
    content += `ORDER: #${order.order_number}   v${order.version || 1}   ${timeStr}\n`;
    content += `STAF: ${order.confirmed_by || 'Staf Layanan'}\n`;
    content += `${dash}\n`;
    content += `QTY  ITEM MINUMAN\n`;
    content += `${dash}\n`;

    drinkItems.forEach(item => {
      content += `${item.quantity}x   ${item.product_name}\n`;
      if (item.modifiers && item.modifiers.length > 0) {
        item.modifiers.forEach(mod => {
          content += `     > ${mod.option_name}\n`;
        });
      }
      if (item.item_note) {
        content += `     [CATATAN: ${item.item_note}]\n`;
      }
    });

    content += `${dash}\n`;
    if (order.customer_note) {
      content += `CATATAN ORDER: "${order.customer_note}"\n`;
      content += `${dash}\n`;
    }
    content += `TOTAL MINUMAN: ${drinkItems.reduce((a, b) => a + b.quantity, 0)} CUP\n`;
    content += `STATUS: QUEUED (SIAP DIRACIK)\n`;
    content += `${line}\n`;

    return {
      id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      order_id: order.id,
      order_number: order.order_number,
      table_code: order.table_code,
      station_id: 'BAR',
      job_type: isReprint ? 'REPRINT' : isAddon ? 'ADDON' : 'PRODUCTION',
      status: 'PRINTED',
      content,
      paper_width: 80,
      idempotency_key: `print-bar-${order.id}-v${order.version || 1}${isReprint ? '-rep-' + Date.now() : isAddon ? '-addon-' + Date.now() : ''}`,
      created_at: new Date().toISOString()
    };
  }

  // Generate Kitchen Ticket (Food & snacks only)
  generateKitchenTicket(order, isReprint = false, outletConfig = OUTLET_CONFIG, itemsSubset = null, isAddon = false) {
    const sourceItems = itemsSubset || order.items;
    const foodItems = sourceItems.filter(i => i.station_id === 'KITCHEN');
    if (foodItems.length === 0) return null;

    const cfg = outletConfig || OUTLET_CONFIG;
    const timeStr = this.formatWitaTime(order.confirmed_at || order.submitted_at, cfg.timezone);
    const line = '='.repeat(32);
    const dash = '-'.repeat(32);

    let content = `${line}\n`;
    if (isReprint) {
      content += `       *** [REPRINT / SALINAN] ***     \n`;
    }
    if (isAddon) {
      content += `       *** [TAMBAHAN / ADD-ON] ***     \n`;
    }
    content += `       TIKET PRODUKSI KITCHEN         \n`;
    content += `Outlet: ${cfg.name}\n`;
    content += `TIPE: ${order.order_type === 'TAKEAWAY' ? 'TAKEAWAY (BUNGKUS)' : `DINE-IN (${order.table_code})`}\n`;
    content += `MEJA/NAMA: ${order.table_name}\n`;
    content += `ORDER: #${order.order_number}   v${order.version || 1}   ${timeStr}\n`;
    content += `STAF: ${order.confirmed_by || 'Staf Layanan'}\n`;
    content += `${dash}\n`;
    content += `QTY  ITEM MAKANAN / SNACK\n`;
    content += `${dash}\n`;

    foodItems.forEach(item => {
      content += `${item.quantity}x   ${item.product_name}\n`;
      if (item.modifiers && item.modifiers.length > 0) {
        item.modifiers.forEach(mod => {
          content += `     > ${mod.option_name}\n`;
        });
      }
      if (item.item_note) {
        content += `     [CATATAN: ${item.item_note}]\n`;
      }
    });

    content += `${dash}\n`;
    if (order.customer_note) {
      content += `CATATAN ORDER: "${order.customer_note}"\n`;
      content += `${dash}\n`;
    }
    content += `TOTAL MAKANAN: ${foodItems.reduce((a, b) => a + b.quantity, 0)} PORSI\n`;
    content += `STATUS: QUEUED (SIAP DIMASAK)\n`;
    content += `${line}\n`;

    return {
      id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      order_id: order.id,
      order_number: order.order_number,
      table_code: order.table_code,
      station_id: 'KITCHEN',
      job_type: isReprint ? 'REPRINT' : isAddon ? 'ADDON' : 'PRODUCTION',
      status: 'PRINTED',
      content,
      paper_width: 80,
      idempotency_key: `print-kitchen-${order.id}-v${order.version || 1}${isReprint ? '-rep-' + Date.now() : isAddon ? '-addon-' + Date.now() : ''}`,
      created_at: new Date().toISOString()
    };
  }

  // Generate VOID / CANCEL Ticket for Bar or Kitchen
  generateVoidTicket(order, stationCode, reason, authorizedBy, outletConfig = OUTLET_CONFIG) {
    const stationItems = order.items.filter(i => i.station_id === stationCode);
    if (stationItems.length === 0) return null;

    const cfg = outletConfig || OUTLET_CONFIG;
    const timeStr = this.formatWitaTime(new Date().toISOString(), cfg.timezone);
    const line = '='.repeat(32);
    const dash = '-'.repeat(32);

    let content = `${line}\n`;
    content += `      *** [VOID / DIBATALKAN] ***      \n`;
    content += `       STOP PRODUKSI - ${stationCode}\n`;
    content += `${dash}\n`;
    content += `ORDER: #${order.order_number}   MEJA: ${order.table_code}\n`;
    content += `WAKTU VOID: ${timeStr}\n`;
    content += `OTORISASI: ${authorizedBy || 'Admin'}\n`;
    content += `ALASAN: ${reason || 'Dibatalkan customer'}\n`;
    content += `${dash}\n`;
    stationItems.forEach(item => {
      content += `BATAL ${item.quantity}x ${item.product_name}\n`;
    });
    content += `${line}\n`;
    content += `HARAP HENTIKAN PEMBUATAN ITEM INI!\n`;
    content += `${line}\n`;

    return {
      id: `job-void-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      order_id: order.id,
      order_number: order.order_number,
      table_code: order.table_code,
      station_id: stationCode,
      job_type: 'VOID',
      status: 'PRINTED',
      content,
      paper_width: 80,
      idempotency_key: `void-${stationCode}-${order.id}-${Date.now()}`,
      created_at: new Date().toISOString()
    };
  }

  // Generate Cashier Payment Receipt (Cash settlement / Complimentary / Reprint)
  generateReceiptTicket(order, paymentData = {}, isReprint = false, outletConfig = OUTLET_CONFIG) {
    const cfg = outletConfig || OUTLET_CONFIG;
    const timeStr = this.formatWitaDateTime(paymentData.paid_at || order.completed_at || new Date().toISOString(), cfg.timezone);
    const line = '='.repeat(32);
    const dash = '-'.repeat(32);

    let content = `${line}\n`;
    if (isReprint) {
      content += `       *** [REPRINT STRUK] ***         \n`;
    }
    content += `  ${cfg.name.toUpperCase()}\n`;
    content += `  ${cfg.address}\n`;
    content += `  Telp: ${cfg.phone}\n`;
    content += `${dash}\n`;
    content += `TIPE:  ${order.order_type === 'TAKEAWAY' ? 'TAKEAWAY' : `DINE-IN (${order.table_code})`}\n`;
    content += `MEJA:  ${order.table_name}\n`;
    content += `ORDER: #${order.order_number}  KASIR: ${paymentData.received_by || order.payment?.received_by || 'Kasir'}\n`;
    content += `WAKTU: ${timeStr}\n`;
    content += `${dash}\n`;

    order.items.forEach(item => {
      const lineTotal = item.line_total || (item.unit_price * item.quantity);
      content += `${item.product_name.slice(0, 17).padEnd(17)} ${item.quantity}x Rp ${lineTotal.toLocaleString('id-ID')}\n`;
      if (item.modifiers && item.modifiers.length > 0) {
        item.modifiers.forEach(m => {
          if (m.price_delta > 0) {
            content += `  + ${m.option_name.slice(0, 15).padEnd(15)} Rp ${(m.price_delta * item.quantity).toLocaleString('id-ID')}\n`;
          }
        });
      }
    });

    content += `${dash}\n`;
    content += `SUBTOTAL:         Rp ${(order.subtotal || 0).toLocaleString('id-ID')}\n`;
    if ((order.discount_total || 0) > 0) {
      content += `DISKON/PROMO:    -Rp ${order.discount_total.toLocaleString('id-ID')}\n`;
      if (order.discount_reason) {
        content += `  (${order.discount_reason})\n`;
      }
    }
    if ((order.service_charge_total || 0) > 0) {
      content += `SERVICE CHARGE:   Rp ${order.service_charge_total.toLocaleString('id-ID')}\n`;
    }
    if ((order.tax_total || 0) > 0) {
      content += `PAJAK PB1:        Rp ${order.tax_total.toLocaleString('id-ID')}\n`;
    }
    content += `${line}\n`;
    content += `GRAND TOTAL:      Rp ${(order.grand_total || 0).toLocaleString('id-ID')}\n`;

    const payMethod = paymentData.method || order.payment?.method || 'CASH';
    const refCode = paymentData.reference_code || order.payment?.reference_code || '';
    const isComp = order.is_complimentary || payMethod === 'COMPLIMENTARY';

    if (isComp) {
      content += `METODE:           COMPLIMENTARY (GRATIS)\n`;
      content += `OTORISASI:        ${paymentData.authorized_by || 'Admin'}\n`;
    } else if (payMethod === 'QRIS') {
      content += `METODE BAYAR:     QRIS (NON-TUNAI)\n`;
      if (refCode) content += `REF QRIS:         ${refCode}\n`;
      content += `NOMINAL BAYAR:    Rp ${(order.grand_total || 0).toLocaleString('id-ID')}\n`;
    } else if (payMethod === 'EDC_BRI') {
      content += `METODE BAYAR:     EDC BRI (DEBIT/KREDIT)\n`;
      if (refCode) content += `APPROVAL / REF:   ${refCode}\n`;
      content += `NOMINAL BAYAR:    Rp ${(order.grand_total || 0).toLocaleString('id-ID')}\n`;
    } else {
      content += `METODE BAYAR:     TUNAI (CASH DI KASIR)\n`;
      content += `UANG DITERIMA:    Rp ${(paymentData.amount_received ?? order.payment?.amount_received ?? order.grand_total).toLocaleString('id-ID')}\n`;
      content += `KEMBALIAN:        Rp ${(paymentData.change_amount ?? order.payment?.change_amount ?? 0).toLocaleString('id-ID')}\n`;
    }
    content += `${line}\n`;
    content += `STATUS:           ${isComp ? 'COMPLIMENTARY' : 'LUNAS (PAID)'}\n`;
    content += `${cfg.receiptFooter || 'Terima Kasih Telah Berkunjung!'}\n`;
    content += `${line}\n`;

    const job = {
      id: `job-receipt-${Date.now()}`,
      order_id: order.id,
      order_number: order.order_number,
      table_code: order.table_code,
      station_id: 'RECEIPT',
      job_type: isReprint ? 'REPRINT' : 'RECEIPT',
      status: 'PRINTED',
      content,
      paper_width: 80,
      idempotency_key: `print-receipt-${order.id}${isReprint ? '-rep-' + Date.now() : ''}`,
      created_at: new Date().toISOString()
    };

    this.printJobs.unshift(job);
    this.saveJobs();
    if (this.gatewayConfig.autoSendToBridge) {
      this.sendToBridge('RECEIPT', job.content, job.idempotency_key);
    }
    return job;
  }

  // Generate Z-Report / Struk Rekap Tutup Kasir 80mm
  generateZReportTicket(recap, outletConfig = OUTLET_CONFIG) {
    const cfg = outletConfig || OUTLET_CONFIG;
    const timeStr = this.formatWitaDateTime(new Date().toISOString(), cfg.timezone);
    const line = '='.repeat(32);
    const dash = '-'.repeat(32);

    const cashSales = recap.cashSales ?? recap.salesIncome ?? 0;
    const qrisSales = recap.qrisSales ?? 0;
    const edcBriSales = recap.edcBriSales ?? 0;

    let content = `${line}\n`;
    content += `    REKAP TUTUP KASIR (Z-REPORT)\n`;
    content += `  ${cfg.name.toUpperCase()}\n`;
    content += `${dash}\n`;
    content += `SHIFT:   ${recap.shiftName || 'Shift Harian'}\n`;
    content += `KASIR:   ${recap.cashierName || 'Kasir'}\n`;
    content += `CETAK:   ${timeStr}\n`;
    content += `${dash}\n`;
    content += `ORDER SELESAI:    ${recap.completedCount} order\n`;
    content += `ORDER BATAL/VOID: ${recap.voidCount} order\n`;
    content += `ITEM BAR (CUP):   ${recap.barQty} cup\n`;
    content += `ITEM KITCHEN:     ${recap.kitchenQty} porsi\n`;
    content += `${dash}\n`;
    content += `TOTAL PENJUALAN:  Rp ${(cashSales + qrisSales + edcBriSales).toLocaleString('id-ID')}\n`;
    content += `  - TUNAI (CASH): Rp ${cashSales.toLocaleString('id-ID')}\n`;
    content += `  - QRIS:         Rp ${qrisSales.toLocaleString('id-ID')}\n`;
    content += `  - EDC BRI:      Rp ${edcBriSales.toLocaleString('id-ID')}\n`;
    if (recap.totalDiscount > 0) {
      content += `TOTAL DISKON:     Rp ${recap.totalDiscount.toLocaleString('id-ID')}\n`;
    }
    content += `${dash}\n`;
    content += `REKONSILIASI LACI TUNAI:\n`;
    content += `MODAL AWAL:       Rp ${recap.openingCash.toLocaleString('id-ID')}\n`;
    content += `MASUK TUNAI POS: +Rp ${cashSales.toLocaleString('id-ID')}\n`;
    if (recap.otherIncome > 0) {
      content += `PEMASUKAN LAIN:  +Rp ${recap.otherIncome.toLocaleString('id-ID')}\n`;
    }
    content += `PENGELUARAN KAS: -Rp ${recap.totalExpense.toLocaleString('id-ID')}\n`;
    content += `${dash}\n`;
    content += `KAS DI LACI:      Rp ${recap.expectedCash.toLocaleString('id-ID')}\n`;
    if (recap.actualCash !== null && recap.actualCash !== undefined) {
      const diff = recap.actualCash - recap.expectedCash;
      content += `UANG FISIK:       Rp ${recap.actualCash.toLocaleString('id-ID')}\n`;
      content += `SELISIH:          ${diff >= 0 ? '+' : '-'}Rp ${Math.abs(diff).toLocaleString('id-ID')}\n`;
    }
    content += `${line}\n`;
    content += `  Lampiran Setoran Tunai Harian\n`;
    content += `${line}\n`;

    const job = {
      id: `job-zreport-${Date.now()}`,
      order_id: 'Z-REPORT',
      order_number: recap.shiftName || 'REKAP',
      table_code: 'KASIR',
      station_id: 'RECEIPT',
      job_type: 'Z_REPORT',
      status: 'PRINTED',
      content,
      paper_width: 80,
      idempotency_key: `zreport-${Date.now()}`,
      created_at: new Date().toISOString()
    };

    this.printJobs.unshift(job);
    this.saveJobs();
    if (this.gatewayConfig.autoSendToBridge) {
      this.sendToBridge('RECEIPT', job.content, job.idempotency_key);
    }
    return job;
  }

  // Dispatch Auto-Split Print Jobs on Order Confirmation / Add-on
  dispatchConfirmationPrintJobs(order, outletConfig = OUTLET_CONFIG, itemsSubset = null, isAddon = false) {
    const jobs = [];
    const barJob = this.generateBarTicket(order, false, outletConfig, itemsSubset, isAddon);
    const kitchenJob = this.generateKitchenTicket(order, false, outletConfig, itemsSubset, isAddon);

    if (barJob) {
      jobs.push(barJob);
      this.printJobs.unshift(barJob);
      if (this.gatewayConfig.autoSendToBridge) {
        this.sendToBridge('BAR', barJob.content, barJob.idempotency_key);
      }
    }
    if (kitchenJob) {
      jobs.push(kitchenJob);
      this.printJobs.unshift(kitchenJob);
      if (this.gatewayConfig.autoSendToBridge) {
        this.sendToBridge('KITCHEN', kitchenJob.content, kitchenJob.idempotency_key);
      }
    }

    this.saveJobs();
    return { barJob, kitchenJob, jobs };
  }

  // Dispatch Void tickets to affected stations
  dispatchVoidPrintJobs(order, reason, authorizedBy, outletConfig = OUTLET_CONFIG) {
    const jobs = [];
    const barVoid = this.generateVoidTicket(order, 'BAR', reason, authorizedBy, outletConfig);
    const kitchenVoid = this.generateVoidTicket(order, 'KITCHEN', reason, authorizedBy, outletConfig);

    if (barVoid) {
      jobs.push(barVoid);
      this.printJobs.unshift(barVoid);
      if (this.gatewayConfig.autoSendToBridge) {
        this.sendToBridge('BAR', barVoid.content, barVoid.idempotency_key);
      }
    }
    if (kitchenVoid) {
      jobs.push(kitchenVoid);
      this.printJobs.unshift(kitchenVoid);
      if (this.gatewayConfig.autoSendToBridge) {
        this.sendToBridge('KITCHEN', kitchenVoid.content, kitchenVoid.idempotency_key);
      }
    }

    this.saveJobs();
    return { barVoid, kitchenVoid, jobs };
  }

  // Manual Reprint with explicit [REPRINT] label
  reprintStationTicket(order, stationCode, outletConfig = OUTLET_CONFIG) {
    let job = null;
    if (stationCode === 'BAR') {
      job = this.generateBarTicket(order, true, outletConfig);
    } else if (stationCode === 'KITCHEN') {
      job = this.generateKitchenTicket(order, true, outletConfig);
    } else if (stationCode === 'RECEIPT') {
      return this.generateReceiptTicket(order, order.payment || {}, true, outletConfig);
    }
    if (job) {
      this.printJobs.unshift(job);
      this.saveJobs();
      if (this.gatewayConfig.autoSendToBridge) {
        this.sendToBridge(stationCode, job.content, job.idempotency_key);
      }
    }
    return job;
  }

  createEscPosBuffer(text) {
    const bytes = [];
    bytes.push(0x1B, 0x40);
    bytes.push(0x1B, 0x33, 30);

    const lines = text.split('\n');
    lines.forEach(lineText => {
      if (lineText.includes('***') || lineText.includes('REKAP') || lineText.includes('MEJA:')) {
        bytes.push(0x1B, 0x45, 0x01);
      } else {
        bytes.push(0x1B, 0x45, 0x00);
      }
      for (let i = 0; i < lineText.length; i++) {
        bytes.push(lineText.charCodeAt(i));
      }
      bytes.push(0x0A);
    });

    bytes.push(0x0A, 0x0A, 0x0A);
    bytes.push(0x1D, 0x56, 0x42, 0x00);
    return new Uint8Array(bytes);
  }
}

export const printGateway = new PrintGatewayService();
