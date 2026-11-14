import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CreditCard, Award, MapPin, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import ToastAlert from '../components/ToastAlert';

export default function Checkout() {
  const { user, token, loading: authLoading, API_URL } = useAuth();
  const { cartItems, getCartSubtotal, fetchCart } = useCart();
  const navigate = useNavigate();

  // Shipping Form State
  const [shippingName, setShippingName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingCountry, setShippingCountry] = useState('Sri Lanka');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingPostalCode, setShippingPostalCode] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);

  // Billing Form State
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [billingName, setBillingName] = useState('');
  const [billingPhone, setBillingPhone] = useState('');
  const [billingCountry, setBillingCountry] = useState('Sri Lanka');
  const [billingAddress, setBillingAddress] = useState('');
  const [billingPostalCode, setBillingPostalCode] = useState('');

  // Payment Card Details State
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Loyalty Points
  const [redeemPoints, setRedeemPoints] = useState(0);

  // Status & Toast State
  const [toast, setToast] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    if (!token) {
      navigate('/login');
      return;
    }

    // Auto-load profile & default address info matching checkout.php
    const loadDefaults = async () => {
      try {
        const profRes = await fetch(`${API_URL}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profRes.ok) {
          const profData = await profRes.json();
          const fullName = `${profData.FirstName || ''} ${profData.LastName || ''}`.trim();
          if (fullName) {
            setShippingName(fullName);
            setBillingName(fullName);
          }
          if (profData.MobileNumber) {
            setShippingPhone(profData.MobileNumber);
            setBillingPhone(profData.MobileNumber);
          }
        }

        const addrRes = await fetch(`${API_URL}/auth/address`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (addrRes.ok) {
          const addrData = await addrRes.json();
          if (addrData) {
            if (addrData.Country) {
              setShippingCountry(addrData.Country);
              setBillingCountry(addrData.Country);
            }
            if (addrData.StreetAddress) {
              setShippingAddress(addrData.StreetAddress);
              setBillingAddress(addrData.StreetAddress);
            }
            if (addrData.PostalCode) {
              setShippingPostalCode(addrData.PostalCode);
              setBillingPostalCode(addrData.PostalCode);
            }
            if (addrData.MobilePhone) {
              setShippingPhone(addrData.MobilePhone);
              setBillingPhone(addrData.MobilePhone);
            }
          }
        }
      } catch (err) {
        console.error('Error loading checkout defaults:', err);
      }
    };

    loadDefaults();
  }, [token, authLoading, API_URL, navigate]);

  const subtotal = getCartSubtotal();
  const availablePoints = user?.loyaltyPoints || 0;
  const loyaltyDiscount = Math.min(redeemPoints, availablePoints, Math.floor(subtotal));
  const finalTotal = Math.max(0, subtotal - loyaltyDiscount);

  // Helper validation for MM/YY expiry
  const validateCardExpiryClient = (expiry) => {
    if (!/^(0[1-9]|1[0-2])\/([0-9]{2})$/.test(expiry)) return false;
    const parts = expiry.split('/');
    const expMonth = parseInt(parts[0], 10);
    const expYear = parseInt('20' + parts[1], 10);
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast({ type: '', message: '' });

    const sName = shippingName.trim();
    const sPhone = shippingPhone.trim();
    const sCountry = shippingCountry.trim();
    const sAddr = shippingAddress.trim();
    const sPost = shippingPostalCode.trim();

    const bName = sameAsShipping ? sName : billingName.trim();
    const bPhone = sameAsShipping ? sPhone : billingPhone.trim();
    const bCountry = sameAsShipping ? sCountry : billingCountry.trim();
    const bAddr = sameAsShipping ? sAddr : billingAddress.trim();
    const bPost = sameAsShipping ? sPost : billingPostalCode.trim();

    // 1. Recipient Full Name validation (letters and spaces only)
    if (!sName || !/^[a-zA-Z\s]+$/.test(sName) || (!sameAsShipping && (!bName || !/^[a-zA-Z\s]+$/.test(bName)))) {
      setToast({
        type: 'error',
        message: 'Recipient full name must contain only letters and spaces. Numbers, decimals, hyphens/minus signs, and special characters are not allowed.'
      });
      return;
    }

    // 2. Phone number validation (exactly 10 digits starting with 0)
    if (!sPhone || !/^0[0-9]{9}$/.test(sPhone) || (!sameAsShipping && (!bPhone || !/^0[0-9]{9}$/.test(bPhone)))) {
      setToast({
        type: 'error',
        message: 'Phone number must be exactly 10 digits starting with 0.'
      });
      return;
    }

    // 3. Country validation (letters and spaces only)
    if (!sCountry || !/^[a-zA-Z\s]+$/.test(sCountry) || (!sameAsShipping && (!bCountry || !/^[a-zA-Z\s]+$/.test(bCountry)))) {
      setToast({
        type: 'error',
        message: 'Country name must contain only letters and spaces. Numbers, decimals, hyphens/minus signs, and special characters are not allowed.'
      });
      return;
    }

    // 4. Street Address validation (alphanumeric, spaces, commas, periods, hyphens, slashes)
    if (!sAddr || !/^[a-zA-Z0-9\s,\.\-\/]+$/.test(sAddr) || (!sameAsShipping && (!bAddr || !/^[a-zA-Z0-9\s,\.\-\/]+$/.test(bAddr)))) {
      setToast({
        type: 'error',
        message: 'Street address contains invalid characters. Only letters, numbers, spaces, commas, periods, hyphens, and slashes are allowed.'
      });
      return;
    }

    // 5. Postal code validation (exactly 5 digits)
    if (!sPost || !/^[0-9]{5}$/.test(sPost) || (!sameAsShipping && (!bPost || !/^[0-9]{5}$/.test(bPost)))) {
      setToast({
        type: 'error',
        message: 'Postal code must be exactly 5 digits.'
      });
      return;
    }

    // 6. Card details validation
    const cName = cardName.trim();
    const cNum = cardNumber.replace(/\s/g, '');
    const cExp = cardExpiry.trim();
    const cCvv = cardCvv.trim();

    if (!cName || !cNum || !cExp || !cCvv) {
      setToast({ type: 'error', message: 'All card information fields are required.' });
      return;
    }

    if (!/^[a-zA-Z\s]+$/.test(cName)) {
      setToast({ type: 'error', message: 'Cardholder name must contain letters and spaces only.' });
      return;
    }

    if (!/^\d{16}$/.test(cNum)) {
      setToast({ type: 'error', message: 'Card number must be exactly 16 digits.' });
      return;
    }

    if (!validateCardExpiryClient(cExp)) {
      setToast({ type: 'error', message: 'Invalid expiration date. Use MM/YY format and ensure it is not expired.' });
      return;
    }

    if (!/^\d{3}$/.test(cCvv)) {
      setToast({ type: 'error', message: 'CVV must be exactly 3 digits.' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/orders/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          shippingName: sName,
          shippingPhone: sPhone,
          shippingCountry: sCountry,
          shippingAddress: sAddr,
          shippingPostalCode: sPost,
          sameAsShipping,
          billingName: bName,
          billingPhone: bPhone,
          billingCountry: bCountry,
          billingAddress: bAddr,
          billingPostalCode: bPost,
          cardName: cName,
          cardNumber: cNum,
          cardExpiry: cExp,
          cardCvv: cCvv,
          redeemPoints: redeemPoints,
          saveAddress: saveAddress
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Checkout failed');
      }

      await fetchCart();
      setToast({
        type: 'success',
        message: `Order Placed Successfully! Your Order Number: ${data.orderNumber}`
      });
      setTimeout(() => {
        navigate('/my-orders');
      }, 2500);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px' }}>
      {toast.message && (
        <ToastAlert
          type={toast.type}
          message={toast.message}
          onClose={() => setToast({ type: '', message: '' })}
        />
      )}

      <button onClick={() => navigate('/cart')} className="glass-btn glass-btn-secondary" style={{ marginBottom: '30px', borderRadius: '20px' }}>
        <ArrowLeft size={16} /> Return to Cart
      </button>

      <form onSubmit={handleSubmit} style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '40px',
        alignItems: 'flex-start'
      }}>
        
        {/* Addresses & Forms */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Shipping Section */}
          <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <MapPin size={22} className="text-primary" /> Delivery Information
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600' }}>Recipient Full Name *</label>
                <input
                  type="text"
                  className="glass-input"
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
                  placeholder="John Doe"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '600' }}>Mobile Phone *</label>
                  <input
                    type="text"
                    placeholder="0771234567"
                    maxLength={10}
                    className="glass-input"
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    required
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '600' }}>Country *</label>
                  <input
                    type="text"
                    className="glass-input"
                    value={shippingCountry}
                    onChange={(e) => setShippingCountry(e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600' }}>Street Address *</label>
                <input
                  type="text"
                  placeholder="House No, Street name"
                  className="glass-input"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600' }}>Postal / ZIP Code (5 digits) *</label>
                <input
                  type="text"
                  placeholder="10000"
                  maxLength={5}
                  className="glass-input"
                  value={shippingPostalCode}
                  onChange={(e) => setShippingPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  required
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer', marginTop: '10px' }}>
                <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                Save this as my default shipping address
              </label>
            </div>
          </div>

          {/* Billing Section */}
          <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800' }}>Billing Address</h2>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer' }}>
              <input type="checkbox" checked={sameAsShipping} onChange={(e) => setSameAsShipping(e.target.checked)} />
              Billing address is the same as shipping address
            </label>

            {!sameAsShipping && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '10px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '600' }}>Billing Contact Name *</label>
                  <input
                    type="text"
                    className="glass-input"
                    value={billingName}
                    onChange={(e) => setBillingName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '13px', fontWeight: '600' }}>Billing Phone *</label>
                    <input
                      type="text"
                      placeholder="0771234567"
                      maxLength={10}
                      className="glass-input"
                      value={billingPhone}
                      onChange={(e) => setBillingPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '13px', fontWeight: '600' }}>Country *</label>
                    <input
                      type="text"
                      className="glass-input"
                      value={billingCountry}
                      onChange={(e) => setBillingCountry(e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '600' }}>Billing Street Address *</label>
                  <input
                    type="text"
                    className="glass-input"
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '600' }}>Billing Postal Code *</label>
                  <input
                    type="text"
                    placeholder="10000"
                    maxLength={5}
                    className="glass-input"
                    value={billingPostalCode}
                    onChange={(e) => setBillingPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                    required
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Payment & Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Loyalty point rewards */}
          <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Award size={20} className="text-warning" /> Loyalty Point Discounts
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              You have <strong>{availablePoints}</strong> loyalty points available. You can redeem points to get an instant discount (1 point = Rs. 1.00).
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginTop: '10px' }}>
              <input
                type="number"
                min="0"
                max={Math.min(availablePoints, Math.floor(subtotal))}
                className="glass-input"
                style={{ width: '120px' }}
                value={redeemPoints}
                onChange={(e) => setRedeemPoints(Math.max(0, parseInt(e.target.value) || 0))}
              />
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>points to redeem</span>
            </div>
          </div>

          {/* Payment Section with Card Information Fields matching checkout.php */}
          <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CreditCard size={20} className="text-secondary" /> Payment Method
            </h3>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px',
              background: 'rgba(255,255,255,0.02)',
              borderRadius: '8px',
              border: '1px solid var(--primary)'
            }}>
              <div>
                <strong style={{ display: 'block', fontSize: '14px' }}>Credit / Debit Card</strong>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Visa, MasterCard, Amex</span>
              </div>
              <span style={{ fontSize: '12px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Lock size={14} /> Secure Checkout
              </span>
            </div>

            {/* Enter Card Details */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', paddingTop: '10px', borderTop: '1px solid var(--glass-border)' }}>
              <h4 style={{ fontSize: '14px', fontWeight: '700' }}>Enter Card Information</h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600' }}>Cardholder Name *</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  maxLength={60}
                  className="glass-input"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value.replace(/[^a-zA-Z\s]/g, '').slice(0, 60))}
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: '600' }}>Card Number *</label>
                <input
                  type="text"
                  placeholder="1234 5678 1234 5678"
                  maxLength={19}
                  className="glass-input"
                  value={cardNumber}
                  onChange={(e) => {
                    let digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                    let formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                    setCardNumber(formatted);
                  }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '600' }}>Expiration Date *</label>
                  <input
                    type="text"
                    placeholder="MM/YY"
                    maxLength={5}
                    className="glass-input"
                    value={cardExpiry}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, '').slice(0, 4);
                      if (val.length >= 3) {
                        val = val.slice(0, 2) + '/' + val.slice(2);
                      }
                      setCardExpiry(val);
                    }}
                    required
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '600' }}>CVV *</label>
                  <input
                    type="text"
                    placeholder="123"
                    maxLength={3}
                    className="glass-input"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary & Final Total */}
          <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800' }}>Review & Place Order</h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Cart Subtotal</span>
                <span style={{ fontWeight: '600', letterSpacing: '0.3px' }}>Rs. {subtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>

              {loyaltyDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', color: 'var(--success)' }}>
                  <span style={{ fontWeight: '500' }}>Loyalty Discount ({redeemPoints} pts)</span>
                  <span style={{ fontWeight: '600', letterSpacing: '0.3px' }}>- Rs. {loyaltyDiscount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              )}

              <hr style={{ border: 'none', borderTop: '1px solid var(--glass-border)', margin: '4px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', fontSize: '18px', fontWeight: '800' }}>
                <span>Final Payment Amount</span>
                <span className="text-primary" style={{ letterSpacing: '0.3px' }}>Rs. {finalTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || cartItems.length === 0}
              className="glass-btn"
              style={{ width: '100%', borderRadius: '12px', fontSize: '16px' }}
            >
              {loading ? 'Processing Transaction...' : 'Authorize Payment & Place Order'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

