import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { createTask, getTasks } from '../api/tasks';
import {
    AlertCircle,
    ArrowUpRight,
    CalendarDays,
    Check,
    CircleCheck,
    Clock3,
    Plus,
    RefreshCw,
    Sparkles,
} from 'lucide-react';

const filters = [
    { id: 'all', label: 'All' },
    { id: 'urgent', label: 'High priority' },
    { id: 'due', label: 'Due today' },
    { id: 'completed', label: 'Completed' },
];

function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function dateLabel(value) {
    if (!value) return 'No deadline';

    const today = localDateString();
    if (value < today) return `Overdue · ${new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    if (value === today) return 'Due today';

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (value === localDateString(tomorrow)) return 'Tomorrow';

    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function taskStatus(task) {
    return (task.status || 'TODO').replaceAll('_', ' ').toLowerCase();
}

function Dashboard() {
    const [tasks, setTasks] = useState([]);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState('MEDIUM');
    const [dueDate, setDueDate] = useState('');
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [formError, setFormError] = useState('');
    const [dateContext] = useState(() => {
        const now = new Date();
        return {
            today: localDateString(now),
            greeting: new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now),
        };
    });
    const titleInputRef = useRef(null);
    const location = useLocation();
    const searchQuery = (new URLSearchParams(location.search).get('q') || '').trim().toLocaleLowerCase();

    const fetchTasks = useCallback(async ({ showLoading = false } = {}) => {
        if (showLoading) {
            setLoading(true);
            setLoadError('');
        }

        try {
            const data = await getTasks();
            if (!Array.isArray(data)) throw new Error('The task service returned an unexpected response.');
            setTasks(data);
        } catch (error) {
            setLoadError(error.message || 'Could not load tasks. Check the backend connection and retry.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const request = window.setTimeout(() => {
            void fetchTasks();
        }, 0);
        return () => window.clearTimeout(request);
    }, [fetchTasks]);

    useEffect(() => {
        if (location.hash !== '#new-task') return;
        document.getElementById('new-task')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        titleInputRef.current?.focus({ preventScroll: true });
    }, [location.hash]);

    const openTasks = useMemo(() => tasks.filter((task) => task.status !== 'COMPLETED'), [tasks]);
    const completedCount = tasks.length - openTasks.length;
    const completionRate = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
    const { today, greeting } = dateContext;
    const overdueTasks = openTasks.filter((task) => task.dueDate && task.dueDate < today);
    const dueTodayTasks = openTasks.filter((task) => task.dueDate === today);
    const highPriorityTasks = openTasks.filter((task) => task.priority === 'HIGH');

    const sortedTasks = useMemo(() => [...tasks].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return (b.id || 0) - (a.id || 0);
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
    }), [tasks]);

    const visibleTasks = sortedTasks.filter((task) => {
        const matchesQuery = !searchQuery || `${task.title || ''} ${task.description || ''}`.toLocaleLowerCase().includes(searchQuery);
        if (!matchesQuery) return false;
        if (filter === 'urgent') return task.priority === 'HIGH' && task.status !== 'COMPLETED';
        if (filter === 'due') return task.dueDate === today && task.status !== 'COMPLETED';
        if (filter === 'completed') return task.status === 'COMPLETED';
        return task.status !== 'COMPLETED';
    });

    const addTask = async (event) => {
        event.preventDefault();
        const trimmedTitle = title.trim();
        if (!trimmedTitle) {
            setFormError('Enter a task title before saving.');
            titleInputRef.current?.focus();
            return;
        }

        setSaving(true);
        setFormError('');
        const task = {
            title: trimmedTitle,
            description: description.trim(),
            priority,
            status: 'TODO',
        };
        if (dueDate) task.dueDate = dueDate;

        try {
            await createTask(task);

            setTitle('');
            setDescription('');
            setPriority('MEDIUM');
            setDueDate('');
            await fetchTasks();
            titleInputRef.current?.focus();
        } catch (error) {
            setFormError(error.message || 'Could not save the task. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const focusTaskForm = () => {
        document.getElementById('new-task')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        titleInputRef.current?.focus({ preventScroll: true });
    };

    return (
        <div className="dashboard-page tide-dashboard">
            <section className="briefing-header">
                <div>
                    <p className="eyebrow">DAILY BRIEFING <span aria-hidden="true">·</span> {greeting}</p>
                    <h1>Your day, at a glance.</h1>
                    <p className="briefing-summary">
                        <span className="summary-alert"><AlertCircle size={15} /> {overdueTasks.length} overdue</span>
                        <span className="summary-divider" aria-hidden="true">·</span>
                        <span>{openTasks.length} active {openTasks.length === 1 ? 'task' : 'tasks'}</span>
                        <span className="summary-divider" aria-hidden="true">·</span>
                        <span>{completedCount} completed</span>
                    </p>
                </div>
                <button className="dashboard-quick-add" type="button" onClick={focusTaskForm}>
                    <Plus size={17} /> Quick Add Task
                </button>
            </section>

            <section className="dashboard-metrics" aria-label="Task overview">
                <article className="metric-card">
                    <span className="metric-label">TASK VOLUME</span>
                    <div className="metric-primary"><strong>{openTasks.length}</strong><span>Active</span></div>
                    <div className="metric-tags">
                        <span className="metric-tag tag-blue">{openTasks.filter((task) => task.status === 'IN_PROGRESS').length} In Progress</span>
                        <span className="metric-tag tag-peach">{overdueTasks.length} Overdue</span>
                    </div>
                    <p className="metric-footnote"><ArrowUpRight size={14} /> {dueTodayTasks.length} due today</p>
                </article>

                <article className="metric-card completion-card">
                    <span className="metric-label">COMPLETION</span>
                    <div className="metric-primary"><strong>{completionRate}%</strong><span>of all tasks</span></div>
                    <div className="completion-track" role="progressbar" aria-label="Task completion rate" aria-valuemin="0" aria-valuemax="100" aria-valuenow={completionRate}>
                        <span style={{ width: `${completionRate}%` }} />
                    </div>
                    <p className="metric-footnote">{completedCount} of {tasks.length} tasks completed</p>
                </article>

                <article className="metric-card deadline-card">
                    <span className="metric-label">DEADLINES</span>
                    <div className="metric-primary"><strong>{dueTodayTasks.length}</strong><span>Due today</span></div>
                    <div className="deadline-callout">
                        <CalendarDays size={16} />
                        <span>{overdueTasks.length ? `${overdueTasks.length} need attention` : 'No overdue tasks'}</span>
                    </div>
                            <p className="metric-footnote">{tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} tracked</p>
                </article>

                <article className="metric-card priority-card">
                    <span className="metric-label">PRIORITY & FOCUS</span>
                    <div className="metric-primary"><strong>{highPriorityTasks.length}</strong><span>High priority</span></div>
                    <div className="priority-meter" aria-hidden="true"><span style={{ width: `${openTasks.length ? (highPriorityTasks.length / openTasks.length) * 100 : 0}%` }} /></div>
                    <p className="metric-footnote"><Sparkles size={14} /> Based on your open tasks</p>
                </article>
            </section>

            <section className="dashboard-workspace">
                <div className="agenda-panel dashboard-panel">
                    <div className="agenda-heading">
                        <div>
                            <h2>Today's Agenda</h2>
                            <p>{loading ? 'Loading tasks…' : `${visibleTasks.length} ${visibleTasks.length === 1 ? 'task' : 'tasks'}${searchQuery ? ` matching “${searchQuery}”` : ' shown'}`}</p>
                        </div>
                        <button className="icon-action" type="button" onClick={() => fetchTasks({ showLoading: true })} disabled={loading} aria-label="Refresh tasks" title="Refresh tasks">
                            <RefreshCw size={17} className={loading ? 'is-spinning' : ''} />
                        </button>
                    </div>

                    <div className="agenda-filters" role="tablist" aria-label="Filter tasks">
                        {filters.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                role="tab"
                                aria-selected={filter === item.id}
                                className={filter === item.id ? 'agenda-filter selected' : 'agenda-filter'}
                                onClick={() => setFilter(item.id)}
                            >
                                {item.label}
                                {item.id === 'urgent' && <span>{highPriorityTasks.length}</span>}
                                {item.id === 'due' && <span>{dueTodayTasks.length}</span>}
                                {item.id === 'completed' && <span>{completedCount}</span>}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="agenda-message" role="status"><span className="loading-spinner" /> Loading your tasks…</div>
                    ) : loadError ? (
                        <div className="agenda-message error-message" role="alert">
                            <AlertCircle size={20} />
                            <div><strong>Tasks are unavailable</strong><p>{loadError}</p></div>
                            <button type="button" className="text-action" onClick={() => fetchTasks({ showLoading: true })}>Try again</button>
                        </div>
                    ) : visibleTasks.length === 0 ? (
                        <div className="agenda-message empty-agenda">
                            <CircleCheck size={24} />
                            <strong>{searchQuery ? 'No matching tasks.' : filter === 'all' ? 'Your list is clear.' : `No ${filters.find((item) => item.id === filter)?.label.toLowerCase()} tasks.`}</strong>
                            <p>{searchQuery ? 'Try a different search or clear the search field.' : filter === 'all' ? 'Add a task to begin planning your day.' : 'Choose another filter or add a new task.'}</p>
                        </div>
                    ) : (
                        <div className="agenda-list">
                            {visibleTasks.map((task) => (
                                <article className={`agenda-task${task.status === 'COMPLETED' ? ' task-complete' : ''}`} key={task.id}>
                                    <span className={`task-status-marker status-${taskStatus(task).replaceAll(' ', '-')}`} aria-hidden="true">
                                        {task.status === 'COMPLETED' ? <Check size={13} /> : <span />}
                                    </span>
                                    <div className="agenda-task-copy">
                                        <h3>{task.title}</h3>
                                        {task.description && <p className="agenda-description">{task.description}</p>}
                                        <div className="agenda-task-meta">
                                            <span className={`priority-pill priority-${(task.priority || 'MEDIUM').toLowerCase()}`}>{(task.priority || 'MEDIUM').toLowerCase()}</span>
                                            <span className="status-pill">{taskStatus(task)}</span>
                                            {task.dueDate && <span className={`deadline-label${task.dueDate < today && task.status !== 'COMPLETED' ? ' overdue-label' : ''}`}><Clock3 size={13} /> {dateLabel(task.dueDate)}</span>}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    <button type="button" className="agenda-add-prompt" onClick={focusTaskForm}>
                        <Plus size={17} /> Add a task to your list
                    </button>
                </div>

                <aside className="dashboard-aside">
                    <section className="dashboard-panel focus-panel">
                        <div className="aside-panel-heading"><div><h2>Focus next</h2><p>Open tasks with the nearest deadlines</p></div><Clock3 size={18} /></div>
                        {loading ? <p className="aside-empty">Looking for upcoming deadlines…</p> : loadError ? <p className="aside-empty">Reconnect to load your deadlines.</p> : sortedTasks.filter((task) => task.status !== 'COMPLETED' && task.dueDate).slice(0, 3).length ? (
                            <div className="upcoming-list">
                                {sortedTasks.filter((task) => task.status !== 'COMPLETED' && task.dueDate).slice(0, 3).map((task) => (
                                    <div className="upcoming-task" key={task.id}>
                                        <span className={`upcoming-dot priority-dot-${(task.priority || 'MEDIUM').toLowerCase()}`} />
                                        <div><strong>{task.title}</strong><span>{dateLabel(task.dueDate)}</span></div>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="aside-empty">No upcoming deadlines. Add a due date to a task to see it here.</p>}
                    </section>

                    <section className="dashboard-panel priority-breakdown">
                        <div className="aside-panel-heading"><div><h2>Priority mix</h2><p>Open tasks by priority</p></div><Sparkles size={18} /></div>
                        {['HIGH', 'MEDIUM', 'LOW'].map((level) => {
                            const count = openTasks.filter((task) => task.priority === level).length;
                            const ratio = openTasks.length ? Math.round((count / openTasks.length) * 100) : 0;
                            return <div className="priority-row" key={level}><div><span>{level.toLowerCase()}</span><strong>{count}</strong></div><div className="priority-track"><span className={`priority-fill fill-${level.toLowerCase()}`} style={{ width: `${ratio}%` }} /></div></div>;
                        })}
                    </section>

                    <section className="dashboard-panel task-create-panel" id="new-task">
                        <div className="aside-panel-heading"><div><h2>Quick add</h2><p>Capture the next thing on your mind</p></div><Plus size={18} /></div>
                        <form onSubmit={addTask} noValidate>
                            <label htmlFor="task-title">Task title</label>
                            <input ref={titleInputRef} id="task-title" name="title" type="text" maxLength={150} placeholder="What needs to be done?" value={title} onChange={(event) => setTitle(event.target.value)} aria-describedby={formError ? 'task-form-error' : undefined} />
                            <label htmlFor="task-description">Description <span>Optional</span></label>
                            <textarea id="task-description" name="description" maxLength={1000} rows={2} placeholder="Add a few details…" value={description} onChange={(event) => setDescription(event.target.value)} />
                            <div className="form-row">
                                <div><label htmlFor="task-priority">Priority</label><select id="task-priority" name="priority" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></div>
                                <div><label htmlFor="task-due-date">Due date</label><input id="task-due-date" name="dueDate" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div>
                            </div>
                            {formError && <p className="form-error" id="task-form-error" role="alert">{formError}</p>}
                            <button className="save-task-button" type="submit" disabled={saving}>{saving ? 'Saving task…' : <><Plus size={16} /> Add task</>}</button>
                        </form>
                    </section>
                </aside>
            </section>

            <button className="mobile-quick-add" type="button" onClick={focusTaskForm} aria-label="Quick add task"><Plus size={22} /></button>
        </div>
    );
}

export default Dashboard;
