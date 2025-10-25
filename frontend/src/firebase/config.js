import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

// Replace with your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAJBJacYSNR6V1MzQuiTbu83Qb7aLjs53s",
  authDomain: "techfest-typing-test-codevidya.firebaseapp.com",
  projectId: "techfest-typing-test-codevidya",
  storageBucket: "techfest-typing-test-codevidya.firebasestorage.app",
  messagingSenderId: "168754741338",
  appId: "1:168754741338:web:68e75da655d5ea71011863",
  measurementId: "G-EGTNXDM6L7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const functions = getFunctions(app);