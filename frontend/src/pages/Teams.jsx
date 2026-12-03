import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    AlertCircle,
    ArrowDownRight,
    ArrowUpRight,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock3,
    FolderKanban,
    MailPlus,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    ShieldCheck,
    Timer,
    Trash2,
    UserRound,
    UsersRound,
    X,
} from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { addTeamMember, clearTeamCapacity, createTeam, createTeamWorkItem, deleteTeam, deleteTeamWorkItem, getTeam, getTeamWorkItems, getTeams, removeTeamMember, shareTeamCapacity, updateTeam, updateTeamWorkItem, updateTeamWorkItemStatus } from '../api/teams';
import './Teams.css';

const emptyTeamForm = { name: '', description: '' };
const emptyMembers = [];
const emptyWorkItems = [];
const workStatuses = ['TODO', 'IN_PROGRESS', 'COMPLETED'];

function emptyWorkItem(assigneeUserId = '') {
    return { title: '', description: '', dueDate: '', estimatedDurationMinutes: '', priority: 'MEDIUM', status: 'TODO', assigneeUserId: String(assigneeUserId || '') };
}

function formatJoined(value) {
    if (!value) return 'Recently joined';
    return `Joined ${new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

function initials(name = '') {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

function formatEffort(minutes) {
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    if (hours && remaining) return `${hours}h ${remaining}m`;
    if (hours) return `${hours}h`;
    return `${remaining}m`;
}

function formatDueDate(value) {
    if (!value) return 'No due date';
    return `Due ${new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

function localDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function Teams() {
    const { user } = useAuth();
    const [teams, setTeams] = useState([]);
    const [selectedTeamId, setSelectedTeamId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [workItems, setWorkItems] = useState(emptyWorkItems);
    const [workItemsTeamId, setWorkItemsTeamId] = useState(null);
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [dialog, setDialog] = useState('');
    const [teamForm, setTeamForm] = useState(emptyTeamForm);
    const [workItemForm, setWorkItemForm] = useState(emptyWorkItem());
    const [email, setEmail] = useState('');
    const [capacityDraft, setCapacityDraft] = useState('');
    const [capacitySaving, setCapacitySaving] = useState(false);
    const [capacityDateRange, setCapacityDateRange] = useState({ today: '', end: '' });
    const [formError, setFormError] = useState('');

    const loadTeams = useCallback(async (showLoader = true) => {
        if (showLoader) setLoading(true);
        setError('');
        try {
            const results = await getTeams();
            if (!Array.isArray(results)) throw new Error('The Teams service returned an unexpected response.');
            setTeams(results);
            setSelectedTeamId((current) => results.some((team) => team.id === current) ? current : (results[0]?.id ?? null));
        } catch (failure) {
            setError(failure.message || 'Could not load your teams.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        const request = window.setTimeout(() => { void loadTeams(); }, 0);
        return () => window.clearTimeout(request);
    }, [loadTeams]);

    useEffect(() => {
        if (selectedTeamId == null) {
            return undefined;
        }
        let active = true;
        Promise.all([getTeam(selectedTeamId), getTeamWorkItems(selectedTeamId)]).then(([result, itemResults]) => {
            if (active) {
                setDetail(result);
                setWorkItems(Array.isArray(itemResults) ? itemResults : []);
                setWorkItemsTeamId(selectedTeamId);
                const ownMembership = result.members.find((member) => member.userId === user?.id);
                setCapacityDraft(ownMembership?.weeklyCapacityMinutes == null ? '' : String(ownMembership.weeklyCapacityMinutes / 60));
            }
        }).catch((failure) => {
            if (active) setError(failure.message || 'Could not load this team.');
        });
        return () => { active = false; };
    }, [selectedTeamId, user?.id]);

    useEffect(() => {
        const updateDateRange = () => {
            const today = new Date();
            const end = new Date(today);
            end.setDate(end.getDate() + 6);
            setCapacityDateRange({ today: localDateKey(today), end: localDateKey(end) });
        };
        updateDateRange();
        const interval = window.setInterval(updateDateRange, 60 * 60 * 1000);
        return () => window.clearInterval(interval);
    }, []);

    const selectedDetail = detail?.team?.id === selectedTeamId ? detail : null;
    const members = selectedDetail?.members ?? emptyMembers;
    const selectedTeam = selectedDetail?.team || null;
    const selectedWorkItems = workItemsTeamId === selectedTeamId ? workItems : emptyWorkItems;
    const openWorkItems = selectedWorkItems.filter((item) => item.status !== 'COMPLETED');
    const completedWorkCount = selectedWorkItems.length - openWorkItems.length;
    const estimatedOpenMinutes = openWorkItems.reduce((sum, item) => sum + (item.estimatedDurationMinutes || 0), 0);
    const unestimatedOpenCount = openWorkItems.filter((item) => item.estimatedDurationMinutes == null).length;
    const isWorkLoading = selectedTeamId != null && workItemsTeamId !== selectedTeamId;
    const currentMember = members.find((member) => member.userId === user?.id) || null;
    const sharedCapacityMembers = members.filter((member) => member.weeklyCapacityMinutes != null);
    const sharedCapacityMinutes = sharedCapacityMembers.reduce((sum, member) => sum + member.weeklyCapacityMinutes, 0);
    const workDueSoon = openWorkItems.filter((item) => item.dueDate && item.dueDate >= capacityDateRange.today && item.dueDate <= capacityDateRange.end);
    const dueSoonUnestimatedCount = workDueSoon.filter((item) => item.estimatedDurationMinutes == null).length;
    const dueSoonMinutes = workDueSoon.reduce((sum, item) => sum + (item.estimatedDurationMinutes || 0), 0);
    const allMembersSharedCapacity = members.length > 0 && sharedCapacityMembers.length === members.length;
    const capacityForecastPercent = allMembersSharedCapacity && sharedCapacityMinutes > 0 && dueSoonUnestimatedCount === 0
        ? Math.round((dueSoonMinutes / sharedCapacityMinutes) * 100)
        : null;
    const undatedOpenCount = openWorkItems.filter((item) => !item.dueDate).length;
    const visibleMembers = useMemo(() => {
        const term = query.trim().toLocaleLowerCase();
        if (!term) return members;
        return members.filter((member) => `${member.fullName} ${member.email} ${member.role}`.toLocaleLowerCase().includes(term));
    }, [members, query]);
    const totalMembers = teams.reduce((sum, team) => sum + (team.memberCount || 0), 0);
    const refreshSelectedTeam = async () => {
        if (selectedTeamId == null) return;
        const [teamData, itemResults] = await Promise.all([getTeam(selectedTeamId), getTeamWorkItems(selectedTeamId)]);
        setDetail(teamData);
        setWorkItems(Array.isArray(itemResults) ? itemResults : []);
        setWorkItemsTeamId(selectedTeamId);
        const ownMembership = teamData.members.find((member) => member.userId === user?.id);
        setCapacityDraft(ownMembership?.weeklyCapacityMinutes == null ? '' : String(ownMembership.weeklyCapacityMinutes / 60));
    };

    const refresh = async () => {
        setRefreshing(true);
        await loadTeams(false);
        try {
            await refreshSelectedTeam();
        } catch (failure) {
            setError(failure.message || 'Could not refresh this team.');
        }
    };

    const openCreate = () => {
        setTeamForm(emptyTeamForm);
        setFormError('');
        setDialog('create');
    };

    const openEdit = () => {
        if (!selectedTeam) return;
        setTeamForm({ name: selectedTeam.name, description: selectedTeam.description || '' });
        setFormError('');
        setDialog('edit');
    };

    const openAddMember = () => {
        setEmail('');
        setFormError('');
        setDialog('member');
    };

    const openWorkItem = (item = null) => {
        setWorkItemForm(item ? {
            id: item.id,
            title: item.title || '',
            description: item.description || '',
            dueDate: item.dueDate || '',
            estimatedDurationMinutes: item.estimatedDurationMinutes ?? '',
            priority: item.priority || 'MEDIUM',
            status: item.status || 'TODO',
            assigneeUserId: String(item.assigneeUserId),
        } : emptyWorkItem(user?.id));
        setFormError('');
        setDialog(item ? 'work-item-edit' : 'work-item-create');
    };

    const saveTeam = async (event) => {
        event.preventDefault();
        setSaving(true);
        setFormError('');
        try {
            const payload = { name: teamForm.name.trim(), description: teamForm.description.trim() };
            if (dialog === 'create') {
                const created = await createTeam(payload);
                setTeams((current) => [created, ...current]);
                setSelectedTeamId(created.id);
                setNotice('Team created.');
            } else {
                await updateTeam(selectedTeamId, payload);
                setNotice('Team details updated.');
                await loadTeams(false);
            }
            setDialog('');
        } catch (failure) {
            setFormError(failure.message || 'Could not save this team.');
        } finally {
            setSaving(false);
        }
    };

    const submitMember = async (event) => {
        event.preventDefault();
        setSaving(true);
        setFormError('');
        try {
            await addTeamMember(selectedTeamId, email.trim());
            setNotice(`${email.trim()} was added to the team.`);
            setDialog('');
            await loadTeams(false);
            await refreshSelectedTeam();
        } catch (failure) {
            setFormError(failure.message || 'Could not add this member.');
        } finally {
            setSaving(false);
        }
    };

    const removeMember = async (member) => {
        setError('');
        setNotice('');
        try {
            await removeTeamMember(selectedTeamId, member.userId);
            setNotice(`${member.fullName} was removed from the team.`);
            await loadTeams(false);
            await refreshSelectedTeam();
        } catch (failure) {
            setError(failure.message || 'Could not remove this member.');
        }
    };

    const removeTeam = async () => {
        if (!selectedTeam || !window.confirm(`Delete “${selectedTeam.name}” and remove its memberships?`)) return;
        setError('');
        try {
            await deleteTeam(selectedTeamId);
            setNotice(`“${selectedTeam.name}” was deleted.`);
            setSelectedTeamId(null);
            setDetail(null);
            await loadTeams(false);
        } catch (failure) {
            setError(failure.message || 'Could not delete this team.');
        }
    };

    const saveWorkItem = async (event) => {
        event.preventDefault();
        setSaving(true);
        setFormError('');
        const payload = {
            title: workItemForm.title.trim(),
            description: workItemForm.description.trim(),
            dueDate: workItemForm.dueDate || null,
            estimatedDurationMinutes: workItemForm.estimatedDurationMinutes === '' ? null : Number(workItemForm.estimatedDurationMinutes),
            priority: workItemForm.priority,
            status: workItemForm.status,
            assigneeUserId: Number(workItemForm.assigneeUserId),
        };
        try {
            if (dialog === 'work-item-edit') {
                await updateTeamWorkItem(selectedTeamId, workItemForm.id, payload);
                setNotice('Team work item updated.');
            } else {
                await createTeamWorkItem(selectedTeamId, payload);
                setNotice('Team work item created.');
            }
            setDialog('');
            await refreshSelectedTeam();
        } catch (failure) {
            setFormError(failure.message || 'Could not save this work item.');
        } finally {
            setSaving(false);
        }
    };

    const changeWorkStatus = async (item, status) => {
        setError('');
        try {
            const updated = await updateTeamWorkItemStatus(selectedTeamId, item.id, status);
            setWorkItems((current) => current.map((workItem) => workItem.id === updated.id ? updated : workItem));
            setNotice(`“${item.title}” marked ${status.replaceAll('_', ' ').toLowerCase()}.`);
        } catch (failure) {
            setError(failure.message || 'Could not update work item status.');
        }
    };

    const removeWorkItem = async (item) => {
        if (!window.confirm(`Delete “${item.title}” from this team?`)) return;
        setError('');
        try {
            await deleteTeamWorkItem(selectedTeamId, item.id);
            setWorkItems((current) => current.filter((workItem) => workItem.id !== item.id));
            setNotice('Team work item deleted.');
        } catch (failure) {
            setError(failure.message || 'Could not delete this work item.');
        }
    };

    const saveCapacity = async (event) => {
        event.preventDefault();
        const hours = Number(capacityDraft);
        if (!Number.isFinite(hours) || hours < 0 || hours > 60) {
            setError('Enter a weekly team capacity from 0 to 60 hours.');
            return;
        }
        setCapacitySaving(true);
        setError('');
        try {
            await shareTeamCapacity(selectedTeamId, Math.round(hours * 60));
            setNotice('Your weekly team capacity is now shared with this team.');
            await refreshSelectedTeam();
        } catch (failure) {
            setError(failure.message || 'Could not share your capacity.');
        } finally {
            setCapacitySaving(false);
        }
    };

    const stopSharingCapacity = async () => {
        setCapacitySaving(true);
        setError('');
        try {
            await clearTeamCapacity(selectedTeamId);
            setNotice('Your weekly team capacity is no longer shared.');
            await refreshSelectedTeam();
        } catch (failure) {
            setError(failure.message || 'Could not clear your shared capacity.');
        } finally {
            setCapacitySaving(false);
        }
    };

    const memberWorkload = (userId) => {
        const assigned = selectedWorkItems.filter((item) => item.assigneeUserId === userId && item.status !== 'COMPLETED');
        const minutes = assigned.reduce((sum, item) => sum + (item.estimatedDurationMinutes || 0), 0);
        return { count: assigned.length, minutes };
    };

    const canManageWorkItem = (item) => selectedTeam?.currentUserOwner || item.createdByUserId === user?.id;
    const canChangeWorkStatus = (item) => canManageWorkItem(item) || item.assigneeUserId === user?.id;

    return (
        <section className="teams-page">
            <div className="teams-breadcrumb"><span>My Workspace</span><span>/</span><strong>Teams</strong></div>
            <header className="teams-heading">
                <div>
                    <p className="teams-eyebrow">COLLABORATION</p>
                    <h1>Teams &amp; Workload Orchestration</h1>
                    <p>Bring your workspace together with clear, shared team membership.</p>
                </div>
                <button className="teams-primary-button" type="button" onClick={openCreate}><Plus size={17} /> Create team</button>
            </header>

            {notice && <div className="teams-notice" role="status"><Check size={16} />{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}><X size={15} /></button></div>}
            {error && <div className="teams-error" role="alert"><AlertCircle size={17} />{error}<button type="button" aria-label="Dismiss error" onClick={() => setError('')}><X size={15} /></button></div>}

            <section className="teams-stats" aria-label="Team overview">
                <article className="teams-stat-card"><div className="teams-stat-top"><span>Your teams</span><FolderKanban size={18} /></div><strong>{loading ? '—' : teams.length}</strong><small>Teams you belong to</small></article>
                <article className="teams-stat-card"><div className="teams-stat-top"><span>Team memberships</span><UsersRound size={18} /></div><strong>{loading ? '—' : totalMembers}</strong><small>Memberships across your teams</small></article>
                <article className="teams-stat-card"><div className="teams-stat-top"><span>Open team work</span><FolderKanban size={18} /></div><strong>{isWorkLoading ? '—' : openWorkItems.length}</strong><small>{selectedTeam ? `Assigned work in ${selectedTeam.name}` : 'Select a team to view assigned work'}</small></article>
                <article className="teams-stat-card"><div className="teams-stat-top"><span>Estimated open effort</span><Timer size={18} /></div><strong>{isWorkLoading || !selectedTeam ? '—' : formatEffort(estimatedOpenMinutes)}</strong><small>{unestimatedOpenCount ? `${unestimatedOpenCount} open item${unestimatedOpenCount === 1 ? '' : 's'} need an estimate` : 'Sum of saved estimates for open work'}</small></article>
                <article className="teams-stat-card"><div className="teams-stat-top"><span>Shared weekly capacity</span><Clock3 size={18} /></div><strong>{isWorkLoading || !selectedTeam ? '—' : sharedCapacityMembers.length ? formatEffort(sharedCapacityMinutes) : 'Not shared'}</strong><small>{selectedTeam ? `${sharedCapacityMembers.length} of ${members.length} members opted in` : 'Capacity is optional and team-specific'}</small></article>
            </section>

            <div className="teams-workspace">
                <main className="teams-roster-column">
                    <section className="teams-panel teams-roster-panel">
                        <div className="teams-panel-heading">
                            <div><h2>Team roster</h2><p>Choose a team to review its saved members.</p></div>
                            <button className="teams-icon-button" type="button" onClick={refresh} disabled={refreshing} aria-label="Refresh teams" title="Refresh teams"><RefreshCw size={17} className={refreshing ? 'teams-spinning' : ''} /></button>
                        </div>

                        {teams.length > 0 && <div className="teams-picker-row">
                            <label htmlFor="teams-select">Team</label>
                            <div className="teams-select-wrap"><select id="teams-select" value={selectedTeamId ?? ''} onChange={(event) => setSelectedTeamId(Number(event.target.value))}>{teams.map((team) => <option key={team.id} value={team.id}>{team.name} ({team.memberCount})</option>)}</select><ChevronDown size={16} /></div>
                            {selectedTeam?.currentUserOwner && <button className="teams-text-button" type="button" onClick={openEdit}>Edit team</button>}
                        </div>}

                        <label className="teams-search"><Search size={17} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter members by name, email, or role…" aria-label="Filter team members" /></label>

                        {loading && <div className="teams-state"><span className="teams-loader" />Loading your teams…</div>}
                        {!loading && teams.length === 0 && <div className="teams-empty"><span className="teams-empty-icon"><UsersRound size={24} /></span><h3>Your team space is ready</h3><p>Create a team to invite people who already have a Task Tide account.</p><button className="teams-primary-button" type="button" onClick={openCreate}><Plus size={17} /> Create your first team</button></div>}
                        {!loading && teams.length > 0 && !selectedTeam && <div className="teams-state">Loading team details…</div>}
                        {!loading && selectedTeam && visibleMembers.length === 0 && <div className="teams-state">{query ? 'No members match that filter.' : 'This team has no members yet.'}</div>}

                        {!loading && selectedTeam && visibleMembers.length > 0 && <div className="teams-member-list">
                            {visibleMembers.map((member) => <article className="teams-member-card" key={member.userId}>
                                <div className="teams-member-top">
                                    <div className="teams-member-identity">
                                        <span className={`teams-avatar ${member.role === 'OWNER' ? 'teams-avatar-owner' : ''}`} aria-hidden="true">{initials(member.fullName)}</span>
                                        <div className="teams-member-name"><div><h3>{member.fullName}</h3><span className={`teams-role ${member.role === 'OWNER' ? 'teams-role-owner' : ''}`}>{member.role === 'OWNER' ? 'Owner' : 'Member'}</span></div><p>{member.email}</p></div>
                                    </div>
                                    {selectedTeam.currentUserOwner && member.role !== 'OWNER' && <button className="teams-remove-button" type="button" onClick={() => void removeMember(member)} aria-label={`Remove ${member.fullName} from team`} title="Remove member"><Trash2 size={16} /></button>}
                                </div>
                                <div className="teams-member-meta"><span><Clock3 size={14} />{formatJoined(member.joinedAt)}</span><span>{member.role === 'OWNER' ? 'Team administrator' : 'Team member'}</span></div>
                                <div className="teams-member-workload"><span><FolderKanban size={14} />{isWorkLoading ? 'Loading assigned work…' : `${memberWorkload(member.userId).count} open item${memberWorkload(member.userId).count === 1 ? '' : 's'} · ${formatEffort(memberWorkload(member.userId).minutes)}`}</span><strong>{member.weeklyCapacityMinutes == null ? 'Capacity not shared' : `${formatEffort(member.weeklyCapacityMinutes)} / wk`}</strong></div>
                            </article>)}
                        </div>}
                    </section>

                    {selectedTeam && <section className="teams-panel teams-work-items-panel">
                        <div className="teams-panel-heading">
                            <div><h2>Assigned team work</h2><p>Only work items created for this team appear here; personal tasks stay private.</p></div>
                            <button className="teams-primary-button" type="button" onClick={() => openWorkItem()}><Plus size={16} /> Add work item</button>
                        </div>
                        {isWorkLoading && <div className="teams-state"><span className="teams-loader" />Loading assigned work…</div>}
                        {!isWorkLoading && selectedWorkItems.length === 0 && <div className="teams-work-empty"><span className="teams-empty-icon"><FolderKanban size={21} /></span><div><strong>No team work items yet</strong><p>Create a shared item and assign it to a team member.</p></div></div>}
                        {!isWorkLoading && selectedWorkItems.length > 0 && <>
                            <div className="teams-work-summary"><span><CheckCircle2 size={15} />{completedWorkCount} completed</span><span><Timer size={15} />{unestimatedOpenCount} open without estimates</span><span><CalendarDays size={15} />{workDueSoon.length} due in 7 days</span></div>
                            <div className="teams-work-list">{selectedWorkItems.map((item) => {
                                const canManage = canManageWorkItem(item);
                                const canUpdateStatus = canChangeWorkStatus(item);
                                return <article className="teams-work-item" key={item.id}>
                                    <div className="teams-work-item-main">
                                        <span className={`teams-work-status-dot teams-status-${item.status.toLowerCase()}`} aria-hidden="true" />
                                        <div className="teams-work-item-copy"><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}<div className="teams-work-item-meta"><span><UserRound size={13} />{item.assigneeName}</span><span><CalendarDays size={13} />{formatDueDate(item.dueDate)}</span><span><Timer size={13} />{item.estimatedDurationMinutes == null ? 'No estimate' : formatEffort(item.estimatedDurationMinutes)}</span></div></div>
                                    </div>
                                    <div className="teams-work-item-actions">
                                        <span className={`teams-priority-badge teams-priority-${item.priority.toLowerCase()}`}>{item.priority}</span>
                                        <select aria-label={`Status for ${item.title}`} value={item.status} disabled={!canUpdateStatus} onChange={(event) => void changeWorkStatus(item, event.target.value)}>{workStatuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select>
                                        {canManage && <button className="teams-work-action" type="button" aria-label={`Edit ${item.title}`} title="Edit work item" onClick={() => openWorkItem(item)}><Pencil size={14} /></button>}
                                        {canManage && <button className="teams-work-action teams-work-delete" type="button" aria-label={`Delete ${item.title}`} title="Delete work item" onClick={() => void removeWorkItem(item)}><Trash2 size={14} /></button>}
                                    </div>
                                </article>;
                            })}</div>
                        </>}
                    </section>}

                    {selectedTeam && <div className="teams-roster-actions">
                        {selectedTeam.currentUserOwner && <button className="teams-secondary-button" type="button" onClick={openAddMember}><MailPlus size={17} /> Add existing member</button>}
                        {selectedTeam.currentUserOwner && <button className="teams-danger-button" type="button" onClick={() => void removeTeam()}><Trash2 size={16} /> Delete team</button>}
                    </div>}
                </main>

                <aside className="teams-side-column">
                    <section className="teams-panel teams-side-panel">
                        <div className="teams-side-title"><span className="teams-side-icon"><UsersRound size={18} /></span><div><h2>Membership &amp; access</h2><span className="teams-live-pill"><i /> Connected</span></div></div>
                        <p>Your roster is stored in Task Tide. Team membership currently shares names and email addresses only; personal tasks and schedules remain private.</p>
                        <div className="teams-access-row"><ShieldCheck size={17} /><span>Only the team owner can edit team details or manage members.</span></div>
                        {selectedTeam?.currentUserOwner && <button className="teams-primary-button teams-wide-button" type="button" onClick={openAddMember}><MailPlus size={17} /> Add an existing member</button>}
                    </section>

                    {selectedTeam && <section className="teams-panel teams-side-panel teams-capacity-panel">
                        <div className="teams-side-title"><span className="teams-side-icon"><Clock3 size={18} /></span><div><h2>Weekly team capacity</h2><span>{formatEffort(sharedCapacityMinutes)} shared by {sharedCapacityMembers.length}/{members.length} members</span></div></div>
                        <p>Share only the hours you can spend on this team each week. This doesn’t expose your personal timetable.</p>
                        {capacityForecastPercent == null
                            ? <div className="teams-capacity-forecast"><strong>Forecast needs complete data</strong><span>{!allMembersSharedCapacity ? `Waiting for ${members.length - sharedCapacityMembers.length} more member${members.length - sharedCapacityMembers.length === 1 ? '' : 's'} to share capacity.` : dueSoonUnestimatedCount ? `${dueSoonUnestimatedCount} item${dueSoonUnestimatedCount === 1 ? '' : 's'} due this week need an estimate.` : 'Share more than 0 hours to calculate utilization.'}</span></div>
                            : <div className="teams-capacity-forecast"><strong>{capacityForecastPercent}% of shared capacity</strong><span>{formatEffort(dueSoonMinutes)} estimated on items due in the next 7 days.</span></div>}
                        {undatedOpenCount > 0 && <p className="teams-capacity-note">{undatedOpenCount} open item{undatedOpenCount === 1 ? ' has' : 's have'} no due date and isn’t included in the 7-day estimate.</p>}
                        <form className="teams-capacity-form" onSubmit={saveCapacity}>
                            <label htmlFor="teams-weekly-capacity">Your available team hours per week</label>
                            <div className="teams-capacity-input-row"><input id="teams-weekly-capacity" type="number" min="0" max="60" step="0.25" required value={capacityDraft} onChange={(event) => setCapacityDraft(event.target.value)} /><span>hours / week</span></div>
                            <button className="teams-primary-button teams-wide-button" type="submit" disabled={capacitySaving || capacityDraft === ''}>{capacitySaving ? 'Saving…' : currentMember?.weeklyCapacityMinutes == null ? 'Share capacity' : 'Update shared capacity'}</button>
                            {currentMember?.weeklyCapacityMinutes != null && <button className="teams-capacity-clear" type="button" onClick={() => void stopSharingCapacity()} disabled={capacitySaving}>Stop sharing capacity</button>}
                        </form>
                    </section>}

                    <section className="teams-panel teams-side-panel teams-guidance-panel">
                        <div className="teams-side-title"><span className="teams-side-icon"><ArrowUpRight size={18} /></span><div><h2>Workload orchestration</h2><span>Next collaboration layer</span></div></div>
                        <p>Team work, estimates, and optional weekly capacity now use real records. Burnout risk, focus-window sync, and activity history need additional shared schedule data.</p>
                        <div className="teams-roadmap-item"><span><Check size={13} /></span>Persistent teams and membership</div>
                        <div className="teams-roadmap-item"><span><Check size={13} /></span>Team-assigned work and estimates</div>
                        <div className="teams-roadmap-item"><span><Check size={13} /></span>Optional weekly capacity sharing</div>
                        <div className="teams-roadmap-item teams-roadmap-pending"><span><ArrowDownRight size={13} /></span>Shared focus schedule and activity</div>
                    </section>

                    <section className="teams-panel teams-tips-panel"><div><UserRound size={16} /><strong>Adding someone</strong></div><p>They must already have a Task Tide account. Add the email address associated with that account.</p></section>
                    <div className="teams-user-note">Signed in as <strong>{user?.fullName || user?.email}</strong></div>
                </aside>
            </div>

            {dialog && <div className="teams-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(''); }}>
                <section className="teams-modal" role="dialog" aria-modal="true" aria-labelledby="teams-dialog-title">
                    <button className="teams-modal-close" type="button" aria-label="Close dialog" onClick={() => setDialog('')}><X size={18} /></button>
                    {dialog === 'work-item-create' || dialog === 'work-item-edit' ? <>
                        <span className="teams-modal-icon"><FolderKanban size={20} /></span><h2 id="teams-dialog-title">{dialog === 'work-item-create' ? 'Add team work' : 'Edit team work'}</h2><p>This item is visible to members of {selectedTeam?.name}. Personal tasks are not shared.</p>
                        <form onSubmit={saveWorkItem}>
                            <label htmlFor="teams-work-title">Title</label><input id="teams-work-title" required maxLength={150} autoFocus value={workItemForm.title} onChange={(event) => setWorkItemForm((current) => ({ ...current, title: event.target.value }))} placeholder="What needs to be done?" />
                            <label htmlFor="teams-work-description">Description <span>(optional)</span></label><textarea id="teams-work-description" rows="2" maxLength={1000} value={workItemForm.description} onChange={(event) => setWorkItemForm((current) => ({ ...current, description: event.target.value }))} placeholder="Add useful context for the team" />
                            <div className="teams-form-grid"><div><label htmlFor="teams-work-assignee">Assignee</label><select id="teams-work-assignee" required value={workItemForm.assigneeUserId} onChange={(event) => setWorkItemForm((current) => ({ ...current, assigneeUserId: event.target.value }))}>{members.map((member) => <option key={member.userId} value={member.userId}>{member.fullName}</option>)}</select></div><div><label htmlFor="teams-work-estimate">Estimate in minutes <span>(optional)</span></label><input id="teams-work-estimate" type="number" min="5" max="1440" step="5" value={workItemForm.estimatedDurationMinutes} onChange={(event) => setWorkItemForm((current) => ({ ...current, estimatedDurationMinutes: event.target.value }))} placeholder="60" /></div></div>
                            <div className="teams-form-grid"><div><label htmlFor="teams-work-due">Due date <span>(optional)</span></label><input id="teams-work-due" type="date" value={workItemForm.dueDate} onChange={(event) => setWorkItemForm((current) => ({ ...current, dueDate: event.target.value }))} /></div><div><label htmlFor="teams-work-priority">Priority</label><select id="teams-work-priority" value={workItemForm.priority} onChange={(event) => setWorkItemForm((current) => ({ ...current, priority: event.target.value }))}>{['LOW', 'MEDIUM', 'HIGH'].map((priority) => <option key={priority} value={priority}>{priority}</option>)}</select></div></div>
                            <label htmlFor="teams-work-status">Status</label><select id="teams-work-status" value={workItemForm.status} onChange={(event) => setWorkItemForm((current) => ({ ...current, status: event.target.value }))}>{workStatuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select>
                            {formError && <div className="teams-form-error" role="alert"><AlertCircle size={15} />{formError}</div>}
                            <div className="teams-modal-actions"><button className="teams-secondary-button" type="button" onClick={() => setDialog('')}>Cancel</button><button className="teams-primary-button" type="submit" disabled={saving || members.length === 0}>{saving ? 'Saving…' : dialog === 'work-item-create' ? 'Create work item' : 'Save changes'}</button></div>
                        </form>
                    </> : dialog === 'member' ? <>
                        <span className="teams-modal-icon"><MailPlus size={20} /></span><h2 id="teams-dialog-title">Add a team member</h2><p>Enter the email address of an existing Task Tide account.</p>
                        <form onSubmit={submitMember}>
                            <label htmlFor="teams-member-email">Account email</label><input id="teams-member-email" type="email" required maxLength={254} autoComplete="email" placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
                            {formError && <div className="teams-form-error" role="alert"><AlertCircle size={15} />{formError}</div>}
                            <div className="teams-modal-actions"><button className="teams-secondary-button" type="button" onClick={() => setDialog('')}>Cancel</button><button className="teams-primary-button" type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add member'}</button></div>
                        </form>
                    </> : <>
                        <span className="teams-modal-icon"><FolderKanban size={20} /></span><h2 id="teams-dialog-title">{dialog === 'create' ? 'Create a team' : 'Edit team details'}</h2><p>{dialog === 'create' ? 'Start a shared space for existing Task Tide members.' : 'Update the name or description for this team.'}</p>
                        <form onSubmit={saveTeam}>
                            <label htmlFor="teams-name">Team name</label><input id="teams-name" required maxLength={80} autoFocus value={teamForm.name} onChange={(event) => setTeamForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Product team" />
                            <label htmlFor="teams-description">Description <span>(optional)</span></label><textarea id="teams-description" rows="3" maxLength={500} value={teamForm.description} onChange={(event) => setTeamForm((current) => ({ ...current, description: event.target.value }))} placeholder="What is this team working on?" />
                            {formError && <div className="teams-form-error" role="alert"><AlertCircle size={15} />{formError}</div>}
                            <div className="teams-modal-actions"><button className="teams-secondary-button" type="button" onClick={() => setDialog('')}>Cancel</button><button className="teams-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : dialog === 'create' ? 'Create team' : 'Save changes'}</button></div>
                        </form>
                    </>}
                </section>
            </div>}
        </section>
    );
}

export default Teams;
