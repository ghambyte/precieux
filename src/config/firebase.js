const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

let firebaseApp = null;

function initFirebase() {
  if (firebaseApp) return firebaseApp;

  const serviceAccountPath = path.join(__dirname, '../../firebase-service-account.json');

  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require(serviceAccountPath);
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    });
  } else {
    // In development without Firebase credentials, skip initialization
    console.warn('Firebase service account not found. Image upload will use local storage.');
    return null;
  }

  return firebaseApp;
}

function getBucket() {
  const app = initFirebase();
  if (!app) return null;
  return admin.storage().bucket();
}

module.exports = { initFirebase, getBucket };
