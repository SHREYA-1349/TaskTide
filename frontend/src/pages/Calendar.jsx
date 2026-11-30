import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    AlertCircle,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Plus,
    RefreshCw,
    X,
} from 'lucide-react';
import { createTask, getTasks } from '../api/tasks';

const views = [
    { id: 'day', label: 'Day' },
    { id: 'week', label: 'Week' },
    { id: 'month', label: 'Month' },
    { id: 'agenda', label: 'Agenda' },
];
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateFromKey(value) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
}

function shiftDate(date, days) {
    const shifted = new Date(date);
    shifted.setDate(shifted.getDate() + days);
    return shifted;
}

function monthName(date) {
    return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

function formatLongDate(value) {
    return dateFromKey(value).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

function Calendar() {
    const [tasks, setTasks] = useState([]);
    const [cursor, setCursor] = useState(() => new Date());
    const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
    const [view, setView] = useState('month');
    const [selectedTaskId, setSelectedTaskId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [createOpen, setCreateOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState('');
    const [form, setForm] = useState({ title: '', description: '', priority: 'MEDIUM' });
    const navigate = useNavigate();

    const loadTasks = useCallback(async ({ refresh = false } = {}) => {
        if (refresh) setLoading(true);
        setLoadError('');
        try {
            const result = await getTasks();
            if (!Array.isArray(result)) throw new Error('The task service returned an unexpected response.');
            setTasks(result);
        } catch (error) {
            setLoadError(error.message || 'Could not load calendar tasks.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const request = window.setTimeout(() => { void loadTasks(); }, 0);
        return () => window.clearTimeout(request);
    }, [loadTasks]);

    const datedTasks = useMemo(() => tasks.filter((task) => task.dueDate), [tasks]);
    const tasksByDate = useMemo(() => datedTasks.reduce((groups, task) => {
        if (!groups.has(task.dueDate)) groups.set(task.dueDate, []);
        groups.get(task.dueDate).push(task);
        return groups;
    }, new Map()), [datedTasks]);
    const unscheduledTasks = useMemo(() => tasks.filter((task) => !task.dueDate && task.status !== 'COMPLETED'), [tasks]);
    const selectedTasks = tasksByDate.get(selectedDate) || [];
    const selectedTask = tasks.find((task) => task.id === selectedTaskId) || null;

    const monthDays = useMemo(() => {
        const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
        const gridStart = shiftDate(first, -first.getDay());
        return Array.from({ length: 42 }, (_, index) => shiftDate(gridStart, index));
    }, [cursor]);

    const weekDays = useMemo(() => {
        const selected = dateFromKey(selectedDate);
        const weekStart = shiftDate(selected, -selected.getDay());
        return Array.from({ length: 7 }, (_, index) => shiftDate(weekStart, index));
    }, [selectedDate]);

    const monthTasks = useMemo(() => datedTasks
        .filter((task) => task.dueDate.startsWith(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [datedTasks, cursor]);

    const changeMonth = (offset) => {
        setCursor((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
        const targetMonth = new Date(cursor.getFullYear(), cursor.getMonth() + offset, 1);
        setSelectedDate(dateKey(targetMonth));
        setSelectedTaskId(null);
    };

    const changePeriod = (offset) => {
        if (view === 'day' || view === 'week') {
            const dayOffset = view === 'week' ? offset * 7 : offset;
            const nextDate = shiftDate(dateFromKey(selectedDate), dayOffset);
            setSelectedDate(dateKey(nextDate));
            setCursor(nextDate);
            setSelectedTaskId(null);
            return;
        }
        changeMonth(offset);
    };

    const goToToday = () => {
        const today = new Date();
        setCursor(today);
        setSelectedDate(dateKey(today));
        setSelectedTaskId(null);
    };

    const chooseDate = (date) => {
        setSelectedDate(dateKey(date));
        setSelectedTaskId(null);
        if (date.getMonth() !== cursor.getMonth() || date.getFullYear() !== cursor.getFullYear()) {
            setCursor(new Date(date.getFullYear(), date.getMonth(), 1));
        }
    };

    const changeView = (nextView) => {
        setView(nextView);
        if (nextView === 'day' || nextView === 'week') setCursor(dateFromKey(selectedDate));
    };

    const changeForm = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const createCalendarTask = async (event) => {
        event.preventDefault();
        if (!form.title.trim()) {
            setFormError('Enter a task title before saving.');
            return;
        }
        setSaving(true);
        setFormError('');
        try {
            const created = await createTask({
                title: form.title.trim(),
                description: form.description.trim(),
                dueDate: selectedDate,
                priority: form.priority,
                status: 'TODO',
            });
            setTasks((current) => [created, ...current]);
            setSelectedTaskId(created.id);
            setForm({ title: '', description: '', priority: 'MEDIUM' });
            setCreateOpen(false);
        } catch (error) {
            setFormError(error.message || 'Could not create this task.');
        } finally {
            setSaving(false);
        }
    };

    const renderTaskChip = (task, compact = false) => (
        <button
            type="button"
            key={task.id}
            className={`calendar-task-chip priority-${(task.priority || 'MEDIUM').toLowerCase()}${task.status === 'COMPLETED' ? ' calendar-task-complete' : ''}${selectedTaskId === task.id ? ' task-chip-selected' : ''}`}
            onClick={(event) => { event.stopPropagation(); setSelectedDate(task.dueDate); setSelectedTaskId(task.id); }}
            title={`${task.title} · ${(task.status || 'TODO').replaceAll('_', ' ')}`}
        >
            <span>{task.title}</span>
            {!compact && <small>{(task.status || 'TODO').replaceAll('_', ' ').toLowerCase()}</small>}
        </button>
    );

    const renderMonthGrid = () => (
        <div className="calendar-month-grid">
            <div className="calendar-weekdays">{weekdays.map((day) => <span key={day}>{day}</span>)}</div>
            <div className="calendar-month-cells">
                {monthDays.map((date) => {
                    const key = dateKey(date);
                    const dayTasks = tasksByDate.get(key) || [];
                    const isCurrentMonth = date.getMonth() === cursor.getMonth();
                    return (
                        <section key={key} className={`calendar-day-cell${isCurrentMonth ? '' : ' outside-month'}${selectedDate === key ? ' selected-day' : ''}${key === dateKey(new Date()) ? ' today-day' : ''}`} aria-label={`${formatLongDate(key)}, ${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}`}>
                            <button type="button" className="calendar-day-number" onClick={() => chooseDate(date)} aria-pressed={selectedDate === key}>{date.getDate()}</button>
                            {dayTasks.slice(0, 2).map((task) => renderTaskChip(task, true))}
                            {dayTasks.length > 2 && <span className="calendar-more-tasks">+{dayTasks.length - 2} more</span>}
                        </section>
                    );
                })}
            </div>
        </div>
    );

    const renderWeekGrid = () => (
        <div className="calendar-week-grid">
            {weekDays.map((date) => {
                const key = dateKey(date);
                const dayTasks = tasksByDate.get(key) || [];
                return (
                    <section key={key} className={`calendar-week-day${selectedDate === key ? ' selected-week-day' : ''}`}>
                        <button type="button" className="calendar-week-day-heading" onClick={() => chooseDate(date)}><span>{weekdays[date.getDay()]}</span><strong>{date.getDate()}</strong></button>
                        <div className="calendar-week-day-tasks">{dayTasks.map((task) => renderTaskChip(task))}</div>
                    </section>
                );
            })}
        </div>
    );

    const renderDayView = () => (
        <section className="calendar-day-view">
            <div className="calendar-day-view-heading"><span>{formatLongDate(selectedDate)}</span><strong>{selectedTasks.length} {selectedTasks.length === 1 ? 'task' : 'tasks'} due</strong></div>
            {selectedTasks.length ? selectedTasks.map((task) => renderTaskChip(task)) : <p className="calendar-empty-day">No tasks are due on this day.</p>}
        </section>
    );

    const renderAgenda = () => (
        <div className="calendar-agenda-view">
            {monthTasks.length ? monthTasks.map((task) => (
                <button type="button" key={task.id} className={`calendar-agenda-row${selectedTaskId === task.id ? ' agenda-row-selected' : ''}`} onClick={() => { setSelectedDate(task.dueDate); setSelectedTaskId(task.id); }}>
                    <time dateTime={task.dueDate}>{dateFromKey(task.dueDate).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</time>
                    <span className={`agenda-priority-dot priority-dot-${(task.priority || 'MEDIUM').toLowerCase()}`} />
                    <span className="calendar-agenda-copy"><strong>{task.title}</strong><small>{task.description || (task.status || 'TODO').replaceAll('_', ' ').toLowerCase()}</small></span>
                    <span className={`managed-task-status managed-status-${(task.status || 'TODO').toLowerCase().replaceAll('_', '-')}`}>{(task.status || 'TODO').replaceAll('_', ' ').toLowerCase()}</span>
                </button>
            )) : <div className="calendar-empty-day"><strong>No dated tasks this month.</strong><span>Tasks with due dates will appear here.</span></div>}
        </div>
    );

    const content = view === 'month' ? renderMonthGrid() : view === 'week' ? renderWeekGrid() : view === 'day' ? renderDayView() : renderAgenda();
    const heading = view === 'day'
        ? formatLongDate(selectedDate)
        : view === 'week'
            ? `${weekDays[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${weekDays[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
            : monthName(cursor);

    return (
        <div className="calendar-page">
            <header className="calendar-page-header">
                <div className="calendar-title-block">
                    <p className="eyebrow">YOUR WORKSPACE <span aria-hidden="true">/</span> CALENDAR</p>
                    <h1>{heading}</h1>
                    <p>Task deadlines, organized by date.</p>
                </div>
                <div className="calendar-controls">
                    <div className="calendar-date-controls">
                        <button type="button" className="calendar-icon-button" aria-label="Previous period" onClick={() => changePeriod(-1)}><ChevronLeft size={18} /></button>
                        <button type="button" className="calendar-today-button" onClick={goToToday}>Today</button>
                        <button type="button" className="calendar-icon-button" aria-label="Next period" onClick={() => changePeriod(1)}><ChevronRight size={18} /></button>
                    </div>
                    <div className="calendar-view-switch" role="tablist" aria-label="Calendar view">
                        {views.map((item) => <button type="button" role="tab" aria-selected={view === item.id} className={view === item.id ? 'active' : ''} key={item.id} onClick={() => changeView(item.id)}>{item.label}</button>)}
                    </div>
                    <button type="button" className="calendar-create-button" onClick={() => { setFormError(''); setCreateOpen(true); }}><Plus size={16} /> New Task</button>
                </div>
            </header>

            <div className="calendar-summary-line">
                <span><i className="calendar-summary-dot dot-teal" /> {monthTasks.length} dated {monthTasks.length === 1 ? 'task' : 'tasks'} this month</span>
                <span><i className="calendar-summary-dot dot-peach" /> {monthTasks.filter((task) => task.status !== 'COMPLETED' && task.dueDate < dateKey(new Date())).length} overdue</span>
                <span className="calendar-summary-unscheduled">{unscheduledTasks.length} open without a due date</span>
                <button type="button" className="calendar-refresh" onClick={() => loadTasks({ refresh: true })} disabled={loading} aria-label="Refresh calendar tasks"><RefreshCw size={15} /></button>
            </div>

            {loadError && <div className="calendar-error" role="alert"><AlertCircle size={18} /><span>{loadError}</span><button type="button" onClick={() => loadTasks({ refresh: true })}>Retry</button></div>}

            <div className="calendar-layout-grid">
                <main className="calendar-main-panel">
                    {loading ? <div className="calendar-loading" role="status"><span className="loading-spinner" /> Loading tasks…</div> : loadError ? <div className="calendar-loading">Calendar tasks could not be loaded.</div> : content}
                    <div className="calendar-legend">
                        <span><i className="legend-mark legend-high" /> High priority</span>
                        <span><i className="legend-mark legend-medium" /> Medium priority</span>
                        <span><i className="legend-mark legend-low" /> Low priority</span>
                        <span><i className="legend-mark legend-completed" /> Completed</span>
                    </div>
                </main>

                <aside className="calendar-side-panel">
                    <section className="calendar-side-card mini-calendar-card">
                        <div className="calendar-side-heading"><h2>{monthName(cursor)}</h2><div><button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={16} /></button><button type="button" aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={16} /></button></div></div>
                        <div className="mini-calendar-weekdays">{weekdays.map((day) => <span key={day}>{day[0]}</span>)}</div>
                        <div className="mini-calendar-days">{monthDays.map((date) => {
                            const key = dateKey(date);
                            return <button type="button" key={key} className={`${date.getMonth() === cursor.getMonth() ? '' : 'mini-outside '}${selectedDate === key ? 'mini-selected ' : ''}${key === dateKey(new Date()) ? 'mini-today' : ''}`} onClick={() => chooseDate(date)} aria-label={formatLongDate(key)}>{date.getDate()}</button>;
                        })}</div>
                    </section>

                    <section className="calendar-side-card selected-date-card">
                        <div className="calendar-side-heading"><div><p className="inspector-label">SELECTED DAY</p><h2>{formatLongDate(selectedDate)}</h2></div><button type="button" className="calendar-icon-button" aria-label="Add task on selected day" onClick={() => { setFormError(''); setCreateOpen(true); }}><Plus size={16} /></button></div>
                        {selectedTasks.length ? <div className="selected-day-tasks">{selectedTasks.map((task) => <button type="button" key={task.id} onClick={() => setSelectedTaskId(task.id)} className={`selected-day-task${selectedTaskId === task.id ? ' selected' : ''}`}><span className={`agenda-priority-dot priority-dot-${(task.priority || 'MEDIUM').toLowerCase()}`} /><span><strong>{task.title}</strong><small>{(task.status || 'TODO').replaceAll('_', ' ').toLowerCase()}</small></span></button>)}</div> : <p className="calendar-side-empty">No tasks due this day.</p>}
                        {selectedTask && <div className="calendar-selected-task-detail"><span className={`priority-pill priority-${(selectedTask.priority || 'MEDIUM').toLowerCase()}`}>{(selectedTask.priority || 'MEDIUM').toLowerCase()}</span><p>{selectedTask.description || 'No description added.'}</p><button type="button" onClick={() => navigate('/tasks')}>Open My Tasks <ChevronRight size={14} /></button></div>}
                        <button type="button" className="calendar-add-day-button" onClick={() => { setFormError(''); setCreateOpen(true); }}><Plus size={15} /> Add a task on this date</button>
                    </section>

                    <section className="calendar-side-card unscheduled-card">
                        <div className="calendar-side-heading"><div><h2>Unscheduled tasks</h2><p>{unscheduledTasks.length} open without a due date</p></div><CalendarDays size={18} /></div>
                        {unscheduledTasks.slice(0, 3).length ? unscheduledTasks.slice(0, 3).map((task) => <div className="unscheduled-task" key={task.id}><span className={`agenda-priority-dot priority-dot-${(task.priority || 'MEDIUM').toLowerCase()}`} /><span>{task.title}</span></div>) : <p className="calendar-side-empty">All open tasks have a due date, or your list is clear.</p>}
                    </section>
                </aside>
            </div>

            {createOpen && <div className="calendar-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}>
                <section className="calendar-task-modal" role="dialog" aria-modal="true" aria-labelledby="calendar-task-title">
                    <header><div><p className="inspector-label">NEW TASK</p><h2 id="calendar-task-title">Add to {formatLongDate(selectedDate)}</h2></div><button type="button" className="calendar-icon-button" aria-label="Close new task form" onClick={() => setCreateOpen(false)}><X size={18} /></button></header>
                    <form onSubmit={createCalendarTask} noValidate>
                        <label htmlFor="calendar-task-name">Task title</label>
                        <input id="calendar-task-name" name="title" autoFocus maxLength={150} value={form.title} onChange={changeForm} placeholder="What needs to be done?" />
                        <label htmlFor="calendar-task-description">Description <span>Optional</span></label>
                        <textarea id="calendar-task-description" name="description" maxLength={1000} rows={3} value={form.description} onChange={changeForm} placeholder="Add a few details…" />
                        <div className="calendar-modal-meta"><div><span>Due date</span><strong>{formatLongDate(selectedDate)}</strong></div><label htmlFor="calendar-task-priority">Priority<select id="calendar-task-priority" name="priority" value={form.priority} onChange={changeForm}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label></div>
                        {formError && <p className="form-error" role="alert">{formError}</p>}
                        <footer><button type="button" className="tasks-cancel-button" onClick={() => setCreateOpen(false)}>Cancel</button><button type="submit" className="calendar-create-button" disabled={saving}>{saving ? 'Saving…' : <><Plus size={15} /> Create task</>}</button></footer>
                    </form>
                </section>
            </div>}
        </div>
    );
}

export default Calendar;
