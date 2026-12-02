import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://bejgavupxtqprkhvvxxi.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_cjiL1FHThzYEClJ8wYVy-A_zl7u2SKn';

export const supabase = createClient(supabaseUrl, supabaseKey);

const LOCAL_ORDERS_KEY = 'cartapro_local_orders_v1';

function readLocalOrders() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeLocalOrders(list) {
  localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(list));
}

export const DAY_NAMES = {
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
};

export function formatARS(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(num);
}

export const isBranchOpen = (...args) => isBranchOpenNow(...args);

export function isBranchOpenNow(schedule) {
  const now = new Date();
  const dayIdx = now.getDay();
  const slot = schedule && typeof schedule === 'object' ? schedule[String(dayIdx)] : null;
  const today = slot && typeof slot === 'object' ? slot : { open: '12:00', close: '23:59', closed: false };
  if (!schedule || typeof schedule !== 'object') return { isOpen: true, today, dayIdx };
  if (!slot || today.closed) return { isOpen: false, today: { ...today, closed: true }, dayIdx };
  if (!today.open || !today.close) return { isOpen: true, today, dayIdx };
  const [oh, om] = String(today.open).split(':').map(Number);
  const [ch, cm] = String(today.close).split(':').map(Number);
  if ([oh, om, ch, cm].some(Number.isNaN)) return { isOpen: true, today, dayIdx };
  const cur = now.getHours() * 60 + now.getMinutes();
  const openM = oh * 60 + om;
  let closeM = ch * 60 + cm;
  if (closeM <= openM) closeM += 24 * 60;
  const adjCur = cur < openM && closeM > 24 * 60 ? cur + 24 * 60 : cur;
  return { isOpen: adjCur >= openM && adjCur <= closeM, today, dayIdx };
}

export function getFinalPrice(product, variantDelta = 0, extrasSum = 0) {
  const basePrice = Number(product.price || 0);
  const discountPct = Number(product.discount_percent || 0);
  const discountedBase = discountPct > 0 ? Math.round(basePrice * (1 - discountPct / 100)) : basePrice;
  const finalPrice = Math.max(0, discountedBase + Number(variantDelta || 0) + Number(extrasSum || 0));
  const originalCombined = Math.max(0, basePrice + Number(variantDelta || 0) + Number(extrasSum || 0));
  return {
    finalPrice,
    originalCombined,
    hasDiscount: discountPct > 0,
    discountPct,
  };
}

export function buildWhatsAppMessage(branch, order, t) {
  const lines = [];
  lines.push(`*${branch.name}* - ${t.newOrderFrom} Carta Pro`);
  lines.push(`*${t.customer}:* ${order.customer_name}`);
  lines.push(`*${t.delivery}:* ${order.delivery_type === 'delivery' ? t.delivery : t.pickup}`);
  if (order.delivery_type === 'delivery') {
    lines.push(`*${t.address}:* ${order.address} (CP ${order.postal_code})${order.floor_apt ? ` - ${order.floor_apt}` : ''}`);
  }
  lines.push('');
  lines.push(`*${t.items}:*`);
  (order.items || []).forEach((item) => {
    const attrLabel = item.variant?.name ? ` [${item.variant.name}]` : '';
    const extLabel = item.extras?.length ? ` (+${item.extras.map((e) => e.name).join(', ')})` : '';
    lines.push(`• ${item.qty}x ${item.title}${attrLabel}${extLabel} — ${formatARS(item.unitPrice * item.qty)}`);
  });
  lines.push('');
  lines.push(`${t.subtotal}: ${formatARS(order.subtotal)}`);
  if (Number(order.discount || 0) > 0) {
    lines.push(`${t.discount} (${order.coupon_code}): -${formatARS(order.discount)}`);
  }
  lines.push(`*${t.total}: ${formatARS(order.total)}*`);

  const payLabelMap = {
    cash: t.cash,
    transfer: t.transfer,
    mp_link: t.mpLink,
    mp_checkout_pro: `${t.mpCard} (${order.payment_status === 'paid' ? t.paidStatus : t.pendingStatus})`,
  };
  lines.push(`*${t.payment}:* ${payLabelMap[order.payment_method] || order.payment_method}`);
  if (order.payment_method === 'cash' && Number(order.cash_amount || 0) > 0) {
    lines.push(`${t.cashAmount}: ${formatARS(order.cash_amount)}`);
    const change = Number(order.cash_amount) - Number(order.total);
    if (change > 0) lines.push(`${t.changeLabel}: ${formatARS(change)}`);
  }
  return encodeURIComponent(lines.join('\n'));
}

export const api = {
  async getBranchCatalog(branchId, includeInactive = false) {
    const [categories, products, coupons] = await Promise.all([
      includeInactive ? this.getAllBranchCategories(branchId) : this.getCategories(branchId),
      includeInactive ? this.getAllBranchProducts(branchId) : this.getProducts(branchId),
      includeInactive ? this.getAllBranchCoupons(branchId) : this.getCoupons(branchId),
    ]);
    return { categories, products, coupons };
  },

  async incrementProductView(prod) {
    if (!prod?.id) return;
    await this.trackEvent(prod.branch_id, 'product_view', prod.id);
  },

  async getBranches() {
    const { data, error } = await supabase.from('branches').select('*').order('created_at', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async saveBranch(branch) {
    if (branch.id) {
      const { data, error } = await supabase.from('branches').update(branch).eq('id', branch.id).select().single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase.from('branches').insert(branch).select().single();
    if (error) throw error;
    return data;
  },

  async getCategories(branchId) {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('branch_id', branchId)
      .eq('active', true)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async getAllBranchCategories(branchId) {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('branch_id', branchId)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async saveCategory(cat) {
    if (cat.id) {
      const { data, error } = await supabase.from('categories').update(cat).eq('id', cat.id).select().single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase.from('categories').insert(cat).select().single();
    if (error) throw error;
    return data;
  },

  async deleteCategory(id) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;
  },

  async getProducts(branchId) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('branch_id', branchId)
      .eq('active', true)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async getAllBranchProducts(branchId) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('branch_id', branchId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async saveProduct(prod) {
    if (prod.id) {
      const { data, error } = await supabase.from('products').update(prod).eq('id', prod.id).select().single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase.from('products').insert(prod).select().single();
    if (error) throw error;
    return data;
  },

  async deleteProduct(id) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
  },

  async getCoupons(branchId) {
    const { data, error } = await supabase.from('coupons').select('*').eq('branch_id', branchId).eq('active', true);
    if (error) throw error;
    return data || [];
  },

  async getAllBranchCoupons(branchId) {
    const { data, error } = await supabase.from('coupons').select('*').eq('branch_id', branchId);
    if (error) throw error;
    return data || [];
  },

  async saveCoupon(coupon) {
    if (coupon.id) {
      const { data, error } = await supabase.from('coupons').update(coupon).eq('id', coupon.id).select().single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase.from('coupons').insert(coupon).select().single();
    if (error) throw error;
    return data;
  },

  async deleteCoupon(id) {
    const { error } = await supabase.from('coupons').delete().eq('id', id);
    if (error) throw error;
  },

  async trackEvent(branchId, eventType, productId = null, metadata = {}) {
    try {
      await supabase.from('analytics_events').insert({
        branch_id: branchId,
        event_type: eventType,
        product_id: productId,
        metadata,
      });
      if (eventType === 'product_view' && productId) {
        const { data: prod } = await supabase.from('products').select('views_count').eq('id', productId).single();
        if (prod) {
          await supabase.from('products').update({ views_count: Number(prod.views_count || 0) + 1 }).eq('id', productId);
        }
      }
    } catch {
      // No bloquear la UX si falla una métrica
    }
  },

  async createOrder(orderPayload) {
    const enriched = {
      ...orderPayload,
      status: orderPayload.status || (orderPayload.payment_status === 'paid' ? 'confirmed' : 'pending_payment'),
      admin_note: orderPayload.admin_note || '',
      created_at: new Date().toISOString(),
    };
    const { data, error } = await supabase.from('orders').insert(enriched).select().single();
    if (error) {
      const fallback = { ...enriched, id: `local-${Date.now()}` };
      const localList = readLocalOrders();
      localList.unshift(fallback);
      writeLocalOrders(localList);
      return fallback;
    }
    const localList = readLocalOrders();
    localList.unshift(data);
    writeLocalOrders(localList);
    return data;
  },

  async getOrderById(orderId) {
    if (!orderId) return null;
    if (String(orderId).startsWith('local-')) {
      return readLocalOrders().find((o) => o.id === orderId) || null;
    }
    const { data, error } = await supabase.from('orders').select('*').eq('id', orderId).single();
    if (!error && data) return data;
    return readLocalOrders().find((o) => o.id === orderId) || null;
  },

  async updateOrder(orderId, patch) {
    const localList = readLocalOrders();
    const updatedLocal = localList.map((o) => (o.id === orderId ? { ...o, ...patch } : o));
    writeLocalOrders(updatedLocal);

    if (String(orderId).startsWith('local-')) {
      return updatedLocal.find((o) => o.id === orderId) || null;
    }

    const { data, error } = await supabase.from('orders').update(patch).eq('id', orderId).select().single();
    if (error) {
      return updatedLocal.find((o) => o.id === orderId) || { id: orderId, ...patch };
    }
    return data;
  },

  async confirmOrderPaidAndMetrics(order, productsCatalog = []) {
    if (!order) return;
    if (order.id && !String(order.id).startsWith('local-')) {
      await supabase.from('orders').update({ payment_status: 'paid', status: 'confirmed' }).eq('id', order.id);
    }
    const localList = readLocalOrders().map((o) =>
      o.id === order.id ? { ...o, payment_status: 'paid', status: 'confirmed' } : o
    );
    writeLocalOrders(localList);

    for (const item of order.items || []) {
      const prod = productsCatalog.find((p) => p.id === item.productId);
      const currentOrders = Number(prod?.orders_count || 0);
      if (item.productId) {
        await supabase
          .from('products')
          .update({ orders_count: currentOrders + Number(item.qty || 1) })
          .eq('id', item.productId);
      }
      await this.trackEvent(order.branch_id, 'order_confirmed', item.productId, {
        order_id: order.id,
        qty: item.qty,
        total: order.total,
      });
    }
  },

  async getBranchAnalytics(branchId) {
    const [{ data: events }, { data: orders }] = await Promise.all([
      supabase.from('analytics_events').select('*').eq('branch_id', branchId),
      supabase.from('orders').select('*').eq('branch_id', branchId).order('created_at', { ascending: false }),
    ]);

    const remoteOrders = orders || [];
    const localOrders = readLocalOrders().filter((o) => o.branch_id === branchId);
    const mergedMap = new Map();
    [...remoteOrders, ...localOrders].forEach((o) => {
      if (o?.id) mergedMap.set(o.id, o);
    });
    const mergedOrders = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
    );

    return { events: events || [], orders: mergedOrders };
  },

  async uploadAsset(file) {
    const ext = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const filePath = `uploads/${fileName}`;
    const { error } = await supabase.storage.from('menu-assets').upload(filePath, file, { upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from('menu-assets').getPublicUrl(filePath);
    return data.publicUrl;
  },

  async loginAdmin(username, password) {
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('*')
        .eq('username', cleanUser)
        .eq('password_hash', cleanPass)
        .maybeSingle();
      if (!error && data) return data;
    } catch {
      // Continuar al respaldo local si falla la consulta
    }
    const demoUsers = [
      { id: 'demo-admin', username: 'admin', password_hash: 'admin123', full_name: 'Administrador General', role: 'super_admin', branch_id: null },
      { id: 'demo-oeste', username: 'oeste', password_hash: 'oeste123', full_name: 'Encargado Oeste', role: 'branch_admin', branch_id: '11111111-1111-1111-1111-111111111111' },
    ];
    return demoUsers.find((u) => u.username === cleanUser && u.password_hash === cleanPass) || null;
  },

  async updateAdminPassword(userId, newPassword) {
    const { error } = await supabase.from('admin_users').update({ password_hash: newPassword }).eq('id', userId);
    if (error) throw error;
  },
};
