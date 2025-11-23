// routes/products.js - example endpoints (list, update, history, import/export stub)
const express = require('express');
const router = express.Router();
const fs = require('fs');
const csv = require('csv-parser');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

// GET /api/products - list all products (with optional category query)
router.get('/', (req, res) => {
  const db = req.app.locals.db;
  const { category } = req.query;
  let sql = 'SELECT * FROM products';
  const params = [];
  if (category) {
    sql += ' WHERE category = ?';
    params.push(category);
  }
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// PUT /api/products/:id - update product and log inventory change
router.put('/:id', (req, res) => {
  const db = req.app.locals.db;
  const id = req.params.id;
  const { name, unit, category, brand, stock, image } = req.body;
  db.get('SELECT stock FROM products WHERE id = ?', [id], (err, product) => {
    if (err) return res.status(500).json({ error: err.message });
    const oldStock = product ? product.stock : null;
    db.run(
      'UPDATE products SET name = ?, unit = ?, category = ?, brand = ?, stock = ?, image = ? WHERE id = ?',
      [name, unit, category, brand, stock || 0, image, id],
      function (err2) {
        if (err2) return res.status(500).json({ error: err2.message });
        if (oldStock !== null && oldStock !== stock) {
          db.run('INSERT INTO inventory_history (product_id, old_quantity, new_quantity, change_date) VALUES (?, ?, ?, ?)',
            [id, oldStock, stock, new Date().toISOString()]);
        }
        res.json({ updated: this.changes });
      }
    );
  });
});

// GET /api/products/:id/history
router.get('/:id/history', (req, res) => {
  const db = req.app.locals.db;
  const id = req.params.id;
  db.all('SELECT * FROM inventory_history WHERE product_id = ? ORDER BY change_date DESC', [id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// POST /api/products/import - CSV import (file field: csvFile)
router.post('/import', upload.single('csvFile'), (req, res) => {
  const db = req.app.locals.db;
  const filePath = req.file.path;
  const results = [];
  let added = 0, skipped = 0;
  fs.createReadStream(filePath)
    .pipe(csv())
    .on('data', (data) => results.push(data))
    .on('end', () => {
      const tasks = results.map(row => new Promise((resolve)=>{
        db.get('SELECT id FROM products WHERE name = ?', [row.name], (err, existing) => {
          if (existing) { skipped++; return resolve(); }
          db.run('INSERT INTO products (name, unit, category, brand, stock) VALUES (?, ?, ?, ?, ?)',
                 [row.name, row.unit || '', row.category || '', row.brand || '', Number(row.stock || 0)], (e)=>{ added++; resolve(); });
        });
      }));
      Promise.all(tasks).then(()=>{
        // remove uploaded file
        fs.unlink(filePath, ()=>{});
        res.json({ added, skipped });
      });
    });
});

// GET /api/products/export - returns CSV of all products
router.get('/export', (req, res) => {
  const db = req.app.locals.db;
  db.all('SELECT * FROM products', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const headers = ['id','name','unit','category','brand','stock','status','image'];
    const csvLines = [headers.join(',')].concat(rows.map(r => headers.map(h=> (r[h]||'').toString().replace(/,/g,'')).join(',')));
    res.setHeader('Content-Type','text/csv');
    res.setHeader('Content-Disposition','attachment; filename="products.csv"');
    res.status(200).send(csvLines.join('\n'));
  });
});

module.exports = router;
