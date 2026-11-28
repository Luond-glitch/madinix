// Run with:  npm run test:rules   (starts the Firestore emulator)
import { readFileSync } from "node:fs";
import { test, before, after, beforeEach } from "node:test";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, updateDoc, getDocs, collection, query, where, serverTimestamp } from "firebase/firestore";

let env;
before(async () => { env = await initializeTestEnvironment({ projectId: "nexmine-test", firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } }); });
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());
const as = (id, claims) => env.authenticatedContext(id, claims).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));
const user = (role, extra = {}) => ({ role, active: true, language: "en", createdAt: new Date(), ...extra });
const expertDoc = (v) => ({ name: "Ada", firm: "", location: "Bondo", county: "Siaya", licence: "L1", verification: v, ratingSum: 0, ratingCount: 0, services: [], whatsapp: false, availability: "available", createdAt: new Date() });
const reqBody = (minerId, extra = {}) => ({ ref: "REQ-1", minerId, targetExpertId: null, expertId: null, service: "Environmental audits", location: "Abimbo", description: "Need help with my pit.", status: "open", createdAt: serverTimestamp(), ...extra });

test("nobody can create an account with the admin role", async () => {
  await assertFails(setDoc(doc(as("u1"), "users/u1"), { role: "admin", active: true, language: "en", createdAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(as("u1"), "users/u1"), { role: "miner", username: "m1", active: true, language: "en", createdAt: serverTimestamp() }));
});

test("users cannot change their own role", async () => {
  await seed((d) => setDoc(doc(d, "users/u1"), user("miner")));
  await assertFails(updateDoc(doc(as("u1"), "users/u1"), { role: "admin" }));
});

test("an expert cannot verify themselves, an admin can", async () => {
  await seed(async (d) => { await setDoc(doc(d, "users/e1"), user("expert")); });
  await assertFails(setDoc(doc(as("e1"), "experts/e1"), expertDoc("verified")));
  await assertSucceeds(setDoc(doc(as("e1"), "experts/e1"), { ...expertDoc("pending"), createdAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(as("e1"), "experts/e1"), { verification: "verified" }));
  await assertSucceeds(updateDoc(doc(as("admin1", { admin: true }), "experts/e1"), { verification: "verified" }));
});

test("open requests are visible to verified experts only", async () => {
  await seed(async (d) => {
    await setDoc(doc(d, "users/m1"), user("miner", { username: "m1" })); await setDoc(doc(d, "users/e1"), user("expert")); await setDoc(doc(d, "users/e2"), user("expert"));
    await setDoc(doc(d, "experts/e1"), expertDoc("verified")); await setDoc(doc(d, "experts/e2"), expertDoc("pending"));
    await setDoc(doc(d, "requests/r1"), reqBody("m1", { createdAt: new Date() }));
  });
  const open = (id) => getDocs(query(collection(as(id), "requests"), where("status", "==", "open"), where("targetExpertId", "==", null)));
  await assertSucceeds(open("e1")); await assertFails(open("e2"));
});

test("only the two people in a request can read its messages", async () => {
  await seed(async (d) => {
    await setDoc(doc(d, "users/m1"), user("miner")); await setDoc(doc(d, "users/x"), user("miner"));
    await setDoc(doc(d, "requests/r1"), { ...reqBody("m1", { createdAt: new Date() }), status: "accepted", expertId: "e1" });
    await setDoc(doc(d, "requests/r1/messages/a"), { senderId: "m1", body: "hi", createdAt: new Date() });
  });
  await assertSucceeds(getDoc(doc(as("m1"), "requests/r1/messages/a")));
  await assertFails(getDoc(doc(as("x"), "requests/r1/messages/a")));
});

test("pending stories are private and only an admin can approve", async () => {
  await seed(async (d) => { await setDoc(doc(d, "users/m1"), user("miner")); await setDoc(doc(d, "users/m2"), user("miner"));
    await setDoc(doc(d, "stories/s1"), { authorId: "m1", authorName: "m1", anonymous: false, title: "Our pit", body: "x".repeat(40), category: "Success story", status: "pending", commentCount: 0, createdAt: new Date() }); });
  await assertSucceeds(getDoc(doc(as("m1"), "stories/s1"))); await assertFails(getDoc(doc(as("m2"), "stories/s1")));
  await assertFails(updateDoc(doc(as("m1"), "stories/s1"), { status: "approved" }));
  await assertSucceeds(updateDoc(doc(as("a", { admin: true }), "stories/s1"), { status: "approved" }));
});

test("phone numbers are rejected in stories", async () => {
  await seed((d) => setDoc(doc(d, "users/m1"), user("miner")));
  const s = (body) => ({ authorId: "m1", authorName: "m1", anonymous: false, title: "A story", body, category: "Success story", location: null, status: "pending", commentCount: 0, createdAt: serverTimestamp() });
  await assertFails(setDoc(doc(as("m1"), "stories/a"), s("Call me on 0712345678 for the full details of this story.")));
  await assertSucceeds(setDoc(doc(as("m1"), "stories/b"), s("We filled and replanted the old pit near the village last year.")));
});

test("clients cannot create notifications", async () => {
  await seed((d) => setDoc(doc(d, "users/m1"), user("miner")));
  await assertFails(setDoc(doc(as("m1"), "notifications/n1"), { userId: "m1", text: "hi", read: false, createdAt: serverTimestamp() }));
});
