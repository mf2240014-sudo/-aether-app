import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCLUCaHtvFyJgEAbsNCEtW2xjmzeOMvRFE',
  authDomain: 'aether-social-2.firebaseapp.com',
  projectId: 'aether-social-2',
  storageBucket: 'aether-social-2.firebasestorage.app',
  messagingSenderId: '585266817205',
  appId: '1:585266817205:web:68305c2454024bfabff6fc',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
