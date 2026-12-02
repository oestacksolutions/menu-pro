import React, { useState } from 'react';
import { X, Plus, Minus, Tag, ArrowLeft, Copy, Check, ExternalLink, MessageCircle, CreditCard } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, formatARS, buildWhatsAppMessage } from '../services/api';
import { GlobalStickyFooter } from './Footers';

export default function CartDrawer() {
  const {
    currentBranch, cart, updateQty, clearCart, cartSubtotal, coupons,
    isCartOpen, setIsCartOpen, t, products, pendingWaRedirect, setPendingWaRedirect
  } = useStore();

  const [step, setStep] = useState('cart'); // 'cart' | 'checkout'
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [deliveryType, setDeliveryType] = useState('pickup');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [floorApt, setFloorApt] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [cashAmount, setCashAmount] = useState('');
  const [copiedAlias, setCopiedAlias] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isCartOpen && !pendingWaRedirect) return null;

  // Cálculo de descuento del cupón sobre productos habilitados
  let discountAmount = 0;
  if (appliedCoupon) {
    const eligibleSubtotal = cart.reduce((acc, item) => {
      const ok = appliedCoupon.applies_to_all || (appliedCoupon.product_ids || []).includes(item.productId);
      return ok ? acc + item.unitPrice * item.qty : acc;
    }, 0);
    if (cartSubtotal >= Number(appliedCoupon.min_purchase || 0) && eligibleSubtotal > 0) {
      discountAmount = Math.round(eligibleSubtotal * (Number(appliedCoupon.discount_percent) / 100));
    }
  }
  const finalTotal = Math.max(0, cartSubtotal - discountAmount);

  const handleApplyCoupon = () => {
    setCouponError('');
    const found = coupons.find((c) => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.active);
    if (!found) {
      setAppliedCoupon(null);
      setCouponError(t.invalidCoupon);
      return;
    }
    const eligibleSubtotal = cart.reduce((acc, item) => {
      const ok = found.applies_to_all || (found.product_ids || []).includes(item.productId);
      return ok ? acc + item.unitPrice * item.qty : acc;
    }, 0);
    if (cartSubtotal < Number(found.min_purchase || 0) || eligibleSubtotal <= 0) {
      setAppliedCoupon(null);
      setCouponError(t.invalidCoupon);
      return;
    }
    setAppliedCoupon(found);
  };

  const copyAlias = () => {
    const alias = currentBranch?.payment_config?.alias || '';
    if (!alias) return;
    navigator.clipboard.writeText(alias);
    setCopiedAlias(true);
    setTimeout(() => setCopiedAlias(false), 2000);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || cart.length === 0) return;
    if (deliveryType === 'delivery' && (!address.trim() || !postalCode.trim())) return;

    setSubmitting(true);
    try {
      const isCardCheckoutPro = paymentMethod === 'mp_checkout_pro';
      const payload = {
        branch_id: currentBranch.id,
        customer_name: customerName.trim(),
        delivery_type: deliveryType,
        address: deliveryType === 'delivery' ? address.trim() : '',
        postal_code: deliveryType === 'delivery' ? postalCode.trim() : '',
        floor_apt: deliveryType === 'delivery' ? floorApt.trim() : '',
        payment_method: paymentMethod,
        cash_amount: paymentMethod === 'cash' ? Number(cashAmount || 0) : 0,
        payment_status: isCardCheckoutPro ? 'pending' : 'paid',
        items: cart,
        subtotal: cartSubtotal,
        discount: discountAmount,
        total: finalTotal,
        coupon_code: appliedCoupon ? appliedCoupon.code : '',
      };

      const savedOrder = await api.createOrder(payload);

      if (isCardCheckoutPro) {
        // Guarda pendiente, redirige a Checkout Pro y al volver aprobado dispara WhatsApp
        const returnUrl = `${window.location.origin}${window.location.pathname}?mp_status=approved&order_id=${savedOrder.id}`;
        const baseMpUrl = currentBranch?.payment_config?.mp_checkout_url || 'https://www.mercadopago.com.ar/checkout/v1/redirect';
        const sep = baseMpUrl.includes('?') ? '&' : '?';
        clearCart();
        window.location.href = `${baseMpUrl}${sep}external_reference=${savedOrder.id}&back_url=${encodeURIComponent(returnUrl)}`;
        return;
      }

      await api.confirmOrderPaidAndMetrics(savedOrder, products);
      const waMsg = buildWhatsAppMessage(currentBranch, savedOrder, t);
      const waUrl = `https://wa.me/${currentBranch.whatsapp}?text=${waMsg}`;
      clearCart();
      setAppliedCoupon(null);
      setStep('cart');
      setIsCartOpen(false);
      window.open(waUrl, '_blank');
    } catch (err) {
      console.error('Error al procesar pedido:', err);
      alert('No se pudo registrar el pedido. Revisá tu conexión.');
    } finally {
      setSubmitting(false);
    }
  };

  // Modal de confirmación automática si el navegador bloqueó el popup tras volver de Mercado Pago
  if (pendingWaRedirect) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl p-6 border border-white/15 text-center space-y-4" style={{ backgroundColor: 'var(--color-surface)' }}>
          <h3 className="text-xl font-extrabold text-emerald-400">¡Pago aprobado en Mercado Pago!</h3>
          <p className="text-sm opacity-85">Tu pedido fue confirmado. Hacé clic debajo para enviarlo ahora mismo por WhatsApp al local:</p>
          <a
            href={pendingWaRedirect}
            target="_blank"
            rel="noreferrer"
            onClick={() => setPendingWaRedirect(null)}
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-emerald-500 text-black font-extrabold"
          >
            <MessageCircle className="w-5 h-5" />
            {t.orderWhatsapp}
          </a>
        </div>
      </div>
    );
  }

  const payCfg = currentBranch?.payment_config || {};
  const cashChange = paymentMethod === 'cash' && Number(cashAmount) > finalTotal ? Number(cashAmount) - finalTotal : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end" onClick={() => setIsCartOpen(false)}>
      <div
        className="w-full max-w-md h-full flex flex-col border-l border-white/15 pb-14"
        style={{ backgroundColor: 'var(--color-surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header del Drawer */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button onClick={() => setStep('cart')} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-lg font-extrabold">{t.cartTitle}</h2>
          </div>
          <button onClick={() => setIsCartOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-16 opacity-60 text-sm">{t.emptyCart}</div>
          ) : step === 'cart' ? (
            <>
              <div className="space-y-3">
                {cart.map((item) => (
                  <div key={item.key} className="p-3 rounded-xl bg-black/25 border border-white/10 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm truncate">{item.title}</p>
                      {item.variant && <p className="text-xs opacity-70">{item.variant.name}</p>}
                      {item.extras?.length > 0 && (
                        <p className="text-xs opacity-65">+ {item.extras.map((e) => e.name).join(', ')}</p>
                      )}
                      <p className="text-xs font-extrabold mt-1" style={{ color: 'var(--color-primary)' }}>
                        {formatARS(item.unitPrice * item.qty)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 bg-black/40 border border-white/15 rounded-lg px-1.5 py-1">
                      <button onClick={() => updateQty(item.key, -1)} className="p-1 hover:opacity-75 cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                      <span className="text-xs font-bold w-5 text-center">{item.qty}</span>
                      <button onClick={() => updateQty(item.key, 1)} className="p-1 hover:opacity-75 cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cupón */}
              <div className="p-3 rounded-xl bg-black/20 border border-white/10 space-y-2">
                <label className="text-xs font-bold flex items-center gap-1.5 opacity-80">
                  <Tag className="w-3.5 h-3.5" style={{ color: 'var(--color-secondary)' }} />
                  {t.couponPlaceholder}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Ej: OESTACK15"
                    className="flex-1 px-3 py-2 rounded-lg bg-black/30 border border-white/15 text-xs uppercase focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 rounded-lg text-xs font-bold text-black cursor-pointer"
                    style={{ backgroundColor: 'var(--color-secondary)' }}
                  >
                    {t.applyCoupon}
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="text-xs text-emerald-400 font-semibold">
                    ✓ {t.couponApplied}: {appliedCoupon.code} (-{appliedCoupon.discount_percent}%)
                  </p>
                )}
                {couponError && <p className="text-xs text-rose-400">{couponError}</p>}
              </div>
            </>
          ) : (
            /* PASO 2: CHECKOUT DETALLADO */
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              {/* Resumen compacto */}
              <div className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-1.5 text-xs">
                <p className="font-bold uppercase opacity-65">Resumen</p>
                {cart.map((i) => (
                  <div key={i.key} className="flex justify-between">
                    <span>{i.qty}x {i.title} {i.variant ? `(${i.variant.name})` : ''}</span>
                    <span className="font-bold">{formatARS(i.unitPrice * i.qty)}</span>
                  </div>
                ))}
                <div className="border-t border-white/10 pt-1.5 flex justify-between text-sm font-extrabold" style={{ color: 'var(--color-primary)' }}>
                  <span>{t.total}</span>
                  <span>{formatARS(finalTotal)}</span>
                </div>
              </div>

              {/* Datos comprador */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase opacity-75">{t.customerData}</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t.yourName}
                  className="w-full px-3 py-2.5 rounded-xl bg-black/30 border border-white/15 text-sm focus:outline-none"
                />
              </div>

              {/* Forma de entrega */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase opacity-75">{t.deliveryMethod}</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'pickup', label: t.pickup },
                    { id: 'delivery', label: t.delivery },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDeliveryType(opt.id)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        deliveryType === opt.id ? 'text-black border-transparent' : 'border-white/15 bg-black/20'
                      }`}
                      style={deliveryType === opt.id ? { backgroundColor: 'var(--color-primary)' } : {}}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {deliveryType === 'delivery' && (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={t.address}
                      className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/15 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder={t.postalCode}
                        className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/15 text-sm"
                      />
                      <input
                        type="text"
                        value={floorApt}
                        onChange={(e) => setFloorApt(e.target.value)}
                        placeholder={t.floorApt}
                        className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/15 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Forma de pago */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase opacity-75">{t.paymentMethod}</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'cash', label: t.cash },
                    { id: 'transfer', label: t.transfer },
                    { id: 'mp_link', label: t.mpLink },
                    { id: 'mp_checkout_pro', label: t.mpCard },
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-left transition cursor-pointer ${
                        paymentMethod === pm.id ? 'text-black border-transparent' : 'border-white/15 bg-black/20'
                      }`}
                      style={paymentMethod === pm.id ? { backgroundColor: 'var(--color-secondary)' } : {}}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>

                {paymentMethod === 'cash' && (
                  <div className="p-3 rounded-xl bg-black/25 border border-white/10 space-y-1.5">
                    <label className="text-xs opacity-80">{t.cashAmount}</label>
                    <input
                      type="number"
                      min={finalTotal}
                      value={cashAmount}
                      onChange={(e) => setCashAmount(e.target.value)}
                      placeholder={`Mínimo ${finalTotal}`}
                      className="w-full px-3 py-2 rounded-lg bg-black/30 border border-white/15 text-sm"
                    />
                    {cashChange > 0 && (
                      <p className="text-xs text-emerald-400 font-bold">
                        {t.changeLabel}: {formatARS(cashChange)}
                      </p>
                    )}
                  </div>
                )}

                {paymentMethod === 'transfer' && (
                  <div className="p-3 rounded-xl bg-black/25 border border-white/10 space-y-2 text-xs">
                    <p><strong>Banco:</strong> {payCfg.bank || 'Mercado Pago'}</p>
                    <p><strong>Titular:</strong> {payCfg.holder || currentBranch.name}</p>
                    {payCfg.cbu && <p><strong>CBU/CVU:</strong> {payCfg.cbu}</p>}
                    <div className="flex items-center justify-between gap-2 bg-black/40 p-2 rounded-lg border border-white/10">
                      <span className="font-mono font-bold truncate">{payCfg.alias || 'SIN.ALIAS'}</span>
                      <button
                        type="button"
                        onClick={copyAlias}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 font-bold cursor-pointer"
                      >
                        {copiedAlias ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedAlias ? t.copied : t.copyAlias}
                      </button>
                    </div>
                  </div>
                )}

                {paymentMethod === 'mp_link' && payCfg.mp_link && (
                  <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25 text-xs space-y-2">
                    <p>Aboná mediante el link oficial de Mercado Pago y luego enviá tu pedido:</p>
                    <a
                      href={payCfg.mp_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500 text-black font-bold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t.openMpLink}
                    </a>
                  </div>
                )}

                {paymentMethod === 'mp_checkout_pro' && (
                  <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25 text-xs flex items-start gap-2">
                    <CreditCard className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <p>Serás redirigido a <strong>Mercado Pago Checkout Pro</strong>. Una vez acreditado el pago, tu pedido se enviará automáticamente por WhatsApp.</p>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Pie del carrito con Totales y Botón Acción */}
        {cart.length > 0 && (
          <div className="p-4 border-t border-white/10 bg-black/30 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between opacity-75">
                <span>{t.subtotal}</span>
                <span>{formatARS(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400 font-bold">
                  <span>{t.discount}</span>
                  <span>-{formatARS(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold pt-1">
                <span>{t.total}</span>
                <span style={{ color: 'var(--color-primary)' }}>{formatARS(finalTotal)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 rounded-xl font-extrabold text-sm text-black shadow-lg transition hover:brightness-110 cursor-pointer"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                {t.continueOrder}
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full py-3 rounded-xl font-extrabold text-sm text-black bg-emerald-400 shadow-lg flex items-center justify-center gap-2 hover:brightness-110 transition cursor-pointer disabled:opacity-50"
              >
                <MessageCircle className="w-4 h-4" />
                {paymentMethod === 'mp_checkout_pro' ? t.payAndSendWa : t.orderWhatsapp}
              </button>
            )}
          </div>
        )}
      </div>
      <GlobalStickyFooter />
    </div>
  );
}
