import React, { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Eye, ShoppingBag, DollarSign, TrendingUp, Download, BarChart3 } from 'lucide-react';
import { api, formatARS } from '../../services/api';

export default function AdminDashboard({ branch, products }) {
  const [analytics, setAnalytics] = useState({ events: [], orders: [] });
  const qrRef = useRef(null);

  useEffect(() => {
    if (branch?.id) {
      api.getBranchAnalytics(branch.id).then(setAnalytics);
    }
  }, [branch?.id]);

  const paidOrders = analytics.orders.filter((o) => o.payment_status === 'paid');
  const totalRevenue = paidOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const avgTicket = paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;
  const pageViews = analytics.events.filter((e) => e.event_type === 'page_view').length;
  const conversionRate = pageViews > 0 ? ((paidOrders.length / pageViews) * 100).toFixed(1) : '0.0';

  const topViewed = [...products].sort((a, b) => Number(b.views_count || 0) - Number(a.views_count || 0)).slice(0, 5);
  const topOrdered = [...products].sort((a, b) => Number(b.orders_count || 0) - Number(a.orders_count || 0)).slice(0, 5);
  const maxViews = Math.max(1, ...topViewed.map((p) => Number(p.views_count || 0)));
  const maxOrders = Math.max(1, ...topOrdered.map((p) => Number(p.orders_count || 0)));

  const menuUrl = `${window.location.origin}/?branch=${branch?.slug || ''}`;

  const downloadQR = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `QR-${branch.slug || 'carta'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const kpis = [
    { label: 'Visitas a la Carta', value: pageViews, icon: Eye, color: '#38bdf8' },
    { label: 'Pedidos Confirmados', value: paidOrders.length, icon: ShoppingBag, color: '#34d399' },
    { label: 'Ventas Totales', value: formatARS(totalRevenue), icon: DollarSign, color: '#fbbf24' },
    { label: 'Ticket Promedio / Conv.', value: `${formatARS(avgTicket)} (${conversionRate}%)`, icon: TrendingUp, color: '#f97316' },
  ];

  return (
    <div className="space-y-6">
      {/* KPIs principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs opacity-70 font-semibold">{k.label}</span>
                <Icon className="w-4 h-4" style={{ color: k.color }} />
              </div>
              <p className="text-xl font-extrabold">{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Comparativa visual Más Vistos vs Más Pedidos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-black/30 border border-white/10 space-y-4">
          <h3 className="font-extrabold text-sm flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            Platos Más Vistos (Interés)
          </h3>
          <div className="space-y-3">
            {topViewed.map((p) => {
              const pct = Math.round((Number(p.views_count || 0) / maxViews) * 100);
              return (
                <div key={p.id} className="space-y-1 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="truncate pr-2">{p.title}</span>
                    <span>{p.views_count || 0} vistas</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-sky-400 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-black/30 border border-white/10 space-y-4">
          <h3 className="font-extrabold text-sm flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            Platos Más Pedidos (Ventas reales)
          </h3>
          <div className="space-y-3">
            {topOrdered.map((p) => {
              const pct = Math.round((Number(p.orders_count || 0) / maxOrders) * 100);
              return (
                <div key={p.id} className="space-y-1 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="truncate pr-2">{p.title}</span>
                    <span>{p.orders_count || 0} pedidos</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Código QR listo para imprimir + Últimos pedidos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl bg-black/30 border border-white/10 flex flex-col items-center text-center space-y-3">
          <h3 className="font-extrabold text-sm">Código QR de la Sucursal</h3>
          <div ref={qrRef} className="p-3 bg-white rounded-2xl">
            <QRCodeCanvas value={menuUrl} size={150} />
          </div>
          <p className="text-[11px] opacity-65 break-all">{menuUrl}</p>
          <button
            type="button"
            onClick={downloadQR}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-black cursor-pointer"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Download className="w-4 h-4" />
            Descargar QR PNG
          </button>
        </div>

        <div className="lg:col-span-2 p-5 rounded-2xl bg-black/30 border border-white/10 space-y-3">
          <h3 className="font-extrabold text-sm">Últimos Pedidos Registrados</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="opacity-60 border-b border-white/10">
                <tr>
                  <th className="py-2">Cliente</th>
                  <th className="py-2">Entrega</th>
                  <th className="py-2">Pago</th>
                  <th className="py-2">Estado</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {analytics.orders.slice(0, 8).map((o) => (
                  <tr key={o.id}>
                    <td className="py-2 font-bold">{o.customer_name}</td>
                    <td className="py-2">{o.delivery_type === 'delivery' ? 'Envío' : 'Retiro'}</td>
                    <td className="py-2">{o.payment_method}</td>
                    <td className="py-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${o.payment_status === 'paid' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                        {o.payment_status === 'paid' ? 'Confirmado' : 'Pendiente MP'}
                      </span>
                    </td>
                    <td className="py-2 text-right font-extrabold">{formatARS(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
