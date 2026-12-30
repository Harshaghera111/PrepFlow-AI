// src/Backend/services/taskService.js
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

function toDate(value) {
  if (!value) return new Date(0);
  if (typeof value.toDate === "function") return value.toDate();
  return new Date(value);
}

function sortByDeadline(tasks) {
  return [...tasks].sort((a, b) => toDate(a.deadline) - toDate(b.deadline));
}

/**
 * Subscribes to real-time tasks for a user.
 * Tries the indexed query first and transparently falls back to a simpler
 * query + client-side sort if the composite index hasn't been deployed yet.
 */
export function subscribeToTasks(userId, callback) {
  if (!userId) return () => {};

  let active = true;
  let unsub = () => {};

  const mapDocs = (snapshot) => snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

  const fallbackQuery = () => {
    try {
      const q2 = query(collection(db, "tasks"), where("userId", "==", userId));
      unsub = onSnapshot(
        q2,
        (snapshot) => {
          if (active) callback(sortByDeadline(mapDocs(snapshot)));
        },
        (err) => {
          console.error("Firestore tasks subscription error:", err);
          if (active) callback([], err);
        }
      );
    } catch (err) {
      console.error("Error creating fallback task query:", err);
      if (active) callback([], err);
    }
  };

  try {
    const q = query(
      collection(db, "tasks"),
      where("userId", "==", userId),
      orderBy("deadline"),
      limit(50)
    );

    unsub = onSnapshot(
      q,
      (snapshot) => {
        if (active) callback(mapDocs(snapshot));
      },
      (error) => {
        console.warn("Tasks indexed query failed — falling back to client-side sort:", error?.code || error);
        if (!active) return;
        unsub();
        fallbackQuery();
      }
    );
  } catch (err) {
    console.error("Error creating query:", err);
    callback([], err);
    return () => {};
  }

  return () => {
    active = false;
    unsub();
  };
}

export async function addTask(data) {
  const tasksRef = collection(db, "tasks");
  await addDoc(tasksRef, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateTask(id, data) {
  const taskRef = doc(db, "tasks", id);
  await updateDoc(taskRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteTask(id) {
  const taskRef = doc(db, "tasks", id);
  await deleteDoc(taskRef);
}
