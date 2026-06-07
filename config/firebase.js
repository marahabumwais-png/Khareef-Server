// Firebase Admin SDK Initialization
const admin = require('firebase-admin');

// Initialize Firebase Admin with service account
// In production, use environment variable or service account JSON file
const initFirebase = () => {
  if (!admin.apps.length) {
    // Option 1: Using service account JSON file (for local dev)
    // const serviceAccount = require('./serviceAccountKey.json');
    // admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

    // Option 2: Using environment variables (recommended for production)
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    });
  }
  return admin;
};

const firebaseAdmin = initFirebase();
const db = firebaseAdmin.firestore();
const storage = firebaseAdmin.storage();

module.exports = { admin: firebaseAdmin, db, storage };
