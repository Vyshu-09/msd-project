// server.js
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const FILE_PATH = path.join(__dirname, 'products.json');

app.use(express.json());

// Ensure products.json exists and return parsed array
function readProducts() {
  try {
    if (!fs.existsSync(FILE_PATH)) {
      fs.writeFileSync(FILE_PATH, '[]', 'utf8');
      return [];
    }
    const raw = fs.readFileSync(FILE_PATH, 'utf8');
    if (!raw.trim()) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading products.json:', err);
    throw new Error('Failed to read products file');
  }
}

// Write products array back to file
function writeProducts(products) {
  try {
    fs.writeFileSync(FILE_PATH, JSON.stringify(products, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing products.json:', err);
    throw new Error('Failed to write products file');
  }
}

// Helpers
function isValidProductInput(obj, requireAllFields = true) {
  if (typeof obj !== 'object' || obj === null) return false;
  if ('name' in obj && typeof obj.name !== 'string') return false;
  if ('price' in obj && typeof obj.price !== 'number') return false;
  if ('inStock' in obj && typeof obj.inStock !== 'boolean') return false;
  if (requireAllFields) {
    return ('name' in obj) && ('price' in obj) && ('inStock' in obj);
  }
  return true;
}

// GET /products - return all products
app.get('/products', (req, res) => {
  try {
    const products = readProducts();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /products/instock - return in-stock items
app.get('/products/instock', (req, res) => {
  try {
    const products = readProducts();
    const inStock = products.filter(p => p.inStock);
    res.json(inStock);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /products - add a new product
app.post('/products', (req, res) => {
  try {
    const body = req.body;
    if (!isValidProductInput(body, true)) {
      return res.status(400).json({ error: 'Invalid input. Required: name (string), price (number), inStock (boolean).' });
    }

    const products = readProducts();
    const maxId = products.reduce((m, p) => Math.max(m, p.id || 0), 0);
    const newProduct = {
      id: maxId + 1,
      name: body.name,
      price: body.price,
      inStock: body.inStock
    };

    products.push(newProduct);
    writeProducts(products);

    res.status(201).json(newProduct);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /products/:id - update product partially or fully
app.put('/products/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id parameter' });

    const updates = req.body;
    if (!isValidProductInput(updates, false)) {
      return res.status(400).json({ error: 'Invalid update fields. Allowed: name (string), price (number), inStock (boolean).' });
    }

    const products = readProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Product not found' });

    const allowed = ['name', 'price', 'inStock'];
    for (const key of Object.keys(updates)) {
      if (allowed.includes(key)) {
        products[idx][key] = updates[key];
      }
    }

    writeProducts(products);
    res.json(products[idx]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /products/:id - remove a product
app.delete('/products/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id parameter' });

    const products = readProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Product not found' });

    const deleted = products.splice(idx, 1)[0];
    writeProducts(products);
    res.json({ message: 'Product deleted successfully', deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
