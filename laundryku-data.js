/**
 * LaundryKu Centralized Data & State Management
 * Persistent using localStorage with full sync across Customer and Staff portals.
 */

const LaundryKu = (function () {
  const STORAGE_KEYS = {
    ORDERS: 'laundryku_orders',
    SERVICES: 'laundryku_services',
    VOUCHERS: 'laundryku_vouchers',
    STAFF: 'laundryku_staff',
    SESSION: 'laundryku_session',
    TOKEN: 'laundryku_auth_token'
  };

  const STAGES = [
    { id: 1, name: 'Menunggu Jemput', label: '1. Menunggu Penjemputan' },
    { id: 2, name: 'Diterima di Outlet', label: '2. Diterima di Outlet & Ditimbang' },
    { id: 3, name: 'Sedang Dicuci', label: '3. Sedang Dicuci & Sterilisasi Ozon' },
    { id: 4, name: 'Pengeringan & Setrika', label: '4. Pengeringan & Setrika Uap' },
    { id: 5, name: 'Packing & QC', label: '5. Quality Control & Packing Rapi' },
    { id: 6, name: 'Siap Antar', label: '6. Siap Diantar Kurir' },
    { id: 7, name: 'Selesai', label: '7. Selesai (Diterima Pelanggan)' }
  ];

  const DEFAULT_SERVICES = [
    {
      id: 'cuci-kering',
      name: 'Cuci Kering',
      price: 7000,
      unit: '/kg',
      desc: 'Cuci higienis, pengeringan mesin, lipat rapi.',
      icon: 'local_laundry_service',
      duration: '24 Jam',
      status: 'active'
    },
    {
      id: 'cuci-setrika',
      name: 'Cuci Setrika',
      price: 9000,
      unit: '/kg',
      desc: 'Cuci, pewangi premium, setrika uap anti kusut.',
      icon: 'iron',
      duration: '24 Jam',
      status: 'active',
      isPopular: true
    },
    {
      id: 'setrika-aja',
      name: 'Setrika Aja',
      price: 6000,
      unit: '/kg',
      desc: 'Khusus pakaian kering, setrika uap presisi & hanger/lipat.',
      icon: 'dry_cleaning',
      duration: '12 Jam',
      status: 'active'
    }
  ];

  const DEFAULT_VOUCHERS = [
    {
      code: 'BERSIHHEMAT10',
      discountPercent: 10,
      maxDiscount: 20000,
      type: 'percent',
      desc: 'Diskon 10% s.d. Rp 20.000 untuk paket Cuci Setrika',
      status: 'active'
    },
    {
      code: 'DISKON10',
      discountPercent: 10,
      maxDiscount: 20000,
      type: 'percent',
      desc: 'Diskon 10% s.d. Rp 20.000 untuk semua layanan',
      status: 'active'
    },
    {
      code: 'LAUNDRYHEMAT',
      discountFixed: 5000,
      type: 'fixed',
      desc: 'Potongan langsung Rp 5.000 untuk minimal order 5kg',
      status: 'active'
    }
  ];

  const DEFAULT_STAFF = [
    {
      id: 'staf-1',
      name: 'Budi Santoso',
      email: 'admin@laundryku.co.id',
      phone: '0812-3456-7890',
      role: 'admin',
      roleLabel: 'Administrator Outlet',
      status: 'active',
      joined: '12 Jan 2024'
    },
    {
      id: 'staf-2',
      name: 'Melati Indah',
      email: 'kasir1@laundryku.co.id',
      phone: '0813-7788-9900',
      role: 'kasir',
      roleLabel: 'Kasir Utama',
      status: 'active',
      joined: '01 Feb 2024'
    },
    {
      id: 'staf-3',
      name: 'Rian Pratama',
      email: 'kurir.rian@laundryku.co.id',
      phone: '+62 882-7416-4489',
      role: 'kurir',
      roleLabel: 'Kurir Wilayah 1',
      status: 'active',
      vehicle: 'Honda Vario B 4910 SKS',
      joined: '15 Mar 2024'
    },
    {
      id: 'staf-4',
      name: 'Deni Saputra',
      email: 'kurir.deni@laundryku.co.id',
      phone: '0819-1122-3344',
      role: 'kurir',
      roleLabel: 'Kurir Wilayah 2',
      status: 'active',
      vehicle: 'Honda Scoopy B 3122 TGG',
      joined: '10 Apr 2024'
    }
  ];

  // --- Dynamic today string for demo data ---
  const _MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const _now = new Date();
  const TODAY = _now.getDate() + ' ' + _MONTHS[_now.getMonth()] + ' ' + _now.getFullYear();

  const DEFAULT_ORDERS = [];

  // Helper Init
  function init() {
    // Force purge demo orders so the system starts completely clean
    if (!localStorage.getItem('lk_purged_demo_orders_v5')) {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
      localStorage.setItem('lk_purged_demo_orders_v5', 'true');
    }
    let existingOrders = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!existingOrders) {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(DEFAULT_ORDERS));
    } else {
      try {
        let orders = JSON.parse(existingOrders);
        let changed = false;
        const nowObj = new Date();
        const dateStr = nowObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        orders.forEach(o => {
          if (o.createdAt && (o.createdAt.includes('${TODAY}') || o.createdAt.includes('2025') || o.createdAt.includes('24 Mei'))) {
            o.createdAt = o.createdAt.replace(/\$\{TODAY\}|24 Mei 2025|18 Apr 2025|\d{1,2}\s+[A-Za-z]+\s+2025/g, dateStr);
            changed = true;
          }
          if (Array.isArray(o.timeline)) {
            o.timeline.forEach(t => {
              if (t.time && (t.time.includes('${TODAY}') || t.time.includes('2025') || t.time.includes('24 Mei'))) {
                t.time = t.time.replace(/\$\{TODAY\}|24 Mei 2025|18 Apr 2025|\d{1,2}\s+[A-Za-z]+\s+2025/g, dateStr);
                changed = true;
              }
            });
          }
        });
        if (changed) {
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
        }
      } catch (e) {}
    }
    if (!localStorage.getItem(STORAGE_KEYS.SERVICES)) {
      localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(DEFAULT_SERVICES));
    }
    if (!localStorage.getItem(STORAGE_KEYS.VOUCHERS)) {
      localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(DEFAULT_VOUCHERS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.STAFF)) {
      localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(DEFAULT_STAFF));
    }
  }

  // Delete Order (CRUD)
  function deleteOrder(resi) {
    init();
    const list = getOrders();
    const query = cleanResi(resi);
    const updated = list.filter(o => cleanResi(o.resi) !== query);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
    _syncRequest('DELETE', '/api/orders/' + encodeURIComponent(query));
    return updated;
  }

  // ---- Database API Sync Helpers ----
  function getApiBaseUrl() {
    if (typeof window === 'undefined') return '';
    if (window.LAUNDRYKU_API_URL) return String(window.LAUNDRYKU_API_URL).replace(/\/$/, '');
    try {
      const savedUrl = localStorage.getItem('laundryku_api_url');
      if (savedUrl) return String(savedUrl).replace(/\/$/, '');
    } catch (e) {}
    if (window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
      const host = window.location.hostname;
      const port = window.location.port;
      // When served from Flutter Chrome or Flutter LocalAssetServer (random port), point API calls to Node backend port 3000
      if ((host === 'localhost' || host === '127.0.0.1') && port && port !== '3000') {
        return 'http://localhost:3000';
      }
      return window.location.origin;
    }
    return 'http://localhost:3000';
  }

  function getAuthToken() {
    try {
      return localStorage.getItem(STORAGE_KEYS.TOKEN) || '';
    } catch (e) {
      return '';
    }
  }

  function setAuthToken(token) {
    if (token) localStorage.setItem(STORAGE_KEYS.TOKEN, String(token));
    else localStorage.removeItem(STORAGE_KEYS.TOKEN);
  }

  function clearAuthToken() {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
  }

  function _authHeaders(extra) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, extra || {});
    const token = getAuthToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;
    return headers;
  }

  function _syncRequest(method, path, payload) {
    if (typeof fetch !== 'function' || typeof window === 'undefined') return Promise.resolve(null);
    const url = getApiBaseUrl() + path;
    const opts = {
      method: method,
      headers: _authHeaders()
    };
    if (payload !== undefined) {
      opts.body = JSON.stringify(payload);
    }
    return fetch(url, opts)
      .then(res => {
        if (res.status === 401 && getAuthToken()) {
          window.dispatchEvent(new CustomEvent('laundryku:auth-expired'));
        }
        return res.ok ? res.json() : null;
      })
      .catch(() => null);
  }

  let _syncPromise = null;
  function syncFromDatabase() {
    if (typeof fetch !== 'function' || typeof window === 'undefined') return Promise.resolve(null);
    if (_syncPromise) return _syncPromise;
    const hasToken = Boolean(getAuthToken());
    _syncPromise = fetch(getApiBaseUrl() + '/api/bootstrap', {
      headers: hasToken ? { 'Authorization': 'Bearer ' + getAuthToken() } : {}
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!data) return null;
        if (Array.isArray(data.orders) && (hasToken || data.orders.length > 0)) {
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(data.orders));
        }
        if (Array.isArray(data.services) && data.services.length) {
          localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(data.services));
        }
        if (Array.isArray(data.vouchers) && data.vouchers.length) {
          localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(data.vouchers));
        }
        if (Array.isArray(data.staff) && (hasToken || data.staff.length > 0)) {
          localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(data.staff));
          const curSession = getSession();
          if (curSession) {
            const matched = data.staff.find(s =>
              (curSession.id && s.id === curSession.id) ||
              (curSession.email && s.email && s.email.toLowerCase() === curSession.email.toLowerCase())
            );
            if (matched && matched.name && matched.name !== curSession.name) {
              const nextSess = { ...curSession, id: matched.id, name: matched.name, email: matched.email, role: matched.role, roleLabel: matched.roleLabel };
              setSession(nextSess);
              window.dispatchEvent(new CustomEvent('laundryku:session-updated', { detail: nextSess }));
            }
          }
        }
        window.dispatchEvent(new CustomEvent('laundryku:synced', { detail: data }));
        return data;
      })
      .catch(() => null)
      .finally(() => {
        _syncPromise = null;
      });
    return _syncPromise;
  }

  async function fetchOrderByResi(resi) {
    const clean = cleanResi(resi);
    if (!clean) return null;
    if (typeof fetch !== 'function' || typeof window === 'undefined') return getOrder(clean);
    try {
      const res = await fetch(getApiBaseUrl() + '/api/orders/' + encodeURIComponent(clean));
      if (!res.ok) return getOrder(clean);
      const order = await res.json();
      if (order && order.resi) {
        const list = getOrders();
        const idx = list.findIndex(o => cleanResi(o.resi) === cleanResi(order.resi));
        if (idx !== -1) list[idx] = order;
        else list.unshift(order);
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(list));
        return order;
      }
    } catch (e) {}
    return getOrder(clean);
  }

  // Format IDR currency
  function formatRupiah(num) {
    if (isNaN(num)) num = 0;
    return 'Rp ' + Math.round(num).toLocaleString('id-ID');
  }

  // Normalize resi code (strip spaces, uppercase, ensure clean string)
  function cleanResi(code) {
    if (!code) return '';
    let res = code.toString().trim().toUpperCase();
    if (res.startsWith('#')) res = res.substring(1);
    return res;
  }

  // Normalize phone number (strip whitespace, dashes)
  function cleanPhone(phone) {
    if (!phone) return '';
    return phone.toString().replace(/[\s\-\+]/g, '');
  }

  // Orders CRUD
  function getOrders() {
    init();
    try {
      let data = JSON.parse(localStorage.getItem(STORAGE_KEYS.ORDERS));
      if (!Array.isArray(data)) data = DEFAULT_ORDERS;
      // Normalize compatibility fields for all pages
      return data.map(o => {
        const phone = o.phone || o.customerPhone || '';
        const weight = o.estimatedWeight !== undefined ? o.estimatedWeight : (o.estWeight !== undefined ? o.estWeight : 3);
        const actualW = (o.actualWeight !== undefined && o.actualWeight !== null) ? o.actualWeight : weight;
        const disc = o.voucherDiscount !== undefined ? o.voucherDiscount : (o.discount !== undefined ? o.discount : 0);
        const total = o.totalPrice !== undefined ? o.totalPrice : (o.finalAmount !== undefined ? o.finalAmount : (o.totalAmount !== undefined ? o.totalAmount : (o.estimatedTotal !== undefined ? o.estimatedTotal : 0)));
        const courierPhone = (o.courier && o.courier.includes('Rian')) || !o.courierPhone ? '+62 882-7416-4489' : o.courierPhone;
        async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return {
          ...o,
          phone: phone,
          customerPhone: phone,
          estWeight: weight,
          estimatedWeight: weight,
          actualWeight: actualW,
          weight: actualW,
          discount: disc,
          voucherDiscount: disc,
          totalPrice: total,
          totalAmount: total,
          finalAmount: total,
          estimatedTotal: total,
          courierPhone: courierPhone
        };
      });
    } catch (e) {
      return DEFAULT_ORDERS;
    }
  }

  function getOrder(resi) {
    const list = getOrders();
    const query = cleanResi(resi);
    return list.find(o => cleanResi(o.resi) === query) || null;
  }

  function saveOrder(order) {
    const list = getOrders();
    const idx = list.findIndex(o => cleanResi(o.resi) === cleanResi(order.resi));
    if (idx !== -1) {
      list[idx] = order;
    } else {
      list.unshift(order);
    }
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(list));
    _syncRequest('PUT', '/api/orders/' + encodeURIComponent(cleanResi(order.resi)), order);
    return order;
  }

  function createOrder(data) {
    const list = getOrders();
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const dateObj = new Date();
    const yearMonth = dateObj.getFullYear() + ('0' + (dateObj.getMonth() + 1)).slice(-2);
    const resi = `LK-${yearMonth}-${randomCode}`;

    const nowStr = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) +
      ', ' + ('0' + dateObj.getHours()).slice(-2) + ':' + ('0' + dateObj.getMinutes()).slice(-2) + ' WIB';

    const totalPrice = data.totalPrice || Math.round((data.pricePerKg || 9000) * (data.estWeight || data.estimatedWeight || 3) - (data.discount || data.voucherDiscount || 0) + (data.deliveryFee !== undefined ? data.deliveryFee : 5000));

    const newOrder = {
      resi: resi,
      customerName: data.customerName || 'Pelanggan',
      customerPhone: data.customerPhone || data.phone || '',
      phone: data.phone || data.customerPhone || '',
      address: data.address || 'Alamat Penjemputan',
      serviceId: data.serviceId || 'cuci-setrika',
      serviceName: data.serviceName || 'Cuci Setrika',
      pricePerKg: data.pricePerKg || 9000,
      estWeight: data.estWeight || data.estimatedWeight || 3,
      estimatedWeight: data.estimatedWeight || data.estWeight || 3,
      actualWeight: data.actualWeight || null,
      deliveryType: data.deliveryType || 'Kurir Antar-Jemput',
      deliveryFee: data.deliveryFee !== undefined ? data.deliveryFee : 5000,
      voucherCode: data.voucherCode || '',
      discount: data.discount || data.voucherDiscount || 0,
      voucherDiscount: data.voucherDiscount || data.discount || 0,
      totalPrice: totalPrice,
      totalAmount: totalPrice,
      finalAmount: totalPrice,
      estimatedTotal: totalPrice,
      paymentMethod: data.paymentMethod || 'QRIS Midtrans',
      paymentStatus: 'Menunggu Pembayaran',
      courier: data.deliveryType === 'Antar Mandiri (Drop-off)' ? '-' : 'Rian Pratama',
      courierPhone: '+62 882-7416-4489',
      courierVehicle: 'Honda Vario B 4910 SKS',
      notes: data.notes || '-',
      stage: data.deliveryType === 'Antar Mandiri (Drop-off)' ? 2 : 1,
      status: data.deliveryType === 'Antar Mandiri (Drop-off)' ? 'Diterima di Outlet' : 'Menunggu Jemput',
      createdAt: nowStr,
      timeline: [
        { stage: 1, title: 'Pesanan Diterima & Dijadwalkan', time: nowStr, done: true },
        { stage: 2, title: 'Dijemput Kurir', time: 'Dalam Jadwal', done: false },
        { stage: 3, title: 'Diterima & Ditimbang di Outlet', time: '-', done: false },
        { stage: 4, title: 'Proses Pencucian Higienis', time: '-', done: false },
        { stage: 5, title: 'Pengeringan & Setrika Uap', time: '-', done: false },
        { stage: 6, title: 'Quality Control & Siap Diantar', time: '-', done: false },
        { stage: 7, title: 'Selesai Diterima Pelanggan', time: '-', done: false }
      ]
    };

    list.unshift(newOrder);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(list));
    _syncRequest('POST', '/api/orders', newOrder);
    return newOrder;
  }

  function updateOrderStatus(resi, newStage, actualWeight, courier, paymentStatus) {
    const order = getOrder(resi);
    if (!order) return null;

    let updates = {};
    if (typeof newStage === 'object' && newStage !== null) {
      updates = newStage;
    } else {
      updates = {
        stage: newStage,
        actualWeight: actualWeight,
        courier: courier,
        paymentStatus: paymentStatus
      };
    }

    if (updates.stage !== undefined && updates.stage !== null) {
      order.stage = parseInt(updates.stage, 10);
      const stageObj = STAGES.find(s => s.id === order.stage);
      if (stageObj) order.status = stageObj.name;

      // Update timeline items
      if (order.timeline && order.timeline.length) {
        order.timeline.forEach((t) => {
          if (t.stage <= order.stage) {
            t.done = true;
          }
        });
      }
    }

    if (updates.actualWeight !== undefined && updates.actualWeight !== null && updates.actualWeight !== '') {
      order.actualWeight = parseFloat(updates.actualWeight);
      // Recalculate price
      const weight = order.actualWeight;
      const subtotal = weight * (order.pricePerKg || 9000);
      let disc = 0;
      if (order.voucherCode) {
        disc = Math.min(subtotal * 0.10, 20000);
      }
      order.discount = disc;
      order.voucherDiscount = disc;
      order.totalPrice = Math.round(subtotal - disc + (order.deliveryFee || 0));
      order.totalAmount = order.totalPrice;
      order.finalAmount = order.totalPrice;
      order.estimatedTotal = order.totalPrice;
    }

    if (updates.courier !== undefined && updates.courier !== null) {
      order.courier = updates.courier;
    }

    if (updates.paymentStatus !== undefined && updates.paymentStatus !== null) {
      order.paymentStatus = updates.paymentStatus;
    }

    if (updates.paymentMethod !== undefined && updates.paymentMethod !== null) {
      order.paymentMethod = updates.paymentMethod;
    }

    if (updates.statusHistory !== undefined && Array.isArray(updates.statusHistory)) {
      order.statusHistory = updates.statusHistory;
    }

    saveOrder(order);
    return order;
  }

  function getOrdersByPhone(phone) {
    const clean = cleanPhone(phone);
    if (!clean) return [];
    const list = getOrders();
    return list.filter(o => {
      const p = cleanPhone(o.customerPhone);
      return p && (p.includes(clean) || clean.includes(p));
    });
  }

  // Services CRUD
  function getServices() {
    init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SERVICES)) || DEFAULT_SERVICES;
    } catch (e) {
      return DEFAULT_SERVICES;
    }
  }

  function saveService(service) {
    const list = getServices();
    const idx = list.findIndex(s => s.id === service.id);
    if (idx !== -1) {
      list[idx] = service;
    } else {
      list.push(service);
    }
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(list));
    _syncRequest('POST', '/api/services', service);
    return service;
  }

  // Vouchers CRUD
  function getVouchers() {
    init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.VOUCHERS)) || DEFAULT_VOUCHERS;
    } catch (e) {
      return DEFAULT_VOUCHERS;
    }
  }

  function saveVoucher(voucher) {
    const list = getVouchers();
    const idx = list.findIndex(v => v.code.toUpperCase() === voucher.code.toUpperCase());
    if (idx !== -1) {
      list[idx] = voucher;
    } else {
      list.unshift(voucher);
    }
    localStorage.setItem(STORAGE_KEYS.VOUCHERS, JSON.stringify(list));
    _syncRequest('POST', '/api/vouchers', voucher);
    return voucher;
  }

  // Staff CRUD
  function getStaff() {
    init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.STAFF)) || DEFAULT_STAFF;
    } catch (e) {
      return DEFAULT_STAFF;
    }
  }

  function syncSessionWithStaff(staffMember, previousEmail) {
    const curSession = getSession();
    if (!curSession || !staffMember) return;
    const curEmail = String(curSession.email || '').toLowerCase();
    const nextEmail = String(staffMember.email || '').toLowerCase();
    const prevEmail = String(previousEmail || '').toLowerCase();
    const isMatch =
      (curSession.id && staffMember.id && curSession.id === staffMember.id) ||
      (curEmail && (curEmail === nextEmail || (prevEmail && curEmail === prevEmail)));
    if (isMatch) {
      const updatedSession = {
        ...curSession,
        id: staffMember.id || curSession.id,
        name: staffMember.name || curSession.name,
        email: staffMember.email || curSession.email,
        role: staffMember.role || curSession.role,
        roleLabel: staffMember.roleLabel || curSession.roleLabel
      };
      setSession(updatedSession);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('laundryku:session-updated', { detail: updatedSession }));
      }
    }
  }

  function saveStaff(staffMember, previousEmail) {
    const list = getStaff();
    const idx = list.findIndex(s => s.id === staffMember.id || (!staffMember.id && s.email === staffMember.email));
    const prevEmail = previousEmail || (idx !== -1 ? list[idx].email : null);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...staffMember };
    } else {
      list.push(staffMember);
    }
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(list));
    syncSessionWithStaff(idx !== -1 ? list[idx] : staffMember, prevEmail);
    _syncRequest('POST', '/api/staff', staffMember);
    return staffMember;
  }

  async function saveStaffAsync(staffMember, isUpdate = false, previousEmail = null) {
    const list = getStaff();
    const idx = list.findIndex(s => s.id === staffMember.id);
    const prevEmail = previousEmail || (idx !== -1 ? list[idx].email : null);
    const merged = idx !== -1 ? { ...list[idx], ...staffMember } : staffMember;
    if (idx !== -1) {
      list[idx] = merged;
    } else {
      list.push(merged);
    }
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(list));
    syncSessionWithStaff(merged, prevEmail);

    const method = isUpdate && merged.id ? 'PUT' : 'POST';
    const endpoint = isUpdate && merged.id ? '/api/staff/' + encodeURIComponent(merged.id) : '/api/staff';
    if (typeof fetch !== 'function' || typeof window === 'undefined') {
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: true, data: merged, offline: true };
    }
    try {
      const res = await fetch(getApiBaseUrl() + endpoint, {
        method,
        headers: _authHeaders(),
        body: JSON.stringify(merged)
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, status: res.status, data: merged, error: errBody.error || ('HTTP ' + res.status) };
      }
      const saved = await res.json();
      if (saved && saved.id) {
        const freshList = getStaff();
        const freshIdx = freshList.findIndex(s => s.id === saved.id);
        if (freshIdx !== -1) freshList[freshIdx] = { ...freshList[freshIdx], ...saved };
        else freshList.push(saved);
        localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(freshList));
        syncSessionWithStaff(saved, prevEmail);
      }
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: true, data: saved };
    } catch (err) {
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, data: merged, error: err && err.message ? err.message : 'Koneksi server gagal' };
    }
  }

  // Session
  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION)) || null;
    } catch (e) {
      return null;
    }
  }

  function setSession(user) {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
  }

  function logout() {
    const token = getAuthToken();
    if (token && typeof fetch === 'function') {
      fetch(getApiBaseUrl() + '/api/auth/logout', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token }
      }).catch(() => {});
    }
    clearAuthToken();
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    window.location.href = 'login-staf.html';
  }

  async function loginStaff(email, password) {
    if (typeof fetch !== 'function') return { ok: false, error: 'Fetch tidak tersedia' };
    try {
      const res = await fetch(getApiBaseUrl() + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, status: res.status, code: data.code || '', error: data.error || 'Login gagal.' };
      }
      setAuthToken(data.token);
      setSession({ ...data.user, loggedAt: new Date().toISOString() });
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: true, user: data.user, token: data.token };
    } catch (err) {
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, error: 'Tidak dapat terhubung ke server autentikasi.' };
    }
  }

  async function verifySession(allowedRoles) {
    const token = getAuthToken();
    if (!token) return { ok: false, reason: 'unauthenticated' };
    try {
      const res = await fetch(getApiBaseUrl() + '/api/auth/me', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (!res.ok) {
        clearAuthToken();
        localStorage.removeItem(STORAGE_KEYS.SESSION);
        async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, reason: 'unauthenticated' };
      }
      const data = await res.json();
      const user = data.user;
      if (!user) return { ok: false, reason: 'unauthenticated' };
      setSession({ ...user, loggedAt: (getSession() || {}).loggedAt || new Date().toISOString() });
      if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(user.role)) {
        async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, reason: 'forbidden', user };
      }
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: true, user };
    } catch (err) {
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, reason: 'network_error', session: getSession() };
    }
  }

  async function changePassword(currentPassword, newPassword) {
    const token = getAuthToken();
    if (!token) return { ok: false, error: 'Sesi tidak ditemukan. Silakan login ulang.' };
    try {
      const res = await fetch(getApiBaseUrl() + '/api/auth/change-password', {
        method: 'POST',
        headers: _authHeaders(),
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: data.error || 'Gagal mengubah kata sandi.' };
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: true, message: data.message || 'Kata sandi berhasil diperbarui.' };
    } catch (err) {
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, error: 'Koneksi server gagal.' };
    }
  }

  async function resetStaffPassword(staffId, newPassword) {
    const token = getAuthToken();
    if (!token) return { ok: false, error: 'Sesi admin diperlukan.' };
    try {
      const res = await fetch(getApiBaseUrl() + '/api/staff/' + encodeURIComponent(staffId) + '/reset-password', {
        method: 'POST',
        headers: _authHeaders(),
        body: JSON.stringify({ newPassword })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: data.error || 'Gagal mereset kata sandi.' };
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: true, staff: data.staff };
    } catch (err) {
      async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return { ok: false, error: 'Koneksi server gagal.' };
    }
  }

  // Transaction Financial Summary for POS Cashier & Admin
  function getTransactionSummary() {
    const list = getOrders();
    let totalRevenue = 0;
    let paidAmount = 0;
    let unpaidAmount = 0;
    let paidCount = 0;
    let unpaidCount = 0;
    let qrisAmount = 0;
    let qrisCount = 0;
    let cashAmount = 0;
    let cashCount = 0;
    let codAmount = 0;
    let codCount = 0;

    list.forEach(o => {
      const total = o.totalPrice || o.finalAmount || o.totalAmount || o.estimatedTotal || 0;
      totalRevenue += total;
      const isPaid = (o.paymentStatus || '').toLowerCase() === 'lunas';
      const method = (o.paymentMethod || '').toLowerCase();

      if (isPaid) {
        paidCount++;
        paidAmount += total;
      } else {
        unpaidCount++;
        unpaidAmount += total;
      }

      if (method.includes('qris') || method.includes('midtrans')) {
        qrisCount++;
        qrisAmount += total;
      } else if (method.includes('cod')) {
        codCount++;
        codAmount += total;
      } else {
        cashCount++;
        cashAmount += total;
      }
    });

    const averageTicket = list.length > 0 ? Math.round(totalRevenue / list.length) : 0;

    async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return {
      totalTransactions: list.length,
      totalRevenue,
      paidCount,
      paidAmount,
      unpaidCount,
      unpaidAmount,
      qrisCount,
      qrisAmount,
      cashCount,
      cashAmount,
      codCount,
      codAmount,
      averageTicket
    };
  }

  // Auto-init on script load
  init();
  syncFromDatabase();

  function animateCounter(el, target, prefix = '', suffix = '', duration = 550) {
    if (!el) return;
    const endVal = Number(target) || 0;
    const prefersReduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || endVal === 0) {
      el.textContent = prefix + endVal.toLocaleString('id-ID') + suffix;
      return;
    }
    const startVal = Number(el.dataset.lkLastVal || 0);
    el.dataset.lkLastVal = String(endVal);
    if (startVal === endVal) {
      el.textContent = prefix + endVal.toLocaleString('id-ID') + suffix;
      return;
    }
    const startTime = performance.now();
    function tick(now) {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      el.textContent = prefix + current.toLocaleString('id-ID') + suffix;
      if (elapsed < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function setButtonLoading(btn, isLoading, loadingText = 'Memproses...') {
    if (!btn) return;
    if (isLoading) {
      if (!btn.dataset.lkOrigHtml) btn.dataset.lkOrigHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="lk-spinner"></span><span>${loadingText}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.lkOrigHtml) {
        btn.innerHTML = btn.dataset.lkOrigHtml;
        delete btn.dataset.lkOrigHtml;
      }
    }
  }

  async function enforcePortalRole(allowedRoles) {
    const portalFor = (role) => role === 'kasir' ? 'kasir.html' : (role === 'kurir' ? 'kurir.html' : 'admin.html');
    const token = getAuthToken();
    if (token) {
      const check = await verifySession(allowedRoles);
      if (check.reason === 'unauthenticated') {
        window.location.href = 'login-staf.html';
        return false;
      }
      if (check.reason === 'forbidden' && check.user) {
        window.location.href = portalFor(check.user.role);
        return false;
      }
      return true;
    }
    const sess = getSession();
    if (!sess) {
      window.location.href = 'login-staf.html';
      return false;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length && !allowedRoles.includes(sess.role)) {
      window.location.href = portalFor(sess.role);
      return false;
    }
    return true;
  }

  return {
    STAGES,
    init,
    getApiBaseUrl,
    syncFromDatabase,
    formatRupiah,
    cleanResi,
    cleanPhone,
    getOrders,
    getOrder,
    getOrderByResi: getOrder,
    saveOrder,
    createOrder,
    deleteOrder,
    updateOrderStatus,
    getOrdersByPhone,
    getTransactionSummary,
    getServices,
    saveService,
    getVouchers,
    saveVoucher,
    getStaff,
    saveStaff,
    saveStaffAsync,
    getSession,
    setSession,
    logout,
    getAuthToken,
    setAuthToken,
    clearAuthToken,
    loginStaff,
    verifySession,
    enforcePortalRole,
    changePassword,
    resetStaffPassword,
    fetchOrderByResi,
    animateCounter,
    setButtonLoading
  };
})();

if (typeof window !== 'undefined') {
  window.LaundryKu = LaundryKu;
}
if (typeof global !== 'undefined') {
  global.LaundryKu = LaundryKu;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LaundryKu;
}


/**
 * Otomatis mengaktifkan Menu Navigasi Drawer Responsif di Mobile (HP)
 * untuk seluruh panel staf (admin, kasir, kurir) agar tampilan rapi & tidak berantakan
 */
(function setupResponsiveMobileNav() {
  function initNav() {
    // Hanya inisialisasi drawer navigasi untuk aside navigasi staf (bukan ringkasan pesanan pada pesan.html / sukses.html)
    const aside = document.querySelector('aside.fixed, aside[class*="w-72"], aside[class*="w-64"]');
    const header = document.querySelector('header');
    if (!aside || !header) return;
    if (aside.classList.contains('sticky') || aside.closest('.grid')) return;

    // 1. Buat backdrop overlay jika belum ada
    let backdrop = document.querySelector('.lk-mobile-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'lk-mobile-backdrop';
      document.body.appendChild(backdrop);
    }

    // 2. Suntikkan tombol burger menu di header jika belum ada
    if (!header.querySelector('.lk-mobile-toggle')) {
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'lk-mobile-toggle';
      toggleBtn.setAttribute('aria-label', 'Buka Menu Navigasi');
      toggleBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size:22px;vertical-align:middle;">menu</span>';

      // Masukkan sebelum elemen pertama di header
      const firstFlex = header.querySelector('.flex.items-center') || header.firstElementChild || header;
      firstFlex.insertBefore(toggleBtn, firstFlex.firstChild);

      toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        aside.classList.toggle('mobile-nav-open');
        backdrop.classList.toggle('active');
      });
    }

    // 3. Tambahkan tombol Tutup (X) di dalam sidebar saat mobile
    if (!aside.querySelector('.lk-mobile-close-btn')) {
      const asideTop = aside.querySelector('.h-16') || aside.firstElementChild;
      if (asideTop) {
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'lk-mobile-close-btn';
        closeBtn.setAttribute('aria-label', 'Tutup Menu');
        closeBtn.style.cssText = 'width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;background:#DBEAFE;color:#2563EB;border:1px solid rgba(147,197,253,0.65);cursor:pointer;margin-left:auto;';
        closeBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size:18px;">close</span>';
        asideTop.appendChild(closeBtn);

        closeBtn.addEventListener('click', function () {
          aside.classList.remove('mobile-nav-open');
          backdrop.classList.remove('active');
        });
      }
    }

    // 4. Klik backdrop atau link nav otomatis menutup menu
    backdrop.addEventListener('click', function () {
      aside.classList.remove('mobile-nav-open');
      backdrop.classList.remove('active');
    });

    aside.querySelectorAll('nav a, a[data-path]').forEach(function (link) {
      link.addEventListener('click', function () {
        aside.classList.remove('mobile-nav-open');
        backdrop.classList.remove('active');
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }
})();


/**
 * ============================================================
 * LaundryKu Admin Account Manager
 * - Ganti Akun (switch user) di semua halaman staf
 * - Google Sign-In (OAuth popup) untuk login admin
 * - Hapus / reset data demo
 * ============================================================
 */
(function setupAdminAccountPanel() {
  'use strict';

  // ---- Helpers ----
  function getSession() {
    try { return JSON.parse(localStorage.getItem('laundryku_session')) || null; } catch { return null; }
  }
  function setSession(user) {
    localStorage.setItem('laundryku_session', JSON.stringify(user));
  }

  // ---- Build Account Dropdown ----
  function buildAccountDropdown() {
    const isStaffPage = document.querySelector('aside.fixed, aside[class*="w-72"], aside[class*="w-64"]');
    if (!isStaffPage) return;

    // Inject Google Sign-In SDK
    if (!document.getElementById('google-gsi-script')) {
      const gsiScript = document.createElement('script');
      gsiScript.id = 'google-gsi-script';
      gsiScript.src = 'https://accounts.google.com/gsi/client';
      gsiScript.async = true;
      gsiScript.defer = true;
      document.head.appendChild(gsiScript);
    }

    // Find profile area in header (right section)
    const header = document.querySelector('header.fixed');
    if (!header) return;

    // Find the existing profile pill (contains name + avatar)
    const profilePill = header.querySelector('[class*="bg-surface-container-low"]:last-child');
    if (!profilePill) return;

    // Avoid double-inject
    if (header.querySelector('#lk-account-wrapper')) return;

    const rawSession = getSession();
    let session = rawSession;
    if (rawSession && typeof window.LaundryKu !== 'undefined' && typeof window.LaundryKu.getStaff === 'function') {
      const stList = window.LaundryKu.getStaff();
      const matched = stList.find(s =>
        (rawSession.id && s.id === rawSession.id) ||
        (rawSession.email && s.email && s.email.toLowerCase() === rawSession.email.toLowerCase())
      );
      if (matched && matched.name && matched.name !== rawSession.name) {
        session = { ...rawSession, id: matched.id, name: matched.name, email: matched.email, role: matched.role, roleLabel: matched.roleLabel };
        setSession(session);
      }
    }
    const displayName = session?.name || 'Pengguna';
    const displayEmail = session?.email || '';
    const photoUrl = session?.photoUrl || '';
    const isGoogle = session?.provider === 'google';

    // Build avatar
    const avatarHtml = photoUrl
      ? `<img src="${photoUrl}" class="w-8 h-8 rounded-full object-cover border border-outline-variant" alt="Avatar">`
      : `<div class="w-8 h-8 rounded-full bg-primary flex items-center justify-center"><span class="material-symbols-outlined text-on-primary text-[18px]">person</span></div>`;

    // Create wrapper
    const wrapper = document.createElement('div');
    wrapper.id = 'lk-account-wrapper';
    wrapper.className = 'relative';
    wrapper.innerHTML = `
      <button id="lk-account-btn" type="button"
        class="flex items-center gap-space-md py-1 px-space-sm rounded-full bg-surface-container-low hover:bg-surface-container-high transition-colors cursor-pointer border border-transparent hover:border-outline-variant">
        <div class="flex flex-col text-right pl-space-xs">
          <span class="font-label-md text-label-md text-on-surface font-semibold leading-tight" id="lk-acc-name">${displayName}</span>
          <span class="font-body-sm text-body-sm text-on-surface-variant leading-tight" id="lk-acc-email">${displayEmail}</span>
        </div>
        ${avatarHtml}
        <span class="material-symbols-outlined text-[16px] text-on-surface-variant ml-0.5">expand_more</span>
      </button>

      <!-- Dropdown -->
      <div id="lk-account-dropdown"
        class="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-outline-variant z-[99999] overflow-hidden"
        style="display:none;">

        <!-- Profile info -->
        <div class="px-4 py-3 bg-primary-fixed/40 border-b border-outline-variant flex items-center gap-3">
          <div id="lk-dd-avatar" class="shrink-0">
            ${photoUrl
              ? `<img src="${photoUrl}" class="w-12 h-12 rounded-full object-cover" alt="Avatar">`
              : `<div class="w-12 h-12 rounded-full bg-primary flex items-center justify-center"><span class="material-symbols-outlined text-on-primary text-[22px]">person</span></div>`}
          </div>
          <div class="flex flex-col min-w-0">
            <span class="font-label-lg text-label-lg text-on-surface font-semibold truncate" id="lk-dd-name">${displayName}</span>
            <span class="font-body-sm text-body-sm text-on-surface-variant truncate" id="lk-dd-email">${displayEmail}</span>
            ${isGoogle ? `<span class="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5 w-fit">
              <svg class="w-3 h-3" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              Akun Google
            </span>` : ''}
          </div>
        </div>

        <!-- Menu items -->
        <div class="py-1">
          <!-- Edit Profil -->
          <button type="button" onclick="lkEditProfile()"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-container-low text-on-surface text-sm transition-colors">
            <span class="material-symbols-outlined text-[20px] text-on-surface-variant">edit</span>
            <span class="font-label-lg text-label-lg">Edit Profil Akun</span>
          </button>

          <!-- Login Google -->
          <button type="button" onclick="lkGoogleLogin()"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-container-low text-on-surface text-sm transition-colors">
            <svg class="w-5 h-5 ml-0.5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            <span class="font-label-lg text-label-lg">Masuk dengan Akun Google</span>
          </button>

          <!-- Ganti Akun -->
          <button type="button" onclick="lkSwitchAccount()"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-container-low text-on-surface text-sm transition-colors">
            <span class="material-symbols-outlined text-[20px] text-on-surface-variant">switch_account</span>
            <span class="font-label-lg text-label-lg">Ganti Akun / Portal</span>
          </button>

          <div class="border-t border-outline-variant my-1"></div>

          <!-- Reset Data Demo -->
          <button type="button" onclick="lkResetDemoData()"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-amber-50 text-amber-800 text-sm transition-colors">
            <span class="material-symbols-outlined text-[20px] text-amber-700">restart_alt</span>
            <span class="font-label-lg text-label-lg">Reset Data Demo</span>
          </button>

          <!-- Hapus Semua Data -->
          <button type="button" onclick="lkClearAllData()"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-error-container text-error text-sm transition-colors">
            <span class="material-symbols-outlined text-[20px]">delete_forever</span>
            <span class="font-label-lg text-label-lg">Hapus Semua Data Lokal</span>
          </button>

          <div class="border-t border-outline-variant my-1"></div>

          <!-- Logout -->
          <a href="login-staf.html"
            class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-error-container text-error text-sm transition-colors cursor-pointer">
            <span class="material-symbols-outlined text-[20px]">logout</span>
            <span class="font-label-lg text-label-lg font-semibold">Keluar Sistem</span>
          </a>
        </div>
      </div>
    `;

    function refreshHeaderAccountUI(sess) {
      const s = sess || getSession();
      if (!s) return;
      const elName = document.getElementById('lk-acc-name');
      const elEmail = document.getElementById('lk-acc-email');
      const ddName = document.getElementById('lk-dd-name');
      const ddEmail = document.getElementById('lk-dd-email');
      if (elName && s.name) elName.textContent = s.name;
      if (elEmail && s.email) elEmail.textContent = s.email;
      if (ddName && s.name) ddName.textContent = s.name;
      if (ddEmail && s.email) ddEmail.textContent = s.email;
    }

    window.addEventListener('laundryku:session-updated', function (ev) {
      refreshHeaderAccountUI(ev && ev.detail ? ev.detail : null);
    });
    window.addEventListener('laundryku:synced', function () {
      refreshHeaderAccountUI();
    });

    // Replace the old profile pill or append
    profilePill.replaceWith(wrapper);

    // Toggle dropdown
    document.getElementById('lk-account-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      const dd = document.getElementById('lk-account-dropdown');
      dd.style.display = dd.style.display === 'none' ? 'block' : 'none';
    });
    document.addEventListener('click', function () {
      const dd = document.getElementById('lk-account-dropdown');
      if (dd) dd.style.display = 'none';
    });
  }

  // ---- Edit Profile ----
  window.lkEditProfile = function () {
    const dd = document.getElementById('lk-account-dropdown');
    if (dd) dd.style.display = 'none';

    const session = getSession();
    const name = prompt('Nama tampilan Anda:', session?.name || '');
    if (name === null) return;
    const email = prompt('Email / ID Pengguna:', session?.email || '');
    if (email === null) return;

    const updated = { ...(session || {}), name: name.trim(), email: email.trim() };
    setSession(updated);

    // Update UI
    const nameEl = document.getElementById('lk-acc-name');
    const emailEl = document.getElementById('lk-acc-email');
    const ddNameEl = document.getElementById('lk-dd-name');
    const ddEmailEl = document.getElementById('lk-dd-email');
    if (nameEl) nameEl.textContent = name;
    if (emailEl) emailEl.textContent = email;
    if (ddNameEl) ddNameEl.textContent = name;
    if (ddEmailEl) ddEmailEl.textContent = email;

    lkToast('Profil berhasil diperbarui ✓', 'success');
  };

  // ---- Google Sign-In ----
  window.lkGoogleLogin = function () {
    const dd = document.getElementById('lk-account-dropdown');
    if (dd) dd.style.display = 'none';

    // Google OAuth One Tap / Popup
    // Client ID public LaundryKu (demo — ganti dengan Client ID Google Cloud Anda)
    const CLIENT_ID = ''; // <-- Isi dengan Google OAuth Client ID Anda

    if (!CLIENT_ID) {
      lkToast('Google Sign-In perlu dikonfigurasi.\nTambahkan Google OAuth Client ID di laundryku-data.js', 'warn');
      return;
    }

    if (typeof google === 'undefined' || !google.accounts) {
      lkToast('SDK Google Sign-In belum siap, coba lagi sebentar...', 'warn');
      return;
    }

    google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: function (response) {
        // Decode JWT credential
        try {
          const payload = JSON.parse(atob(response.credential.split('.')[1]));
          const session = getSession() || {};
          const updated = {
            ...session,
            name: payload.name,
            email: payload.email,
            photoUrl: payload.picture,
            provider: 'google',
            googleSub: payload.sub
          };
          setSession(updated);

          // Update avatar & name in UI
          const nameEl = document.getElementById('lk-acc-name');
          const emailEl = document.getElementById('lk-acc-email');
          if (nameEl) nameEl.textContent = payload.name;
          if (emailEl) emailEl.textContent = payload.email;

          const avatarWrap = document.getElementById('lk-dd-avatar');
          if (avatarWrap) avatarWrap.innerHTML = `<img src="${payload.picture}" class="w-12 h-12 rounded-full object-cover" alt="Avatar">`;

          lkToast(`Berhasil masuk sebagai ${payload.name} ✓`, 'success');
        } catch (err) {
          lkToast('Gagal memproses login Google', 'error');
        }
      }
    });

    google.accounts.id.prompt(function (notification) {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        // Fallback to popup
        google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: 'profile email',
          callback: (tokenResponse) => {
            if (tokenResponse && tokenResponse.access_token) {
              fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: 'Bearer ' + tokenResponse.access_token }
              }).then(r => r.json()).then(profile => {
                const session = getSession() || {};
                const updated = { ...session, name: profile.name, email: profile.email, photoUrl: profile.picture, provider: 'google' };
                setSession(updated);
                const nameEl = document.getElementById('lk-acc-name');
                if (nameEl) nameEl.textContent = profile.name;
                lkToast(`Berhasil masuk sebagai ${profile.name} ✓`, 'success');
              });
            }
          }
        }).requestAccessToken();
      }
    });
  };

  // ---- Switch Account (kembali ke portal login) ----
  window.lkSwitchAccount = function () {
    const dd = document.getElementById('lk-account-dropdown');
    if (dd) dd.style.display = 'none';
    LaundryKu.logout();
    window.location.href = 'login-staf.html';
  };

  // ---- Reset Data Demo ----
  window.lkResetDemoData = function () {
    const dd = document.getElementById('lk-account-dropdown');
    if (dd) dd.style.display = 'none';
    if (!confirm('Reset semua data ke kondisi demo awal? Semua pesanan, layanan, dan voucher akan dikembalikan ke contoh bawaan.')) return;
    localStorage.removeItem('laundryku_orders');
    localStorage.removeItem('laundryku_services');
    localStorage.removeItem('laundryku_vouchers');
    lkToast('Data demo berhasil direset. Halaman akan dimuat ulang...', 'success');
    setTimeout(() => location.reload(), 1200);
  };

  // ---- Hapus Semua Data ----
  window.lkClearAllData = function () {
    const dd = document.getElementById('lk-account-dropdown');
    if (dd) dd.style.display = 'none';
    if (!confirm('HAPUS SEMUA data lokal LaundryKu? Ini akan menghapus semua pesanan, akun, sesi, dan pengaturan. Tindakan tidak bisa dibatalkan!')) return;
    const keys = Object.keys(localStorage).filter(k => k.startsWith('laundryku'));
    keys.forEach(k => localStorage.removeItem(k));
    lkToast('Semua data dihapus. Mengalihkan ke halaman login...', 'error');
    setTimeout(() => { window.location.href = 'login-staf.html'; }, 1200);
  };

  // ---- Toast Notification ----
  window.lkToast = function (msg, type) {
    const existing = document.getElementById('lk-toast');
    if (existing) existing.remove();

    const colorMap = {
      success: 'bg-[#047857] text-white',
      error: 'bg-[#b91c1c] text-white',
      warn: 'bg-amber-700 text-white'
    };
    const colorClass = colorMap[type] || 'bg-[#0B1F3A]/90 backdrop-blur-md text-white border border-white/25';

    const toast = document.createElement('div');
    toast.id = 'lk-toast';
    toast.className = `fixed bottom-20 left-1/2 -translate-x-1/2 z-[999999] px-5 py-3 rounded-xl shadow-xl font-semibold text-sm text-center max-w-xs whitespace-pre-line ${colorClass}`;
    toast.style.transition = 'all 0.3s ease';
    toast.style.opacity = '0';
    toast.textContent = msg;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(-50%) translateY(-6px)';
    });
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 400);
    }, 3000);
  };

  // ---- Init ----
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildAccountDropdown);
  } else {
    buildAccountDropdown();
  }
})();




/**
 * ============================================================
 * Fitur Global: Satu-Klik Salin Nomor Resi (Click-to-Copy Resi)
 * Berlaku di semua halaman: Admin, Pesanan, Lacak, Riwayat, Sukses
 * ============================================================
 */
(function setupGlobalResiCopy() {
  function copyResiText(resi) {
    if (!resi) return;
    const clean = resi.replace('#', '').trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(clean).then(() => {
        showResiToast(clean);
      }).catch(() => {
        fallbackCopy(clean);
      });
    } else {
      fallbackCopy(clean);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showResiToast(text);
    } catch (e) {
      prompt('Salin nomor resi berikut:', text);
    }
    document.body.removeChild(ta);
  }

  function showResiToast(resi) {
    let t = document.getElementById('lk-resi-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'lk-resi-toast';
      t.style.cssText = 'position:fixed;bottom:28px;left:50%;transform:translateX(-50%) translateY(10px);background:linear-gradient(135deg,#2563EB,#0B1F3A);color:#ffffff;padding:12px 24px;border-radius:28px;font-size:13.5px;font-weight:700;z-index:9999999;border:1px solid rgba(255,255,255,0.35);backdrop-filter:blur(12px);box-shadow:0 8px 24px rgba(37,99,235,0.35);transition:all 0.25s cubic-bezier(0.16,1,0.3,1);opacity:0;pointer-events:none;display:flex;align-items:center;gap:10px;';
      document.body.appendChild(t);
    }
    t.innerHTML = `<span style="font-size:18px;">📋</span> <span>Nomor Resi <strong>#${resi}</strong> berhasil disalin!</span>`;
    t.style.opacity = '1';
    t.style.transform = 'translateX(-50%) translateY(0)';
    if (navigator.vibrate) {
      try { navigator.vibrate(40); } catch(e){}
    }
    clearTimeout(t._timer);
    t._timer = setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateX(-50%) translateY(10px)';
    }, 2500);
  }

  window.copyResi = copyResiText;
  window.copyResiText = copyResiText;
  if (typeof LaundryKu !== 'undefined') {
    LaundryKu.copyResi = copyResiText;
  }

  document.addEventListener('click', function(e) {
    // 1. Check if clicked element or any parent has data-resi
    const elWithResi = e.target.closest('[data-resi]');
    if (elWithResi && elWithResi.dataset.resi) {
      copyResiText(elWithResi.dataset.resi);
      return;
    }

    // 2. Check if clicked element or direct container has LK- resi pattern
    const textTarget = e.target.closest('td, th, p, span, div, strong, a, button');
    if (textTarget) {
      // Don't trigger if user clicked an action button like delete or process
      if (textTarget.closest('button:not([title*="resi"]):not([onclick*="copy"])') && !textTarget.textContent.includes('LK-')) {
        return;
      }
      const text = textTarget.innerText || textTarget.textContent || '';
      const match = text.match(/LK-\d{6}-\d{4}/i) || text.match(/LK-[A-Za-z0-9-]+/i);
      if (match) {
        copyResiText(match[0]);
      }
    }
  });
})();

// Auto-inject mobile glass menu for customer pages that use desktop-only <nav class="hidden xl:flex">
(function setupCustomerMobileNav() {
  function init() {
    const header = document.querySelector('header.fixed');
    if (!header || document.getElementById('mobileCustomerNav')) return;
    const nav = header.querySelector('nav');
    if (!nav) return;

    const rightBox = header.querySelector('.h-20 > div:last-child') || header.firstElementChild?.lastElementChild;
    if (!rightBox) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Menu Navigasi');
    btn.className = 'xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/60 hover:bg-white/85 border border-white/75 text-primary transition-all';
    btn.innerHTML = '<span class="material-symbols-outlined text-[22px]">menu</span>';
    rightBox.appendChild(btn);

    const drawer = document.createElement('div');
    drawer.id = 'mobileCustomerNav';
    drawer.className = 'hidden xl:hidden border-t border-white/60 bg-white/85 backdrop-blur-xl px-4 py-3 shadow-lg';
    const list = document.createElement('div');
    list.className = 'flex flex-col gap-1.5 max-w-7xl mx-auto';

    nav.querySelectorAll('a').forEach(a => {
      const clone = document.createElement('a');
      clone.href = a.getAttribute('href') || '#';
      clone.textContent = a.textContent.trim();
      clone.className = 'px-3 py-2 rounded-xl text-on-surface-variant hover:bg-white/60 hover:text-primary font-medium text-sm transition-colors';
      clone.addEventListener('click', () => drawer.classList.add('hidden'));
      list.appendChild(clone);
    });

    const staffLink = document.createElement('a');
    staffLink.href = 'login-staf.html';
    staffLink.textContent = 'Masuk Staf';
    staffLink.className = 'sm:hidden px-3 py-2 rounded-xl text-primary font-semibold hover:bg-white/60 text-sm transition-colors';
    list.appendChild(staffLink);

    drawer.appendChild(list);
    header.appendChild(drawer);

    btn.addEventListener('click', () => drawer.classList.toggle('hidden'));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


// Interactive Blue Glassmorphism Runtime: Ambient Parallax, Scroll Navbar & Viewport Reveals
(function setupInteractiveGlassmorphism() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function initInteractive() {
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Inject ambient blue glow & subtle floating glass decor behind content
    if (!document.querySelector('.lk-ambient-layer')) {
      const layer = document.createElement('div');
      layer.className = 'lk-ambient-layer';
      layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML = `
        <div class="lk-ambient-orb lk-ambient-orb-1"></div>
        <div class="lk-ambient-orb lk-ambient-orb-2"></div>
        <div class="lk-ambient-glass-decor hidden lg:block" style="top:18%;left:4%;transform:rotate(-8deg);"></div>
        <div class="lk-ambient-glass-decor hidden lg:block" style="bottom:14%;right:5%;width:120px;height:120px;animation-delay:-4s;"></div>
      `;
      document.body.insertBefore(layer, document.body.firstChild);
    }

    // 2. Scroll-aware Navbar + lightweight Parallax variable
    const header = document.querySelector('header.fixed');
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY || window.pageYOffset || 0;
        if (header) {
          header.classList.toggle('lk-scrolled', y > 16);
        }
        if (!prefersReduced) {
          document.documentElement.style.setProperty('--lk-scroll-y', Math.min(y, 1200) + 'px');
        }
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 3. Intersection Observer for .lk-reveal elements
    const revealEls = document.querySelectorAll('.lk-reveal');
    if (revealEls.length > 0 && 'IntersectionObserver' in window && !prefersReduced) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('lk-visible');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      revealEls.forEach(el => io.observe(el));
    } else {
      revealEls.forEach(el => el.classList.add('lk-visible'));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initInteractive);
  } else {
    initInteractive();
  }
})();
