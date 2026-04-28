
const express = require('express');
const pool = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/wishlist', auth('USER'), async (req, res) => {
  const [rows] = await pool.query(
    `SELECT w.id AS wishlist_id, p.* FROM wishlist w JOIN products p ON p.id=w.product_id WHERE w.user_id=?`,
    [req.user.id]
  );
  res.json(rows);
});

router.post('/wishlist/:productId', auth('USER'), async (req, res) => {
  await pool.query('INSERT IGNORE INTO wishlist(user_id,product_id) VALUES (?,?)', [req.user.id, req.params.productId]);
  res.status(201).json({ message: 'Added to wishlist' });
});

router.delete('/wishlist/:productId', auth('USER'), async (req, res) => {
  await pool.query('DELETE FROM wishlist WHERE user_id=? AND product_id=?', [req.user.id, req.params.productId]);
  res.json({ message: 'Removed from wishlist' });
});

router.get('/cart', auth('USER'), async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.id AS cart_id, c.quantity, p.*, (c.quantity*p.price) AS line_total
     FROM carts c JOIN products p ON p.id=c.product_id WHERE c.user_id=?`,
    [req.user.id]
  );
  res.json(rows);
});

router.post('/cart/:productId', auth('USER'), async (req, res) => {
  const qty = Number(req.body.quantity || 1);
  await pool.query(
    `INSERT INTO carts(user_id,product_id,quantity) VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)`,
    [req.user.id, req.params.productId, qty]
  );
  res.status(201).json({ message: 'Added to cart' });
});

router.delete('/cart/:productId', auth('USER'), async (req, res) => {
  await pool.query('DELETE FROM carts WHERE user_id=? AND product_id=?', [req.user.id, req.params.productId]);
  res.json({ message: 'Removed from cart' });
});

router.get('/orders', auth('USER'), async (req, res) => {
  const [orders] = await pool.query('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC', [req.user.id]);
  res.json(orders);
});

module.exports = router;
