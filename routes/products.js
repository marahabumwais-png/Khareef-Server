// Products Routes
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db, storage, admin } = require('../config/firebase');
const { verifyAdmin } = require('../middleware/auth');
const router = express.Router();

const COLLECTION = 'products';

// GET /api/products - Get all products (public)
router.get('/', async (req, res) => {
  try {
    const { category, search, limit = 50 } = req.query;
    let query = db.collection(COLLECTION);

    if (category) query = query.where('category', '==', category);

    const snapshot = await query.limit(parseInt(limit)).get();
    let products = snapshot.docs.map(doc => {
      const data = doc.data();
      // Hide quantity from public
      const { quantity, ...publicData } = data;
      return { id: doc.id, ...publicData };
    });

    // Search filter (client-side for Firestore free tier)
    if (search) {
      const q = search.toLowerCase();
      products = products.filter(p =>
        p.name?.toLowerCase().includes(q) ||
        p.nameAr?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q)
      );
    }

    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/admin/all - Get all products with quantity (admin only)
router.get('/admin/all', verifyAdmin, async (req, res) => {
  try {
    const snapshot = await db.collection(COLLECTION).get();
    const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/admin/:id - Get single product with quantity (admin only)
router.get('/admin/:id', verifyAdmin, async (req, res) => {
  try {
    const doc = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Product not found' });
    res.json({ product: { id: doc.id, ...doc.data() } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/:id - Get single product (public)
router.get('/:id', async (req, res) => {
  try {
    const doc = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Product not found' });

    const data = doc.data();
    const { quantity, ...publicData } = data;
    res.json({ product: { id: doc.id, ...publicData } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products - Create product (admin only)
router.post('/', verifyAdmin, async (req, res) => {
  try {
    const {
      name, nameAr, category, price, description, descriptionAr,
      colors, images, quantity
    } = req.body;

    // Validate required fields
    if (!name || !category || !price) {
      return res.status(400).json({ error: 'Name, category, and price are required' });
    }

    const productData = {
      name: name.trim(),
      nameAr: nameAr?.trim() || '',
      category,
      price: parseFloat(price),
      description: description?.trim() || '',
      descriptionAr: descriptionAr?.trim() || '',
      colors: colors || [],
      images: images || [],
      quantity: parseInt(quantity) || 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    const docRef = await db.collection(COLLECTION).add(productData);
    res.status(201).json({ product: { id: docRef.id, ...productData } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/products/:id - Update product (admin only)
router.put('/:id', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body, updatedAt: admin.firestore.FieldValue.serverTimestamp() };

    if (updates.price) updates.price = parseFloat(updates.price);
    if (updates.quantity) updates.quantity = parseInt(updates.quantity);

    await db.collection(COLLECTION).doc(id).update(updates);
    res.json({ success: true, message: 'Product updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products/:id - Delete product (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
  try {
    await db.collection(COLLECTION).doc(req.params.id).delete();
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products/upload-image - Upload image to Firebase Storage (admin only)
router.post('/upload-image', verifyAdmin, async (req, res) => {
  try {
    const { imageBase64, fileName, mimeType } = req.body;
    if (!imageBase64 || !fileName) {
      return res.status(400).json({ error: 'imageBase64 and fileName are required' });
    }

    const bucket = storage.bucket();
    const uniqueName = `products/${uuidv4()}-${fileName}`;
    const file = bucket.file(uniqueName);

    const buffer = Buffer.from(imageBase64, 'base64');
    await file.save(buffer, { metadata: { contentType: mimeType || 'image/jpeg' } });
    await file.makePublic();

    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${uniqueName}`;
    res.json({ url: publicUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
