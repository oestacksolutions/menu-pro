import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://bejgavupxtqprkhvvxxi.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_cjiL1FHThzYEClJ8wYVy-A_zl7u2SKn';

export const supabase = createClient(supabaseUrl, supabaseKey);

export const DAY_NAMES = {
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
};

export function isBranchOpen(schedule = {}) {
  const now = new Date();
  const dayIdx = now.getDay();
  const today = schedule?.[String(dayIdx)] || { open: '00:00', close: '00:00', closed: true };
  if (today.closed) return { isOpen: false, today, dayIdx };

  const currentMins = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = (today.open || '00:00').split(':').map(Number);
  const [ch, cm] = (today.close || '23:59').split(':').map(Number);
  const openMins = oh * 60 + om;
  let closeMins = ch * 60 + cm;
  if (closeMins <= openMins) closeMins += 24 * 60;

  const isOpen = currentMins >= openMins && currentMins <= closeMins;
  return { isOpen, today, dayIdx };
}

export function getFinalPrice(product, variantDelta = 0, extrasTotal = 0) {
  const base = Number(product.price || 0) + Number(variantDelta || 0);
  const disc = Number(product.discount_percent || 0);
  const discountedBase = disc > 0 ? Math.round(base * (1 - disc / 100)) : base;
  return {
    listPrice: base + Number(extrasTotal || 0),
    finalPrice: discountedBase + Number(extrasTotal || 0),
    hasDiscount: disc > 0,
    discountPercent: disc,
  };
}

export function formatARS(amount) {
  return '$' + Number(amount || 0).toLocaleString('es-AR');
}

export function buildWhatsAppMessage(branch, order, t) {
  const lines = [
    `*NUEVO PEDIDO - ${branch.name}*`,
    `Cliente: *${order.customer_name}*`,
    `Entrega: *${order.delivery_type === 'delivery' ? t.delivery : t.pickup}*`,
  ];

  if (order.delivery_type === 'delivery') {
    lines.push(`Dirección: ${order.address} (CP: ${order.postal_code})${order.floor_apt ? ` - Piso/Depto: ${order.floor_apt}` : ''}`);
  }

  lines.push('', '*Detalle del pedido:*');
  (order.items || []).forEach((item) => {
    const varTxt = item.variant ? ` (${item.variant.name})` : '';
    const extTxt = item.extras?.length ? ` + ${item.extras.map((e) => e.name).join(', ')}` : '';
    lines.push(`• ${item.qty}x ${item.title}${varTxt}${extTxt} — ${formatARS(item.unitPrice * item.qty)}`);
  });

  lines.push('');
  if (Number(order.discount) > 0) {
    lines.push(`Subtotal: ${formatARS(order.subtotal)}`);
    lines.push(`Descuento (${order.coupon_code}): -${formatARS(order.discount)}`);
  }
  lines.push(`*TOTAL A PAGAR: ${formatARS(order.total)}*`);

  const payLabels = {
    cash: 'Efectivo',
    transfer: 'Transferencia bancaria',
    mp_link: 'Link de Mercado Pago',
    mp_checkout_pro: 'Tarjeta Crédito/Débito (Mercado Pago PAGADO)',
  };
  lines.push(`Medio de pago: *${payLabels[order.payment_method] || order.payment_method}*`);
  if (order.payment_method === 'cash' && Number(order.cash_amount) > 0) {
    const change = Math.max(0, Number(order.cash_amount) - Number(order.total));
    lines.push(`Abona con: ${formatARS(order.cash_amount)} | Vuelto: ${formatARS(change)}`);
  }

  return encodeURIComponent(lines.join('\n'));
}

export const api = {
  async getBranches(includeInactive = false) {
    let q = supabase.from('branches').select('*').order('created_at', { ascending: true });
    if (!includeInactive) q = q.eq('active', true);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  },

  async getBranchCatalog(branchId, includeInactive = false) {
    let catQ = supabase.from('categories').select('*').eq('branch_id', branchId).order('sort_order', { ascending: true });
    let prodQ = supabase.from('products').select('*').eq('branch_id', branchId).order('created_at', { ascending: true });
    let coupQ = supabase.from('coupons').select('*').eq('branch_id', branchId).order('created_at', { ascending: false });

    if (!includeInactive) {
      catQ = catQ.eq('active', true);
      prodQ = prodQ.eq('active', true);
      coupQ = coupQ.eq('active', true);
    }

    const [cats, prods, coups] = await Promise.all([catQ, prodQ, coupQ]);
    return {
      categories: cats.data || [],
      products: prods.data || [],
      coupons: coups.data || [],
    };
  },

  async trackEvent(branchId, eventType, productId = null) {
    if (!branchId) return;
    await supabase.from('analytics_events').insert([{ branch_id: branchId, event_type: eventType, product_id: productId }]);
  },

  async incrementProductView(product) {
    if (!product?.id) return;
    await Promise.all([
      supabase.from('products').update({ views_count: (product.views_count || 0) + 1 }).eq('id', product.id),
      this.trackEvent(product.branch_id, 'product_view', product.id),
    ]);
  },

  async createOrder(orderPayload) {
    const { data, error } = await supabase.from('orders').insert([orderPayload]).select().single();
    if (error) throw error;
    return data;
  },

  async getOrderById(orderId) {
    const { data, error } = await supabase.from('orders').select('*').eq('id', orderId).single();
    if (error) throw error;
    return data;
  },

  async confirmOrderPaidAndMetrics(order, currentProducts = []) {
    await supabase.from('orders').update({ payment_status: 'paid' }).eq('id', order.id);
    await this.trackEvent(order.branch_id, 'order_completed', null);
    for (const item of order.items || []) {
      const prod = currentProducts.find((p) => p.id === item.productId);
      const prev = prod ? Number(prod.orders_count || 0) : 0;
      await supabase.from('products').update({ orders_count: prev + Number(item.qty || 1) }).eq('id', item.productId);
    }
  },

  async loginAdmin(username, password) {
    const { data, error } = await supabase
      .from('admin_users')
      .select('*, branches(*)')
      .eq('username', username.trim())
      .eq('password', password)
      .eq('active', true)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  async updateAdminPassword(userId, newPassword) {
    const { error } = await supabase.from('admin_users').update({ password: newPassword }).eq('id', userId);
    if (error) throw error;
  },

  async uploadAsset(file) {
    const ext = file.name.split('.').pop();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('menu-assets').upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from('menu-assets').getPublicUrl(path);
    return data.publicUrl;
  },

  async saveProduct(product) {
    const payload = { ...product };
    if (payload.id) {
      const id = payload.id;
      delete payload.id;
      const { error } = await supabase.from('products').update(payload).eq('id', id);
      if (error) throw error;
    } else {
      delete payload.id;
      const { error } = await supabase.from('products').insert([payload]);
      if (error) throw error;
    }
  },

  async deleteProduct(id) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
  },

  async saveCategory(cat) {
    const payload = { ...cat };
    if (payload.id) {
      const id = payload.id;
      delete payload.id;
      const { error } = await supabase.from('categories').update(payload).eq('id', id);
      if (error) throw error;
    } else {
      delete payload.id;
      const { error } = await supabase.from('categories').insert([payload]);
      if (error) throw error;
    }
  },

  async deleteCategory(id) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;
  },

  async saveCoupon(coupon) {
    const payload = { ...coupon };
    if (payload.id) {
      const id = payload.id;
      delete payload.id;
      const { error } = await supabase.from('coupons').update(payload).eq('id', id);
      if (error) throw error;
    } else {
      delete payload.id;
      const { error } = await supabase.from('coupons').insert([payload]);
      if (error) throw error;
    }
  },

  async deleteCoupon(id) {
    const { error } = await supabase.from('coupons').delete().eq('id', id);
    if (error) throw error;
  },

  async saveBranch(branch) {
    const payload = { ...branch };
    if (payload.id) {
      const id = payload.id;
      delete payload.id;
      const { error } = await supabase.from('branches').update(payload).eq('id', id);
      if (error) throw error;
    } else {
      delete payload.id;
      const { error } = await supabase.from('branches').insert([payload]);
      if (error) throw error;
    }
  },

  async getBranchAnalytics(branchId) {
    const [eventsRes, ordersRes] = await Promise.all([
      supabase.from('analytics_events').select('*').eq('branch_id', branchId),
      supabase.from('orders').select('*').eq('branch_id', branchId).order('created_at', { ascending: false }),
    ]);
    return {
      events: eventsRes.data || [],
      orders: ordersRes.data || [],
    };
  },
};
