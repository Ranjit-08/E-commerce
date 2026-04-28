
const express = require('express');
const pool = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const { search = '', category = '' } = req.query;
  const [rows] = await pool.query(
    `SELECT p.*, u.name AS vendor_name, vp.store_name
     FROM products p
     JOIN users u ON u.id=p.vendor_id
     LEFT JOIN vendor_profiles vp ON vp.user_id=p.vendor_id
     WHERE p.is_active=TRUE
     AND (?='' OR p.name LIKE CONCAT('%',?,'%') OR p.description LIKE CONCAT('%',?,'%'))
     AND (?='' OR p.category=?)
     ORDER BY p.created_at DESC`,
    [search, search, search, category, category]
  );
  res.json(rows);
});

router.get('/vendor/mine', auth('VENDOR'), async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM products WHERE vendor_id=? ORDER BY created_at DESC', [req.user.id]);
  res.json(rows);
});

router.post('/', auth('VENDOR'), async (req, res) => {
  const { name, description, category, price, imageUrl, stock } = req.body;
  if (!name || !price) return res.status(400).json({ message: 'name and price are required' });

  const [result] = await pool.query(
    'INSERT INTO products(vendor_id,name,description,category,price,image_url,stock) VALUES (?,?,?,?,?,?,?)',
    [req.user.id, name, description || '', category || 'General', price, imageUrl || '', stock || 0]
  );
  res.status(201).json({ id: result.insertId, message: 'Product created' });
});

router.put('/:id', auth('VENDOR'), async (req, res) => {
  const { name, description, category, price, imageUrl, stock, isActive } = req.body;
  await pool.query(
    `UPDATE products SET name=?, description=?, category=?, price=?, image_url=?, stock=?, is_active=?
     WHERE id=? AND vendor_id=?`,
    [name, description, category, price, imageUrl, stock, isActive !== false, req.params.id, req.user.id]
  );
  res.json({ message: 'Product updated' });
});

router.delete('/:id', auth('VENDOR'), async (req, res) => {
  await pool.query('UPDATE products SET is_active=FALSE WHERE id=? AND vendor_id=?', [req.params.id, req.user.id]);
  res.json({ message: 'Product hidden' });
});

module.exports = router;
