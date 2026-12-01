import { useState } from 'react';
import { ArrowRight, Waves } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import TideBackdrop from '../components/TideBackdrop';
import './AuthPages.css';

function SignIn() {
    const { login } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            await login({ email: form.email.trim(), password: form.password });
            navigate(location.state?.from?.pathname || '/', { replace: true });
        } catch (failure) {
            setError(failure.message || 'Could not sign in. Check your email and password.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="auth-page">
            <header className="auth-header">
                <Link className="auth-brand" to="/sign-in"><span className="auth-brand-icon"><Waves size={21} /></span><strong>Task Tide</strong></Link>
                <p>New to Task Tide? <Link to="/create-account">Create account</Link></p>
            </header>
            <main className="auth-main">
                <TideBackdrop />
                <section className="auth-card" aria-labelledby="sign-in-heading">
                    <div className="auth-card-mark"><Waves size={20} /></div>
                    <p className="auth-eyebrow">YOUR PERSONAL WORKSPACE</p>
                    <h1 id="sign-in-heading">Welcome back to Task Tide</h1>
                    <p className="auth-intro">Sign in to continue with your tasks, goals, and daily plans.</p>
                    <div className="auth-divider"><span>Sign in with your account</span></div>
                    <form className="auth-form" onSubmit={submit}>
                        <label htmlFor="sign-in-email">Work Email Address</label>
                        <input id="sign-in-email" type="email" autoComplete="email" required maxLength={254} placeholder="name@example.com" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
                        <label htmlFor="sign-in-password">Password</label>
                        <input id="sign-in-password" type="password" autoComplete="current-password" required maxLength={72} placeholder="Enter your password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} />
                        {error && <p className="auth-error" role="alert">{error}</p>}
                        <button className="auth-submit" type="submit" disabled={saving}>{saving ? 'Signing in…' : 'Sign in'}<ArrowRight size={17} /></button>
                    </form>
                    <p className="auth-card-footnote">Your account keeps your Task Tide records private.</p>
                </section>
            </main>
            <footer className="auth-footer">Task Tide · Personal productivity, planned around you.</footer>
        </div>
    );
}

export default SignIn;
