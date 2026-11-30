import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    AlertCircle,
    CalendarDays,
    Check,
    ChevronDown,
    CircleCheck,
    FolderKanban,
    Grid2X2,
    List,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    Unlink,
    X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createProject, deleteProject, getProjects, linkTask, unlinkTask, updateProject } from '../api/projects';
import { getTasks } from '../api/tasks';

const blankProject = () => ({ name: '', description: '', category: '', status: 'ACTIVE', targetDate: '' });
const statuses = ['ACTIVE', 'PLANNING', 'ON_HOLD', 'COMPLETED'];

function formatDate(value) {
    if (!value) return 'No target date';
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function statusLabel(status = 'ACTIVE') {
    return status.replaceAll('_', ' ').toLowerCase();
}

function Projects() {
    const [projects, setProjects] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [query, setQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [layout, setLayout] = useState('grid');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [modal, setModal] = useState(null);
    const [editingProject, setEditingProject] = useState(null);
    const [form, setForm] = useState(blankProject);
    const [formError, setFormError] = useState('');
    const [linkSelections, setLinkSelections] = useState({});
    const navigate = useNavigate();

    const loadWorkspace = useCallback(async ({ refresh = false } = {}) => {
        if (refresh) setLoading(true);
        setError('');
        try {
            const [projectData, taskData] = await Promise.all([getProjects(), getTasks()]);
            if (!Array.isArray(projectData) || !Array.isArray(taskData)) {
                throw new Error('The project or task service returned an unexpected response.');
            }
            setProjects(projectData);
            setTasks(taskData);
        } catch (loadFailure) {
            setError(loadFailure.message || 'Could not load projects.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const request = window.setTimeout(() => { void loadWorkspace(); }, 0);
        return () => window.clearTimeout(request);
    }, [loadWorkspace]);

    const categories = useMemo(() => [...new Set(projects.map((project) => project.category?.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [projects]);
    const tasksByProject = useMemo(() => tasks.reduce((grouped, task) => {
        if (task.projectId == null) return grouped;
        if (!grouped.has(task.projectId)) grouped.set(task.projectId, []);
        grouped.get(task.projectId).push(task);
        return grouped;
    }, new Map()), [tasks]);
    const unassignedTasks = tasks.filter((task) => task.projectId == null);

    const visibleProjects = useMemo(() => projects.filter((project) => {
        const matchesCategory = categoryFilter === 'ALL' || project.category === categoryFilter;
        const matchesStatus = statusFilter === 'ALL' || project.status === statusFilter;
        const searchText = `${project.name || ''} ${project.description || ''} ${project.category || ''}`.toLocaleLowerCase();
        return matchesCategory && matchesStatus && searchText.includes(query.trim().toLocaleLowerCase());
    }), [projects, categoryFilter, statusFilter, query]);

    const projectCount = projects.length;
    const activeCount = projects.filter((project) => project.status === 'ACTIVE').length;
    const linkedTaskCount = tasks.filter((task) => task.projectId != null).length;
    const completedTaskCount = tasks.filter((task) => task.projectId != null && task.status === 'COMPLETED').length;
    const completionPercent = linkedTaskCount ? Math.round((completedTaskCount / linkedTaskCount) * 100) : 0;
    const upcomingProject = projects
        .filter((project) => project.targetDate && project.status !== 'COMPLETED')
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate))[0];

    const openCreate = () => {
        setEditingProject(null);
        setForm(blankProject());
        setFormError('');
        setModal('create');
    };

    const openEdit = (project) => {
        setEditingProject(project);
        setForm({
            name: project.name || '',
            description: project.description || '',
            category: project.category || '',
            status: project.status || 'ACTIVE',
            targetDate: project.targetDate || '',
        });
        setFormError('');
        setModal('edit');
    };

    const changeForm = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const saveProject = async (event) => {
        event.preventDefault();
        if (!form.name.trim()) {
            setFormError('Enter a project name before saving.');
            return;
        }
        setSaving(true);
        setFormError('');
        const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            category: form.category.trim(),
            status: form.status,
            targetDate: form.targetDate || null,
        };
        try {
            if (modal === 'edit' && editingProject) {
                const updated = await updateProject(editingProject.id, payload);
                setProjects((current) => current.map((project) => project.id === updated.id ? updated : project));
            } else {
                const created = await createProject(payload);
                setProjects((current) => [created, ...current]);
                setCategoryFilter('ALL');
                setStatusFilter('ALL');
                setQuery('');
            }
            setModal(null);
        } catch (saveFailure) {
            setFormError(saveFailure.message || 'Could not save this project.');
        } finally {
            setSaving(false);
        }
    };

    const removeProject = async (project) => {
        const count = tasksByProject.get(project.id)?.length || 0;
        const warning = count ? ` Its ${count} linked ${count === 1 ? 'task will' : 'tasks will'} remain and become unassigned.` : '';
        if (!window.confirm(`Delete “${project.name}”?${warning}`)) return;
        setError('');
        try {
            await deleteProject(project.id);
            setProjects((current) => current.filter((item) => item.id !== project.id));
            setTasks((current) => current.map((task) => task.projectId === project.id ? { ...task, projectId: null } : task));
        } catch (deleteFailure) {
            setError(deleteFailure.message || 'Could not delete this project.');
        }
    };

    const attachTask = async (projectId) => {
        const taskId = Number(linkSelections[projectId]);
        if (!taskId) return;
        setError('');
        try {
            await linkTask(projectId, taskId);
            setTasks((current) => current.map((task) => task.id === taskId ? { ...task, projectId } : task));
            setLinkSelections((current) => ({ ...current, [projectId]: '' }));
        } catch (linkFailure) {
            setError(linkFailure.message || 'Could not link the task to this project.');
        }
    };

    const detachTask = async (projectId, taskId) => {
        setError('');
        try {
            await unlinkTask(projectId, taskId);
            setTasks((current) => current.map((task) => task.id === taskId ? { ...task, projectId: null } : task));
        } catch (unlinkFailure) {
            setError(unlinkFailure.message || 'Could not unlink this task.');
        }
    };

    const renderProject = (project) => {
        const projectTasks = tasksByProject.get(project.id) || [];
        const complete = projectTasks.filter((task) => task.status === 'COMPLETED').length;
        const percent = projectTasks.length ? Math.round((complete / projectTasks.length) * 100) : 0;
        const selectedTaskId = linkSelections[project.id] || '';

        return (
            <article className={`project-card project-status-${(project.status || 'ACTIVE').toLowerCase().replaceAll('_', '-')}`} key={project.id}>
                <div className="project-card-topline">
                    <span className="project-category-tag">{project.category || 'Uncategorized'}</span>
                    <div className="project-card-actions">
                        <button type="button" aria-label={`Edit ${project.name}`} title="Edit project" onClick={() => openEdit(project)}><Pencil size={15} /></button>
                        <button type="button" aria-label={`Delete ${project.name}`} title="Delete project" onClick={() => removeProject(project)}><Trash2 size={15} /></button>
                    </div>
                </div>
                <div className="project-card-title-row">
                    <h2>{project.name}</h2>
                    <span className={`project-status-pill project-pill-${(project.status || 'ACTIVE').toLowerCase().replaceAll('_', '-')}`}>{statusLabel(project.status)}</span>
                </div>
                <p className="project-description">{project.description || 'No project description yet.'}</p>
                <div className="project-card-meta"><span><CalendarDays size={14} /> Target {formatDate(project.targetDate)}</span><span>{projectTasks.length} {projectTasks.length === 1 ? 'task' : 'tasks'}</span></div>
                <div className="project-progress-label"><span>Task completion</span><strong>{projectTasks.length ? `${percent}%` : 'No linked tasks'}</strong></div>
                <div className="project-progress-track" aria-label={`${percent}% task completion`}><span style={{ width: `${percent}%` }} /></div>
                {projectTasks.length > 0 ? (
                    <div className="project-linked-task-list">
                        {projectTasks.slice(0, 4).map((task) => (
                            <div className={`project-linked-task${task.status === 'COMPLETED' ? ' task-is-complete' : ''}`} key={task.id}>
                                <span className="project-task-check">{task.status === 'COMPLETED' && <Check size={12} />}</span>
                                <span className="project-task-title">{task.title}</span>
                                <span className={`project-task-priority priority-${(task.priority || 'MEDIUM').toLowerCase()}`}>{(task.priority || 'MEDIUM').toLowerCase()}</span>
                                <button type="button" aria-label={`Unlink ${task.title}`} title="Unlink task" onClick={() => detachTask(project.id, task.id)}><Unlink size={14} /></button>
                            </div>
                        ))}
                        {projectTasks.length > 4 && <p className="project-more-tasks">+{projectTasks.length - 4} more linked tasks</p>}
                    </div>
                ) : (
                    <div className="project-no-tasks"><FolderKanban size={16} /><span>No tasks are linked to this project yet.</span></div>
                )}
                <div className="project-link-task-row">
                    <label className="project-task-select"><span className="sr-only">Choose an unassigned task for {project.name}</span><select value={selectedTaskId} onChange={(event) => setLinkSelections((current) => ({ ...current, [project.id]: event.target.value }))} disabled={!unassignedTasks.length}><option value="">{unassignedTasks.length ? 'Link an existing task…' : 'No unassigned tasks'}</option>{unassignedTasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}</select><ChevronDown size={14} /></label>
                    <button type="button" className="project-link-button" disabled={!selectedTaskId} onClick={() => attachTask(project.id)}>Link</button>
                </div>
                <button type="button" className="project-open-tasks" onClick={() => navigate('/tasks')}>Open My Tasks <span aria-hidden="true">→</span></button>
            </article>
        );
    };

    return (
        <div className="projects-page">
            <header className="projects-page-header">
                <div>
                    <p className="eyebrow">YOUR WORKSPACE <span aria-hidden="true">/</span> PROJECTS &amp; PORTFOLIO</p>
                    <h1>Projects &amp; Portfolio Delivery</h1>
                    <p>Group tasks, track delivery, and keep project work moving.</p>
                </div>
                <div className="projects-header-actions">
                    <button type="button" className="projects-refresh-button" onClick={() => loadWorkspace({ refresh: true })} disabled={loading} aria-label="Refresh projects"><RefreshCw size={16} /> Refresh</button>
                    <button type="button" className="projects-primary-button" onClick={openCreate}><Plus size={17} /> New Project</button>
                </div>
            </header>

            <section className="projects-summary" aria-label="Project and task summary">
                <article className="projects-summary-card"><span>Projects</span><div><strong>{projectCount}</strong><small>{activeCount} active</small></div><FolderKanban size={19} /></article>
                <article className="projects-summary-card"><span>Linked tasks</span><div><strong>{linkedTaskCount}</strong><small>{unassignedTasks.length} unassigned</small></div><CircleCheck size={19} /></article>
                <article className="projects-summary-card"><span>Linked task completion</span><div><strong>{completionPercent}%</strong><small>{completedTaskCount} of {linkedTaskCount} completed</small></div><Check size={19} /></article>
            </section>

            {error && <div className="projects-error" role="alert"><AlertCircle size={17} /><span>{error}</span><button type="button" onClick={() => loadWorkspace({ refresh: true })}>Retry</button></div>}

            <div className="projects-workspace">
                <main className="projects-main-column">
                    <section className="projects-toolbar" aria-label="Project filters">
                        <div className="project-category-tabs" role="group" aria-label="Filter by category">
                            <button type="button" className={categoryFilter === 'ALL' ? 'active' : ''} onClick={() => setCategoryFilter('ALL')}>All projects <span>{projects.length}</span></button>
                            {categories.map((category) => <button type="button" className={categoryFilter === category ? 'active' : ''} key={category} onClick={() => setCategoryFilter(category)}>{category}</button>)}
                        </div>
                        <div className="projects-filter-actions">
                            <label className="projects-search"><Search size={16} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter projects…" aria-label="Search projects" /></label>
                            <label className="projects-status-filter"><span className="sr-only">Filter by project status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All status</option>{statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}</select><ChevronDown size={14} /></label>
                            <div className="projects-layout-switch" role="group" aria-label="Project layout"><button type="button" className={layout === 'grid' ? 'active' : ''} aria-label="Grid view" aria-pressed={layout === 'grid'} onClick={() => setLayout('grid')}><Grid2X2 size={16} /></button><button type="button" className={layout === 'list' ? 'active' : ''} aria-label="List view" aria-pressed={layout === 'list'} onClick={() => setLayout('list')}><List size={16} /></button></div>
                        </div>
                    </section>

                    {loading ? <div className="projects-loading" role="status"><span className="loading-spinner" /> Loading projects and tasks…</div> : !error && visibleProjects.length ? (
                        <div className={`projects-card-list ${layout === 'list' ? 'projects-list-layout' : ''}`}>{visibleProjects.map(renderProject)}</div>
                    ) : !error ? (
                        <div className="projects-empty-state"><FolderKanban size={30} /><h2>{projects.length ? 'No projects match these filters.' : 'Start your first project'}</h2><p>{projects.length ? 'Try a different search or status filter.' : 'Create a project, then link existing tasks to track its progress.'}</p>{!projects.length && <button type="button" className="projects-primary-button" onClick={openCreate}><Plus size={16} /> Create a project</button>}</div>
                    ) : null}
                </main>

                <aside className="projects-side-column" aria-label="Project overview">
                    <section className="projects-side-card">
                        <div className="projects-side-title"><h2>Project status</h2><span>{projects.length} total</span></div>
                        {statuses.map((status) => {
                            const count = projects.filter((project) => project.status === status).length;
                            const ratio = projects.length ? Math.round((count / projects.length) * 100) : 0;
                            return <button type="button" className="project-status-summary-row" key={status} onClick={() => setStatusFilter(statusFilter === status ? 'ALL' : status)}><span className={`status-summary-dot status-dot-${status.toLowerCase().replaceAll('_', '-')}`} /><span>{statusLabel(status)}</span><strong>{count}</strong><i><b style={{ width: `${ratio}%` }} /></i></button>;
                        })}
                    </section>
                    <section className="projects-side-card projects-unassigned-card">
                        <div className="projects-side-title"><div><h2>Unassigned tasks</h2><p>Available to link to a project</p></div><span className="projects-unassigned-count">{unassignedTasks.length}</span></div>
                        {unassignedTasks.length ? <ul>{unassignedTasks.slice(0, 4).map((task) => <li key={task.id}><span className={`project-task-priority priority-${(task.priority || 'MEDIUM').toLowerCase()}`}>{(task.priority || 'MEDIUM').toLowerCase()}</span><span>{task.title}</span></li>)}</ul> : <p className="projects-side-empty">All current tasks are linked to a project.</p>}
                        <button type="button" className="projects-text-link" onClick={() => navigate('/tasks')}>Manage tasks <span aria-hidden="true">→</span></button>
                    </section>
                    <section className="projects-side-card upcoming-project-card">
                        <div className="projects-side-title"><h2>Next target date</h2><CalendarDays size={17} /></div>
                        {upcomingProject ? <div className="upcoming-project-detail"><strong>{upcomingProject.name}</strong><span>{formatDate(upcomingProject.targetDate)}</span><small>{statusLabel(upcomingProject.status)}</small></div> : <p className="projects-side-empty">No upcoming project target dates have been set.</p>}
                    </section>
                </aside>
            </div>

            {modal && <div className="project-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModal(null); }}>
                <section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="project-modal-heading">
                    <header><div><p className="inspector-label">PROJECT DETAILS</p><h2 id="project-modal-heading">{modal === 'create' ? 'New project' : 'Edit project'}</h2></div><button type="button" className="project-modal-close" aria-label="Close project form" onClick={() => setModal(null)} disabled={saving}><X size={18} /></button></header>
                    <form onSubmit={saveProject} noValidate>
                        <label htmlFor="project-name">Project name</label><input id="project-name" name="name" value={form.name} onChange={changeForm} maxLength={120} autoFocus placeholder="Name this project" />
                        <label htmlFor="project-description">Description <span>Optional</span></label><textarea id="project-description" name="description" value={form.description} onChange={changeForm} maxLength={1000} rows={3} placeholder="What does this project include?" />
                        <div className="project-modal-fields"><div><label htmlFor="project-category">Category <span>Optional</span></label><input id="project-category" name="category" value={form.category} onChange={changeForm} maxLength={60} placeholder="e.g. Design" /></div><div><label htmlFor="project-status">Status</label><select id="project-status" name="status" value={form.status} onChange={changeForm}><option value="ACTIVE">Active</option><option value="PLANNING">Planning</option><option value="ON_HOLD">On hold</option><option value="COMPLETED">Completed</option></select></div></div>
                        <label htmlFor="project-target-date">Target date <span>Optional</span></label><input id="project-target-date" type="date" name="targetDate" value={form.targetDate} onChange={changeForm} />
                        {formError && <p className="form-error" role="alert">{formError}</p>}
                        <footer><button type="button" className="tasks-cancel-button" onClick={() => setModal(null)} disabled={saving}>Cancel</button><button type="submit" className="projects-primary-button" disabled={saving}>{saving ? 'Saving…' : modal === 'create' ? <><Plus size={15} /> Create project</> : 'Save changes'}</button></footer>
                    </form>
                </section>
            </div>}
        </div>
    );
}

export default Projects;
