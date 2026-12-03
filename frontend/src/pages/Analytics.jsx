import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    AlertCircle,
    ArrowDownRight,
    ArrowUpRight,
    CalendarDays,
    CheckCircle2,
    CircleAlert,
    CircleCheck,
    Clock3,
    Flame,
    FolderKanban,
    RefreshCw,
    Sparkles,
    Target,
    Timer,
    TrendingUp,
} from 'lucide-react';
import { getAnalyticsSummary } from '../api/analytics';
import './Analytics.css';

const rangeOptions = [7, 30, 90];

function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function makeDateRange(days) {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days + 1);
    return { days, from: dateKey(start), to: dateKey(end) };
}

function formatRange(from, to) {
    const start = new Date(`${from}T00:00:00`);
    const end = new Date(`${to}T00:00:00`);
    return `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

function formatMinutes(minutes) {
    if (!minutes) return '0 min';
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (hours && remainder) return `${hours}h ${remainder}m`;
    if (hours) return `${hours}h`;
    return `${remainder} min`;
}

function titleCase(value = '') {
    return value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function ActivityChart({ days }) {
    const visibleDays = days.slice(-14);
    const maxValue = Math.max(1, ...visibleDays.flatMap((day) => [day.taskCompletions, day.habitCompletions]));
    const chartX = (index) => visibleDays.length < 2 ? 350 : 40 + (index * 620) / (visibleDays.length - 1);
    const chartY = (value) => 186 - (value / maxValue) * 145;
    const taskPoints = visibleDays.map((day, index) => `${chartX(index)},${chartY(day.taskCompletions)}`).join(' ');
    const habitPoints = visibleDays.map((day, index) => `${chartX(index)},${chartY(day.habitCompletions)}`).join(' ');

    if (!visibleDays.length) return <div className="analytics-empty-chart">Activity will appear here when saved records fall in this date range.</div>;

    return <div className="analytics-chart-wrap">
        <svg className="analytics-line-chart" viewBox="0 0 700 220" role="img" aria-label="Daily completed tasks and habit completions for the selected period">
            {[0, 1, 2, 3].map((line) => {
                const y = 41 + line * 48;
                return <line key={line} x1="40" x2="660" y1={y} y2={y} className="analytics-grid-line" />;
            })}
            <polyline points={taskPoints} className="analytics-chart-line analytics-task-line" />
            <polyline points={habitPoints} className="analytics-chart-line analytics-habit-line" />
            {visibleDays.map((day, index) => <g key={day.date}>
                <circle cx={chartX(index)} cy={chartY(day.taskCompletions)} r="3.5" className="analytics-task-point"><title>{`${day.date}: ${day.taskCompletions} task completions`}</title></circle>
                <circle cx={chartX(index)} cy={chartY(day.habitCompletions)} r="3.5" className="analytics-habit-point"><title>{`${day.date}: ${day.habitCompletions} habit completions`}</title></circle>
            </g>)}
        </svg>
        <div className="analytics-chart-dates"><span>{visibleDays[0].date}</span><span>{visibleDays[Math.floor((visibleDays.length - 1) / 2)].date}</span><span>{visibleDays.at(-1).date}</span></div>
    </div>;
}

function ActivityHeatmap({ days }) {
    const visibleDays = days.slice(-35);
    const maxCount = Math.max(1, ...visibleDays.map((day) => day.taskCompletions + day.habitCompletions));
    return <div className="analytics-heatmap" role="img" aria-label="Daily task and habit completion activity, with darker cells showing more completions">
        {visibleDays.map((day) => {
            const count = day.taskCompletions + day.habitCompletions;
            const intensity = count === 0 ? 0 : Math.min(4, Math.ceil((count / maxCount) * 4));
            return <span key={day.date} className={`analytics-heat-cell analytics-heat-${intensity}`} title={`${day.date}: ${day.taskCompletions} tasks, ${day.habitCompletions} habits`} />;
        })}
    </div>;
}

function buildInsights(summary) {
    const insights = [];
    if (summary.tasks.overdueOpen > 0) {
        insights.push({ icon: CircleAlert, tone: 'attention', title: 'Review overdue work', detail: `${summary.tasks.overdueOpen} open task${summary.tasks.overdueOpen === 1 ? ' is' : 's are'} overdue as of ${summary.to}.` });
    }
    if (summary.completedTasksWithoutTimestamp > 0) {
        insights.push({ icon: Clock3, tone: 'neutral', title: 'Some history has no date', detail: `${summary.completedTasksWithoutTimestamp} already-completed task${summary.completedTasksWithoutTimestamp === 1 ? '' : 's'} predate completion-date tracking and aren’t included in the trend.` });
    }
    if (summary.goals.active > 0 && summary.goals.keyResults === 0) {
        insights.push({ icon: Target, tone: 'neutral', title: 'Add measurable milestones', detail: `${summary.goals.active} active goal${summary.goals.active === 1 ? '' : 's'} have no key results to measure progress yet.` });
    }
    if (summary.habits.active === 0) {
        insights.push({ icon: Flame, tone: 'neutral', title: 'No active habits recorded', detail: 'Create or activate a habit to include saved consistency records in this report.' });
    }
    if (insights.length === 0) {
        insights.push({ icon: CircleCheck, tone: 'positive', title: 'No follow-up flags from current records', detail: 'This summary found no overdue open tasks, undated legacy completions, or active goals without key results.' });
    }
    return insights;
}

function Analytics() {
    const [period, setPeriod] = useState(() => makeDateRange(30));
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let active = true;
        getAnalyticsSummary(period.from, period.to).then((result) => {
            if (!result?.tasks || !Array.isArray(result.dailyActivity)) throw new Error('The Analytics service returned an unexpected response.');
            if (active) setSummary(result);
        }).catch((failure) => {
            if (active) setError(failure.message || 'Could not load analytics.');
        }).finally(() => {
            if (active) {
                setLoading(false);
                setRefreshing(false);
            }
        });
        return () => { active = false; };
    }, [period, reloadKey]);

    const insights = useMemo(() => summary ? buildInsights(summary) : [], [summary]);
    const changePeriod = (event) => {
        setLoading(true);
        setError('');
        setPeriod(makeDateRange(Number(event.target.value)));
    };
    const refresh = useCallback(() => {
        setRefreshing(true);
        setError('');
        setReloadKey((current) => current + 1);
    }, []);

    const activityTotals = summary?.dailyActivity.reduce((totals, day) => ({
        tasks: totals.tasks + day.taskCompletions,
        habits: totals.habits + day.habitCompletions,
    }), { tasks: 0, habits: 0 }) || { tasks: 0, habits: 0 };

    return <div className="analytics-page">
        <div className="analytics-breadcrumb"><span>My Workspace</span><span>/</span><strong>Analytics</strong></div>
        <header className="analytics-heading">
            <div><p className="analytics-eyebrow">PRODUCTIVITY ANALYTICS</p><h1>Productivity &amp; Flow Analytics</h1><p>Review saved task, project, goal, and habit activity for your workspace.</p></div>
            <div className="analytics-heading-actions">
                <label className="analytics-period"><CalendarDays size={17} /><span className="sr-only">Report period</span><select value={period.days} onChange={changePeriod}>{rangeOptions.map((days) => <option key={days} value={days}>Last {days} days</option>)}</select></label>
                <button type="button" className="analytics-refresh" onClick={refresh} disabled={loading || refreshing} aria-label="Refresh analytics" title="Refresh analytics"><RefreshCw size={16} className={refreshing ? 'analytics-spinning' : ''} /></button>
            </div>
        </header>
        {summary && <p className="analytics-range-label">Showing {formatRange(summary.from, summary.to)}</p>}
        {error && <div className="analytics-error" role="alert"><AlertCircle size={17} /><span>{error}</span><button type="button" onClick={refresh}>Retry</button></div>}
        {loading && !summary ? <div className="analytics-loading" role="status"><span className="analytics-spinner" />Loading saved productivity records…</div> : summary && <>
            <section className="analytics-kpis" aria-label="Productivity summary">
                <article className="analytics-kpi"><div><span>Completed in range</span><CalendarDays size={17} /></div><strong>{summary.tasks.completedInRange}</strong><small>Tasks with completion dates in this period</small></article>
                <article className="analytics-kpi"><div><span>Overall completion</span><CheckCircle2 size={17} /></div><strong>{summary.tasks.completionRatePercent}%</strong><small>{summary.tasks.completed} completed of {summary.tasks.total} saved tasks</small></article>
                <article className="analytics-kpi"><div><span>Open overdue</span><CircleAlert size={17} /></div><strong>{summary.tasks.overdueOpen}</strong><small>Open tasks overdue by the period end</small></article>
                <article className="analytics-kpi"><div><span>Habit completions</span><Flame size={17} /></div><strong>{summary.habits.completionsInRange}</strong><small>{summary.habits.active} active habits · {summary.habits.daysWithCompletions} days with a completion</small></article>
            </section>

            <div className="analytics-main-grid">
                <section className="analytics-panel analytics-activity-panel">
                    <div className="analytics-panel-heading"><div><span className="analytics-panel-icon"><TrendingUp size={17} /></span><div><h2>Daily completion activity</h2><p>Task and habit completions recorded by date</p></div></div><span className="analytics-count-pill">{activityTotals.tasks} tasks · {activityTotals.habits} habits</span></div>
                    <ActivityChart days={summary.dailyActivity} />
                    <div className="analytics-legend"><span><i className="analytics-legend-task" />Task completions</span><span><i className="analytics-legend-habit" />Habit completions</span></div>
                    <p className="analytics-chart-note">This chart shows saved completions, not time spent or inferred energy levels.</p>
                </section>

                <section className="analytics-panel analytics-insights-panel">
                    <div className="analytics-panel-heading"><div><span className="analytics-panel-icon"><Sparkles size={17} /></span><div><h2>Evidence-based follow-ups</h2><p>Rules derived from your saved records</p></div></div></div>
                    <div className="analytics-insight-list">{insights.map((insight) => {
                        const Icon = insight.icon;
                        return <article className={`analytics-insight analytics-insight-${insight.tone}`} key={insight.title}><span><Icon size={16} /></span><div><strong>{insight.title}</strong><p>{insight.detail}</p></div></article>;
                    })}</div>
                    {summary.completedTasksWithoutTimestamp > 0 && <p className="analytics-coverage-note">Completion trends become complete as new tasks are marked done; older records have no recoverable completion date.</p>}
                </section>

                <section className="analytics-panel analytics-wide-panel">
                    <div className="analytics-panel-heading"><div><span className="analytics-panel-icon"><FolderKanban size={17} /></span><div><h2>Domain &amp; category productivity</h2><p>Saved tasks grouped by project; estimates remain estimates, not logged hours.</p></div></div></div>
                    {summary.projects.length ? <div className="analytics-table-scroll"><table className="analytics-table"><thead><tr><th>Project / domain</th><th>Tasks</th><th>Completed</th><th>Estimated effort completed</th><th>Completion</th></tr></thead><tbody>{summary.projects.map((project) => {
                        const progress = project.totalTasks ? Math.round(project.completedTasks / project.totalTasks * 100) : 0;
                        return <tr key={project.projectId ?? 'personal'}><td><strong>{project.projectName}</strong><span>{project.category || 'Uncategorized'}</span></td><td>{project.totalTasks}</td><td>{project.completedTasks}</td><td>{formatMinutes(project.completedEstimatedMinutes)}</td><td><div className="analytics-progress-cell"><span>{progress}%</span><i><b style={{ width: `${progress}%` }} /></i></div></td></tr>;
                    })}</tbody></table></div> : <div className="analytics-empty-inline">Create or link tasks to projects to see a domain breakdown.</div>}
                </section>

                <section className="analytics-panel analytics-heatmap-panel">
                    <div className="analytics-panel-heading"><div><span className="analytics-panel-icon"><CalendarDays size={17} /></span><div><h2>Daily consistency</h2><p>Actual task and habit completion records</p></div></div></div>
                    <ActivityHeatmap days={summary.dailyActivity} />
                    <div className="analytics-heatmap-key"><span>Less</span>{[0, 1, 2, 3, 4].map((level) => <i key={level} className={`analytics-heat-cell analytics-heat-${level}`} />)}<span>More</span></div>
                    <p className="analytics-chart-note">This is a daily activity view. Hour-of-day focus data is not collected yet.</p>
                </section>

                <section className="analytics-panel analytics-goals-panel">
                    <div className="analytics-panel-heading"><div><span className="analytics-panel-icon"><Target size={17} /></span><div><h2>Goals &amp; habits</h2><p>Progress from persisted milestones and completion dates</p></div></div></div>
                    <div className="analytics-progress-stat"><div><span>Key result progress</span><strong>{summary.goals.averageKeyResultProgressPercent}%</strong></div><div className="analytics-progress-track"><i style={{ width: `${summary.goals.averageKeyResultProgressPercent}%` }} /></div><small>{summary.goals.achievedKeyResults} of {summary.goals.keyResults} key results reached their targets</small></div>
                    <div className="analytics-mini-stats"><div><span>Active goals</span><strong>{summary.goals.active}</strong></div><div><span>Completed goals</span><strong>{summary.goals.completed}</strong></div><div><span>Active habits</span><strong>{summary.habits.active}</strong></div></div>
                </section>

                <section className="analytics-panel analytics-priority-panel">
                    <div className="analytics-panel-heading"><div><span className="analytics-panel-icon"><Timer size={17} /></span><div><h2>Task priority mix</h2><p>Current task inventory, from saved records</p></div></div></div>
                    <div className="analytics-priority-list">{summary.priorities.map((item) => {
                        const percent = summary.tasks.total ? Math.round(item.total / summary.tasks.total * 100) : 0;
                        return <div className="analytics-priority-row" key={item.priority}><div><span className={`analytics-priority-dot analytics-priority-${item.priority.toLowerCase()}`} /><strong>{titleCase(item.priority)}</strong><span>{item.total} tasks · {item.open} open</span><b>{percent}%</b></div><i><em className={`analytics-priority-fill analytics-priority-fill-${item.priority.toLowerCase()}`} style={{ width: `${percent}%` }} /></i></div>;
                    })}</div>
                </section>
            </div>

            <footer className="analytics-data-footnote"><ArrowDownRight size={15} /><span>Actual time logging, XP, and hour-of-day focus tracking aren’t available yet, so this report excludes them instead of estimating them from unrelated data.</span><span className="analytics-estimate-total"><ArrowUpRight size={14} /> {formatMinutes(summary.tasks.estimatedMinutesCompletedInRange)} estimated effort completed in range</span></footer>
        </>}
    </div>;
}

export default Analytics;
