
import { initializeApp } from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import { getFirestore } from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBr6V75eADvap9s5b0mk_sNgwAEFzEOQi4",
    authDomain: "billing-system-d8adc.firebaseapp.com",
    projectId: "billing-system-d8adc",
    storageBucket: "billing-system-d8adc.firebasestorage.app",
    messagingSenderId: "371200840599",
    appId: "1:371200840599:web:79190cf7bfbde46960aad2"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

export { db };
