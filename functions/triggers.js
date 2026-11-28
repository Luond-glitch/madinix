// Server-side reactions to database changes: notifications, counters, and publishing approved map points.
// Clients cannot write these themselves (see firestore.rules), so they cannot be forged.
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const db = getFirestore();
const note = (userId, text) => db.collection("notifications").add({ userId, text: String(text).slice(0, 240), read: false, createdAt: FieldValue.serverTimestamp() });
const noteMany = (ids, text) => Promise.all([...new Set(ids)].map((id) => note(id, text)));
const admins = async () => (await db.collection("users").where("role", "==", "admin").get()).docs.map((d) => d.id);
const parent = async (rid) => (await db.doc(`requests/${rid}`).get()).data();
const other = (r, me) => (me === r.minerId ? r.expertId : r.minerId);
const round2 = (n) => Math.round(n * 100) / 100;   // about 1 km: the public map never shows exact coordinates

export const onRequestCreated = onDocumentCreated("requests/{rid}", async (e) => {
  const r = e.data.data();
  const who = r.targetExpertId ? [r.targetExpertId] : (await db.collection("experts").where("verification", "==", "verified").get()).docs.map((d) => d.id);
  await noteMany(who, `New consultation request ${r.ref}: ${r.service}`);
});

export const onRequestUpdated = onDocumentUpdated("requests/{rid}", async (e) => {
  const a = e.data.before.data(), b = e.data.after.data(); if (a.status === b.status) return;
  if (b.status === "accepted") await note(b.minerId, `${b.expertName || "An expert"} accepted your request ${b.ref}. You can now message them.`);
  if (b.status === "declined") await note(b.minerId, `Your request ${b.ref} was declined. You can send it to another expert.`);
  if (b.status === "closed") await noteMany([b.minerId, b.expertId], `Request ${b.ref} was marked complete.`);
});

export const onMessageCreated = onDocumentCreated("requests/{rid}/messages/{mid}", async (e) => {
  const m = e.data.data(), r = await parent(e.params.rid); if (r) await note(other(r, m.senderId), `New message on ${r.ref}`);
});
export const onFileCreated = onDocumentCreated("requests/{rid}/files/{fid}", async (e) => {
  const f = e.data.data(), r = await parent(e.params.rid); if (r) await note(other(r, f.uploaderId), `New file on ${r.ref}: ${f.name}`);
});
export const onAppointmentCreated = onDocumentCreated("requests/{rid}/appointments/{aid}", async (e) => {
  const a = e.data.data(), r = await parent(e.params.rid); if (r) await note(other(r, a.proposedBy), `A meeting time was proposed on ${r.ref}: ${a.startsAt} (East Africa Time)`);
});
export const onAppointmentUpdated = onDocumentUpdated("requests/{rid}/appointments/{aid}", async (e) => {
  const a = e.data.before.data(), b = e.data.after.data(), r = await parent(e.params.rid);
  if (r && a.status !== b.status) await note(b.proposedBy === r.minerId ? r.minerId : r.expertId, `Meeting on ${r.ref} was ${b.status}.`);
});

export const onRatingCreated = onDocumentCreated("requests/{rid}/ratings/{id}", async (e) => {
  const x = e.data.data();   // keeps each expert's average up to date: clients cannot change these counters
  await db.doc(`experts/${x.expertId}`).update({ ratingSum: FieldValue.increment(x.stars), ratingCount: FieldValue.increment(1) });
  await note(x.expertId, `You received a ${x.stars}-star rating.`);
});

export const onExpertUpdated = onDocumentUpdated("experts/{uid}", async (e) => {
  const a = e.data.before.data(), b = e.data.after.data();
  if (a.verification !== b.verification) await note(e.params.uid, b.verification === "verified" ? "Your account is now Active. Your profile is visible to miners." : `Your verification status is now: ${b.verification}.`);
});
export const onExpertCreated = onDocumentCreated("experts/{uid}", async (e) => {
  await noteMany(await admins(), `New expert awaiting verification: ${e.data.data().name}`);
});

export const onStoryCreated = onDocumentCreated("stories/{sid}", async (e) => { await noteMany(await admins(), `A story is waiting for review: "${e.data.data().title.slice(0, 60)}"`); });
export const onStoryUpdated = onDocumentUpdated("stories/{sid}", async (e) => {
  const a = e.data.before.data(), b = e.data.after.data(); if (a.status === b.status) return;
  await note(b.authorId, `Your story "${b.title.slice(0, 60)}" was ${b.status}.${b.moderatorNote ? ` Note: ${b.moderatorNote}` : ""}`);
});
export const onCommentCreated = onDocumentCreated("stories/{sid}/comments/{cid}", async (e) => {
  const c = e.data.data(), ref = db.doc(`stories/${e.params.sid}`), s = (await ref.get()).data(); if (!s) return;
  await ref.update({ commentCount: FieldValue.increment(1) });
  if (s.authorId !== c.authorId) await note(s.authorId, `New comment on your story "${s.title.slice(0, 60)}"`);
});
export const onStoryReported = onDocumentCreated("stories/{sid}/reports/{rid}", async (e) => {
  const s = (await db.doc(`stories/${e.params.sid}`).get()).data(); if (s) await noteMany(await admins(), `A story was reported: "${s.title.slice(0, 60)}"`);
});
export const onReplyCreated = onDocumentCreated("threads/{tid}/replies/{rid}", async (e) => {
  await db.doc(`threads/${e.params.tid}`).update({ replyCount: FieldValue.increment(1) });
});

export const onMapPointCreated = onDocumentCreated("map_points_private/{id}", async (e) => { await noteMany(await admins(), `A map point is waiting for review: "${e.data.data().title.slice(0, 60)}"`); });
export const onMapPointUpdated = onDocumentUpdated("map_points_private/{id}", async (e) => {
  const a = e.data.before.data(), b = e.data.after.data(); if (a.status === b.status) return;
  const pub = db.doc(`map_points/${e.params.id}`);
  if (b.status === "approved") await pub.set({ kind: b.kind, title: b.title, description: b.description ?? null, lat: round2(b.lat), lon: round2(b.lon), createdAt: FieldValue.serverTimestamp() });
  else await pub.delete();
  await note(b.ownerId, `Your map point "${b.title.slice(0, 60)}" was ${b.status}.`);
});
