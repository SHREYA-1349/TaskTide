import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CalendarDays, Clock3, RefreshCw, Sparkles, WandSparkles } from 'lucide-react';
import { getTasks } from '../api/tasks';
import { generateTimetable, getTimetable } from '../api/timetable';
import './Timetable.css';

function localDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function Timetable() {
    const [tasks, setTasks] = useState([]);
    const [date, setDate] = useState(() => localDateKey(new Date()));
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');
    const [schedule, setSchedule] = useState(null);

    const loadTasks = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [taskResult, dayResult] = await Promise.all([getTasks(), getTimetable(date)]);
            if (!Array.isArray(taskResult)) throw new Error('The task service returned an unexpected response.');
            setTasks(taskResult);
            setSchedule(dayResult);
        } catch (failure) {
            setError(failure.message || 'Could not load your timetable.');
        } finally {
            setLoading(false);
        }
    }, [date]);

    useEffect(() => { void loadTasks(); }, [loadTasks]);

    const generate = async () => {
        setGenerating(true);
        setError('');
        try {
            const result = await generateTimetable(date);
            setSchedule(result);
        } catch (failure) {
            setError(failure.message || 'Could not generate this timetable.');
        } finally {
            setGenerating(false);
        }
    };

    const openTasks = useMemo(() => tasks
        .filter((task) => task.status !== 'COMPLETED')
        .sort((a, b) => {
            const priority = { HIGH: 0, MEDIUM: 1, LOW: 2 };
            return (priority[a.priority] ?? 1) - (priority[b.priority] ?? 1)
                || (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
        }), [tasks]);
    const tasksForDate = openTasks.filter((task) => !task.dueDate || task.dueDate <= date);
    const missingEstimateCount = tasksForDate.filter((task) => !task.estimatedDurationMinutes).length;
    const scheduleEntries = schedule?.entries || [];
    const hasSchedule = scheduleEntries.length > 0;

    return (
        <main className="timetable-page">
            <header className="tt-heading">
                <div>
                    <p className="tt-eyebrow">PLAN YOUR DAY</p>
                    <h1>Timetable</h1>
                    <p>Build a realistic day plan from your saved tasks and availability.</p>
                </div>
                <div className="tt-heading-actions"><label className="tt-date-picker"><CalendarDays size={17} /><span className="sr-only">Timetable date</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><button type="button" className="tt-generate-button" onClick={generate} disabled={loading || generating}><WandSparkles size={16} />{generating ? 'Generating…' : hasSchedule ? 'Regenerate day' : 'Generate day'}</button></div>
            </header>

            {error && <div className="tt-error" role="alert"><AlertCircle size={18} /><span>{error}</span><button type="button" onClick={loadTasks}>Retry</button></div>}

            <section className="tt-summary" aria-label="Timetable overview">
                <div><span>Open tasks</span><strong>{loading ? '—' : openTasks.length}</strong></div>
                <div><span>Scheduled focus time</span><strong>{loading ? '—' : schedule?.scheduledFocusMinutes ? `${Math.floor(schedule.scheduledFocusMinutes / 60)}h ${schedule.scheduledFocusMinutes % 60}m` : '0 min'}</strong></div>
                <div><span>Tasks missing estimates</span><strong>{loading ? '—' : missingEstimateCount}</strong></div>
            </section>

            <div className="tt-workspace">
                <section className="tt-timeline-card">
                    <div className="tt-card-heading"><div><h2>Daily block allocation</h2><p>{new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p></div><span className={hasSchedule ? 'tt-schedule-status' : 'tt-not-generated'}><Clock3 size={15} />{hasSchedule ? `${scheduleEntries.filter((entry) => entry.entryType === 'TASK').length} tasks scheduled` : 'No schedule generated'}</span></div>
                    {hasSchedule ? <div className="tt-schedule-entries">{scheduleEntries.map((entry) => <article className={`tt-schedule-entry tt-entry-${entry.entryType.toLowerCase()}`} key={entry.id}><time>{entry.startTime.slice(0, 5)}<span>{entry.endTime.slice(0, 5)}</span></time><div><strong>{entry.title}</strong><span>{entry.entryType === 'BREAK' ? 'Focus break' : `${Math.round((new Date(`1970-01-01T${entry.endTime}`) - new Date(`1970-01-01T${entry.startTime}`)) / 60000)} min · ${tasks.find((task) => task.id === entry.taskId)?.priority?.toLowerCase() || 'task'}`}</span></div></article>)}</div> : <div className="tt-empty-schedule"><div className="tt-empty-icon"><Sparkles size={22} /></div><h3>Your day is ready to be planned</h3><p>Generate a schedule to place tasks with estimates inside your saved workday and focus limit.</p><Link to="/tasks" className="tt-primary-link">Add task estimates <ArrowRight size={16} /></Link></div>}
                    <div className="tt-time-ruler" aria-label="Day timeline">
                        {['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'].map((time) => <span key={time}>{time}</span>)}
                    </div>
                </section>

                <aside className="tt-task-card">
                    <div className="tt-card-heading"><div><h2>Tasks to plan</h2><p>{tasksForDate.length} open {tasksForDate.length === 1 ? 'task' : 'tasks'} due by this date or without a due date</p></div><button type="button" className="tt-icon-button" onClick={loadTasks} disabled={loading} aria-label="Refresh tasks"><RefreshCw size={16} /></button></div>
                    {loading ? <p className="tt-list-message" role="status">Loading your saved tasks…</p> : tasksForDate.length === 0 ? <div className="tt-list-message">No open tasks to plan for this date.</div> : (
                        <ul className="tt-task-list">{tasksForDate.map((task) => <li key={task.id}>
                            <div className="tt-task-copy"><strong>{task.title}</strong><span>{task.dueDate ? `Due ${task.dueDate}` : 'No due date'} · {(task.status || 'TODO').replaceAll('_', ' ').toLowerCase()}</span></div>
                            <span className={`tt-priority tt-priority-${(task.priority || 'MEDIUM').toLowerCase()}`}>{(task.priority || 'MEDIUM').toLowerCase()}</span>
                            <span className="tt-duration">{task.estimatedDurationMinutes ? `${task.estimatedDurationMinutes} min` : 'No estimate'}</span>
                        </li>)}</ul>
                    )}
                    {schedule?.unscheduledTasks?.length > 0 && <section className="tt-unscheduled"><h3>Not scheduled ({schedule.unscheduledTasks.length})</h3><ul>{schedule.unscheduledTasks.map((item) => <li key={item.taskId}><strong>{item.title}</strong><span>{item.reason}</span></li>)}</ul></section>}
                    <Link className="tt-secondary-link" to="/tasks">Manage tasks <ArrowRight size={15} /></Link>
                    <p className="tt-generator-note">Scheduling uses your saved estimates, priority, due dates, workday settings, and focus limit.</p>
                </aside>
            </div>
        </main>
    );
}

export default Timetable;
