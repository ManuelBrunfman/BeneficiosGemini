import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import type { ScrapedBenefit } from "../types";
import { getBenefitsCollectionName, getFirestoreDb } from "./firebaseClient";

const MAX_BATCH_SIZE = 450;

const normalizeDocId = (raw: string) => {
  const encoded = encodeURIComponent(raw.trim().toLowerCase());
  return encoded.length > 1500 ? encoded.slice(0, 1500) : encoded;
};

const toDocId = (benefit: ScrapedBenefit) => {
  const base = benefit.id || benefit.url || benefit.title;
  if (!base || !base.trim()) return null;
  return normalizeDocId(base);
};

const sanitizeBenefit = (benefit: ScrapedBenefit) => ({
  id: benefit.id?.trim() || "",
  title: benefit.title?.trim() || "",
  url: benefit.url?.trim() || "",
  imageUrl: benefit.imageUrl?.trim() || "",
  category: benefit.category?.trim() || "",
  province: benefit.province?.trim() || "",
  city: benefit.city?.trim() || "",
});

export type UploadResult = {
  uploaded: number;
  skipped: number;
};

export const uploadBenefitsToFirestore = async (benefits: ScrapedBenefit[]): Promise<UploadResult> => {
  const db = getFirestoreDb();
  const collectionName = getBenefitsCollectionName();
  const colRef = collection(db, collectionName);

  let uploaded = 0;
  let skipped = 0;

  for (let i = 0; i < benefits.length; i += MAX_BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = benefits.slice(i, i + MAX_BATCH_SIZE);

    chunk.forEach((benefit) => {
      const docId = toDocId(benefit);
      const clean = sanitizeBenefit(benefit);
      if (!docId || !clean.title || !clean.url) {
        skipped += 1;
        return;
      }
      const docRef = doc(colRef, docId);
      batch.set(
        docRef,
        {
          ...clean,
          updatedAt: serverTimestamp(),
          source: "scraper",
        },
        { merge: true },
      );
      uploaded += 1;
    });

    await batch.commit();
  }

  return { uploaded, skipped };
};
