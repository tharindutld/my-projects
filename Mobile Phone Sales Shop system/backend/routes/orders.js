const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, verifyStaff } = require('../middleware/auth');

// Helper to determine if discount is active
const isDiscountActive = (product) => {
  const percent = parseFloat(product.DiscountPercent || 0);
  if (percent <= 0) return false;
  const today = new Date().toISOString().slice(0, 10);
  const start = product.DiscountStartDate ? new Date(product.DiscountStartDate).toISOString().slice(0, 10) : null;
  const end = product.DiscountEndDate ? new Date(product.DiscountEndDate).toISOString().slice(0, 10) : null;
  if (!start && !end) return true;
  if (start && today < start) return false;
  if (end && today > end) return false;
  return true;
};

// Helper to get discounted price
const getDiscountedPrice = (product) => {
  const original = parseFloat(product.Price || product.ProductPrice || 0);
  if (!isDiscountActive(product)) return original;
  const percent = parseFloat(product.DiscountPercent || 0);
  return Math.round(original * (1 - percent / 100) * 100) / 100;
};

// Validate card expiry MM/YY format and future date
const validateCardExpiry = (cardExpiry) => {
  if (!/^(0[1-9]|1[0-2])\/([0-9]{2})$/.test(cardExpiry)) {
    return false;
  }
  const parts = cardExpiry.split('/');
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

// Common checkout handler matching checkout.php
const handleCheckout = async (req, res) => {
  const userid = req.user.id;
  const {
    shippingName,
    shippingPhone,
    shippingCountry,
    shippingAddress,
    shippingPostalCode,
    billingSame = true,
    sameAsShipping = true,
    billingName,
    billingPhone,
    billingCountry,
    billingAddress,
    billingPostalCode,
    cardName,
    cardNumber,
    cardExpiry,
    cardCvv,
    redeemPoints = 0,
    saveAddress = false
  } = req.body;

  const isBillingSame = billingSame || sameAsShipping;

  const s_name = (shippingName || '').trim();
  const s_phone = (shippingPhone || '').trim();
  const s_country = (shippingCountry || '').trim();
  const s_address = (shippingAddress || '').trim();
  const s_postal = (shippingPostalCode || '').trim();

  const b_name = isBillingSame ? s_name : (billingName || '').trim();
  const b_phone = isBillingSame ? s_phone : (billingPhone || '').trim();
  const b_country = isBillingSame ? s_country : (billingCountry || '').trim();
  const b_address = isBillingSame ? s_address : (billingAddress || '').trim();
  const b_postal = isBillingSame ? s_postal : (billingPostalCode || '').trim();

  // 1. Recipient Full Name validation (letters and spaces only)
  if (!s_name || !/^[a-zA-Z\s]+$/.test(s_name) || (!isBillingSame && (!b_name || !/^[a-zA-Z\s]+$/.test(b_name)))) {
    return res.status(400).json({
      message: 'Recipient full name must contain only letters and spaces. Numbers, decimals, hyphens/minus signs, and special characters are not allowed.'
    });
  }

  // 2. Phone number validation (exactly 10 digits starting with 0)
  if (!s_phone || !/^0[0-9]{9}$/.test(s_phone) || (!isBillingSame && (!b_phone || !/^0[0-9]{9}$/.test(b_phone)))) {
    return res.status(400).json({
      message: 'Phone number must be exactly 10 digits starting with 0.'
    });
  }

  // 3. Country validation (letters and spaces only)
  if (!s_country || !/^[a-zA-Z\s]+$/.test(s_country) || (!isBillingSame && (!b_country || !/^[a-zA-Z\s]+$/.test(b_country)))) {
    return res.status(400).json({
      message: 'Country name must contain only letters and spaces. Numbers, decimals, hyphens/minus signs, and special characters are not allowed.'
    });
  }

  // 4. Street Address validation (alphanumeric, spaces, commas, periods, hyphens, slashes)
  if (!s_address || !/^[a-zA-Z0-9\s,\.\-\/]+$/.test(s_address) || (!isBillingSame && (!b_address || !/^[a-zA-Z0-9\s,\.\-\/]+$/.test(b_address)))) {
    return res.status(400).json({
      message: 'Street address contains invalid characters. Only letters, numbers, spaces, commas, periods, hyphens, and slashes are allowed.'
    });
  }

  // 5. Postal code validation (exactly 5 digits)
  if (!s_postal || !/^[0-9]{5}$/.test(s_postal) || (!isBillingSame && (!b_postal || !/^[0-9]{5}$/.test(b_postal)))) {
    return res.status(400).json({
      message: 'Postal code must be exactly 5 digits.'
    });
  }

  // 6. Card Information validation
  const c_name = (cardName || '').trim();
  const c_number = (cardNumber || '').replace(/\s/g, '');
  const c_expiry = (cardExpiry || '').trim();
  const c_cvv = (cardCvv || '').trim();

  if (!c_name || !c_number || !c_expiry || !c_cvv) {
    return res.status(400).json({ message: 'All card information fields are required.' });
  }

  if (!/^[a-zA-Z\s]+$/.test(c_name)) {
    return res.status(400).json({ message: 'Cardholder name must contain letters and spaces only.' });
  }

  if (!/^\d{16}$/.test(c_number)) {
    return res.status(400).json({ message: 'Card number must be exactly 16 digits.' });
  }

  if (!validateCardExpiry(c_expiry)) {
    return res.status(400).json({ message: 'Invalid expiration date. Use MM/YY format and ensure it is not expired.' });
  }

  if (!/^\d{3}$/.test(c_cvv)) {
    return res.status(400).json({ message: 'CVV must be exactly 3 digits.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Fetch user cart items
    const [cartRows] = await connection.query(
      `SELECT o.ID as OrderID, o.Quantity, v.ID as VariantID, v.Color, v.RAM, v.ROM, v.Price as Price, v.Stock as Stock, 
              p.ID as PID, p.ProductName, p.BrandName, p.ModelNumber, p.DiscountPercent, p.DiscountStartDate, p.DiscountEndDate, p.Image1
       FROM tblorders o
       JOIN tblproduct_variants v ON o.VariantId = v.ID
       JOIN tblproducts p ON v.ProductId = p.ID
       WHERE o.UserId = ?`,
      [userid]
    );

    if (cartRows.length === 0) {
      connection.release();
      return res.status(400).json({ message: 'Your cart is empty.' });
    }

    // Calculate subtotal & validate stock
    let total = 0;
    for (let item of cartRows) {
      if (item.Stock < item.Quantity) {
        throw new Error(`Insufficient stock for ${item.ProductName} (${item.Color}). Only ${item.Stock} available.`);
      }
      total += getDiscountedPrice(item) * item.Quantity;
    }

    // Fetch user loyalty points
    const [userRows] = await connection.query('SELECT LoyaltyPoints FROM tbluser WHERE ID = ?', [userid]);
    const userLoyaltyPoints = userRows.length > 0 ? (parseInt(userRows[0].LoyaltyPoints) || 0) : 0;

    let pointsToRedeem = Math.max(0, parseInt(redeemPoints) || 0);
    if (pointsToRedeem > userLoyaltyPoints) pointsToRedeem = userLoyaltyPoints;
    
    const loyaltyDiscount = Math.min(pointsToRedeem, total);
    const finalTotal = Math.max(0, total - loyaltyDiscount);

    // Build transaction details string
    let transactionDetails = 'Paid via Credit / Debit Card';
    if (loyaltyDiscount > 0) {
      transactionDetails += ` (Redeemed ${pointsToRedeem} Loyalty Pts: Rs. ${loyaltyDiscount.toFixed(2)} Discount)`;
    }

    // Save address if requested
    if (saveAddress) {
      await connection.query(
        `INSERT INTO tbluseraddress (UserId, RecipientName, Country, StreetAddress, PostalCode, MobilePhone) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userid, s_name, s_country, s_address, s_postal, s_phone]
      );
    }

    // Generate Order Number (ORD-YYYYMMDD-XXXX)
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `ORD-${dateStr}-${randomSuffix}`;

    // Insert Order Master Record
    const [orderResult] = await connection.query(
      `INSERT INTO tbl_order_master 
       (OrderNumber, UserId, ShippingName, ShippingPhone, ShippingCountry, ShippingAddress, ShippingPostalCode, 
        BillingName, BillingPhone, BillingCountry, BillingAddress, BillingPostalCode, TotalAmount, PaymentMethod, TransactionDetails, OrderStatus, DeliveryStatus, OrderDate) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Card', ?, 'Pending', 'Processing', NOW())`,
      [
        orderNumber, userid, s_name, s_phone, s_country, s_address, s_postal,
        b_name, b_phone, b_country, b_address, b_postal, finalTotal, transactionDetails
      ]
    );

    const orderMasterId = orderResult.insertId;

    // Deduct redeemed loyalty points
    if (pointsToRedeem > 0) {
      await connection.query(
        'UPDATE tbluser SET LoyaltyPoints = GREATEST(0, LoyaltyPoints - ?) WHERE ID = ?',
        [pointsToRedeem, userid]
      );
    }

    // Insert Order Items, update stock & stock logs
    for (let item of cartRows) {
      const vid = item.VariantID;
      const qty = item.Quantity;
      const price = getDiscountedPrice(item);

      await connection.query(
        `INSERT INTO tbl_order_items (OrderMasterId, VariantId, ProductQty, ProductPrice) 
         VALUES (?, ?, ?, ?)`,
        [orderMasterId, vid, qty, price]
      );

      // Deduct Stock
      await connection.query(
        'UPDATE tblproduct_variants SET Stock = GREATEST(0, Stock - ?) WHERE ID = ?',
        [qty, vid]
      );

      // Log Stock Movement
      await connection.query(
        'INSERT INTO tbl_stock_log (VariantId, Quantity, MovementType, ReferenceInfo) VALUES (?, ?, ?, ?)',
        [vid, -qty, 'Sale', `Sale (Order: ${orderNumber})`]
      );

      // Log to tblcart (sold tracker)
      await connection.query(
        'INSERT INTO tblcart (VariantId, ProductQty) VALUES (?, ?)',
        [vid, qty]
      );
    }

    // Clear customer cart
    await connection.query('DELETE FROM tblorders WHERE UserId = ?', [userid]);

    await connection.commit();
    res.json({ message: 'Order placed successfully!', orderNumber, orderId: orderMasterId });
  } catch (error) {
    await connection.rollback();
    console.error('Error creating order:', error);
    res.status(500).json({ message: error.message || 'Unable to process order. Please try again.' });
  } finally {
    connection.release();
  }
};

// Route aliases for checkout endpoint
router.post('/checkout', verifyToken, handleCheckout);
router.post('/create', verifyToken, handleCheckout);

// 2. CUSTOMER MY ORDERS
router.get('/', verifyToken, async (req, res) => {
  const userid = req.user.id;

  try {
    const [orders] = await pool.query(
      `SELECT m.*, 
              (SELECT COUNT(*) FROM tbl_order_items WHERE OrderMasterId = m.ID) as TotalItems
       FROM tbl_order_master m
       WHERE m.UserId = ?
       ORDER BY m.OrderDate DESC`,
      [userid]
    );

    // Fetch order items for each order
    for (let order of orders) {
      const [items] = await pool.query(
        `SELECT oi.ProductQty, oi.ProductPrice, v.Color, v.RAM, v.ROM, p.ProductName, p.BrandName, p.ModelNumber, p.Image1
         FROM tbl_order_items oi
         LEFT JOIN tblproduct_variants v ON oi.VariantId = v.ID
         LEFT JOIN tblproducts p ON v.ProductId = p.ID
         WHERE oi.OrderMasterId = ?`,
        [order.ID]
      );
      order.items = items;
    }

    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// 3. CUSTOMER SINGLE ORDER DETAILS
router.get('/:id', verifyToken, async (req, res) => {
  const userid = req.user.id;
  const { id } = req.params;

  try {
    const [orders] = await pool.query(
      'SELECT * FROM tbl_order_master WHERE ID = ? AND UserId = ?',
      [id, userid]
    );

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const [items] = await pool.query(
      `SELECT oi.ProductQty, oi.ProductPrice, v.Color, v.RAM, v.ROM, p.ProductName, p.ModelNumber, p.Image1
       FROM tbl_order_items oi
       JOIN tblproduct_variants v ON oi.VariantId = v.ID
       JOIN tblproducts p ON v.ProductId = p.ID
       WHERE oi.OrderMasterId = ?`,
      [id]
    );

    res.json({
      ...orders[0],
      items
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// 3.5. CUSTOMER RATE ORDER
router.post('/rate', verifyToken, async (req, res) => {
  const userid = req.user.id;
  const { order_id, rating } = req.body;

  if (!order_id || !rating) {
    return res.status(400).json({ success: false, message: 'Order ID and rating are required.' });
  }

  const ratingVal = parseInt(rating);
  if (isNaN(ratingVal) || ratingVal < 1 || ratingVal > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be a number between 1 and 5.' });
  }

  try {
    // 1. Ensure column OrderRating exists in tbl_order_master
    try {
      const [cols] = await pool.query("SHOW COLUMNS FROM tbl_order_master LIKE 'OrderRating'");
      if (cols.length === 0) {
        await pool.query("ALTER TABLE tbl_order_master ADD COLUMN OrderRating INT DEFAULT NULL");
      }
    } catch (colErr) {
      console.warn('Column check warning:', colErr.message);
    }

    // 2. Fetch order
    const [orders] = await pool.query(
      'SELECT ID, OrderStatus, DeliveryStatus FROM tbl_order_master WHERE ID = ? AND UserId = ?',
      [order_id, userid]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const order = orders[0];
    const isCompleted = ['Completed', 'completed', 'Delivered', 'delivered'].includes(order.OrderStatus) ||
                        ['Delivered', 'delivered', 'Completed', 'completed'].includes(order.DeliveryStatus);

    if (!isCompleted) {
      return res.status(400).json({ success: false, message: 'Only completed or delivered orders can be rated.' });
    }

    // 3. Update rating
    await pool.query(
      'UPDATE tbl_order_master SET OrderRating = ? WHERE ID = ? AND UserId = ?',
      [ratingVal, order_id, userid]
    );

    res.json({ success: true, message: 'Rating submitted successfully!' });
  } catch (error) {
    console.error('Error submitting rating:', error);
    res.status(500).json({ success: false, message: 'Server error rating order: ' + error.message });
  }
});

// 4. ADMIN ORDER MANAGEMENT - LIST (Paginated & Filtered)
router.get('/admin/list', verifyStaff(['Admin', 'Sales person']), async (req, res) => {
  const { status, search, page = 1, limit = 10 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let countQuery = `
    SELECT COUNT(*) as count 
    FROM tbl_order_master m
    JOIN tbluser u ON m.UserId = u.ID
    WHERE 1=1
  `;
  let selectQuery = `
    SELECT m.*, m.TotalAmount as GrandTotal, u.FirstName, u.LastName, u.Email, u.MobileNumber
    FROM tbl_order_master m
    JOIN tbluser u ON m.UserId = u.ID
    WHERE 1=1
  `;
  const params = [];

  if (status && status !== '') {
    countQuery += ' AND m.OrderStatus = ?';
    selectQuery += ' AND m.OrderStatus = ?';
    params.push(status);
  }

  if (search && search.trim() !== '') {
    const q = `%${search.trim()}%`;
    countQuery += ' AND (m.OrderNumber LIKE ? OR u.FirstName LIKE ? OR u.LastName LIKE ? OR u.MobileNumber LIKE ?)';
    selectQuery += ' AND (m.OrderNumber LIKE ? OR u.FirstName LIKE ? OR u.LastName LIKE ? OR u.MobileNumber LIKE ?)';
    params.push(q, q, q, q);
  }

  selectQuery += ' ORDER BY m.OrderDate DESC LIMIT ? OFFSET ?';

  try {
    const [countResult] = await pool.query(countQuery, params);
    const totalOrders = countResult[0].count;

    const queryParams = [...params, parseInt(limit), offset];
    const [orders] = await pool.query(selectQuery, queryParams);

    res.json({
      orders,
      pagination: {
        total: totalOrders,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(totalOrders / parseInt(limit))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// 5. UPDATE ORDER STATUS (ADMIN)
router.put('/admin/status/:id', verifyStaff(['Admin', 'Sales person']), async (req, res) => {
  const { id } = req.params;
  const { status, delivery_status } = req.body;

  try {
    const updates = [];
    const params = [];

    if (status) {
      updates.push('OrderStatus = ?');
      params.push(status);
    }
    if (delivery_status) {
      updates.push('DeliveryStatus = ?');
      params.push(delivery_status);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'No status provided for update.' });
    }

    params.push(id);
    await pool.query(
      `UPDATE tbl_order_master SET ${updates.join(', ')} WHERE ID = ?`,
      params
    );

    res.json({ message: 'Order status updated successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
