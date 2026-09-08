import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";
import { getStorage, ref, uploadString, getDownloadURL } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDLa5m2R7LocV0P0piCPeeZ1_yEcFtlrJI",
  authDomain: "ike-portfolioo.firebaseapp.com",
  projectId: "ike-portfolioo",
  storageBucket: "ike-portfolioo.firebasestorage.app",
  messagingSenderId: "382892708767",
  appId: "1:382892708767:web:01132487218dc4cd8b23aa"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
