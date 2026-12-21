import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js';

// Configuracao WEB (publica) fornecida no console Firebase. Nao coloque senhas aqui.
const firebaseConfig = {
  apiKey: 'AIzaSyCkHlJJUnsJJ9Dhs6j010nGwcgq0pi74Ys',
  authDomain: 'bolao-stricker-2026.firebaseapp.com',
  projectId: 'bolao-stricker-2026',
  storageBucket: 'bolao-stricker-2026.firebasestorage.app',
  messagingSenderId: '356714130362',
  appId: '1:356714130362:web:3806a602d60a9ed01ecb83'
};
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
