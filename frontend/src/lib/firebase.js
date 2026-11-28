import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { getStorage } from "firebase/storage";

// The web config is public by design: it only identifies the project. Access is controlled by firestore.rules and storage.rules.
const firebaseConfig = {
  apiKey: "AIzaSyDnDVl72ZL_X1MsbaUD3xp20cfwaYYQsUg",
  authDomain: "nexmine-53de7.firebaseapp.com",
  projectId: "nexmine-53de7",
  storageBucket: "nexmine-53de7.firebasestorage.app",
  messagingSenderId: "13008023691",
  appId: "1:13008023691:web:f72053be0c8e96dee6a48e",
  measurementId: "G-K7X2CS45CJ",
};

// Must match REGION in functions/config.js
export const FUNCTIONS_REGION = "us-central1";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app, FUNCTIONS_REGION);
isSupported().then((ok) => { if (ok) getAnalytics(app); }).catch(() => {});
