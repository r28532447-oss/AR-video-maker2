import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, collection, getDocs, addDoc, updateDoc, deleteDoc, query, where, orderBy, limit } from "firebase/firestore";
import firebaseConfig from "./firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  
  // Save or update user in Firestore
  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);
  
  const role = user.email === 'r28532447@gmail.com' ? 'admin' : 'user';

  if (!userSnap.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || "AR Creator",
      role: role,
      credits: 100,
      createdAt: new Date().toISOString()
    });
  }
  return user;
}

export async function logoutUser() {
  await signOut(auth);
}
