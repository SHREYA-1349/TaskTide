import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Check, Clock3, RefreshCw, Save, UserRound } from 'lucide-react';
import { getTimetableSettings, saveTimetableSettings } from '../api/timetable';
import { useAuth } from '../auth/useAuth';
import './Settings.css';

const defaultAvailability = {
    workdayStart: '08:00',
    workdayEnd: '17:00',
    dailyFocusLimitMinutes: '420',
    breakMinutes: '15',
};

function toFormSettings(settings) {
    return {
        workdayStart: settings.workdayStart.slice(0, 5),
        workdayEnd: settings.workdayEnd.slice(0, 5),
        dailyFocusLimitMinutes: String(settings.dailyFocusLimitMinutes),
        breakMinutes: String(settings.breakMinutes),
    };
}

function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
}

function Settings() {
    const { user, updateProfile, changePassword } = useAuth();
    const [profileName, setProfileName] = useState(user?.fullName || '');
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileError, setProfileError] = useState('');
    const [profileMessage, setProfileMessage] = useState('');
    const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordMessage, setPasswordMessage] = useState('');
    const [form, setForm] = useState(defaultAvailability);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const refreshSettings = useCallback(async () => {
        setLoading(true);
        setError('');
        setMessage('');
        try {
            setForm(toFormSettings(await getTimetableSettings()));
        } catch (loadError) {
            setError(loadError.message || 'Could not load your saved settings.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        getTimetableSettings()
            .then((settings) => { if (active) setForm(toFormSettings(settings)); })
            .catch((loadError) => { if (active) setError(loadError.message || 'Could not load your saved settings.'); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);

    async function saveProfile(event) {
        event.preventDefault();
        const fullName = profileName.trim();
        if (!fullName) { setProfileError('Enter your full name.'); return; }
        setProfileSaving(true);
        setProfileError('');
        setProfileMessage('');
        try {
            const updatedUser = await updateProfile({ fullName });
            setProfileName(updatedUser.fullName);
            setProfileMessage('Profile name saved.');
        } catch (saveError) {
            setProfileError(saveError.message || 'Could not save your profile name.');
        } finally { setProfileSaving(false); }
    }

    async function savePassword(event) {
        event.preventDefault();
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setPasswordError('The new password and confirmation do not match.');
            return;
        }
        if (passwordForm.newPassword === passwordForm.currentPassword) {
            setPasswordError('Choose a password different from your current password.');
            return;
        }
        setPasswordSaving(true);
        setPasswordError('');
        setPasswordMessage('');
        try {
            await changePassword({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setPasswordMessage('Password changed. Your current session remains active.');
        } catch (saveError) {
            setPasswordError(saveError.message || 'Could not change your password.');
        } finally { setPasswordSaving(false); }
    }

    function updateField(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setError('');
        setMessage('');
    }

    async function saveAvailability(event) {
        event.preventDefault();
        if (form.workdayEnd <= form.workdayStart) {
            setError('Workday end must be later than workday start.');
            return;
        }

        setSaving(true);
        setError('');
        setMessage('');
        try {
            const saved = await saveTimetableSettings({
                workdayStart: `${form.workdayStart}:00`,
                workdayEnd: `${form.workdayEnd}:00`,
                dailyFocusLimitMinutes: Number(form.dailyFocusLimitMinutes),
                breakMinutes: Number(form.breakMinutes),
            });
            setForm(toFormSettings(saved));
            setMessage('Availability saved. Generate a day plan to use these settings.');
        } catch (saveError) {
            setError(saveError.message || 'Could not save your availability.');
        } finally {
            setSaving(false);
        }
    }

    const initial = (user?.fullName || user?.email || '?').trim().slice(0, 1).toUpperCase();

    return (
        <div className="settings-page">
            <header className="settings-page-header">
                <div>
                    <span className="settings-eyebrow">YOUR WORKSPACE</span>
                    <h1>Settings</h1>
                    <p>Manage your account details and saved planning availability.</p>
                </div>
                <button className="settings-refresh" type="button" onClick={refreshSettings} disabled={loading} aria-label="Refresh saved settings">
                    <RefreshCw size={15} className={loading ? 'settings-refresh-spinning' : ''} /> Refresh
                </button>
            </header>

            {error ? <div className="settings-alert settings-alert-error" role="alert"><AlertCircle size={16} /><span>{error}</span></div> : null}

            <section className="settings-section" aria-labelledby="settings-profile-title">
                <div className="settings-section-heading">
                    <span className="settings-section-icon"><UserRound size={17} /></span>
                    <div><h2 id="settings-profile-title">Account profile</h2><p>Details for the account you are currently signed into.</p></div>
                </div>
                <div className="settings-profile-card">
                    <div className="settings-avatar" aria-hidden="true">{initial}</div>
                    <form className="settings-profile-fields" onSubmit={saveProfile}>
                        <label><span>Full name</span><input value={profileName} onChange={(event) => { setProfileName(event.target.value); setProfileError(''); setProfileMessage(''); }} maxLength={100} required /></label>
                        <label><span>Email address</span><input value={user?.email || ''} readOnly /></label>
                        <div className="settings-account-meta"><span>Account created</span><strong>{formatDate(user?.createdAt)}</strong></div>
                        <div className="settings-profile-actions">
                            <button className="settings-save-button" type="submit" disabled={profileSaving}><Save size={15} />{profileSaving ? 'Saving…' : 'Save profile'}</button>
                            {profileMessage ? <p className="settings-alert settings-alert-success" role="status"><Check size={15} />{profileMessage}</p> : null}
                            {profileError ? <p className="settings-alert settings-alert-error" role="alert"><AlertCircle size={15} />{profileError}</p> : null}
                        </div>
                    </form>
                    <p className="settings-readonly-note">Email changes are not available yet.</p>
                </div>
            </section>

            <section className="settings-section" aria-labelledby="settings-password-title">
                <div className="settings-section-heading">
                    <span className="settings-section-icon"><UserRound size={17} /></span>
                    <div><h2 id="settings-password-title">Change password</h2><p>Confirm your current password before choosing a new one.</p></div>
                </div>
                <div className="settings-availability-card">
                    <form className="settings-availability-form" onSubmit={savePassword}>
                        <div className="settings-fields-grid settings-password-grid">
                            <label><span>Current password</span><input type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(event) => { setPasswordForm((current) => ({ ...current, currentPassword: event.target.value })); setPasswordError(''); setPasswordMessage(''); }} required /></label>
                            <label><span>New password</span><input type="password" autoComplete="new-password" minLength={8} maxLength={72} value={passwordForm.newPassword} onChange={(event) => { setPasswordForm((current) => ({ ...current, newPassword: event.target.value })); setPasswordError(''); setPasswordMessage(''); }} required /><small>Use 8 to 72 characters.</small></label>
                            <label><span>Confirm new password</span><input type="password" autoComplete="new-password" minLength={8} maxLength={72} value={passwordForm.confirmPassword} onChange={(event) => { setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value })); setPasswordError(''); setPasswordMessage(''); }} required /></label>
                        </div>
                        <div className="settings-form-footer">
                            <button className="settings-save-button" type="submit" disabled={passwordSaving}>{passwordSaving ? 'Changing…' : 'Change password'}</button>
                            {passwordMessage ? <p className="settings-alert settings-alert-success" role="status"><Check size={15} />{passwordMessage}</p> : null}
                            {passwordError ? <p className="settings-alert settings-alert-error" role="alert"><AlertCircle size={15} />{passwordError}</p> : null}
                        </div>
                    </form>
                </div>
            </section>

            <section className="settings-section" aria-labelledby="settings-availability-title">
                <div className="settings-section-heading">
                    <span className="settings-section-icon settings-section-icon-teal"><Clock3 size={17} /></span>
                    <div><h2 id="settings-availability-title">Planning availability</h2><p>These saved limits guide automatic timetable generation.</p></div>
                </div>
                <div className="settings-availability-card">
                    {loading ? <div className="settings-loading" role="status">Loading saved availability…</div> : <form className="settings-availability-form" onSubmit={saveAvailability}>
                        <div className="settings-form-intro"><strong>Workday and focus rules</strong><span>Saved to your Task Tide account</span></div>
                        <div className="settings-fields-grid">
                            <label><span>Workday starts</span><input type="time" name="workdayStart" value={form.workdayStart} onChange={updateField} required /></label>
                            <label><span>Workday ends</span><input type="time" name="workdayEnd" value={form.workdayEnd} onChange={updateField} required /></label>
                            <label><span>Daily focus limit</span><div className="settings-input-suffix"><input type="number" name="dailyFocusLimitMinutes" value={form.dailyFocusLimitMinutes} onChange={updateField} min="30" max="720" step="15" required /><span>minutes</span></div><small>Choose between 30 and 720 minutes.</small></label>
                            <label><span>Break between tasks</span><div className="settings-input-suffix"><input type="number" name="breakMinutes" value={form.breakMinutes} onChange={updateField} min="0" max="60" step="5" required /><span>minutes</span></div><small>Choose between 0 and 60 minutes.</small></label>
                        </div>
                        <div className="settings-form-footer">
                            <button className="settings-save-button" type="submit" disabled={saving || loading}><Save size={15} />{saving ? 'Saving…' : 'Save availability'}</button>
                            {message ? <p className="settings-alert settings-alert-success" role="status"><Check size={15} />{message}</p> : null}
                        </div>
                    </form>}
                </div>
            </section>
        </div>
    );
}

export default Settings;
