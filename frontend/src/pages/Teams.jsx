import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    AlertCircle,
    ArrowDownRight,
    ArrowUpRight,
    Check,
    ChevronDown,
    CircleHelp,
    Clock3,
    FolderKanban,
    MailPlus,
    Plus,
    RefreshCw,
    Search,
    ShieldCheck,
    Trash2,
    UserRound,
    UsersRound,
    X,
} from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { addTeamMember, createTeam, deleteTeam, getTeam, getTeams, removeTeamMember, updateTeam } from '../api/teams';
import './Teams.css';

const emptyTeamForm = { name: '', description: '' };
const emptyMembers = [];

function formatJoined(value) {
    if (!value) return 'Recently joined';
    return `Joined ${new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

function initials(name = '') {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

function Teams() {
    const { user } = useAuth();
    const [teams, setTeams] = useState([]);
    const [selectedTeamId, setSelectedTeamId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [dialog, setDialog] = useState('');
    const [teamForm, setTeamForm] = useState(emptyTeamForm);
    const [email, setEmail] = useState('');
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
        getTeam(selectedTeamId).then((result) => {
            if (active) setDetail(result);
        }).catch((failure) => {
            if (active) setError(failure.message || 'Could not load this team.');
        });
        return () => { active = false; };
    }, [selectedTeamId]);

    const selectedDetail = detail?.team?.id === selectedTeamId ? detail : null;
    const members = selectedDetail?.members ?? emptyMembers;
    const selectedTeam = selectedDetail?.team || null;
    const visibleMembers = useMemo(() => {
        const term = query.trim().toLocaleLowerCase();
        if (!term) return members;
        return members.filter((member) => `${member.fullName} ${member.email} ${member.role}`.toLocaleLowerCase().includes(term));
    }, [members, query]);
    const totalMembers = teams.reduce((sum, team) => sum + (team.memberCount || 0), 0);
    const ownerTeamCount = teams.filter((team) => team.currentUserOwner).length;

    const refresh = async () => {
        setRefreshing(true);
        await loadTeams(false);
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
            setDetail(await getTeam(selectedTeamId));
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
            setDetail(await getTeam(selectedTeamId));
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
                <article className="teams-stat-card"><div className="teams-stat-top"><span>Teams you own</span><ShieldCheck size={18} /></div><strong>{loading ? '—' : ownerTeamCount}</strong><small>Owner permissions apply to team settings</small></article>
                <article className="teams-stat-card teams-stat-note"><div className="teams-stat-top"><span>Workload insights</span><CircleHelp size={18} /></div><strong>Not connected</strong><small>Task assignments and shared schedules aren’t part of Teams yet.</small></article>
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
                            </article>)}
                        </div>}
                    </section>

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

                    <section className="teams-panel teams-side-panel teams-guidance-panel">
                        <div className="teams-side-title"><span className="teams-side-icon"><ArrowUpRight size={18} /></span><div><h2>Workload orchestration</h2><span>Next collaboration layer</span></div></div>
                        <p>Shared task assignment, capacity summaries, focus-window sync, and activity history need their own data model and APIs. They won’t be shown as sample metrics.</p>
                        <div className="teams-roadmap-item"><span><Check size={13} /></span>Persistent teams and membership</div>
                        <div className="teams-roadmap-item teams-roadmap-pending"><span><ArrowDownRight size={13} /></span>Shared assignments and workload data</div>
                    </section>

                    <section className="teams-panel teams-tips-panel"><div><UserRound size={16} /><strong>Adding someone</strong></div><p>They must already have a Task Tide account. Add the email address associated with that account.</p></section>
                    <div className="teams-user-note">Signed in as <strong>{user?.fullName || user?.email}</strong></div>
                </aside>
            </div>

            {dialog && <div className="teams-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(''); }}>
                <section className="teams-modal" role="dialog" aria-modal="true" aria-labelledby="teams-dialog-title">
                    <button className="teams-modal-close" type="button" aria-label="Close dialog" onClick={() => setDialog('')}><X size={18} /></button>
                    {dialog === 'member' ? <>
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
