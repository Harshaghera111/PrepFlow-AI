// src/Frontend/features/pulse/hooks/useTasks.js
import { useState, useEffect } from 'react';
import { subscribeToTasks } from '../../../../Backend/services/taskService';

export function useTasks(userId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userId) return;

    const unsub = subscribeToTasks(userId, (data, err) => {
      setError(err || null);
      setTasks(data || []);
      setLoading(false);
    });

    return () => unsub();
  }, [userId]);

  return {
    tasks: userId ? tasks : [],
    loading: Boolean(userId) && loading,
    error: userId ? error : null,
  };
}
