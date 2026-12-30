import React, { useState } from 'react';
import { useTasks } from './hooks/useTasks';
import { useFCM } from './hooks/useFCM';
import { addTask, updateTask, deleteTask } from '../../../Backend/services/taskService';
import TaskCard, { TaskCardSkeleton } from './components/TaskCard';
import EmptyState from './components/EmptyState';
import AddTaskModal from './components/AddTaskModal';

const DEMO_TASKS_KEY = 'prepflow_demo_tasks';

function getDefaultDemoTasks() {
  const now = Date.now();
  return [
    {
      id: '1',
      title: 'Practice DSA - Arrays',
      type: 'study',
      deadline: new Date(now + 2 * 60 * 60 * 1000),
      priority: 'high',
      status: 'pending',
      missedCount: 0,
    },
    {
      id: '2',
      title: 'Submit DBMS Assignment',
      type: 'assignment',
      deadline: new Date(now - 2 * 60 * 60 * 1000),
      priority: 'high',
      status: 'missed',
      missedCount: 1,
    },
    {
      id: '3',
      title: 'Apply for Hackathon',
      type: 'hackathon',
      deadline: new Date(now + 24 * 60 * 60 * 1000),
      priority: 'medium',
      status: 'pending',
      missedCount: 0,
    },
  ];
}

function loadDemoTasks() {
  try {
    const raw = localStorage.getItem(DEMO_TASKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((t) => ({ ...t, deadline: new Date(t.deadline) }));
      }
    }
  } catch {
    localStorage.removeItem(DEMO_TASKS_KEY);
  }
  return getDefaultDemoTasks();
}

function saveDemoTasks(tasks) {
  try {
    localStorage.setItem(DEMO_TASKS_KEY, JSON.stringify(tasks));
  } catch {
    // storage unavailable — ignore
  }
}

export default function PulsePage({ user }) {
  const isDemo = !user?.uid;
  const { tasks: dbTasks, loading: dbLoading, error: dbError } = useTasks(user?.uid);
  const { toastMessage, enableNotifications, requesting, configured, fcmEnabled } = useFCM(user?.uid);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [localTasks, setLocalTasks] = useState(loadDemoTasks);

  const tasks = isDemo ? localTasks : dbTasks;
  const loading = isDemo ? false : dbLoading;
  const error = isDemo ? null : dbError;

  const updateDemoTasks = (updater) => {
    setLocalTasks((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveDemoTasks(next);
      return next;
    });
  };

  const getDashboardStatus = (tasksArray) => {
    const isToday = (deadline) => {
      const d = deadline?.toDate ? deadline.toDate() : new Date(deadline);
      const now = new Date();
      return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    };
    const missedNum = tasksArray.filter((t) => t.status === 'missed').length;
    const dueToday = tasksArray.filter((t) => isToday(t.deadline) && t.status === 'pending').length;
    const allDone = tasksArray.length > 0 && tasksArray.every((t) => t.status === 'completed');

    if (tasksArray.length === 0) return 'Ready to plan your day?';
    if (allDone) return '✅ All clear. Great work today.';
    if (missedNum > 0) return `⚠️ ${missedNum} task${missedNum > 1 ? 's' : ''} ${missedNum > 1 ? 'need' : 'needs'} attention.`;
    if (dueToday > 0) return `🔥 ${dueToday} task${dueToday > 1 ? 's' : ''} due today.`;
    return "📅 You're on track. Keep going.";
  };

  const subStatus = getDashboardStatus(tasks);

  const handleToggleStatus = async (task) => {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    if (isDemo) {
      updateDemoTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t)));
      return;
    }
    try {
      await updateTask(task.id, { status: newStatus });
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    if (isDemo) {
      updateDemoTasks((prev) => prev.filter((t) => t.id !== taskId));
      return;
    }
    try {
      await deleteTask(taskId);
    } catch (err) {
      console.error('Failed to delete task:', err);
    }
  };

  const handleAddTask = async (taskData) => {
    if (isDemo) {
      const newTask = { ...taskData, id: `demo_${Date.now()}`, userId: 'demo-user' };
      updateDemoTasks((prev) => [...prev, newTask]);
      return;
    }
    try {
      await addTask({ ...taskData, userId: user.uid });
    } catch (err) {
      console.error('Failed to add task:', err);
    }
  };

  const now = new Date();
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const next7DaysEnd = new Date(todayEnd.getTime() + 7 * 24 * 60 * 60 * 1000);

  const todaysTasks = [];
  const upcomingTasks = [];
  const missedTasks = [];

  tasks.forEach((t) => {
    if (t.status === 'missed') {
      missedTasks.push(t);
      return;
    }
    const d = t.deadline?.toDate ? t.deadline.toDate() : new Date(t.deadline);
    if (t.status === 'pending' && d < now) {
      missedTasks.push({ ...t, missedCount: t.missedCount || 1 });
      return;
    }
    if (d <= todayEnd) todaysTasks.push(t);
    else if (d <= next7DaysEnd) upcomingTasks.push(t);
  });

  missedTasks.sort((a, b) => (b.missedCount || 0) - (a.missedCount || 0));

  return (
    <div className="pf-dashboard-bg" style={{ minHeight: '100vh' }}>
      <div className="pf-dashboard-container fade-in">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '20px', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 600, margin: 0, color: 'var(--text-1)' }}>PrepFlow Pulse</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-2)', marginTop: '4px' }}>{subStatus}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {!isDemo && configured && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={enableNotifications}
                disabled={requesting || fcmEnabled}
                title="Enable deadline reminders"
              >
                {fcmEnabled ? '🔔 Reminders on' : requesting ? 'Enabling...' : '🔔 Enable reminders'}
              </button>
            )}
            <button type="button" onClick={() => setIsModalOpen(true)} className="btn btn-orange btn-sm pf-pulse-add-btn">
              + Add Task
            </button>
          </div>
        </div>

        {isDemo && (
          <div style={{
            background: 'var(--orange-muted)', border: '1px solid var(--orange-border)',
            padding: '8px 16px', borderRadius: '8px', marginBottom: '16px',
            color: 'var(--orange)', fontSize: '13px', fontWeight: 500,
            textAlign: 'center',
          }}>
            💡 Demo mode — sample tasks saved on this device only. Sign in to sync and get reminders.
          </div>
        )}

        {error && (
          <div style={{ padding: '10px 14px', background: 'var(--red-muted)', color: 'var(--red)', borderRadius: '8px', marginBottom: '16px', fontSize: '13px' }}>
            Couldn&apos;t sync tasks right now. Changes may not be saved.
          </div>
        )}

        {/* Today */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span>📅</span>
            <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Today</h2>
            <span className="tag" style={{ marginLeft: 'auto', padding: '2px 8px', fontSize: '11px', cursor: 'default' }}>{todaysTasks.length}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {loading ? (
              <><TaskCardSkeleton /><TaskCardSkeleton /></>
            ) : todaysTasks.length > 0 ? todaysTasks.map((t) => (
              <TaskCard key={t.id} task={t} onStatusToggle={() => handleToggleStatus(t)} onDelete={() => handleDelete(t.id)} />
            )) : (
              <EmptyState title="Clear for today" subtitle="Nothing here. Stay ahead — add one." emoji="🎉" />
            )}
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4px 0 20px' }} />

        {/* Upcoming */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span>🗓</span>
            <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Upcoming</h2>
            <span className="tag" style={{ marginLeft: 'auto', padding: '2px 8px', fontSize: '11px', cursor: 'default' }}>{upcomingTasks.length}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {loading ? (
              <><TaskCardSkeleton /><TaskCardSkeleton /></>
            ) : upcomingTasks.length > 0 ? upcomingTasks.map((t) => (
              <TaskCard key={t.id} task={t} onStatusToggle={() => handleToggleStatus(t)} onDelete={() => handleDelete(t.id)} />
            )) : (
              <EmptyState title="Nothing approaching" subtitle="Nothing here. Stay ahead — add one." emoji="📅" />
            )}
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4px 0 20px' }} />

        {/* Missed */}
        {(missedTasks.length > 0 || !loading) && (
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span>⚠️</span>
              <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--red)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>Missed</h2>
              <span className="tag" style={{ marginLeft: 'auto', padding: '2px 8px', fontSize: '11px', cursor: 'default' }}>{missedTasks.length}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {missedTasks.length > 0 ? missedTasks.map((t) => (
                <TaskCard key={t.id} task={t} onStatusToggle={() => handleToggleStatus(t)} onDelete={() => handleDelete(t.id)} />
              )) : (
                <EmptyState title="All caught up" subtitle="No missed tasks. Keep it up." emoji="👏" />
              )}
            </div>
          </div>
        )}
      </div>

      <AddTaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddTask}
      />

      {/* FAB — mobile only */}
      <button
        type="button"
        className="btn btn-orange pf-pulse-fab"
        onClick={() => setIsModalOpen(true)}
        aria-label="Add task"
        style={{
          position: 'fixed', bottom: '24px', right: '24px', zIndex: 200,
          width: '52px', height: '52px', borderRadius: '26px',
          alignItems: 'center', justifyContent: 'center',
          fontSize: '22px', boxShadow: 'var(--shadow-md)',
        }}
      >
        +
      </button>

      {toastMessage && (
        <div className="pf-toast" role="status" aria-live="polite">
          <strong>{toastMessage.title}</strong>
          {toastMessage.body ? <div style={{ fontSize: 12, marginTop: 2 }}>{toastMessage.body}</div> : null}
        </div>
      )}
    </div>
  );
}
