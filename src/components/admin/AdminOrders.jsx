import React, { useEffect, useState } from 'react';
import { ClipboardList, Ban, RotateCcw, Save, CheckCircle2, Clock } from 'lucide-react';
import { api, formatARS } from '../../services/api';

export default function AdminOrders({ branch }) {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'paid' | 'pending' | 'cancelled'
  const [notesDraft, setNotesDraft] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [feedbackId, setFeedbackId] = useState(null);

  const loadOrders = async () => {
    if (!branch?.id) return;
    const data = await api.getBranchAnalytics(branch.id);
    const list = data.orders || [];
    setOrders(list);
    const map = {};
    list.forEach((o) => {
      map[o.id] = o.admin_note || '';
    });
    setNotesDraft(map);
  };

  useEffect(() => {
    loadOrders();
  }, [branch?.id]);

  const handleToggleCancel = async (order) => {
    const isCancelled = order.status === 'cancelled' || order.payment_status === 'cancelled';
    setSavingId(order.id);
    try {
      const nextPatch = isCancelled
        ? { status: 'confirmed', payment_status: order.payment_method === 'mp_checkout_pro' ? 'pending' : 'paid' }
        : { status: 'cancelled', payment_status: 'cancelled' };
      await api.updateOrder(order.id, nextPatch);
      await loadOrders();
      setFeedbackId(order.id);
      setTimeout(() => setFeedbackId(null), 1800);
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNote = async (orderId) => {
    setSavingId(orderId);
    try {
      await api.updateOrder(orderId, { admin_note: notesDraft[orderId] || '' });
      await loadOrders();
      setFeedbackId(orderId);
      setTimeout(() => setFeedbackId(null), 1800);
    } finally {
      setSavingId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const cancelled = o.status === 'cancelled' || o.payment_status === 'cancelled';
    if (filter === 'cancelled') return cancelled;
    if (filter === 'paid') return !cancelled && o.payment_status === 'paid';
    if (filter === 'pending') return !cancelled && o.payment_status !== 'paid';
    return true;
  });

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
          <h3 className="font-extrabold text-sm">Historial de Pedidos ({orders.length})</h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'paid', label: 'Confirmados' },
            { id: 'pending', label: 'Pendientes' },
            { id: 'cancelled', label: 'Cancelados' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                filter === f.id ? 'text-black' : 'bg-white/10 hover:bg-white/15'
              }`}
              style={filter === f.id ? { backgroundColor: 'var(--color-primary)' } : {}}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="p-8 rounded-2xl bg-black/30 border border-white/10 text-center opacity-70">
          No hay pedidos en este filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((o) => {
            const isCancelled = o.status === 'cancelled' || o.payment_status === 'cancelled';
            return (
              <div
                key={o.id}
                className={`p-4 rounded-2xl border space-y-3 ${
                  isCancelled ? 'bg-rose-950/20 border-rose-500/25 opacity-80' : 'bg-black/30 border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm">{o.customer_name}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isCancelled
                            ? 'bg-rose-500/25 text-rose-300'
                            : o.payment_status === 'paid'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {isCancelled ? 'Cancelado' : o.payment_status === 'paid' ? 'Confirmado' : 'Pendiente MP'}
                      </span>
                      {feedbackId === o.id && (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-bold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Guardado
                        </span>
                      )}
                    </div>
                    <p className="opacity-70 mt-0.5 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {o.created_at ? new Date(o.created_at).toLocaleString('es-AR') : 'Sin fecha'} •{' '}
                      {o.delivery_type === 'delivery' ? `Envío: ${o.address || ''}` : 'Retiro en local'} • {o.payment_method}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm" style={{ color: 'var(--color-primary)' }}>
                      {formatARS(o.total)}
                    </span>
                    <button
                      type="button"
                      disabled={savingId === o.id}
                      onClick={() => handleToggleCancel(o)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                        isCancelled
                          ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                      }`}
                    >
                      {isCancelled ? <RotateCcw className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                      {isCancelled ? 'Reactivar' : 'Cancelar'}
                    </button>
                  </div>
                </div>

                {/* Detalle de productos */}
                <div className="p-2.5 rounded-xl bg-black/35 border border-white/5 space-y-1">
                  {(o.items || []).map((item, idx) => (
                    <div key={`${o.id}-item-${idx}`} className="flex justify-between">
                      <span>
                        {item.qty}x <strong>{item.title}</strong>
                        {item.variant?.name ? ` (${item.variant.name})` : ''}
                        {item.extras?.length ? ` + ${item.extras.map((e) => e.name).join(', ')}` : ''}
                      </span>
                      <span className="font-semibold">{formatARS(Number(item.unitPrice || 0) * Number(item.qty || 1))}</span>
                    </div>
                  ))}
                </div>

                {/* Nota interna */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={notesDraft[o.id] ?? ''}
                    onChange={(e) => setNotesDraft((prev) => ({ ...prev, [o.id]: e.target.value }))}
                    placeholder="Agregar nota interna del pedido (ej: falta stock, timbre roto, pago con billete grande)..."
                    className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={savingId === o.id}
                    onClick={() => handleSaveNote(o.id)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl font-bold text-black cursor-pointer"
                    style={{ backgroundColor: 'var(--color-secondary)' }}
                  >
                    <Save className="w-3.5 h-3.5" /> Nota
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
