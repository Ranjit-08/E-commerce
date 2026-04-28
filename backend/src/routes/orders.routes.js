
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/checkout', auth('USER'), async (req, res) => {
  const { addressLine, city, state, pincode, paymentMethod } = req.body;
  if (!addressLine || !city || !state || !pincode) {
    return res.status(400).json({ message: 'Complete address is required' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [cart] = await conn.query(
      `SELECT c.product_id, c.quantity, p.price, p.vendor_id, p.stock
       FROM carts c JOIN products p ON p.id=c.product_id
       WHERE c.user_id=? AND p.is_active=TRUE`,
      [req.user.id]
    );

    if (!cart.length) return res.status(400).json({ message: 'Cart is empty' });

    for (const item of cart) {
      if (item.stock < item.quantity) throw new Error(`Product ${item.product_id} has low stock`);
    }

    const total = cart.reduce((sum, i) => sum + Number(i.price) * Number(i.quantity), 0);

    const [orderResult] = await conn.query(
      `INSERT INTO orders(user_id,total_amount,address_line,city,state,pincode,payment_status)
       VALUES (?,?,?,?,?,?, 'PAID')`,
      [req.user.id, total, addressLine, city, state, pincode]
    );

    const orderId = orderResult.insertId;

    for (const item of cart) {
      await conn.query(
        'INSERT INTO order_items(order_id,product_id,vendor_id,quantity,price) VALUES (?,?,?,?,?)',
        [orderId, item.product_id, item.vendor_id, item.quantity, item.price]
      );
      await conn.query('UPDATE products SET stock=stock-? WHERE id=?', [item.quantity, item.product_id]);

      const vendorAmount = Number(item.price) * Number(item.quantity);
      await conn.query(
        'INSERT INTO vendor_payments(order_id,vendor_id,amount,status) VALUES (?,?,?, "CREDITED")',
        [orderId, item.vendor_id, vendorAmount]
      );
    }

    await conn.query(
      'INSERT INTO payments(order_id,user_id,amount,method,transaction_id,status) VALUES (?,?,?,?,?, "SUCCESS")',
      [orderId, req.user.id, total, paymentMethod || 'MOCK_CARD', uuidv4()]
    );

    await conn.query('DELETE FROM carts WHERE user_id=?', [req.user.id]);

    await conn.commit();
    res.status(201).json({ message: 'Payment successful and order placed', orderId, total });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Checkout failed', error: err.message });
  } finally {
    conn.release();
  }
});

router.get('/vendor', auth('VENDOR'), async (req, res) => {
  const [rows] = await pool.query(
    `SELECT oi.*, o.created_at, o.order_status, o.payment_status, o.address_line, o.city, o.state, o.pincode,
            p.name AS product_name, u.name AS customer_name
     FROM order_items oi
     JOIN orders o ON o.id=oi.order_id
     JOIN products p ON p.id=oi.product_id
     JOIN users u ON u.id=o.user_id
     WHERE oi.vendor_id=?
     ORDER BY o.created_at DESC`,
    [req.user.id]
  );
  res.json(rows);
});

router.get('/vendor/payments', auth('VENDOR'), async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM vendor_payments WHERE vendor_id=? ORDER BY created_at DESC',
    [req.user.id]
  );
  res.json(rows);
});

module.exports = router;
