import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CalendarDays, Check, Clock3, Pencil, Plus, RefreshCw, Settings2, Sparkles, Trash2, WandSparkles, X } from 'lucide-react';
import { getTasks } from '../api/tasks';
import { addTimetableCommitment, deleteTimetableCommitment, generateTimetable, getTimetable, getTimetableSettings, moveTimetableTask, saveTimetableSettings } from '../api/timetable';
import './Timetable.css';

function localDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function Timetable() {
    const location = useLocation();
    const navigate = useNavigate();
    const handledAutoGenerateKey = useRef(null);
    const loadVersion = useRef({ value: 0 });
    const [tasks, setTasks] = useState([]);
    const [date, setDate] = useState(() => localDateKey(new Date()));
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');
    const [schedule, setSchedule] = useState(null);
    const [settings, setSettings] = useState({ workdayStart: '08:00', workdayEnd: '17:00', dailyFocusLimitMinutes: 420, breakMinutes: 15 });
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [settingsSaving, setSettingsSaving] = useState(false);
    const [settingsMessage, setSettingsMessage] = useState('');
    const [commitmentOpen, setCommitmentOpen] = useState(false);
    const [commitmentSaving, setCommitmentSaving] = useState(false);
    const [commitmentMessage, setCommitmentMessage] = useState('');
    const [commitmentForm, setCommitmentForm] = useState({ title: '', startTime: '', endTime: '' });
    const [editingEntryId, setEditingEntryId] = useState(null);
    const [moveForm, setMoveForm] = useState({ startTime: '', endTime: '' });
    const [movingEntry, setMovingEntry] = useState(false);
    const [moveMessage, setMoveMessage] = useState('');

    const loadTasks = useCallback(async () => {
        const version = ++loadVersion.current.value;
        setLoading(true);
        setError('');
        try {
            const [taskResult, dayResult, settingsResult] = await Promise.all([getTasks(), getTimetable(date), getTimetableSettings()]);
            if (version !== loadVersion.current.value) return;
            if (!Array.isArray(taskResult)) throw new Error('The task service returned an unexpected response.');
            setTasks(taskResult);
            setSchedule(dayResult);
            setSettings({
                workdayStart: settingsResult.workdayStart.slice(0, 5),
                workdayEnd: settingsResult.workdayEnd.slice(0, 5),
                dailyFocusLimitMinutes: settingsResult.dailyFocusLimitMinutes,
                breakMinutes: settingsResult.breakMinutes,
            });
        } catch (failure) {
            if (version === loadVersion.current.value) setError(failure.message || 'Could not load your timetable.');
        } finally {
            if (version === loadVersion.current.value) setLoading(false);
        }
    }, [date]);

    useEffect(() => {
        const version = loadVersion.current;
        const request = window.setTimeout(() => { void loadTasks(); }, 0);
        return () => {
            window.clearTimeout(request);
            version.value++;
        };
    }, [loadTasks]);

    const generate = useCallback(async () => {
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
    }, [date]);

    useEffect(() => {
        if (!location.state?.autoGenerateTimetable || loading || generating || error) return;
        if (handledAutoGenerateKey.current === location.key) return;
        handledAutoGenerateKey.current = location.key;
        navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
        void generate();
    }, [error, generate, generating, location.key, location.pathname, location.search, location.state, loading, navigate]);

    const updateSettingsField = (event) => {
        const { name, value } = event.target;
        setSettings((current) => ({ ...current, [name]: name.endsWith('Minutes') ? Number(value) : value }));
        setSettingsMessage('');
    };

    const saveSettings = async (event) => {
        event.preventDefault();
        setSettingsSaving(true);
        setSettingsMessage('');
        setError('');
        try {
            const saved = await saveTimetableSettings({
                ...settings,
                workdayStart: `${settings.workdayStart}:00`,
                workdayEnd: `${settings.workdayEnd}:00`,
            });
            setSettings({ ...saved, workdayStart: saved.workdayStart.slice(0, 5), workdayEnd: saved.workdayEnd.slice(0, 5) });
            setSchedule((current) => current ? { ...current, settings: saved } : current);
            setSettingsMessage('Availability saved. Regenerate the day to apply these settings to its blocks.');
        } catch (failure) {
            setError(failure.message || 'Could not save timetable availability.');
        } finally {
            setSettingsSaving(false);
        }
    };

    const submitCommitment = async (event) => {
        event.preventDefault();
        setCommitmentSaving(true);
        setCommitmentMessage('');
        setError('');
        try {
            await addTimetableCommitment({
                scheduleDate: date,
                title: commitmentForm.title.trim(),
                startTime: `${commitmentForm.startTime}:00`,
                endTime: `${commitmentForm.endTime}:00`,
            });
            setSchedule(await getTimetable(date));
            setCommitmentForm({ title: '', startTime: '', endTime: '' });
            setCommitmentOpen(false);
            setCommitmentMessage('Commitment saved. Generate the day to schedule tasks around it.');
        } catch (failure) {
            setError(failure.message || 'Could not save this fixed commitment.');
        } finally {
            setCommitmentSaving(false);
        }
    };

    const removeCommitment = async (entry) => {
        if (!window.confirm(`Remove “${entry.title}” from this timetable?`)) return;
        setError('');
        try {
            await deleteTimetableCommitment(entry.id);
            setSchedule(await getTimetable(date));
            setCommitmentMessage('Commitment removed. Generate the day to rebuild its task blocks.');
        } catch (failure) {
            setError(failure.message || 'Could not remove this commitment.');
        }
    };

    const startMovingEntry = (entry) => {
        setEditingEntryId(entry.id);
        setMoveForm({ startTime: entry.startTime.slice(0, 5), endTime: entry.endTime.slice(0, 5) });
        setMoveMessage('');
        setError('');
    };

    const saveMove = async (event, entry) => {
        event.preventDefault();
        setMovingEntry(true);
        setError('');
        try {
            await moveTimetableTask(entry.id, {
                startTime: `${moveForm.startTime}:00`,
                endTime: `${moveForm.endTime}:00`,
            });
            setSchedule(await getTimetable(date));
            setEditingEntryId(null);
            setMoveMessage('Task moved and pinned. Regenerating will preserve its time.');
        } catch (failure) {
            setError(failure.message || 'Could not move this task.');
        } finally {
            setMovingEntry(false);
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
    const scheduledTaskCount = scheduleEntries.filter((entry) => entry.entryType === 'TASK').length;
    const scheduledHabitCount = scheduleEntries.filter((entry) => entry.entryType === 'HABIT').length;
    const fixedCount = scheduleEntries.filter((entry) => entry.entryType === 'FIXED').length;
    const hasSchedule = scheduledTaskCount > 0 || scheduledHabitCount > 0;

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

            <section className="tt-settings-card">
                <button type="button" className="tt-settings-toggle" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((open) => !open)}><span><Settings2 size={17} /> Availability &amp; rules</span><span>{settings.workdayStart}–{settings.workdayEnd} · {settings.dailyFocusLimitMinutes} focus min · {settings.breakMinutes} min breaks</span></button>
                {settingsOpen && <form className="tt-settings-form" onSubmit={saveSettings}>
                    <label>Workday starts<input type="time" name="workdayStart" value={settings.workdayStart} onChange={updateSettingsField} required /></label>
                    <label>Workday ends<input type="time" name="workdayEnd" value={settings.workdayEnd} onChange={updateSettingsField} required /></label>
                    <label>Daily focus limit (minutes)<input type="number" name="dailyFocusLimitMinutes" min="30" max="720" step="15" value={settings.dailyFocusLimitMinutes} onChange={updateSettingsField} required /></label>
                    <label>Break between tasks (minutes)<input type="number" name="breakMinutes" min="0" max="60" step="5" value={settings.breakMinutes} onChange={updateSettingsField} required /></label>
                    <button type="submit" className="tt-save-settings" disabled={settingsSaving}>{settingsSaving ? 'Saving…' : 'Save availability'}</button>
                    {settingsMessage && <p className="tt-settings-success" role="status">{settingsMessage}</p>}
                </form>}
            </section>

            <div className="tt-workspace">
                <section className="tt-timeline-card">
                    <div className="tt-card-heading"><div><h2>Daily block allocation</h2><p>{new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p></div><div className="tt-timeline-actions"><span className={hasSchedule || fixedCount ? 'tt-schedule-status' : 'tt-not-generated'}><Clock3 size={15} />{hasSchedule ? `${scheduledTaskCount} task${scheduledTaskCount === 1 ? '' : 's'} · ${scheduledHabitCount} habit${scheduledHabitCount === 1 ? '' : 's'}` : fixedCount ? `${fixedCount} fixed ${fixedCount === 1 ? 'commitment' : 'commitments'}` : 'No schedule generated'}</span><button type="button" className="tt-add-commitment" onClick={() => { setCommitmentOpen((open) => !open); setCommitmentMessage(''); }}><Plus size={15} /> Add commitment</button></div></div>
                    {commitmentOpen && <form className="tt-commitment-form" onSubmit={submitCommitment}><h3>Add a fixed commitment</h3><p>This time is reserved. Saving it clears generated task blocks for the day; generate again to plan around it.</p><label>Title<input type="text" maxLength={150} value={commitmentForm.title} onChange={(event) => setCommitmentForm((current) => ({ ...current, title: event.target.value }))} placeholder="Class, appointment, or event" required /></label><div className="tt-commitment-times"><label>Start<input type="time" value={commitmentForm.startTime} onChange={(event) => setCommitmentForm((current) => ({ ...current, startTime: event.target.value }))} min={settings.workdayStart} max={settings.workdayEnd} required /></label><label>End<input type="time" value={commitmentForm.endTime} onChange={(event) => setCommitmentForm((current) => ({ ...current, endTime: event.target.value }))} min={settings.workdayStart} max={settings.workdayEnd} required /></label></div><div className="tt-commitment-actions"><button type="submit" className="tt-save-settings" disabled={commitmentSaving}>{commitmentSaving ? 'Saving…' : 'Save commitment'}</button><button type="button" className="tt-cancel-commitment" onClick={() => setCommitmentOpen(false)}>Cancel</button></div></form>}
                    {commitmentMessage && <p className="tt-commitment-success" role="status">{commitmentMessage}</p>}
                    {moveMessage && <p className="tt-commitment-success" role="status">{moveMessage}</p>}
                    {scheduleEntries.length ? <div className="tt-schedule-entries">{scheduleEntries.map((entry) => {
                        const duration = Math.round((new Date(`1970-01-01T${entry.endTime}`) - new Date(`1970-01-01T${entry.startTime}`)) / 60000);
                        const task = entry.entryType === 'TASK' ? tasks.find((item) => item.id === entry.taskId) : null;
                        const detail = entry.entryType === 'BREAK' ? 'Focus break'
                            : entry.entryType === 'FIXED' ? 'Fixed commitment'
                                : entry.entryType === 'HABIT' ? `Habit · ${duration} min`
                                    : `${duration} min${entry.locked ? ' · Pinned' : ` · ${task?.priority?.toLowerCase() || 'task'}`}${entry.goalTitle ? ` · Goal: ${entry.goalTitle}` : ''}`;
                        return <div className="tt-schedule-row" key={entry.id}><article className={`tt-schedule-entry tt-entry-${entry.entryType.toLowerCase()}`}><time>{entry.startTime.slice(0, 5)}<span>{entry.endTime.slice(0, 5)}</span></time><div><strong>{entry.title}</strong><span>{detail}</span></div><div className="tt-entry-actions">{entry.entryType === 'TASK' && <button type="button" className="tt-move-task" onClick={() => startMovingEntry(entry)} aria-label={`Move ${entry.title}`} title="Move task"><Pencil size={14} /></button>}{entry.entryType === 'FIXED' && <button type="button" className="tt-remove-commitment" aria-label={`Remove ${entry.title}`} title="Remove commitment" onClick={() => removeCommitment(entry)}><Trash2 size={15} /></button>}</div></article>{editingEntryId === entry.id && <form className="tt-move-form" onSubmit={(event) => saveMove(event, entry)}><label>Start<input type="time" min={settings.workdayStart} max={settings.workdayEnd} value={moveForm.startTime} onChange={(event) => setMoveForm((current) => ({ ...current, startTime: event.target.value }))} required /></label><label>End<input type="time" min={settings.workdayStart} max={settings.workdayEnd} value={moveForm.endTime} onChange={(event) => setMoveForm((current) => ({ ...current, endTime: event.target.value }))} required /></label><button type="submit" className="tt-move-save" disabled={movingEntry} aria-label="Save new task time" title="Save time"><Check size={15} /></button><button type="button" className="tt-move-cancel" onClick={() => setEditingEntryId(null)} aria-label="Cancel moving task"><X size={15} /></button></form>}</div>;
                    })}</div> : <div className="tt-empty-schedule"><div className="tt-empty-icon"><Sparkles size={22} /></div><h3>Your day is ready to be planned</h3><p>Generate a schedule to place saved tasks and habits inside your workday and focus limit.</p><Link to="/tasks" className="tt-primary-link">Add task estimates <ArrowRight size={16} /></Link></div>}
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
                    {schedule?.unscheduledTasks?.length > 0 && <section className="tt-unscheduled"><h3>Tasks not scheduled ({schedule.unscheduledTasks.length})</h3><ul>{schedule.unscheduledTasks.map((item) => <li key={item.taskId}><strong>{item.title}</strong><span>{item.reason}</span></li>)}</ul></section>}
                    {schedule?.unscheduledHabits?.length > 0 && <section className="tt-unscheduled tt-unscheduled-habits"><h3>Habits not scheduled ({schedule.unscheduledHabits.length})</h3><ul>{schedule.unscheduledHabits.map((item) => <li key={item.habitId}><strong>{item.title}</strong><span>{item.reason}</span></li>)}</ul></section>}
                    <Link className="tt-secondary-link" to="/tasks">Manage tasks <ArrowRight size={15} /></Link>
                    <p className="tt-generator-note">Scheduling uses saved task estimates, habit days and durations, priority, due dates, workday settings, and focus limit.</p>
                </aside>
            </div>
        </main>
    );
}

export default Timetable;
