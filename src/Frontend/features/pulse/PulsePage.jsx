import React, { useState } from 'react';
import { useTasks } from './hooks/useTasks';
import { useFCM } from './hooks/useFCM';
import { addTask, updateTask, deleteTask } from '../../../Backend/services/taskService';
import TaskCard, { TaskCardSkeleton } from './components/TaskCard';
import EmptyState from './components/EmptyState';
import AddTaskModal from './components/AddTaskModal';
import Icon from '../../components/Icon';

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
    if (allDone) return 'All clear — great work today.';
    if (missedNum > 0) return `${missedNum} task${missedNum > 1 ? 's' : ''} ${missedNum > 1 ? 'need' : 'needs'} attention.`;
    if (dueToday > 0) return `${dueToday} task${dueToday > 1 ? 's' : ''} due today.`;
    return "You're on track. Keep going.";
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

  const dueTodayCount = todaysTasks.filter((t) => t.status === 'pending').length;

  const summary = [
    { label: 'Due today', value: dueTodayCount, icon: 'calendar', color: 'orange' },
    { label: 'Upcoming', value: upcomingTasks.length, icon: 'clock', color: 'blue' },
    { label: 'Needs attention', value: missedTasks.length, icon: 'alert', color: missedTasks.length > 0 ? 'red' : 'green' },
  ];

  return (
    <main className="page-shell pulse-page">
      <div className="container fade-in">
        {/* Header */}
        <div className="page-head">
          <div>
            <div className="eyebrow">
              <Icon name="listChecks" size={13} />
              Plan &amp; stay on top
            </div>
            <h1 className="page-title">PrepFlow Pulse</h1>
            <p className="page-subtitle">
              Keep assignments, study sessions and deadlines in one place. {subStatus}
            </p>
          </div>
          <div className="page-head-actions">
            {!isDemo && configured && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={enableNotifications}
                disabled={requesting || fcmEnabled}
                title="Enable deadline reminders"
              >
                <Icon name="bell" size={16} />
                {fcmEnabled ? 'Reminders on' : requesting ? 'Enabling…' : 'Enable reminders'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="btn btn-primary pulse-add-desktop"
            >
              <Icon name="plus" size={16} />
              Add task
            </button>
          </div>
        </div>

        {isDemo && (
          <div className="pulse-banner">
            <Icon name="info" size={16} />
            <span>
              <strong>Demo mode</strong> — sample tasks are saved on this device only. Sign in to sync tasks and enable
              reminders.
            </span>
          </div>
        )}

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 18 }} role="alert">
            <Icon name="alert" size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>Couldn&apos;t sync tasks right now. Changes may not be saved.</span>
          </div>
        )}

        {/* Summary */}
        <div className="pulse-summary">
          {summary.map((item) => (
            <div key={item.label} className="pulse-summary-item">
              <span className={`icon-tile ${item.color}`}>
                <Icon name={item.icon} size={17} />
              </span>
              <div>
                <div className="pulse-summary-label">{item.label}</div>
                <div className="pulse-summary-value">{item.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Today */}
        <section className="pulse-section" aria-label="Today's tasks">
          <div className="pulse-section-head">
            <h2 className="pulse-section-title">
              <Icon name="target" size={16} />
              Today
            </h2>
            <span className="pulse-count">{todaysTasks.length}</span>
          </div>
          <div className="task-list">
            {loading ? (
              <>
                <TaskCardSkeleton />
                <TaskCardSkeleton />
              </>
            ) : todaysTasks.length > 0 ? (
              todaysTasks.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  onStatusToggle={() => handleToggleStatus(t)}
                  onDelete={() => handleDelete(t.id)}
                />
              ))
            ) : (
              <EmptyState
                icon="checkCircle"
                title="Clear for today"
                subtitle="Nothing due today. Stay ahead by adding a task for later this week."
              />
            )}
          </div>
        </section>

        {/* Upcoming */}
        <section className="pulse-section" aria-label="Upcoming tasks">
          <div className="pulse-section-head">
            <h2 className="pulse-section-title">
              <Icon name="calendar" size={16} />
              Upcoming
            </h2>
            <span className="pulse-count">{upcomingTasks.length}</span>
          </div>
          <div className="task-list">
            {loading ? (
              <>
                <TaskCardSkeleton />
                <TaskCardSkeleton />
              </>
            ) : upcomingTasks.length > 0 ? (
              upcomingTasks.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  onStatusToggle={() => handleToggleStatus(t)}
                  onDelete={() => handleDelete(t.id)}
                />
              ))
            ) : (
              <EmptyState
                icon="calendar"
                title="Nothing approaching"
                subtitle="Tasks due in the next 7 days will appear here so you can plan ahead."
              />
            )}
          </div>
        </section>

        {/* Missed */}
        {missedTasks.length > 0 && (
          <section className="pulse-section" aria-label="Missed tasks">
            <div className="pulse-section-head">
              <h2 className="pulse-section-title danger">
                <Icon name="alert" size={16} />
                Needs attention
              </h2>
              <span className="pulse-count">{missedTasks.length}</span>
            </div>
            <div className="task-list">
              {missedTasks.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  onStatusToggle={() => handleToggleStatus(t)}
                  onDelete={() => handleDelete(t.id)}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <AddTaskModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAdd={handleAddTask} />

      {/* FAB — mobile only */}
      <button
        type="button"
        className="btn btn-primary pulse-fab"
        onClick={() => setIsModalOpen(true)}
        aria-label="Add task"
      >
        <Icon name="plus" size={23} />
      </button>

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          <strong>{toastMessage.title}</strong>
          {toastMessage.body ? <small>{toastMessage.body}</small> : null}
        </div>
      )}
    </main>
  );
}
