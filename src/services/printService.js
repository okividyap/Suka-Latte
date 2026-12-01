// Print Service for ESC/POS Thermal Printing (LAN & Bluetooth) and Virtual Visual Preview

class PrintService {
  constructor() {
    this.printLogs = [];
    this.bluetoothDevice = null;
    this.bluetoothServer = null;
    this.bluetoothCharacteristic = null;
    this.settings = this.loadSettings();
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem('restoku_printer_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      kitchenPrinter: {
        type: 'LAN',
        ip: '192.168.1.200',
        port: 9100,
        paperWidth: '80mm',
        name: 'Printer Dapur (LAN)'
      },
      barPrinter: {
        type: 'Bluetooth',
        bluetoothName: 'Printer Bar (BT)',
        paperWidth: '58mm',
        name: 'Printer Bar (Bluetooth)'
      },
      cashierPrinter: {
        type: 'LAN',
        ip: '192.168.1.202',
        port: 9100,
        paperWidth: '80mm',
        name: 'Printer Kasir'
      }
    };
  }

  saveSettings(newSettings) {
    this.settings = newSettings;
    localStorage.setItem('restoku_printer_settings', JSON.stringify(newSettings));
  }

  // Generate plain text / ASCII receipt for Kitchen (Food only)
  generateKitchenTicket(order) {
    const foodItems = order.items.filter(item => item.station === 'kitchen' || item.category === 'makanan' || item.category === 'snack');
    if (foodItems.length === 0) return null;

    const dateStr = new Date(order.confirmedAt || order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const line = '='.repeat(32);
    const dash = '-'.repeat(32);

    let content = `${line}\n`;
    content += `         *** TIKET DAPUR ***         \n`;
    content += `MEJA: ${order.tableName.toUpperCase()}       JAM: ${dateStr}\n`;
    content += `ORDER: #${order.id.slice(-5)}    WAITER: ${order.waiterName || 'Staf Resto'}\n`;
    content += `${dash}\n`;
    content += `QTY  NAMA MAKANAN\n`;
    content += `${dash}\n`;

    foodItems.forEach(item => {
      content += `${item.quantity}x   ${item.name}\n`;
      if (item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0) {
        Object.entries(item.selectedModifiers).forEach(([k, v]) => {
          content += `     > ${v}\n`;
        });
      }
      if (item.notes) {
        content += `     [CATATAN: ${item.notes}]\n`;
      }
    });

    content += `${line}\n`;
    content += `TOTAL MAKANAN: ${foodItems.reduce((acc, curr) => acc + curr.quantity, 0)} ITEM\n`;
    content += `STATUS: SEGERA DIMASAK\n`;
    content += `${line}\n`;

    return {
      type: 'KITCHEN_TICKET',
      targetPrinter: this.settings.kitchenPrinter,
      orderId: order.id,
      tableName: order.tableName,
      paperWidth: this.settings.kitchenPrinter.paperWidth,
      content,
      items: foodItems,
      timestamp: new Date().toISOString()
    };
  }

  // Generate plain text / ASCII receipt for Bar (Drinks only)
  generateBarTicket(order) {
    const drinkItems = order.items.filter(item => item.station === 'bar' || item.category === 'minuman' || item.category === 'dessert');
    if (drinkItems.length === 0) return null;

    const dateStr = new Date(order.confirmedAt || order.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const line = '='.repeat(32);
    const dash = '-'.repeat(32);

    let content = `${line}\n`;
    content += `           *** TIKET BAR ***         \n`;
    content += `MEJA: ${order.tableName.toUpperCase()}       JAM: ${dateStr}\n`;
    content += `ORDER: #${order.id.slice(-5)}    WAITER: ${order.waiterName || 'Staf Resto'}\n`;
    content += `${dash}\n`;
    content += `QTY  NAMA MINUMAN\n`;
    content += `${dash}\n`;

    drinkItems.forEach(item => {
      content += `${item.quantity}x   ${item.name}\n`;
      if (item.selectedModifiers && Object.keys(item.selectedModifiers).length > 0) {
        Object.entries(item.selectedModifiers).forEach(([k, v]) => {
          content += `     > ${v}\n`;
        });
      }
      if (item.notes) {
        content += `     [CATATAN: ${item.notes}]\n`;
      }
    });

    content += `${line}\n`;
    content += `TOTAL MINUMAN: ${drinkItems.reduce((acc, curr) => acc + curr.quantity, 0)} ITEM\n`;
    content += `STATUS: SEGERA DIRACIK\n`;
    content += `${line}\n`;

    return {
      type: 'BAR_TICKET',
      targetPrinter: this.settings.barPrinter,
      orderId: order.id,
      tableName: order.tableName,
      paperWidth: this.settings.barPrinter.paperWidth,
      content,
      items: drinkItems,
      timestamp: new Date().toISOString()
    };
  }

  // Generate Cashier Customer Bill (All items)
  generateCashierBill(order, paymentDetails = {}) {
    const dateStr = new Date().toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
    const line = '='.repeat(32);
    const dash = '-'.repeat(32);

    let content = `${line}\n`;
    content += `            RESTOKU CAFE & RESTO\n`;
    content += `       Jl. Kuliner No. 88, Denpasar\n`;
    content += `           Telp: (0361) 888-999\n`;
    content += `${dash}\n`;
    content += `MEJA: ${order.tableName}   KASIR: ${paymentDetails.cashierName || 'Kasir 01'}\n`;
    content += `ORDER: #${order.id.slice(-5)}   WAKTU: ${dateStr}\n`;
    content += `${dash}\n`;

    let subtotal = 0;
    order.items.forEach(item => {
      const itemTotal = item.price * item.quantity;
      subtotal += itemTotal;
      content += `${item.name.slice(0, 18).padEnd(18)} ${item.quantity}x ${itemTotal.toLocaleString('id-ID')}\n`;
    });

    const tax = Math.round(subtotal * 0.1);
    const grandTotal = subtotal + tax;

    content += `${dash}\n`;
    content += `SUBTOTAL:         Rp ${subtotal.toLocaleString('id-ID')}\n`;
    content += `PB1 (10%):        Rp ${tax.toLocaleString('id-ID')}\n`;
    content += `${line}\n`;
    content += `TOTAL AKHIR:      Rp ${grandTotal.toLocaleString('id-ID')}\n`;
    content += `PEMBAYARAN:       ${paymentDetails.method || 'QRIS Dinamis'}\n`;
    content += `STATUS:           LUNAS (PAID)\n`;
    content += `${line}\n`;
    content += `     Terima Kasih Atas Kunjungan Anda!   \n`;
    content += `       Wifi: RestoKu_Guest (pw: ngopi88)\n`;
    content += `${line}\n`;

    return {
      type: 'CASHIER_BILL',
      targetPrinter: this.settings.cashierPrinter,
      orderId: order.id,
      tableName: order.tableName,
      paperWidth: this.settings.cashierPrinter.paperWidth,
      content,
      subtotal,
      tax,
      grandTotal,
      paymentMethod: paymentDetails.method,
      timestamp: new Date().toISOString()
    };
  }

  // Convert plain text into real ESC/POS binary bytecode array
  createEscPosBuffer(text, options = {}) {
    const bytes = [];
    // ESC @ - Initialize printer
    bytes.push(0x1B, 0x40);

    // Font size & line spacing
    bytes.push(0x1B, 0x33, 30); // 30 dots line spacing

    const lines = text.split('\n');
    lines.forEach(lineText => {
      // Bold for headers
      if (lineText.includes('***') || lineText.includes('RESTOKU') || lineText.includes('MEJA:')) {
        bytes.push(0x1B, 0x45, 0x01); // Bold ON
      } else {
        bytes.push(0x1B, 0x45, 0x00); // Bold OFF
      }

      // Encode ASCII characters
      for (let i = 0; i < lineText.length; i++) {
        bytes.push(lineText.charCodeAt(i));
      }
      bytes.push(0x0A); // Line feed
    });

    // Feed paper
    bytes.push(0x0A, 0x0A, 0x0A);
    // GS V 66 0 - Partial cut
    bytes.push(0x1D, 0x56, 0x42, 0x00);

    return new Uint8Array(bytes);
  }

  // Connect & Send to real Bluetooth Thermal Printer via Web Bluetooth
  async printViaWebBluetooth(ticket) {
    if (!navigator.bluetooth) {
      throw new Error('Web Bluetooth tidak didukung pada browser ini. Gunakan Google Chrome atau Edge.');
    }

    try {
      if (!this.bluetoothDevice || !this.bluetoothDevice.gatt.connected) {
        this.bluetoothDevice = await navigator.bluetooth.requestDevice({
          filters: [{ services: ['000018f0-0000-1000-8000-00805f9b34fb'] }],
          optionalServices: [
            '000018f0-0000-1000-8000-00805f9b34fb',
            '49535343-fe7d-4ae5-8fa9-9fafd205e455',
            'e7810a71-73ae-499d-8c15-faa9aef0c3f2'
          ]
        });

        this.bluetoothServer = await this.bluetoothDevice.gatt.connect();
        const service = await this.bluetoothServer.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb');
        const characteristics = await service.getCharacteristics();
        this.bluetoothCharacteristic = characteristics.find(c => c.properties.write || c.properties.writeWithoutResponse);
      }

      const buffer = this.createEscPosBuffer(ticket.content);
      // Chunking by 512 bytes for BLE MTU
      const chunkSize = 512;
      for (let offset = 0; offset < buffer.length; offset += chunkSize) {
        const slice = buffer.slice(offset, offset + chunkSize);
        await this.bluetoothCharacteristic.writeValue(slice);
      }

      return { success: true, message: 'Berhasil dicetak via Bluetooth' };
    } catch (err) {
      console.warn('Bluetooth print fallback:', err);
      throw err;
    }
  }

  // Auto-split dispatch entry point
  dispatchAutoSplitPrint(order) {
    const results = [];
    const kitchenTicket = this.generateKitchenTicket(order);
    const barTicket = this.generateBarTicket(order);

    if (kitchenTicket) {
      results.push(kitchenTicket);
      this.printLogs.unshift(kitchenTicket);
    }

    if (barTicket) {
      results.push(barTicket);
      this.printLogs.unshift(barTicket);
    }

    // Keep log max 50 items
    if (this.printLogs.length > 50) this.printLogs.pop();

    return {
      kitchenTicket,
      barTicket,
      totalDispatched: results.length
    };
  }
}

export const printService = new PrintService();
