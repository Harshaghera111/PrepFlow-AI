// Firestore database helpers for per-user, per-day progress tracking.
//
// Schema:
//   users/{userId}                     → { streak, bestStreak, lastSolvedDate }
//   users/{userId}/days/{YYYY-MM-DD}   → { solved, hintsUsed, topic, question, difficulty, company, lastUpdated }
//   users/{userId}/bookmarks/{id}      → { question, hint, difficulty, topic, company, savedAt }
//
// Dates are local-timezone "YYYY-MM-DD" keys (see dateUtils.js).

import { db } from "./firebase";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  orderBy,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { getTodayKey, isTodayOrYesterday, daysBetweenKeys } from "./dateUtils";

function getDayRef(userId, dateKey = getTodayKey()) {
  return doc(db, "users", userId, "days", dateKey);
}

function getUserRef(userId) {
  return doc(db, "users", userId);
}

// ─── Read ─────────────────────────────────────────────────────────────────────

/**
 * Load today's progress for a user.
 * Returns { solved, hintsUsed, streak, topic } — streak is 0 if the last solve
 * was more than a day ago (stored streak can be stale).
 */
export async function getDayProgress(userId) {
  try {
    const [daySnap, userSnap] = await Promise.all([
      getDoc(getDayRef(userId)),
      getDoc(getUserRef(userId)),
    ]);

    const dayData = daySnap.exists() ? daySnap.data() : {};
    const userData = userSnap.exists() ? userSnap.data() : {};

    const storedStreak = typeof userData.streak === "number" ? userData.streak : 0;
    const lastSolvedDate = userData.lastSolvedDate || null;
    // Legacy accounts without lastSolvedDate keep their stored streak.
    const streak = lastSolvedDate && !isTodayOrYesterday(lastSolvedDate) ? 0 : storedStreak;

    return {
      solved: dayData.solved ?? false,
      hintsUsed: dayData.hintsUsed ?? 0,
      streak,
      topic: dayData.topic || "",
      question: dayData.question || "",
    };
  } catch (err) {
    console.error("Firestore read error:", err);
    return { solved: false, hintsUsed: 0, streak: 0, topic: "", question: "" };
  }
}

// ─── Write ────────────────────────────────────────────────────────────────────

/**
 * Mark today's question as solved. Stores question metadata on the day doc so
 * the Progress page can show topic breakdown and recent activity.
 * Streak increments only once per day and resets after a missed day.
 *
 * @param {string} userId
 * @param {{ topic?: string, question?: string, difficulty?: string, company?: string }} meta
 * @returns {Promise<{ solved: boolean, streak: number } | null>}
 */
export async function markSolved(userId, meta = {}) {
  const today = getTodayKey();
  try {
    const result = await runTransaction(db, async (tx) => {
      const dayRef = getDayRef(userId, today);
      const userRef = getUserRef(userId);

      const daySnap = await tx.get(dayRef);
      const userSnap = await tx.get(userRef);

      const dayData = daySnap.exists() ? daySnap.data() : {};
      const userData = userSnap.exists() ? userSnap.data() : {};
      const alreadySolvedToday = dayData.solved === true;

      const storedStreak = typeof userData.streak === "number" ? userData.streak : 0;
      const lastSolvedDate = userData.lastSolvedDate || null;
      let newStreak = storedStreak;

      if (!alreadySolvedToday) {
        if (!lastSolvedDate) {
          newStreak = storedStreak > 0 ? storedStreak + 1 : 1;
        } else {
          const gap = daysBetweenKeys(lastSolvedDate, today);
          if (gap === 0) newStreak = Math.max(storedStreak, 1); // unmarked then re-marked same day
          else if (gap === 1) newStreak = storedStreak + 1;
          else newStreak = 1;
        }
      }

      tx.set(
        dayRef,
        {
          solved: true,
          hintsUsed: dayData.hintsUsed ?? 0,
          topic: meta.topic || dayData.topic || "",
          question: meta.question || dayData.question || "",
          difficulty: meta.difficulty || dayData.difficulty || "",
          company: meta.company || dayData.company || "",
          solvedAt: dayData.solvedAt || serverTimestamp(),
          lastUpdated: serverTimestamp(),
        },
        { merge: true }
      );

      tx.set(
        userRef,
        {
          streak: newStreak,
          bestStreak: Math.max(typeof userData.bestStreak === "number" ? userData.bestStreak : 0, newStreak),
          lastSolvedDate: today,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      return { solved: true, streak: newStreak };
    });

    return result;
  } catch (err) {
    console.error("Firestore write error (markSolved):", err);
    return null;
  }
}

/**
 * Unmark today's question as solved. Does not change the stored streak so
 * re-marking the same day never double-increments it.
 */
export async function unmarkSolved(userId) {
  try {
    const dayRef = getDayRef(userId);
    const daySnap = await getDoc(dayRef);
    if (daySnap.exists()) {
      await updateDoc(dayRef, { solved: false, lastUpdated: serverTimestamp() });
    }
  } catch (err) {
    console.error("Firestore write error (unmarkSolved):", err);
  }
}

/** Record that the user viewed the hint today. */
export async function recordHintUsed(userId) {
  try {
    const dayRef = getDayRef(userId);
    const daySnap = await getDoc(dayRef);

    if (daySnap.exists()) {
      await updateDoc(dayRef, { hintsUsed: 1, lastUpdated: serverTimestamp() });
    } else {
      await setDoc(dayRef, {
        solved: false,
        hintsUsed: 1,
        lastUpdated: serverTimestamp(),
      });
    }
  } catch (err) {
    console.error("Firestore write error (recordHintUsed):", err);
  }
}

// ─── Progress History ─────────────────────────────────────────────────────────

/** Get all day documents for a user (for heatmap + history). */
export async function getAllDays(userId) {
  try {
    const daysRef = collection(db, "users", userId, "days");
    const snap = await getDocs(daysRef);
    return snap.docs.map((d) => ({ date: d.id, ...d.data() }));
  } catch (err) {
    console.error("getAllDays error:", err);
    return [];
  }
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

function getBookmarkRef(userId, bookmarkId) {
  return doc(db, "users", userId, "bookmarks", bookmarkId);
}

export async function addBookmark(userId, data) {
  try {
    const id = `bm_${Date.now()}`;
    await setDoc(getBookmarkRef(userId, id), {
      ...data,
      savedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    console.error("addBookmark error:", err);
    return null;
  }
}

export async function removeBookmark(userId, bookmarkId) {
  try {
    await deleteDoc(getBookmarkRef(userId, bookmarkId));
  } catch (err) {
    console.error("removeBookmark error:", err);
  }
}

export async function getBookmarks(userId) {
  try {
    const ref = collection(db, "users", userId, "bookmarks");
    const q = query(ref, orderBy("savedAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("getBookmarks error:", err);
    return [];
  }
}
