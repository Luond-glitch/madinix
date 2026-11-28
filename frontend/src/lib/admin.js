import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase.js";

// Administrators' actions are written to the audit log (readable only by administrators).
export const audit = (admin, action, detail) =>
  addDoc(collection(db, "audit_logs"), { adminId: admin.uid, action, detail: String(detail).slice(0, 200), createdAt: serverTimestamp() }).catch(() => {});
