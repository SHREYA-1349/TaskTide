import { useState } from 'react';
import { ArrowRight, Waves } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import './AuthPages.css';

function CreateAccount() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ fullName: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            await register({ ...form, fullName: form.fullName.trim(), email: form.email.trim() });
            navigate('/', { replace: true });
        } catch (failure) {
            setError(failure.message || 'Could not create your account.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="auth-page">
            <header className="auth-header">
                <Link className="auth-brand" to="/sign-in"><span className="auth-brand-icon"><Waves size={21} /></span><strong>Task Tide</strong></Link>
                <p>Already have an account? <Link to="/sign-in">Sign in</Link></p>
            </header>
            <main className="auth-main">
                <section className="auth-card auth-create-card" aria-labelledby="create-account-heading">
                    <div className="auth-card-mark"><Waves size={20} /></div>
                    <p className="auth-eyebrow">A CALMER WAY TO PLAN</p>
                    <h1 id="create-account-heading">Create your account</h1>
                    <p className="auth-intro">Set up your personal workspace and keep your progress in one place.</p>
                    <div className="auth-divider"><span>Register with your email</span></div>
                    <form className="auth-form" onSubmit={submit}>
                        <label htmlFor="create-full-name">Full Name</label>
                        <input id="create-full-name" type="text" autoComplete="name" required maxLength={100} placeholder="Your name" value={form.fullName} onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))} />
                        <label htmlFor="create-email">Work Email Address</label>
                        <input id="create-email" type="email" autoComplete="email" required maxLength={254} placeholder="name@example.com" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
                        <label htmlFor="create-password">Create Password</label>
                        <input id="create-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} placeholder="At least 8 characters" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} />
                        <p className="auth-password-note">Use 8–72 characters. Your password is stored as a secure hash.</p>
                        {error && <p className="auth-error" role="alert">{error}</p>}
                        <button className="auth-submit" type="submit" disabled={saving}>{saving ? 'Creating account…' : 'Create account'}<ArrowRight size={17} /></button>
                    </form>
                    <p className="auth-card-footnote">Creating an account signs you in and opens your private workspace.</p>
                </section>
            </main>
            <footer className="auth-footer">Task Tide · Personal productivity, planned around you.</footer>
        </div>
    );
}

export default CreateAccount;
