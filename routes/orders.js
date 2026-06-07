// Orders Routes
const express = require('express');
const { db, admin } = require('../config/firebase');
const { verifyAdmin } = require('../middleware/auth');
const router = express.Router();

const COLLECTION = 'orders';

// POST /api/orders - Create order (public)
router.post('/', async (req, res) => {
  try {
    const { customerName, address, phone, items, total } = req.body;

    // Validate required fields
    if (!customerName || !address || !phone || !items || !total) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must have at least one item' });
    }

    const orderData = {
      customerName: customerName.trim(),
      address: address.trim(),
      phone: phone.trim(),
      items,
      total: parseFloat(total),
      status: 'pending',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    const docRef = await db.collection(COLLECTION).add(orderData);
    res.status(201).json({
      success: true,
      orderId: docRef.id,
      message: 'Order placed successfully',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders - Get all orders (admin only)
router.get('/', verifyAdmin, async (req, res) => {
  try {
    const snapshot = await db.collection(COLLECTION)
      .orderBy('createdAt', 'desc')
      .get();

    const orders = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.() || null,
    }));

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/orders/:id/status - Update order status (admin only)
router.put('/:id/status', verifyAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    await db.collection(COLLECTION).doc(req.params.id).update({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.json({ success: true, message: 'Order status updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
