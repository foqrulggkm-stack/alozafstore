/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCl-OIcAoT506LvaLZ43iMPGCLBiOCACYc",
  authDomain: "alozaf-app-store.firebaseapp.com",
  projectId: "alozaf-app-store",
  storageBucket: "alozaf-app-store.firebasestorage.app",
  messagingSenderId: "668686402815",
  appId: "1:668686402815:web:3fbf58fb1a6c70a74e78ca",
  measurementId: "G-P89CWH5DKQ"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
