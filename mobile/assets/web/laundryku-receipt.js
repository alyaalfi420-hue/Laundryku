/**
 * LaundryKu Receipt & PDF Generation Engine
 * Mendukung pencetakan dan unduh PDF untuk Struk Pelanggan (Customer Invoice)
 * dan Struk Kasir POS Thermal (Cashier Receipt).
 */

(function(window) {
  'use strict';

  const LaundryKuReceipt = {
    /**
     * Membuka modal preview cetak struk (Customer atau Cashier)
     * @param {string} resi - Nomor resi pesanan
     * @param {string} type - 'customer' atau 'cashier'
     * @param {object} options - Opsi tambahan (uang masuk, kembalian, no struk)
     */
    openReceiptModal: function(resi, type = 'customer', options = {}) {
      if (!window.LaundryKu) {
        alert('Database LaundryKu belum termuat!');
        return;
      }

      const order = window.LaundryKu.getOrder(resi) || {
        resi: resi,
        customerName: 'Pelanggan LaundryKu',
        customerPhone: '0812-3456-7890',
        serviceName: 'Cuci Setrika Uap',
        actualWeight: 3.5,
        pricePerKg: 9000,
        deliveryType: 'Kurir Antar-Jemput',
        deliveryFee: 5000,
        discount: 0,
        totalPrice: 36500,
        paymentStatus: 'Lunas',
        paymentMethod: 'Tunai di Kasir',
        createdAt: new Date().toLocaleString('id-ID'),
        address: 'Jl. Melati IV No. 12, Kebayoran Baru, Jakarta Selatan'
      };

      // Pastikan modal container ada di DOM
      let modalOverlay = document.getElementById('laundryku-receipt-modal');
      if (!modalOverlay) {
        modalOverlay = document.createElement('div');
        modalOverlay.id = 'laundryku-receipt-modal';
        modalOverlay.className = 'fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto';
        modalOverlay.onclick = function(e) {
          if (e.target === modalOverlay) LaundryKuReceipt.closeModal();
        };
        document.body.appendChild(modalOverlay);
      }

      const isCashier = type === 'cashier';
      const receiptHtml = isCashier 
        ? this.generateCashierHtml(order, options) 
        : this.generateCustomerHtml(order, options);

      modalOverlay.innerHTML = `
        <div class="relative bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-[#BFDBFE] overflow-hidden animate-in fade-in zoom-in duration-200 my-auto">
          <!-- Top Control Header (Hidden when printed) -->
          <div class="p-3.5 sm:p-5 bg-[#EFF6FF] border-b border-[#BFDBFE] flex items-center justify-between gap-2 sm:gap-3 no-print shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shrink-0 ${isCashier ? 'bg-[#2563EB] text-white' : 'bg-emerald-700 text-white'} flex items-center justify-center shadow-xs">
                <span class="material-symbols-outlined text-[18px] sm:text-[20px]">${isCashier ? 'point_of_sale' : 'receipt_long'}</span>
              </div>
              <div class="min-w-0">
                <h3 class="font-bold text-sm sm:text-base text-[#0B1F3A] truncate">${isCashier ? 'Struk Kasir POS Thermal' : 'Struk Resmi Pelanggan'}</h3>
                <p class="text-[11px] sm:text-xs text-[#475569] truncate">No. Resi: <strong class="text-[#2563EB] font-mono">${order.resi}</strong></p>
              </div>
            </div>
            <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button type="button" onclick="LaundryKuReceipt.downloadPdf('${order.resi}', '${type}')" class="px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer" title="Simpan file .pdf ke perangkat">
                <span class="material-symbols-outlined text-[16px]">download</span>
                <span class="hidden sm:inline">Unduh PDF</span>
              </button>
              <button type="button" onclick="LaundryKuReceipt.printWindow()" class="px-2.5 sm:px-3.5 py-2 rounded-xl bg-white hover:bg-[#fcedee] text-[#2563EB] border border-[#2563EB]/30 text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer" title="Cetak langsung ke printer">
                <span class="material-symbols-outlined text-[16px]">print</span>
                <span class="hidden sm:inline">Cetak</span>
              </button>
              <button type="button" onclick="LaundryKuReceipt.closeModal()" class="w-9 h-9 rounded-xl bg-[#BFDBFE]/50 hover:bg-[#BFDBFE] text-[#0B1F3A] flex items-center justify-center transition-colors cursor-pointer" aria-label="Tutup">
                <span class="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          </div>

          <!-- Printable Receipt Content Area -->
          <div class="p-3 sm:p-6 overflow-y-auto overscroll-contain bg-[#faf8f5] flex justify-center items-start">
            <div id="laundryku-printable-area" class="w-full ${isCashier ? 'max-w-[380px] bg-white p-4 sm:p-6 shadow-md border border-[#BFDBFE] rounded-xl font-mono text-xs text-[#0B1F3A]' : 'max-w-xl bg-white p-4 sm:p-7 shadow-md border border-[#BFDBFE] rounded-2xl text-xs text-[#0B1F3A]'}">
              ${receiptHtml}
            </div>
          </div>

          <!-- Footer Tips (Hidden when printed) -->
          <div class="p-3 bg-[#EFF6FF] border-t border-[#BFDBFE] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] px-4 sm:px-6 no-print shrink-0">
            <span class="flex items-center gap-1">
              <span class="material-symbols-outlined text-[14px] text-emerald-600">verified</span>
              <span>Dokumen resmi berstempel digital LaundryKu</span>
            </span>
            <span>Hotline: +62 882-7416-4489</span>
          </div>
        </div>
      `;

      modalOverlay.classList.remove('hidden');
    },

    closeModal: function() {
      const modal = document.getElementById('laundryku-receipt-modal');
      if (modal) modal.classList.add('hidden');
    },

    /**
     * Memanggil dialog cetak sistem browser
     */
    printWindow: function() {
      const printable = document.getElementById('laundryku-printable-area');
      if (!printable) {
        window.print();
        return;
      }

      // Buat iframe khusus cetak agar hanya struk yang dicetak
      let printFrame = document.getElementById('laundryku-print-iframe');
      if (!printFrame) {
        printFrame = document.createElement('iframe');
        printFrame.id = 'laundryku-print-iframe';
        printFrame.style.position = 'fixed';
        printFrame.style.right = '0';
        printFrame.style.bottom = '0';
        printFrame.style.width = '0';
        printFrame.style.height = '0';
        printFrame.style.border = '0';
        document.body.appendChild(printFrame);
      }

      const frameDoc = printFrame.contentWindow.document;
      frameDoc.open();
      frameDoc.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Struk Cetak LaundryKu</title>
          <meta charset="utf-8">
          <style>
            @page {
              margin: 10mm;
              size: auto;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, monospace;
              margin: 0;
              padding: 10px;
              color: #0B1F3A;
              background: #fff;
            }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            .border-t { border-top: 1px dashed #bbb; }
            .border-b { border-bottom: 1px dashed #bbb; }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
          </style>
        </head>
        <body>
          ${printable.innerHTML}
        </body>
        </html>
      `);
      frameDoc.close();

      setTimeout(() => {
        printFrame.contentWindow.focus();
        printFrame.contentWindow.print();
      }, 350);
    },

    /**
     * Unduh langsung sebagai file .pdf menggunakan html2pdf.js
     */
    downloadPdf: function(resi, type = 'customer') {
      const element = document.getElementById('laundryku-printable-area');
      if (!element) {
        alert('Area struk belum siap untuk diunduh.');
        return;
      }

      const filename = type === 'cashier' 
        ? `Struk_Kasir_${resi.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`
        : `Invoice_LaundryKu_${resi.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;

      // Jika html2pdf tersedia
      if (typeof window.html2pdf !== 'undefined') {
        const isCashier = type === 'cashier';
        // Render di kontainer lebar tetap agar hasil PDF selalu proporsional meski dibuka dari layar HP
        const exportWrap = document.createElement('div');
        exportWrap.style.cssText = 'position:fixed;left:-9999px;top:0;background:#ffffff;padding:16px;color:#0B1F3A;width:' + (isCashier ? '360px' : '680px') + ';';
        exportWrap.innerHTML = element.innerHTML;
        document.body.appendChild(exportWrap);

        const opt = {
          margin: isCashier ? [5, 5, 5, 5] : [10, 10, 10, 10],
          filename: filename,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, windowWidth: isCashier ? 380 : 720 },
          jsPDF: { unit: 'mm', format: isCashier ? [80, 220] : 'a4', orientation: 'portrait' }
        };
        window.html2pdf().set(opt).from(exportWrap).save().then(() => {
          exportWrap.remove();
        }).catch(() => {
          exportWrap.remove();
        });
      } else {
        // Fallback panggil dialog print browser (Save as PDF)
        this.printWindow();
      }
    },

    /**
     * Template Struk Pelanggan (Customer Official Invoice)
     */
    generateCustomerHtml: function(order, opts) {
      const subtotal = (order.actualWeight || order.estWeight || 3) * (order.pricePerKg || 9000);
      const deliveryFee = order.deliveryFee !== undefined ? order.deliveryFee : 5000;
      const discount = order.discount || order.voucherDiscount || 0;
      const total = order.totalPrice || order.finalAmount || (subtotal + deliveryFee - discount);
      const isPaid = (order.paymentStatus || '').toLowerCase() === 'lunas';

      return `
        <div style="font-family: inherit; line-height: 1.5;">
          <!-- Kop Surat -->
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 10px; border-bottom: 2px solid #2563EB; padding-bottom: 12px; margin-bottom: 14px;">
            <div style="min-width: 180px; flex: 1;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <img src="logo.svg" alt="LaundryKu" style="height: 28px; width: auto;" onerror="this.style.display='none'"/>
                <span style="font-size: 18px; font-weight: 800; color: #2563EB; letter-spacing: -0.5px;">LaundryKu</span>
              </div>
              <p style="margin: 3px 0 0; font-size: 11px; color: #475569;">Express &amp; Premium Care • Gerai Melati Pusat</p>
              <p style="margin: 1px 0 0; font-size: 10px; color: #88786d;">Jl. Melati Raya No. 42, Kebayoran Baru, Jakarta Selatan</p>
            </div>
            <div style="text-align: left;">
              <span style="display: inline-block; padding: 3px 8px; border-radius: 6px; font-size: 10px; font-weight: bold; text-transform: uppercase; ${isPaid ? 'background: #d1fae5; color: #065f46;' : 'background: #fef3c7; color: #92400e;'}">
                ${isPaid ? '✓ LUNAS' : 'MENUNGGU PEMBAYARAN'}
              </span>
              <p style="margin: 4px 0 0; font-size: 10px; color: #475569;">Hotline / WA: <strong>+62 882-7416-4489</strong></p>
            </div>
          </div>

          <!-- Judul Dokumen & Info Resi -->
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 8px; padding: 10px 12px; margin-bottom: 14px;">
            <div>
              <span style="font-size: 10px; color: #88786d; text-transform: uppercase; font-weight: bold; display: block;">TANDA TERIMA / INVOICE PELANGGAN</span>
              <h4 style="margin: 2px 0 0; font-size: 15px; font-weight: 800; color: #2563EB; font-family: monospace;">${order.resi}</h4>
            </div>
            <div>
              <span style="font-size: 10px; color: #88786d; display: block;">Waktu Pesanan:</span>
              <p style="margin: 2px 0 0; font-size: 11px; font-weight: 600; color: #0B1F3A;">${order.createdAt || 'Hari ini'}</p>
            </div>
          </div>

          <!-- Data Pelanggan & Alamat -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-bottom: 14px; font-size: 11px;">
            <div style="background: #faf8f5; border: 1px solid #eee; padding: 8px 10px; border-radius: 6px;">
              <span style="color: #88786d; font-size: 10px; font-weight: bold; text-transform: uppercase; display: block; margin-bottom: 2px;">Data Pemesan</span>
              <strong style="color: #0B1F3A; font-size: 12px; display: block;">${order.customerName || 'Pelanggan'}</strong>
              <span style="color: #475569;">No. Telp / WA: ${order.customerPhone || order.phone || '-'}</span>
            </div>
            <div style="background: #faf8f5; border: 1px solid #eee; padding: 8px 10px; border-radius: 6px;">
              <span style="color: #88786d; font-size: 10px; font-weight: bold; text-transform: uppercase; display: block; margin-bottom: 2px;">Alamat Penjemputan / Antar</span>
              <span style="color: #0B1F3A; display: block; line-height: 1.3; word-break: break-word;">${order.address || 'Drop-off langsung di gerai'}</span>
            </div>
          </div>

          <!-- Tabel Rincian Layanan -->
          <div style="overflow-x: auto; margin-bottom: 14px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
              <thead>
                <tr style="background: #2563EB; color: #ffffff; text-align: left;">
                  <th style="padding: 6px 8px; border-radius: 4px 0 0 0;">Layanan</th>
                  <th style="padding: 6px 8px; text-align: center; white-space: nowrap;">Bobot</th>
                  <th style="padding: 6px 8px; text-align: right; white-space: nowrap;">Tarif/kg</th>
                  <th style="padding: 6px 8px; text-align: right; border-radius: 0 4px 0 0; white-space: nowrap;">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom: 1px solid #BFDBFE;">
                  <td style="padding: 8px;">
                    <strong style="color: #0B1F3A;">${order.serviceName || 'Layanan Laundry'}</strong>
                    <div style="font-size: 10px; color: #88786d;">Cuci higienis mesin terpisah + pewangi</div>
                  </td>
                  <td style="padding: 8px; text-align: center; font-weight: bold; white-space: nowrap;">${order.actualWeight || order.estWeight || 3} kg</td>
                  <td style="padding: 8px; text-align: right; white-space: nowrap;">Rp ${(order.pricePerKg || 9000).toLocaleString('id-ID')}</td>
                  <td style="padding: 8px; text-align: right; font-weight: bold; white-space: nowrap;">Rp ${subtotal.toLocaleString('id-ID')}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Rincian Biaya & Total -->
          <div style="margin-left: auto; width: 100%; max-width: 280px; margin-bottom: 14px; font-size: 11px;">
            <div style="display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; color: #475569;">
              <span>Subtotal Layanan:</span>
              <span style="font-weight: 600; white-space: nowrap;">Rp ${subtotal.toLocaleString('id-ID')}</span>
            </div>
            <div style="display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; color: #475569;">
              <span>${order.deliveryType || 'Biaya Antar-Jemput'}:</span>
              <span style="font-weight: 600; white-space: nowrap;">${deliveryFee === 0 ? 'Gratis' : 'Rp ' + deliveryFee.toLocaleString('id-ID')}</span>
            </div>
            ${discount > 0 ? `
              <div style="display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; color: #047857;">
                <span>Diskon (${order.voucherCode || 'PROMO'}):</span>
                <span style="font-weight: 600; white-space: nowrap;">-Rp ${discount.toLocaleString('id-ID')}</span>
              </div>
            ` : ''}
            <div style="border-top: 1px dashed #2563EB; margin: 6px 0;"></div>
            <div style="display: flex; justify-content: space-between; gap: 8px; padding: 4px 0; font-size: 13px; font-weight: 800; color: #2563EB;">
              <span>Total Tagihan:</span>
              <span style="white-space: nowrap;">Rp ${total.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <!-- Armada Kurir & Catatan Khusus -->
          <div style="background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 8px; padding: 10px 12px; margin-bottom: 14px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; font-size: 11px;">
            <div>
              <span style="font-size: 10px; color: #88786d; font-weight: bold; text-transform: uppercase;">Armada Kurir Bertugas</span>
              <p style="margin: 1px 0 0; font-weight: bold; color: #0B1F3A;">${order.courier || 'Rian Pratama'} • ${order.courierVehicle || 'Honda Vario B 4910 SKS'}</p>
              <span style="font-size: 10px; color: #2563EB;">Telp/WA: ${order.courierPhone || '+62 882-7416-4489'}</span>
            </div>
            <div>
              <span style="font-size: 10px; color: #88786d; font-weight: bold; text-transform: uppercase;">Metode Pembayaran</span>
              <p style="margin: 1px 0 0; font-weight: bold; color: #0B1F3A;">${order.paymentMethod || 'Tunai / QRIS'}</p>
            </div>
          </div>

          <!-- Syarat & Garansi -->
          <div style="border-top: 1px solid #eee; padding-top: 10px; font-size: 10px; color: #88786d; line-height: 1.4;">
            <p style="margin: 0;"><strong>Jaminan Kualitas LaundryKu:</strong></p>
            <p style="margin: 2px 0;">• 100% Garansi Cuci Ulang gratis jika hasil cuci / setrika kurang higienis atau wangi.</p>
            <p style="margin: 2px 0;">• 1 Mesin hanya untuk 1 pelanggan (Anti Tertukar &amp; Higienis Terjaga).</p>
            <p style="margin: 2px 0;">• Klaim kehilangan / kerusakan maksimal dilaporkan 1x24 jam sejak pakaian diserahkan kurir.</p>
          </div>

          <!-- Footer Stamp -->
          <div style="text-align: center; margin-top: 12px; font-size: 10px; color: #aaa;">
            *** Terima kasih telah mempercayakan pakaian Anda kepada LaundryKu ***
          </div>
        </div>
      `;
    },

    /**
     * Template Struk Kasir POS Thermal (Cashier POS Slip 58mm/80mm)
     */
    generateCashierHtml: function(order, opts) {
      const subtotal = (order.actualWeight || order.estWeight || 3) * (order.pricePerKg || 9000);
      const deliveryFee = order.deliveryFee !== undefined ? order.deliveryFee : 0;
      const discount = order.discount || order.voucherDiscount || 0;
      const total = order.totalPrice || order.finalAmount || (subtotal + deliveryFee - discount);
      const rcpNo = opts.rcpNo || 'RCP-' + new Date().toISOString().slice(0,10).replace(/-/g,'') + '-' + Math.floor(1000 + Math.random()*9000);
      const cashReceived = opts.cashReceived || (Math.ceil(total / 10000) * 10000);
      const change = Math.max(0, cashReceived - total);

      return `
        <div style="font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.4; color: #000;">
          <div style="text-align: center; margin-bottom: 8px;">
            <h2 style="margin: 0; font-size: 16px; font-weight: bold; letter-spacing: 1px;">LAUNDRYKU</h2>
            <div style="font-size: 10px;">EXPRESS &amp; PREMIUM CARE</div>
            <div style="font-size: 9px; margin-top: 2px;">Jl. Melati Raya No. 42, Kebayoran Baru, Jakarta</div>
            <div style="font-size: 9px;">Hotline/Kurir: +62 882-7416-4489</div>
          </div>

          <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>

          <table style="width: 100%; font-size: 10px;">
            <tr><td>No. Struk</td><td style="text-align: right; font-weight: bold;">${rcpNo}</td></tr>
            <tr><td>No. Resi</td><td style="text-align: right; font-weight: bold;">${order.resi}</td></tr>
            <tr><td>Tanggal</td><td style="text-align: right;">${new Date().toLocaleString('id-ID')}</td></tr>
            <tr><td>Kasir</td><td style="text-align: right;">Siti Rahmawati (POS #01)</td></tr>
            <tr><td>Pelanggan</td><td style="text-align: right;">${(order.customerName || 'Pelanggan').slice(0, 18)}</td></tr>
            <tr><td>Telepon</td><td style="text-align: right;">${order.customerPhone || order.phone || '-'}</td></tr>
          </table>

          <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>

          <!-- Items -->
          <div style="margin-bottom: 4px;">
            <div style="font-weight: bold;">${order.serviceName || 'Layanan Laundry'}</div>
            <div style="display: flex; justify-content: space-between; font-size: 10px;">
              <span>${order.actualWeight || order.estWeight || 3} kg x Rp ${(order.pricePerKg || 9000).toLocaleString('id-ID')}</span>
              <span>Rp ${subtotal.toLocaleString('id-ID')}</span>
            </div>
          </div>

          ${deliveryFee > 0 ? `
            <div style="display: flex; justify-content: space-between; font-size: 10px;">
              <span>Kurir Antar-Jemput</span>
              <span>Rp ${deliveryFee.toLocaleString('id-ID')}</span>
            </div>
          ` : ''}

          ${discount > 0 ? `
            <div style="display: flex; justify-content: space-between; font-size: 10px;">
              <span>Diskon (${order.voucherCode || 'PROMO'})</span>
              <span>-Rp ${discount.toLocaleString('id-ID')}</span>
            </div>
          ` : ''}

          <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>

          <table style="width: 100%; font-size: 11px;">
            <tr>
              <td style="font-weight: bold;">TOTAL TAGIHAN:</td>
              <td style="text-align: right; font-weight: bold; font-size: 13px;">Rp ${total.toLocaleString('id-ID')}</td>
            </tr>
            <tr>
              <td>UANG DITERIMA:</td>
              <td style="text-align: right;">Rp ${cashReceived.toLocaleString('id-ID')}</td>
            </tr>
            <tr>
              <td>KEMBALIAN:</td>
              <td style="text-align: right; font-weight: bold;">Rp ${change.toLocaleString('id-ID')}</td>
            </tr>
            <tr>
              <td>METODE:</td>
              <td style="text-align: right;">${order.paymentMethod || 'Tunai di Kasir'}</td>
            </tr>
          </table>

          <div style="border-top: 1px solid #000; margin: 6px 0;"></div>

          <div style="text-align: center; margin: 8px 0; font-weight: bold; font-size: 12px; border: 1px solid #000; padding: 4px;">
            *** LUNAS / PAID IN FULL ***
          </div>

          <div style="text-align: center; font-size: 9px; line-height: 1.3; margin-top: 8px;">
            <div>Barang yang tidak diambil dalam 30 hari</div>
            <div>di luar tanggung jawab LaundryKu.</div>
            <div style="margin-top: 4px;">Komplain maksimal 1x24 jam sertakan struk ini.</div>
            <div style="margin-top: 6px; font-weight: bold;">TERIMA KASIH ATAS KUNJUNGAN ANDA!</div>
          </div>
        </div>
      `;
    }
  };

  window.LaundryKuReceipt = LaundryKuReceipt;

})(window);
