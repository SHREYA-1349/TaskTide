import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    AlertCircle,
    CalendarDays,
    Check,
    CircleCheck,
    Flag,
    Flame,
    History,
    Pencil,
    Plus,
    RefreshCw,
    Sparkles,
    Target,
    Trash2,
    X,
} from 'lucide-react';
import {
    createGoal,
    createKeyResult,
    deleteGoal,
    deleteKeyResult,
    getGoals,
    getKeyResults,
    updateGoal,
    updateKeyResult,
} from '../api/goals';
import {
    createHabit,
    createHabitCompletion,
    deleteHabit,
    deleteHabitCompletion,
    getHabitCompletions,
    getHabits,
    updateHabit,
} from '../api/habits';

const goalStatuses = ['ACTIVE', 'ON_TRACK', 'NEEDS_ATTENTION', 'COMPLETED', 'ON_HOLD'];
const weekLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const scheduleDays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const blankGoal = () => ({ title: '', description: '', category: '', status: 'ACTIVE', targetDate: '' });
const blankHabit = () => ({ name: '', description: '', category: '', targetDaysPerWeek: 5, preferredTime: '09:00', estimatedDurationMinutes: '30', scheduledDays: scheduleDays.slice(0, 5), active: true });
const blankKeyResult = () => ({ title: '', currentValue: '0', targetValue: '', unit: '' });

function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function moveDate(date, amount) {
    const next = new Date(date);
    next.setDate(next.getDate() + amount);
    return next;
}

function startOfWeek(value = new Date()) {
    const date = new Date(value.getFullYear(), value.getMonth(), value.getDate());
    const daysFromMonday = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - daysFromMonday);
    return date;
}

function formatDate(value) {
    if (!value) return 'No target date';
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function titleCase(value = '') {
    return value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function goalProgress(keyResults = []) {
    if (!keyResults.length) return null;
    const total = keyResults.reduce((sum, item) => {
        const target = Number(item.targetValue);
        const current = Number(item.currentValue);
        return sum + (target > 0 ? Math.min(100, Math.max(0, current / target * 100)) : 0);
    }, 0);
    return Math.round(total / keyResults.length);
}

function habitStreak(completions = []) {
    const completedDays = new Set(completions.map((item) => item.completionDate));
    const today = new Date();
    let cursor = dateKey(today);
    if (!completedDays.has(cursor)) cursor = dateKey(moveDate(today, -1));
    let count = 0;
    while (completedDays.has(cursor)) {
        count += 1;
        cursor = dateKey(moveDate(new Date(`${cursor}T00:00:00`), -1));
    }
    return count;
}

function GoalsHabits() {
    const navigate = useNavigate();
    const [goals, setGoals] = useState([]);
    const [habits, setHabits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [modal, setModal] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [parentGoal, setParentGoal] = useState(null);
    const [form, setForm] = useState(blankGoal);
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);
    const [pendingDays, setPendingDays] = useState(() => new Set());
    const [habitCategory, setHabitCategory] = useState('ALL');
    const [goalCategory, setGoalCategory] = useState('ALL');
    const [auditOpen, setAuditOpen] = useState(false);
    const [weekStart] = useState(() => startOfWeek());
    const [today] = useState(() => dateKey(new Date()));

    const loadAll = useCallback(async ({ refresh = false } = {}) => {
        if (refresh) setRefreshing(true);
        setError('');
        try {
            const [goalData, habitData] = await Promise.all([getGoals(), getHabits()]);
            if (!Array.isArray(goalData) || !Array.isArray(habitData)) throw new Error('The goals or habits service returned an unexpected response.');
            const [goalsWithResults, habitsWithCompletions] = await Promise.all([
                Promise.all(goalData.map(async (goal) => ({ ...goal, keyResults: await getKeyResults(goal.id) }))),
                Promise.all(habitData.map(async (habit) => ({ ...habit, completions: await getHabitCompletions(habit.id) }))),
            ]);
            setGoals(goalsWithResults);
            setHabits(habitsWithCompletions);
        } catch (loadFailure) {
            setError(loadFailure.message || 'Could not load goals and habits.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        const request = window.setTimeout(() => { void loadAll(); }, 0);
        return () => window.clearTimeout(request);
    }, [loadAll]);

    const weekDates = useMemo(() => Array.from({ length: 7 }, (_, index) => moveDate(weekStart, index)), [weekStart]);
    const activeHabits = habits.filter((habit) => habit.active);
    const activeGoals = goals.filter((goal) => goal.status !== 'COMPLETED');
    const completedToday = habits.reduce((count, habit) => count + (habit.completions || []).some((item) => item.completionDate === today), 0);
    const weekTarget = activeHabits.reduce((sum, habit) => sum + Number(habit.targetDaysPerWeek || 0), 0);
    const weekDone = activeHabits.reduce((sum, habit) => sum + (habit.completions || []).filter((item) => {
        const value = item.completionDate;
        return value >= dateKey(weekDates[0]) && value <= dateKey(weekDates[6]);
    }).length, 0);
    const weekConsistency = weekTarget ? Math.min(100, Math.round(weekDone / weekTarget * 100)) : 0;
    const bestStreak = Math.max(0, ...habits.map((habit) => habitStreak(habit.completions)));

    const habitCategories = [...new Set(habits.map((habit) => habit.category?.trim()).filter(Boolean))].sort();
    const goalCategories = [...new Set(goals.map((goal) => goal.category?.trim()).filter(Boolean))].sort();
    const visibleHabits = habits.filter((habit) => habitCategory === 'ALL' || habit.category === habitCategory);
    const visibleGoals = goals.filter((goal) => goalCategory === 'ALL' || goal.category === goalCategory);
    const auditEntries = habits.flatMap((habit) => (habit.completions || []).map((completion) => ({ ...completion, habitName: habit.name })))
        .sort((a, b) => b.completionDate.localeCompare(a.completionDate)).slice(0, 8);
    const upcomingGoal = goals.filter((goal) => goal.targetDate && goal.status !== 'COMPLETED')
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate))[0];

    const showModal = (type, item = null, goal = null) => {
        setEditingItem(item);
        setParentGoal(goal);
        setFormError('');
        if (type === 'goal') {
            setForm(item ? { title: item.title || '', description: item.description || '', category: item.category || '', status: item.status || 'ACTIVE', targetDate: item.targetDate || '' } : blankGoal());
        } else if (type === 'habit') {
            setForm(item ? { name: item.name || '', description: item.description || '', category: item.category || '', targetDaysPerWeek: item.targetDaysPerWeek || 5, preferredTime: item.preferredTime?.slice(0, 5) || '', estimatedDurationMinutes: item.estimatedDurationMinutes == null ? '' : String(item.estimatedDurationMinutes), scheduledDays: item.scheduledDays || [], active: item.active ?? true } : blankHabit());
        } else {
            setForm(item ? { title: item.title || '', currentValue: String(item.currentValue ?? 0), targetValue: String(item.targetValue ?? ''), unit: item.unit || '' } : blankKeyResult());
        }
        setModal(type);
    };

    const changeForm = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    };

    const toggleScheduleDay = (day) => {
        setForm((current) => ({
            ...current,
            scheduledDays: current.scheduledDays.includes(day)
                ? current.scheduledDays.filter((value) => value !== day)
                : [...current.scheduledDays, day],
        }));
    };

    const saveRecord = async (event) => {
        event.preventDefault();
        const titleField = modal === 'habit' ? form.name : form.title;
        if (!titleField.trim()) {
            setFormError(modal === 'habit' ? 'Enter a habit name before saving.' : 'Enter a title before saving.');
            return;
        }
        if (modal === 'keyResult' && (!Number(form.targetValue) || Number(form.targetValue) <= 0 || Number(form.currentValue) < 0)) {
            setFormError('Enter a target greater than zero and a current value of zero or more.');
            return;
        }
        setSaving(true);
        setFormError('');
        try {
            if (modal === 'goal') {
                const payload = { title: form.title.trim(), description: form.description.trim(), category: form.category.trim(), status: form.status, targetDate: form.targetDate || null };
                if (editingItem) {
                    const updated = await updateGoal(editingItem.id, payload);
                    setGoals((current) => current.map((goal) => goal.id === updated.id ? { ...goal, ...updated } : goal));
                } else {
                    const created = await createGoal(payload);
                    setGoals((current) => [{ ...created, keyResults: [] }, ...current]);
                }
            } else if (modal === 'habit') {
                const payload = { name: form.name.trim(), description: form.description.trim(), category: form.category.trim(), targetDaysPerWeek: Number(form.targetDaysPerWeek), preferredTime: form.preferredTime ? `${form.preferredTime}:00` : null, estimatedDurationMinutes: form.estimatedDurationMinutes === '' ? null : Number(form.estimatedDurationMinutes), scheduledDays: form.scheduledDays, active: Boolean(form.active) };
                if (editingItem) {
                    const updated = await updateHabit(editingItem.id, payload);
                    setHabits((current) => current.map((habit) => habit.id === updated.id ? { ...habit, ...updated } : habit));
                } else {
                    const created = await createHabit(payload);
                    setHabits((current) => [{ ...created, completions: [] }, ...current]);
                }
            } else {
                const payload = { title: form.title.trim(), currentValue: Number(form.currentValue), targetValue: Number(form.targetValue), unit: form.unit.trim() };
                if (editingItem) {
                    const updated = await updateKeyResult(parentGoal.id, editingItem.id, payload);
                    setGoals((current) => current.map((goal) => goal.id === parentGoal.id ? { ...goal, keyResults: goal.keyResults.map((item) => item.id === updated.id ? updated : item) } : goal));
                } else {
                    const created = await createKeyResult(parentGoal.id, payload);
                    setGoals((current) => current.map((goal) => goal.id === parentGoal.id ? { ...goal, keyResults: [...goal.keyResults, created] } : goal));
                }
            }
            setModal(null);
        } catch (saveFailure) {
            setFormError(saveFailure.message || 'Could not save this record.');
        } finally {
            setSaving(false);
        }
    };

    const removeGoal = async (goal) => {
        if (!window.confirm(`Delete “${goal.title}” and its ${goal.keyResults.length} key result(s)?`)) return;
        setError('');
        try {
            await deleteGoal(goal.id);
            setGoals((current) => current.filter((item) => item.id !== goal.id));
        } catch (failure) { setError(failure.message || 'Could not delete this goal.'); }
    };

    const removeKeyResult = async (goal, item) => {
        if (!window.confirm(`Delete key result “${item.title}”?`)) return;
        setError('');
        try {
            await deleteKeyResult(goal.id, item.id);
            setGoals((current) => current.map((entry) => entry.id === goal.id ? { ...entry, keyResults: entry.keyResults.filter((result) => result.id !== item.id) } : entry));
        } catch (failure) { setError(failure.message || 'Could not delete this key result.'); }
    };

    const removeHabit = async (habit) => {
        if (!window.confirm(`Delete “${habit.name}” and its completion history?`)) return;
        setError('');
        try {
            await deleteHabit(habit.id);
            setHabits((current) => current.filter((item) => item.id !== habit.id));
        } catch (failure) { setError(failure.message || 'Could not delete this habit.'); }
    };

    const toggleCompletion = async (habit, day) => {
        const completionDate = dateKey(day);
        const pendingKey = `${habit.id}:${completionDate}`;
        if (pendingDays.has(pendingKey)) return;
        setPendingDays((current) => new Set(current).add(pendingKey));
        setError('');
        try {
            const existing = (habit.completions || []).find((item) => item.completionDate === completionDate);
            if (existing) {
                await deleteHabitCompletion(habit.id, existing.id);
                setHabits((current) => current.map((entry) => entry.id === habit.id ? { ...entry, completions: entry.completions.filter((item) => item.id !== existing.id) } : entry));
            } else {
                const created = await createHabitCompletion(habit.id, { completionDate, note: '' });
                setHabits((current) => current.map((entry) => entry.id === habit.id ? { ...entry, completions: [...entry.completions, created] } : entry));
            }
        } catch (failure) {
            setError(failure.message || 'Could not update habit completion.');
        } finally {
            setPendingDays((current) => { const next = new Set(current); next.delete(pendingKey); return next; });
        }
    };

    const modalTitle = modal === 'goal' ? (editingItem ? 'Edit goal' : 'New strategic goal') : modal === 'habit' ? (editingItem ? 'Edit routine' : 'Create routine') : (editingItem ? 'Edit key result' : 'Add key result');

    return (
        <div className="goals-habits-page">
            <header className="gh-page-header">
                <div>
                    <p className="eyebrow">YOUR WORKSPACE <span aria-hidden="true">/</span> GOALS &amp; HABITS</p>
                    <h1>Goals &amp; Habit Mastery</h1>
                    <p>Build routines and make steady progress toward measurable goals.</p>
                </div>
                <div className="gh-header-actions">
                    <button type="button" className="gh-secondary-button" onClick={() => setAuditOpen((open) => !open)}><History size={15} /> {auditOpen ? 'Close history' : 'Habit history'}</button>
                    <button type="button" className="gh-secondary-button" onClick={() => showModal('goal')}><Flag size={15} /> New goal</button>
                    <button type="button" className="gh-primary-button" onClick={() => showModal('habit')}><Plus size={16} /> Create routine</button>
                    <button type="button" className="gh-auto-align-button" onClick={() => navigate('/timetable', { state: { autoGenerateTimetable: true } })} title="Generate today's plan with your saved habits"><Sparkles size={15} /> Auto-align</button>
                </div>
            </header>

            <section className="gh-summary-grid" aria-label="Goals and habits summary">
                <article className="gh-summary-card"><span>Habit consistency this week</span><div><strong>{weekConsistency}%</strong><small>{weekDone} of {weekTarget} weekly target completions</small></div><div className="gh-summary-track"><i style={{ width: `${weekConsistency}%` }} /></div></article>
                <article className="gh-summary-card"><span>Active goals</span><div><strong>{activeGoals.length}</strong><small>{goals.length} total goals · {goals.reduce((n, goal) => n + goal.keyResults.length, 0)} key results</small></div><Target size={18} /></article>
                <article className="gh-summary-card"><span>Habits completed today</span><div><strong>{completedToday}<small> / {activeHabits.length}</small></strong><small>Best current streak: {bestStreak} {bestStreak === 1 ? 'day' : 'days'}</small></div><Flame size={18} /></article>
            </section>

            {error && <div className="gh-error" role="alert"><AlertCircle size={17} /><span>{error}</span><button type="button" onClick={() => loadAll({ refresh: true })}>Retry</button></div>}

            {auditOpen && <section className="gh-audit-panel"><div><History size={17} /><h2>Recent habit history</h2></div>{auditEntries.length ? <ul>{auditEntries.map((entry) => <li key={`${entry.habitId}-${entry.id}`}><Check size={14} /><strong>{entry.habitName}</strong><time>{formatDate(entry.completionDate)}</time>{entry.note && <span>{entry.note}</span>}</li>)}</ul> : <p>No habit completions have been recorded yet.</p>}</section>}

            <div className="gh-main-grid">
                <main className="gh-primary-column">
                    <section className="gh-panel gh-habits-panel">
                        <header className="gh-panel-heading"><div><p className="gh-section-label">WEEKLY FLOW</p><h2>Habit matrix</h2><p>Mark the days you completed each routine. Completions are saved to your account.</p></div><button type="button" className="gh-icon-button" onClick={() => loadAll({ refresh: true })} disabled={refreshing} aria-label="Refresh goals and habits"><RefreshCw size={16} /></button></header>
                        <div className="gh-panel-toolbar"><div className="gh-filter-tabs" role="group" aria-label="Filter habits by category"><button type="button" className={habitCategory === 'ALL' ? 'active' : ''} onClick={() => setHabitCategory('ALL')}>All habits <span>{habits.length}</span></button>{habitCategories.map((category) => <button type="button" key={category} className={habitCategory === category ? 'active' : ''} onClick={() => setHabitCategory(category)}>{category}</button>)}</div><span className="gh-week-label">{weekDates[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – {weekDates[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></div>
                        <div className="gh-habit-table" role="table" aria-label="Habit completion by day">
                            <div className="gh-habit-table-head" role="row"><span role="columnheader">Routine</span><span role="columnheader">Target</span>{weekLabels.map((day, index) => <span role="columnheader" className={dateKey(weekDates[index]) === today ? 'today' : ''} key={day}>{day}</span>)}<span role="columnheader">Streak</span><span role="columnheader">Actions</span></div>
                            {loading ? <div className="gh-loading" role="status"><span className="loading-spinner" /> Loading goals and habits…</div> : !visibleHabits.length ? <div className="gh-empty"><CircleCheck size={23} /><strong>{habits.length ? 'No routines in this category.' : 'No routines yet.'}</strong><p>{habits.length ? 'Choose another category to see your routines.' : 'Create a routine to start recording real completion history.'}</p>{!habits.length && <button type="button" className="gh-primary-button" onClick={() => showModal('habit')}><Plus size={15} /> Create routine</button>}</div> : visibleHabits.map((habit) => {
                                const streak = habitStreak(habit.completions);
                                return <div className={`gh-habit-row${habit.active ? '' : ' inactive'}`} role="row" key={habit.id}>
                                    <div className="gh-habit-name" role="cell"><span className="gh-habit-mark"><Check size={13} /></span><div><strong>{habit.name}</strong><small>{habit.category || 'Uncategorized'}{habit.preferredTime ? ` · ${habit.preferredTime.slice(0, 5)}` : ''}{habit.estimatedDurationMinutes ? ` · ${habit.estimatedDurationMinutes} min` : ''}</small></div></div>
                                    <span className="gh-habit-target" role="cell">{habit.targetDaysPerWeek}/wk</span>
                                    {weekDates.map((day) => {
                                        const value = dateKey(day);
                                        const completion = (habit.completions || []).find((item) => item.completionDate === value);
                                        const pendingKey = `${habit.id}:${value}`;
                                        return <button type="button" role="cell" key={value} className={`gh-day-toggle${completion ? ' completed' : ''}${value === today ? ' is-today' : ''}${value > today ? ' future' : ''}`} aria-label={`${completion ? 'Remove' : 'Mark'} ${habit.name} ${weekLabels[(day.getDay() + 6) % 7]} completion`} aria-pressed={Boolean(completion)} disabled={!habit.active || value > today || pendingDays.has(pendingKey)} onClick={() => toggleCompletion(habit, day)} title={value > today ? 'Future days cannot be marked complete' : formatDate(value)}>{completion ? <Check size={13} /> : <span />}</button>;
                                    })}
                                    <span className="gh-streak" role="cell"><Flame size={13} /> {streak}d</span>
                                    <div className="gh-habit-actions" role="cell"><button type="button" aria-label={`Edit ${habit.name}`} title="Edit routine" onClick={() => showModal('habit', habit)}><Pencil size={14} /></button><button type="button" aria-label={`Delete ${habit.name}`} title="Delete routine" onClick={() => removeHabit(habit)}><Trash2 size={14} /></button></div>
                                </div>;
                            })}
                        </div>
                        {!!visibleHabits.length && <button type="button" className="gh-add-inline" onClick={() => showModal('habit')}><Plus size={15} /> Add a routine</button>}
                    </section>

                    <section className="gh-panel gh-goals-panel">
                        <header className="gh-panel-heading"><div><p className="gh-section-label">MEASURABLE OBJECTIVES</p><h2>Goals &amp; key results</h2><p>Progress is calculated from the values you record for each key result.</p></div><button type="button" className="gh-primary-button" onClick={() => showModal('goal')}><Plus size={15} /> New goal</button></header>
                        <div className="gh-filter-tabs gh-goal-tabs" role="group" aria-label="Filter goals by category"><button type="button" className={goalCategory === 'ALL' ? 'active' : ''} onClick={() => setGoalCategory('ALL')}>All goals <span>{goals.length}</span></button>{goalCategories.map((category) => <button type="button" key={category} className={goalCategory === category ? 'active' : ''} onClick={() => setGoalCategory(category)}>{category}</button>)}</div>
                        {loading ? null : !visibleGoals.length ? <div className="gh-empty gh-goals-empty"><Flag size={23} /><strong>{goals.length ? 'No goals in this category.' : 'No goals yet.'}</strong><p>{goals.length ? 'Choose another category or add a goal in this one.' : 'Set a measurable goal, then add key results to track its progress.'}</p>{!goals.length && <button type="button" className="gh-primary-button" onClick={() => showModal('goal')}><Plus size={15} /> Create a goal</button>}</div> : <div className="gh-goal-list">{visibleGoals.map((goal) => {
                            const progress = goalProgress(goal.keyResults);
                            return <article className="gh-goal-card" key={goal.id}>
                                <div className="gh-goal-card-head"><span className={`gh-goal-status gh-goal-status-${goal.status.toLowerCase().replaceAll('_', '-')}`}>{titleCase(goal.status)}</span><span className="gh-goal-meta">{goal.category || 'Uncategorized'}{goal.targetDate ? ` · Target ${formatDate(goal.targetDate)}` : ''}</span><div className="gh-goal-actions"><button type="button" aria-label={`Edit ${goal.title}`} onClick={() => showModal('goal', goal)}><Pencil size={14} /></button><button type="button" aria-label={`Delete ${goal.title}`} onClick={() => removeGoal(goal)}><Trash2 size={14} /></button></div></div>
                                <div className="gh-goal-title-row"><div><h3>{goal.title}</h3><p>{goal.description || 'No description added.'}</p></div><strong className="gh-goal-progress-value">{progress == null ? '—' : `${progress}%`}<small>{progress == null ? 'Add a key result' : 'calculated progress'}</small></strong></div>
                                {progress != null && <div className="gh-goal-progress-track"><span style={{ width: `${progress}%` }} /></div>}
                                <div className="gh-key-results">{goal.keyResults.map((item) => {
                                    const pct = Math.min(100, Math.max(0, Math.round(Number(item.currentValue) / Number(item.targetValue) * 100)));
                                    return <div className="gh-key-result" key={item.id}><div className="gh-key-result-copy"><span className="gh-key-result-icon"><Check size={12} /></span><div><strong>{item.title}</strong><small>{Number(item.currentValue)} / {Number(item.targetValue)} {item.unit}</small></div></div><div className="gh-key-result-meter"><span style={{ width: `${pct}%` }} /></div><b>{pct}%</b><div className="gh-key-result-actions"><button type="button" aria-label={`Edit ${item.title}`} title="Update progress" onClick={() => showModal('keyResult', item, goal)}><Pencil size={13} /></button><button type="button" aria-label={`Delete ${item.title}`} title="Delete key result" onClick={() => removeKeyResult(goal, item)}><Trash2 size={13} /></button></div></div>;
                                })}</div>
                                <button type="button" className="gh-add-inline" onClick={() => showModal('keyResult', null, goal)}><Plus size={14} /> Add key result</button>
                            </article>;
                        })}</div>}
                    </section>
                </main>

                <aside className="gh-side-column" aria-label="Goals and habits overview">
                    <section className="gh-side-card"><div className="gh-side-card-heading"><div><CalendarDays size={17} /><h2>This week</h2></div><span>{weekDates[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – {weekDates[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></div><div className="gh-week-bars">{weekDates.map((day, index) => {
                        const key = dateKey(day);
                        const count = habits.reduce((sum, habit) => sum + ((habit.completions || []).some((item) => item.completionDate === key) ? 1 : 0), 0);
                        const max = Math.max(1, activeHabits.length);
                        return <div key={key} title={`${count} completions`}><span style={{ height: `${Math.max(5, Math.round(count / max * 100))}%` }} className={count ? 'has-completion' : ''} /><small>{weekLabels[index][0]}</small></div>;
                    })}</div><p className="gh-side-note">{weekDone} completion records against {weekTarget} target days this week.</p></section>
                    <section className="gh-side-card"><div className="gh-side-card-heading"><div><Flag size={17} /><h2>Next goal target</h2></div></div>{upcomingGoal ? <div className="gh-upcoming-goal"><strong>{upcomingGoal.title}</strong><span>{formatDate(upcomingGoal.targetDate)}</span><small>{upcomingGoal.keyResults.length} key results · {goalProgress(upcomingGoal.keyResults) == null ? 'progress not set' : `${goalProgress(upcomingGoal.keyResults)}% progress`}</small></div> : <p className="gh-side-note">No upcoming goal target dates have been set.</p>}</section>
                    <section className="gh-side-card gh-honesty-card"><Sparkles size={17} /><h2>Connected to your records</h2><p>Habit streaks and goal progress use saved completion dates and key-result values. Scheduled habits are reserved in your generated timetable.</p></section>
                </aside>
            </div>

            {modal && <div className="gh-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModal(null); }}><section className="gh-modal" role="dialog" aria-modal="true" aria-labelledby="gh-modal-title"><header><div><p className="gh-section-label">GOALS &amp; HABITS</p><h2 id="gh-modal-title">{modalTitle}</h2></div><button type="button" className="gh-icon-button" aria-label="Close form" onClick={() => setModal(null)} disabled={saving}><X size={18} /></button></header><form onSubmit={saveRecord} noValidate>
                {modal === 'goal' && <><label htmlFor="gh-goal-title">Goal title</label><input id="gh-goal-title" name="title" value={form.title} onChange={changeForm} maxLength={150} autoFocus placeholder="What do you want to achieve?" /><label htmlFor="gh-goal-description">Description <span>Optional</span></label><textarea id="gh-goal-description" name="description" value={form.description} onChange={changeForm} maxLength={1000} rows={3} placeholder="Add context for this goal…" /><div className="gh-form-grid"><div><label htmlFor="gh-goal-category">Category <span>Optional</span></label><input id="gh-goal-category" name="category" value={form.category} onChange={changeForm} maxLength={60} placeholder="Personal, learning…" /></div><div><label htmlFor="gh-goal-status">Status</label><select id="gh-goal-status" name="status" value={form.status} onChange={changeForm}>{goalStatuses.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}</select></div></div><label htmlFor="gh-goal-date">Target date <span>Optional</span></label><input id="gh-goal-date" type="date" name="targetDate" value={form.targetDate} onChange={changeForm} /></>}
                {modal === 'habit' && <><label htmlFor="gh-habit-name">Routine name</label><input id="gh-habit-name" name="name" value={form.name} onChange={changeForm} maxLength={120} autoFocus placeholder="What routine do you want to build?" /><label htmlFor="gh-habit-description">Description <span>Optional</span></label><textarea id="gh-habit-description" name="description" value={form.description} onChange={changeForm} maxLength={500} rows={3} placeholder="Add a reminder or detail…" /><div className="gh-form-grid"><div><label htmlFor="gh-habit-category">Category <span>Optional</span></label><input id="gh-habit-category" name="category" value={form.category} onChange={changeForm} maxLength={60} placeholder="Focus, wellbeing…" /></div><div><label htmlFor="gh-habit-target">Days per week</label><select id="gh-habit-target" name="targetDaysPerWeek" value={form.targetDaysPerWeek} onChange={changeForm}>{[1, 2, 3, 4, 5, 6, 7].map((days) => <option key={days} value={days}>{days} {days === 1 ? 'day' : 'days'}</option>)}</select></div></div><label htmlFor="gh-habit-time">Preferred time <span>Optional</span></label><input id="gh-habit-time" type="time" name="preferredTime" value={form.preferredTime} onChange={changeForm} /><div className="gh-form-grid"><div><label htmlFor="gh-habit-duration">Time needed <span>Optional</span></label><input id="gh-habit-duration" type="number" name="estimatedDurationMinutes" value={form.estimatedDurationMinutes} onChange={changeForm} min="5" max="1440" step="5" placeholder="30" /></div><div className="gh-schedule-days"><span>Schedule on <span>Optional</span></span><div role="group" aria-label="Days to schedule this habit">{weekLabels.map((label, index) => <button type="button" key={scheduleDays[index]} className={form.scheduledDays.includes(scheduleDays[index]) ? 'selected' : ''} aria-pressed={form.scheduledDays.includes(scheduleDays[index])} onClick={() => toggleScheduleDay(scheduleDays[index])}>{label}</button>)}</div></div></div><p className="gh-schedule-hint">The timetable uses selected days, preferred time, and duration to reserve this routine.</p><label className="gh-active-toggle"><input type="checkbox" name="active" checked={form.active} onChange={changeForm} /> Active routine</label></>}
                {modal === 'keyResult' && <><p className="gh-form-context">For goal: <strong>{parentGoal?.title}</strong></p><label htmlFor="gh-kr-title">Key result</label><input id="gh-kr-title" name="title" value={form.title} onChange={changeForm} maxLength={180} autoFocus placeholder="A measurable result" /><div className="gh-form-grid gh-three-fields"><div><label htmlFor="gh-kr-current">Current value</label><input id="gh-kr-current" type="number" name="currentValue" min="0" step="0.01" value={form.currentValue} onChange={changeForm} /></div><div><label htmlFor="gh-kr-target">Target value</label><input id="gh-kr-target" type="number" name="targetValue" min="0.01" step="0.01" value={form.targetValue} onChange={changeForm} /></div><div><label htmlFor="gh-kr-unit">Unit</label><input id="gh-kr-unit" name="unit" value={form.unit} onChange={changeForm} maxLength={30} placeholder="items" /></div></div></>}
                {formError && <p className="form-error" role="alert">{formError}</p>}<footer><button type="button" className="gh-cancel-button" onClick={() => setModal(null)} disabled={saving}>Cancel</button><button type="submit" className="gh-primary-button" disabled={saving}>{saving ? 'Saving…' : modal === 'keyResult' ? 'Save key result' : modal === 'goal' ? (editingItem ? 'Save goal' : 'Create goal') : (editingItem ? 'Save routine' : 'Create routine')}</button></footer>
            </form></section></div>}
        </div>
    );
}

export default GoalsHabits;
