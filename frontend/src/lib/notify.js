import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase.js";

export async function sendNotification(userId, text) {
  if (!userId) return;
  try {
    await addDoc(collection(db, "notifications"), {
      userId: userId,
      text: text.slice(0, 240), // Keep it short
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error("Failed to send notification:", err);
  }
}