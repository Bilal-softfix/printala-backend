import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// Verifying Firebase ID tokens needs only the project id (Google's public keys
// are fetched automatically), so no service-account secret is required.
// Without FIREBASE_PROJECT_ID, customer login is simply switched off.
export const isFirebaseConfigured = () => Boolean(process.env.FIREBASE_PROJECT_ID);

export const firebaseAuth = () => {
    if (!isFirebaseConfigured()) return null;
    if (!getApps().length) initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });
    return getAuth();
};
