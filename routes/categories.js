// Categories Routes
const express = require('express');
const { db, admin } = require('../config/firebase');
const { verifyAdmin } = require('../middleware/auth');
const router = express.Router();

const COLLECTION = 'categories';

// GET /api/categories - Get all categories (public)
router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection(COLLECTION).orderBy('createdAt', 'asc').get();
    const categories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/categories - Create category (admin only)
router.post('/', verifyAdmin, async (req, res) => {
  try {
    const { name, nameAr, icon, color } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    // Check for duplicate
    const existing = await db.collection(COLLECTION).where('name', '==', name.trim().toLowerCase()).get();
    if (!existing.empty) return res.status(400).json({ error: 'Category already exists' });

    const data = {
      name:      name.trim().toLowerCase(),
      nameAr:    nameAr?.trim() || '',
      nameLabel: name.trim(),
      icon:      icon || 'FiGrid',
      color:     color || '#c9a84c',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    const docRef = await db.collection(COLLECTION).add(data);
    res.status(201).json({ category: { id: docRef.id, ...data } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/categories/:id - Update category (admin only)
router.put('/:id', verifyAdmin, async (req, res) => {
  try {
    const { name, nameAr, icon, color } = req.body;
    const updates = {
      ...(name      && { name: name.trim().toLowerCase(), nameLabel: name.trim() }),
      ...(nameAr    && { nameAr: nameAr.trim() }),
      ...(icon      && { icon }),
      ...(color     && { color }),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.collection(COLLECTION).doc(req.params.id).update(updates);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/categories/:id - Delete category (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
  try {
    // Check if any products use this category
    const cat = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!cat.exists) return res.status(404).json({ error: 'Category not found' });

    const products = await db.collection('products').where('category', '==', cat.data().name).get();
    if (!products.empty) {
      return res.status(400).json({
        error: `Cannot delete: ${products.size} product(s) are using this category. Reassign them first.`
      });
    }

    await db.collection(COLLECTION).doc(req.params.id).delete();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
