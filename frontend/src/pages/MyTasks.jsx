import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    AlertCircle,
    CalendarDays,
    Check,
    CircleCheck,
    ListTodo,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { createTask, deleteTask, getTasks, linkTaskToGoal, unlinkTaskFromGoal, updateTask } from '../api/tasks';
import { getGoals } from '../api/goals';

const emptyTask = () => ({ title: '', description: '', priority: 'MEDIUM', status: 'TODO', dueDate: '', estimatedDurationMinutes: '' });

function formatDate(value) {
    if (!value) return 'No due date';
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function MyTasks() {
    const [tasks, setTasks] = useState([]);
    const [goals, setGoals] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [mode, setMode] = useState('view');
    const [form, setForm] = useState(emptyTask);
    const [query, setQuery] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('OPEN');
    const [dueFilter, setDueFilter] = useState('ALL');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [formError, setFormError] = useState('');
    const [goalSelection, setGoalSelection] = useState({ taskId: null, value: '' });
    const [goalSaving, setGoalSaving] = useState(false);
    const [goalLoadError, setGoalLoadError] = useState('');
    const [goalFeedback, setGoalFeedback] = useState({ taskId: null, error: '', message: '' });
    const [dateContext] = useState(() => {
        const today = new Date();
        const weekEnd = new Date(today);
        weekEnd.setDate(weekEnd.getDate() + (7 - (weekEnd.getDay() || 7)));
        return {
            todayKey: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
            weekEndKey: `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, '0')}-${String(weekEnd.getDate()).padStart(2, '0')}`,
        };
    });

    const loadTasks = useCallback(async ({ refresh = false } = {}) => {
        if (refresh) setLoading(true);
        setError('');
        try {
            const data = await getTasks();
            if (!Array.isArray(data)) throw new Error('The task service returned an unexpected response.');
            setTasks(data);
            setSelectedId((currentId) => data.some((task) => task.id === currentId) ? currentId : null);
        } catch (loadFailure) {
            setError(loadFailure.message || 'Could not load your tasks.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const request = window.setTimeout(() => { void loadTasks(); }, 0);
        return () => window.clearTimeout(request);
    }, [loadTasks]);

    const { todayKey, weekEndKey } = dateContext;

    const orderedTasks = useMemo(() => [...tasks].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return (b.id || 0) - (a.id || 0);
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
    }), [tasks]);

    const visibleTasks = orderedTasks.filter((task) => {
        const normalizedStatus = task.status || 'TODO';
        const matchesQuery = `${task.title || ''} ${task.description || ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
        const matchesPriority = priorityFilter === 'ALL' || task.priority === priorityFilter;
        const matchesStatus = statusFilter === 'ALL'
            || (statusFilter === 'OPEN' && normalizedStatus !== 'COMPLETED')
            || normalizedStatus === statusFilter;
        const matchesDue = dueFilter === 'ALL'
            || (dueFilter === 'THIS_WEEK' && task.dueDate && task.dueDate >= todayKey && task.dueDate <= weekEndKey)
            || (dueFilter === 'OVERDUE' && task.dueDate && task.dueDate < todayKey && normalizedStatus !== 'COMPLETED')
            || (dueFilter === 'NO_DATE' && !task.dueDate);
        return matchesQuery && matchesPriority && matchesStatus && matchesDue;
    });

    const selectedTask = tasks.find((task) => task.id === selectedId) || null;

    const selectedGoalId = selectedTask
        ? goalSelection.taskId === selectedTask.id ? goalSelection.value : String(selectedTask.goalId ?? '')
        : '';

    useEffect(() => {
        let active = true;
        getGoals()
            .then((data) => { if (active && Array.isArray(data)) { setGoals(data); setGoalLoadError(''); } })
            .catch(() => { if (active) setGoalLoadError('Goals could not be loaded. Reload My Tasks and try again.'); });
        return () => { active = false; };
    }, []);

    const startCreate = () => {
        setSelectedId(null);
        setForm(emptyTask());
        setFormError('');
        setMode('create');
    };

    const startEdit = (task) => {
        setSelectedId(task.id);
        setForm({
            title: task.title || '',
            description: task.description || '',
            priority: task.priority || 'MEDIUM',
            status: task.status || 'TODO',
            dueDate: task.dueDate || '',
            estimatedDurationMinutes: task.estimatedDurationMinutes ?? '',
        });
        setFormError('');
        setMode('edit');
    };

    const updateForm = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const saveTask = async (event) => {
        event.preventDefault();
        if (!form.title.trim()) {
            setFormError('Enter a task title before saving.');
            return;
        }

        const payload = {
            title: form.title.trim(),
            description: form.description.trim(),
            priority: form.priority,
            status: form.status,
            dueDate: form.dueDate || null,
            estimatedDurationMinutes: form.estimatedDurationMinutes === '' ? null : Number(form.estimatedDurationMinutes),
        };

        setSaving(true);
        setFormError('');
        try {
            if (mode === 'edit' && selectedTask) {
                const updated = await updateTask(selectedTask.id, payload);
                setTasks((current) => current.map((task) => task.id === updated.id ? updated : task));
                setSelectedId(updated.id);
                setMode('view');
            } else {
                const created = await createTask(payload);
                setTasks((current) => [created, ...current]);
                setSelectedId(created.id);
                setMode('view');
            }
        } catch (saveFailure) {
            setFormError(saveFailure.message || 'Could not save this task.');
        } finally {
            setSaving(false);
        }
    };

    const toggleComplete = async (task) => {
        setError('');
        const payload = { ...task, status: task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED' };
        try {
            const updated = await updateTask(task.id, payload);
            setTasks((current) => current.map((item) => item.id === updated.id ? updated : item));
        } catch (updateFailure) {
            setError(updateFailure.message || 'Could not update task status.');
        }
    };

    const removeTask = async () => {
        if (!selectedTask || !window.confirm(`Delete “${selectedTask.title}”? This cannot be undone.`)) return;
        setError('');
        try {
            await deleteTask(selectedTask.id);
            setTasks((current) => current.filter((task) => task.id !== selectedTask.id));
            setSelectedId(null);
            setMode('view');
        } catch (deleteFailure) {
            setError(deleteFailure.message || 'Could not delete this task.');
        }
    };

    const saveGoalAssociation = async () => {
        if (!selectedTask) return;
        setGoalSaving(true);
        setGoalFeedback({ taskId: selectedTask.id, error: '', message: '' });
        try {
            const updated = selectedGoalId
                ? await linkTaskToGoal(selectedTask.id, selectedGoalId)
                : await unlinkTaskFromGoal(selectedTask.id);
            setTasks((current) => current.map((task) => task.id === updated.id ? updated : task));
            setGoalSelection({ taskId: updated.id, value: String(updated.goalId ?? '') });
            setGoalFeedback({ taskId: selectedTask.id, error: '', message: selectedGoalId ? 'Task linked to the selected goal.' : 'Task unlinked from its goal.' });
        } catch (failure) {
            setGoalFeedback({ taskId: selectedTask.id, error: failure.message || 'Could not update this task’s goal.', message: '' });
        } finally {
            setGoalSaving(false);
        }
    };

    const goalTitle = (goalId) => goals.find((goal) => String(goal.id) === String(goalId))?.title;

    const openCount = tasks.filter((task) => task.status !== 'COMPLETED').length;
    const completedCount = tasks.length - openCount;

    return (
        <div className="my-tasks-page">
            <div className="task-page-heading">
                <div>
                    <p className="eyebrow">YOUR WORKSPACE</p>
                    <h1>My Tasks &amp; Workspaces</h1>
                    <p className="task-page-subtitle">Create, prioritize, and keep track of your tasks.</p>
                </div>
                <button type="button" className="tasks-create-button" onClick={startCreate}><Plus size={17} /> Create New Task</button>
            </div>

            <section className="task-summary-strip" aria-label="Task totals">
                <div><span>All tasks</span><strong>{tasks.length}</strong></div>
                <div><span>Open</span><strong>{openCount}</strong></div>
                <div><span>Completed</span><strong>{completedCount}</strong></div>
            </section>

            {error && <div className="task-page-error" role="alert"><AlertCircle size={17} /><span>{error}</span><button type="button" onClick={() => loadTasks({ refresh: true })}>Retry</button></div>}

            <section className="tasks-toolbar" aria-label="Task filters">
                <label className="tasks-search"><Search size={17} /><input type="search" placeholder="Search your tasks…" aria-label="Search your tasks" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
                <label className="tasks-filter"><span>Priority</span><select aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="ALL">All</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select></label>
                <label className="tasks-filter"><span>Due</span><select aria-label="Filter by due date" value={dueFilter} onChange={(event) => setDueFilter(event.target.value)}><option value="ALL">Any time</option><option value="THIS_WEEK">This week</option><option value="OVERDUE">Overdue</option><option value="NO_DATE">No due date</option></select></label>
                <label className="tasks-filter"><span>Status</span><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="OPEN">Open</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="ALL">All</option></select></label>
                <button type="button" className="tasks-refresh" disabled={loading} onClick={() => loadTasks({ refresh: true })} aria-label="Refresh tasks" title="Refresh tasks"><RefreshCw size={17} /></button>
            </section>

            <section className="task-manager-grid">
                <div className="task-list-panel">
                    <div className="task-list-heading"><div><ListTodo size={18} /><h2>Task list</h2><span>{visibleTasks.length}</span></div><span className="task-list-sort">Due date <CalendarDays size={14} /></span></div>
                    <div className="task-columns" aria-hidden="true"><span>Task title</span><span>Priority</span><span>Due date</span><span>Status</span></div>
                    {loading ? <div className="tasks-empty-state" role="status"><span className="loading-spinner" /> Loading your tasks…</div> : !error && visibleTasks.length === 0 ? (
                        <div className="tasks-empty-state"><CircleCheck size={24} /><strong>{tasks.length ? 'No tasks match these filters.' : 'Your task list is empty.'}</strong><p>{tasks.length ? 'Try changing the search or filters.' : 'Create your first task to get started.'}</p>{!tasks.length && <button type="button" className="text-action" onClick={startCreate}>Create a task</button>}</div>
                    ) : !error && (
                        <div className="managed-task-list">
                            {visibleTasks.map((task) => (
                                <article className={`managed-task-row${selectedId === task.id ? ' selected' : ''}${task.status === 'COMPLETED' ? ' completed' : ''}`} key={task.id}>
                                    <label className="complete-task-control" aria-label={`${task.status === 'COMPLETED' ? 'Reopen' : 'Complete'} ${task.title}`}>
                                        <input type="checkbox" checked={task.status === 'COMPLETED'} onChange={() => toggleComplete(task)} />
                                        <span><Check size={12} /></span>
                                    </label>
                                    <button type="button" className="managed-task-main" onClick={() => { setSelectedId(task.id); setMode('view'); }}>
                                        <strong>{task.title}</strong>
                                        {task.description && <span>{task.description}</span>}
                                        {task.goalId && <span className="managed-task-goal">Goal · {goalTitle(task.goalId) || `#${task.goalId}`}</span>}
                                    </button>
                                    <span className={`priority-pill priority-${(task.priority || 'MEDIUM').toLowerCase()}`}>{(task.priority || 'MEDIUM').toLowerCase()}</span>
                                    <span className="managed-task-date">{formatDate(task.dueDate)}</span>
                                    <span className={`managed-task-status managed-status-${(task.status || 'TODO').toLowerCase().replaceAll('_', '-')}`}>{(task.status || 'TODO').replaceAll('_', ' ').toLowerCase()}</span>
                                    <button type="button" className="task-row-edit" aria-label={`Edit ${task.title}`} title="Edit task" onClick={() => startEdit(task)}><Pencil size={15} /></button>
                                </article>
                            ))}
                        </div>
                    )}
                    <button type="button" className="task-list-add" onClick={startCreate}><Plus size={16} /> Create another task</button>
                </div>

                <aside className="task-inspector-panel" aria-label="Task details">
                    {mode === 'create' || mode === 'edit' ? (
                        <>
                            <div className="inspector-heading"><div><p className="inspector-label">TASK DETAILS</p><h2>{mode === 'create' ? 'Create task' : 'Edit task'}</h2></div><button type="button" className="inspector-icon-button" aria-label="Close task editor" onClick={() => setMode('view')}><X size={18} /></button></div>
                            <form className="task-editor-form" onSubmit={saveTask} noValidate>
                                <label htmlFor="managed-task-title">Task title</label>
                                <input id="managed-task-title" name="title" type="text" maxLength={150} value={form.title} onChange={updateForm} placeholder="What needs to be done?" />
                                <label htmlFor="managed-task-description">Description</label>
                                <textarea id="managed-task-description" name="description" maxLength={1000} rows={4} value={form.description} onChange={updateForm} placeholder="Add a few details…" />
                                <div className="inspector-fields-row">
                                    <div><label htmlFor="managed-task-priority">Priority</label><select id="managed-task-priority" name="priority" value={form.priority} onChange={updateForm}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></div>
                                    <div><label htmlFor="managed-task-status">Status</label><select id="managed-task-status" name="status" value={form.status} onChange={updateForm}><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select></div>
                                </div>
                                <label htmlFor="managed-task-due">Due date</label>
                                <input id="managed-task-due" name="dueDate" type="date" value={form.dueDate} onChange={updateForm} />
                                <label htmlFor="managed-task-duration">Estimated focus time (minutes)</label>
                                <input id="managed-task-duration" name="estimatedDurationMinutes" type="number" min="5" max="1440" step="5" value={form.estimatedDurationMinutes} onChange={updateForm} placeholder="e.g. 45" />
                                <p className="form-hint">Optional. Timetable generation uses this estimate; enter 5–1440 minutes.</p>
                                {formError && <p className="form-error" role="alert">{formError}</p>}
                                <div className="inspector-form-actions"><button type="submit" className="tasks-create-button" disabled={saving}>{saving ? 'Saving…' : 'Save task'}</button><button type="button" className="tasks-cancel-button" onClick={() => { setMode('view'); setFormError(''); }}>Cancel</button></div>
                            </form>
                        </>
                    ) : selectedTask ? (
                        <>
                            <div className="inspector-heading"><div><p className="inspector-label">TASK INSPECTOR</p><span className={`managed-task-status managed-status-${(selectedTask.status || 'TODO').toLowerCase().replaceAll('_', '-')}`}>{(selectedTask.status || 'TODO').replaceAll('_', ' ').toLowerCase()}</span></div><button type="button" className="inspector-icon-button" aria-label="Close task details" onClick={() => setSelectedId(null)}><X size={18} /></button></div>
                            <h2 className="inspector-task-title">{selectedTask.title}</h2>
                            <div className="inspector-detail-grid">
                                <div><span>Priority</span><strong className={`priority-pill priority-${(selectedTask.priority || 'MEDIUM').toLowerCase()}`}>{(selectedTask.priority || 'MEDIUM').toLowerCase()}</strong></div>
                                <div><span>Due date</span><strong>{formatDate(selectedTask.dueDate)}</strong></div>
                                <div><span>Created</span><strong>{selectedTask.createdAt ? new Date(selectedTask.createdAt).toLocaleDateString() : '—'}</strong></div>
                            </div>
                            <div className="inspector-description"><span>Description</span><p>{selectedTask.description || 'No description added.'}</p></div>
                            <section className="task-goal-association" aria-labelledby="task-goal-association-title">
                                <label id="task-goal-association-title" htmlFor="managed-task-goal">Linked goal</label>
                                {goalLoadError && <p className="form-error" role="alert">{goalLoadError}</p>}
                                <div><select id="managed-task-goal" value={selectedGoalId} onChange={(event) => { setGoalSelection({ taskId: selectedTask.id, value: event.target.value }); setGoalFeedback({ taskId: selectedTask.id, error: '', message: '' }); }}><option value="">No goal</option>{goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}</select><button type="button" onClick={saveGoalAssociation} disabled={goalSaving || selectedGoalId === (selectedTask.goalId == null ? '' : String(selectedTask.goalId))}>{goalSaving ? 'Saving…' : 'Save link'}</button></div>
                                {goalFeedback.taskId === selectedTask.id && goalFeedback.error && <p className="form-error" role="alert">{goalFeedback.error}</p>}
                                {goalFeedback.taskId === selectedTask.id && goalFeedback.message && <p className="task-goal-success" role="status">{goalFeedback.message}</p>}
                            </section>
                            <div className="inspector-actions"><button type="button" className="tasks-cancel-button" onClick={() => startEdit(selectedTask)}><Pencil size={15} /> Edit</button><button type="button" className="delete-task-button" onClick={removeTask}><Trash2 size={15} /> Delete</button></div>
                        </>
                    ) : (
                        <div className="inspector-empty"><ListTodo size={25} /><h2>Task inspector</h2><p>Select a task from the list to see its details, or create a new task.</p><button type="button" className="tasks-create-button" onClick={startCreate}><Plus size={16} /> Create New Task</button></div>
                    )}
                </aside>
            </section>
        </div>
    );
}

export default MyTasks;
