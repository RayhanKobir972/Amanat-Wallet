import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA3DIZKCh5JSwksz516MPx3Y6jCgVPYEFE",
  authDomain: "gen-lang-client-0636638113.firebaseapp.com",
  projectId: "gen-lang-client-0636638113",
  storageBucket: "gen-lang-client-0636638113.firebasestorage.app",
  messagingSenderId: "187508691704",
  appId: "1:187508691704:web:7bcc2a0a2e68bdd223a10d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
