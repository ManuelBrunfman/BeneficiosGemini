import { collection, deleteDoc, doc, getDocs, limit, query, serverTimestamp, writeBatch } from "firebase/firestore";
import type { FirestoreUser } from "../types";
import { getFirestoreDb, getUsersCollectionName } from "./firebaseClient";

const MAX_BATCH_SIZE = 450;

const toDocId = (user: FirestoreUser) => {
  const email = typeof user.fields?.email === "string" ? user.fields.email.trim() : "";
  const raw = user.id?.trim() || email;
  if (!raw) return null;
  return raw;
};

const sanitizeUser = (user: FirestoreUser) => {
  const fields = user.fields || {};
  const sanitized: Record<string, any> = {};

  Object.entries(fields).forEach(([key, value]) => {
    if (typeof value === "string") {
      sanitized[key] = value.trim();
      return;
    }
    sanitized[key] = value;
  });

  return sanitized;
};

export type UsersUploadResult = {
  uploaded: number;
  skipped: number;
};

export const fetchUsersFromFirestore = async (): Promise<FirestoreUser[]> => {
  const db = getFirestoreDb();
  const colRef = collection(db, getUsersCollectionName());
  const snap = await getDocs(colRef);

  return snap.docs.map((docSnap) => {
    const data = docSnap.data() as Record<string, any>;
    return {
      id: docSnap.id,
      fields: data || {},
    };
  });
};

export const upsertUsersToFirestore = async (users: FirestoreUser[]): Promise<UsersUploadResult> => {
  const db = getFirestoreDb();
  const colRef = collection(db, getUsersCollectionName());
  let uploaded = 0;
  let skipped = 0;

  for (let i = 0; i < users.length; i += MAX_BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = users.slice(i, i + MAX_BATCH_SIZE);

    chunk.forEach((user) => {
      const docId = toDocId(user);
      const clean = sanitizeUser(user);
      if (!docId) {
        skipped += 1;
        return;
      }
      const docRef = doc(colRef, docId);
      batch.set(
        docRef,
        {
          ...clean,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      uploaded += 1;
    });

    await batch.commit();
  }

  return { uploaded, skipped };
};

export type UsersDeleteResult = {
  deleted: number;
};

export const deleteUsersCollection = async (): Promise<UsersDeleteResult> => {
  const db = getFirestoreDb();
  const colRef = collection(db, getUsersCollectionName());
  let deleted = 0;

  while (true) {
    const snap = await getDocs(query(colRef, limit(MAX_BATCH_SIZE)));
    if (snap.empty) break;

    const batch = writeBatch(db);
    snap.docs.forEach((docSnap) => {
      batch.delete(docSnap.ref);
      deleted += 1;
    });
    await batch.commit();

    if (snap.size < MAX_BATCH_SIZE) break;
  }

  return { deleted };
};

export const deleteUserDoc = async (docId: string) => {
  const db = getFirestoreDb();
  const colRef = collection(db, getUsersCollectionName());
  await deleteDoc(doc(colRef, docId));
};
