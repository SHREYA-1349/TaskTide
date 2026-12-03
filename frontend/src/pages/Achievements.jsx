import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Award,
    Check,
    CircleAlert,
    Clock3,
    Flame,
    Footprints,
    Goal,
    LockKeyhole,
    Medal,
    RefreshCw,
    Sparkles,
    Star,
    Target,
    Trophy,
    Waves,
} from 'lucide-react';
import { getAchievementOverview } from '../api/achievements';
import './Achievements.css';

const filters = [
    { id: 'all', label: 'All' },
    { id: 'unlocked', label: 'Unlocked' },
    { id: 'progress', label: 'In progress' },
    { id: 'locked', label: 'Locked' },
    { id: 'untracked', label: 'Not tracked' },
];
const EMPTY_MILESTONES = [];

const milestoneIcons = {
    FIRST_STEP: Footprints,
    WEEK_WARRIOR: Flame,
    TASK_MASTER: Check,
    GOAL_CRUSHER: Target,
    CENTURY_CLUB: Medal,
    DEEP_WORK_PIONEER: Clock3,
    TIMETABLE_VIRTUOSO: Waves,
    SPRINT_FINISHER: Goal,
    MORNING_ANCHOR: Star,
    ZERO_OVERDUE_WEEK: Award,
};

function formatDate(value) {
    if (!value) return '';
    return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
        month: 'short', day: 'numeric', year: 'numeric',
    });
}

function formatTimestamp(value) {
    if (!value) return '';
    return new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function getMilestoneFilter(milestone) {
    if (!milestone.trackingAvailable) return 'untracked';
    if (milestone.unlocked) return 'unlocked';
    if (milestone.progress > 0) return 'progress';
    return 'locked';
}

function MilestoneCard({ milestone }) {
    const Icon = milestoneIcons[milestone.code] || Trophy;
    const progressPercent = milestone.target > 0 ? Math.min(100, (milestone.progress / milestone.target) * 100) : 0;
    const state = getMilestoneFilter(milestone);

    return (
        <article className={`achievement-card achievement-card-${state}`}>
            <div className="achievement-card-topline">
                <span className="achievement-icon"><Icon size={22} aria-hidden="true" /></span>
                <span className={`achievement-state achievement-state-${state}`}>
                    {state === 'unlocked' ? <Check size={12} aria-hidden="true" /> : null}
                    {state === 'untracked' ? <CircleAlert size={12} aria-hidden="true" /> : null}
                    {state === 'unlocked' ? 'Unlocked' : state === 'untracked' ? 'Not tracked' : state === 'progress' ? 'In progress' : <><LockKeyhole size={11} aria-hidden="true" /> Locked</>}
                </span>
            </div>
            <div className="achievement-card-copy">
                <h3>{milestone.title}</h3>
                <p>{milestone.description}</p>
                {milestone.unavailableReason ? <p className="achievement-unavailable-note">{milestone.unavailableReason}</p> : null}
            </div>
            <div className="achievement-card-progress">
                <div className="achievement-progress-label">
                    <span>{milestone.unlocked ? `Unlocked ${formatDate(milestone.unlockedOn)}` : state === 'untracked' ? 'Progress unavailable' : 'Milestone progress'}</span>
                    <strong>{milestone.trackingAvailable ? `${milestone.progress}/${milestone.target}` : '—'}</strong>
                </div>
                <div className="achievement-progress-track" aria-label={milestone.trackingAvailable ? `${milestone.progress} of ${milestone.target}` : 'Progress is not tracked'}>
                    <span style={{ width: `${progressPercent}%` }} />
                </div>
            </div>
        </article>
    );
}

function Achievements() {
    const [overview, setOverview] = useState(null);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [today] = useState(() => new Date());

    const loadOverview = useCallback(async (refresh = false) => {
        if (refresh) {
            setLoading(true);
            setError('');
        }
        try {
            setOverview(await getAchievementOverview());
        } catch (loadError) {
            setError(loadError.message || 'Could not load achievement progress.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let mounted = true;
        getAchievementOverview()
            .then((result) => { if (mounted) setOverview(result); })
            .catch((loadError) => { if (mounted) setError(loadError.message || 'Could not load achievement progress.'); })
            .finally(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
    }, []);

    const milestones = overview?.milestones || EMPTY_MILESTONES;
    const visibleMilestones = useMemo(() => filter === 'all'
        ? milestones
        : milestones.filter((milestone) => getMilestoneFilter(milestone) === filter), [filter, milestones]);
    const filterCounts = useMemo(() => Object.fromEntries(filters.map(({ id }) => [
        id,
        id === 'all' ? milestones.length : milestones.filter((item) => getMilestoneFilter(item) === id).length,
    ])), [milestones]);

    const activityDates = new Set((overview?.ledger || []).map((entry) => entry.activityDate));
    const weekDays = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() - (6 - index));
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        return { key, letter: date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 1), active: activityDates.has(key), today: index === 6 };
    });

    return (
        <div className="achievements-page">
            <header className="achievements-page-header">
                <div>
                    <div className="achievements-eyebrow"><Trophy size={15} aria-hidden="true" /> YOUR PROGRESS</div>
                    <h1>Achievements</h1>
                    <p>Every completed task, habit, and goal moves your progress forward.</p>
                </div>
                <button className="achievements-refresh" type="button" onClick={() => loadOverview(true)} disabled={loading} aria-label="Refresh achievement progress">
                    <RefreshCw size={16} className={loading ? 'achievements-refresh-spinning' : ''} />
                    <span>Refresh</span>
                </button>
            </header>

            {error ? <div className="achievements-error" role="alert"><CircleAlert size={17} /><span>{error}</span><button type="button" onClick={() => loadOverview(true)}>Try again</button></div> : null}

            {loading && !overview ? <div className="achievements-loading" role="status">Loading your progress…</div> : null}

            {overview ? <>
                <section className="achievement-overview-grid" aria-label="Experience overview">
                    <article className="achievement-level-panel">
                        <div className="achievement-level-top">
                            <div>
                                <span className="achievement-label">CURRENT MOMENTUM</span>
                                <h2>Level {overview.level}</h2>
                                <p>Keep building steady progress, one action at a time.</p>
                            </div>
                            <span className="achievement-level-emblem"><Sparkles size={23} /></span>
                        </div>
                        <div className="achievement-xp-line"><strong>{overview.xpIntoLevel} <span>XP</span></strong><span>{overview.xpToNextLevel} XP to next level</span></div>
                        <div className="achievement-level-track" role="progressbar" aria-label="Progress to next level" aria-valuemin="0" aria-valuemax="100" aria-valuenow={overview.xpIntoLevel}>
                            <span style={{ width: `${overview.xpIntoLevel}%` }} />
                        </div>
                        <div className="achievement-level-foot"><span>Level {overview.level}</span><span>{overview.totalXp} total XP</span><span>Level {overview.level + 1}</span></div>
                    </article>

                    <article className="achievement-streak-panel">
                        <div className="achievement-side-panel-heading"><span className="achievement-small-icon streak"><Flame size={17} /></span><span>Activity rhythm</span></div>
                        <div className="achievement-streak-value">{overview.currentActivityStreak}<small> day{overview.currentActivityStreak === 1 ? '' : 's'}</small></div>
                        <p>Consecutive days earning XP</p>
                        <div className="achievement-week-track" aria-label="Recent XP activity by day">
                            {weekDays.map((day) => <div key={day.key} className="achievement-week-cell">
                                <span>{day.letter}</span>
                                <i className={`${day.active ? 'is-active' : ''} ${day.today ? 'is-today' : ''}`} title={`${day.key}${day.active ? ': XP earned' : ': no XP recorded'}`}>
                                    {day.active ? <Check size={13} /> : null}
                                </i>
                            </div>)}
                        </div>
                    </article>
                </section>

                <section className="achievement-stat-grid" aria-label="Earned progress">
                    <article className="achievement-stat-card"><span>Total XP earned</span><strong>{overview.totalXp}</strong><small>Level {overview.level} progress</small></article>
                    <article className="achievement-stat-card"><span>Tasks completed</span><strong>{overview.completedTaskAwards}</strong><small>+10 XP per task</small></article>
                    <article className="achievement-stat-card"><span>Habit check-ins</span><strong>{overview.habitCompletionAwards}</strong><small>+5 XP per completion</small></article>
                    <article className="achievement-stat-card"><span>Goals completed</span><strong>{overview.completedGoalAwards}</strong><small>+25 XP per goal</small></article>
                </section>

                <section className="achievement-catalog-section">
                    <div className="achievement-catalog-heading">
                        <div>
                            <div className="achievements-eyebrow"><Medal size={15} aria-hidden="true" /> TROPHY REGISTRY</div>
                            <h2>Milestone catalog</h2>
                            <p>Milestones reflect activity recorded by Task Tide.</p>
                        </div>
                        <div className="achievement-filter-list" role="tablist" aria-label="Filter milestones">
                            {filters.map(({ id, label }) => <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? 'is-selected' : ''} onClick={() => setFilter(id)}>
                                {label}<span>{filterCounts[id] || 0}</span>
                            </button>)}
                        </div>
                    </div>

                    {visibleMilestones.length ? <div className="achievement-card-grid">
                        {visibleMilestones.map((milestone) => <MilestoneCard key={milestone.code} milestone={milestone} />)}
                    </div> : <div className="achievement-empty-filter">No milestones in this group yet.</div>}
                </section>

                <section className="achievement-ledger-panel">
                    <div className="achievement-ledger-heading">
                        <div><div className="achievements-eyebrow"><Clock3 size={15} aria-hidden="true" /> RECENT ACTIVITY</div><h2>XP ledger</h2></div>
                        <span>{overview.ledger.length} recent award{overview.ledger.length === 1 ? '' : 's'}</span>
                    </div>
                    {overview.ledger.length ? <div className="achievement-ledger-list">
                        {overview.ledger.map((entry) => <div className="achievement-ledger-row" key={entry.id}>
                            <span className="achievement-ledger-icon"><Sparkles size={16} /></span>
                            <div className="achievement-ledger-copy"><strong>{entry.description}</strong><small>{entry.sourceType.replaceAll('_', ' ').toLowerCase()} · {formatTimestamp(entry.awardedAt)}</small></div>
                            <span className="achievement-ledger-xp">+{entry.xpAmount} XP</span>
                        </div>)}
                    </div> : <div className="achievement-ledger-empty">Your earned XP will appear here as you complete tasks, habits, and goals.</div>}
                </section>
            </> : null}
        </div>
    );
}

export default Achievements;
