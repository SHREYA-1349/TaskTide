
import { useLocation, useNavigate } from 'react-router-dom';

import {
    Search,
    CalendarClock,
    Plus,
    Bell,
    CircleHelp,
    Menu,
    LogOut,
    CheckCheck,
    AlertCircle,
    LoaderCircle,
    RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../api/notifications';

const pageNames = {
    '/': 'Home',
    '/tasks': 'My Tasks',
    '/timetable': 'Timetable',
    '/calendar': 'Calendar',
    '/projects': 'Projects',
    '/teams': 'Teams',
    '/goals': 'Goals & Habits',
    '/habits': 'Habits',
    '/analytics': 'Analytics',
    '/achievements': 'Achievements',
    '/settings': 'Settings',
};

function Topbar({ onMenuClick, menuExpanded = false }) {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [profileOpen, setProfileOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [notificationData, setNotificationData] = useState({ unreadCount: 0, notifications: [] });
    const [notificationsLoading, setNotificationsLoading] = useState(true);
    const [notificationsError, setNotificationsError] = useState('');
    const [notificationAction, setNotificationAction] = useState('');
    const notificationPanelRef = useRef(null);

    const currentPage = pageNames[location.pathname] || 'Home';

    const refreshNotifications = useCallback(async () => {
        setNotificationsLoading(true);
        setNotificationsError('');
        try {
            setNotificationData(await getNotifications());
        } catch (error) {
            setNotificationsError(error.message || 'Could not load notifications.');
        } finally {
            setNotificationsLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        getNotifications()
            .then((data) => { if (active) setNotificationData(data); })
            .catch((error) => { if (active) setNotificationsError(error.message || 'Could not load notifications.'); })
            .finally(() => { if (active) setNotificationsLoading(false); });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (!notificationsOpen) return undefined;
        const closeOnOutsideClick = (event) => {
            if (!notificationPanelRef.current?.contains(event.target)) setNotificationsOpen(false);
        };
        const closeOnEscape = (event) => {
            if (event.key === 'Escape') setNotificationsOpen(false);
        };
        document.addEventListener('pointerdown', closeOnOutsideClick);
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            document.removeEventListener('pointerdown', closeOnOutsideClick);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [notificationsOpen]);

    const toggleNotifications = () => {
        const shouldOpen = !notificationsOpen;
        setNotificationsOpen(shouldOpen);
        setProfileOpen(false);
        if (shouldOpen) refreshNotifications();
    };

    const openNotification = async (notification) => {
        setNotificationAction(String(notification.id));
        setNotificationsError('');
        try {
            if (!notification.readAt) {
                const updated = await markNotificationRead(notification.id);
                setNotificationData((current) => ({
                    unreadCount: Math.max(0, current.unreadCount - 1),
                    notifications: current.notifications.map((item) => item.id === updated.id ? updated : item),
                }));
            }
            setNotificationsOpen(false);
            navigate(notification.targetPath || '/');
        } catch (error) {
            setNotificationsError(error.message || 'Could not mark this notification as read.');
        } finally {
            setNotificationAction('');
        }
    };

    const markAllRead = async () => {
        setNotificationAction('all');
        setNotificationsError('');
        try {
            await markAllNotificationsRead();
            const readAt = new Date().toISOString();
            setNotificationData((current) => ({
                unreadCount: 0,
                notifications: current.notifications.map((item) => ({ ...item, readAt: item.readAt || readAt })),
            }));
        } catch (error) {
            setNotificationsError(error.message || 'Could not mark notifications as read.');
        } finally {
            setNotificationAction('');
        }
    };

    const searchTasks = (event) => {
        event.preventDefault();
        const query = new FormData(event.currentTarget).get('q').trim();
        navigate(query ? `/?q=${encodeURIComponent(query)}` : '/');
    };

    const handleLogout = async () => {
        try { await logout(); } catch { /* End the local view even if the server session already expired. */ }
        navigate('/sign-in', { replace: true });
        setProfileOpen(false);
    };

    return (
        <header className="topbar">
            <button
                className="navigation-toggle"
                type="button"
                aria-label={menuExpanded ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuExpanded}
                onClick={onMenuClick}
            >
                <Menu size={20} />
            </button>
            {/* Current page */}
            <div className="topbar-breadcrumb">
                <span>My Workspace</span>
                <span className="breadcrumb-divider">/</span>
                <strong>{currentPage}</strong>
            </div>

            {/* Search */}
            <form className="topbar-search" role="search" onSubmit={searchTasks}>
                <Search size={18} />
                <input
                    type="search"
                    key={location.search}
                    name="q"
                    placeholder="Search tasks..."
                    aria-label="Search tasks"
                    defaultValue={new URLSearchParams(location.search).get('q') || ''}
                />
                <kbd>⌘ K</kbd>
            </form>

            {/* Actions */}
            <div className="topbar-actions">
                <button
                    className="topbar-button schedule-button"
                    type="button"
                    title="Generate a timetable for today"
                    onClick={() => navigate('/timetable', { state: { autoGenerateTimetable: true } })}
                >
                    <CalendarClock size={17} />
                    <span>Auto Schedule</span>
                </button>

                <button className="topbar-button new-task-button" type="button" onClick={() => navigate('/#new-task')}>
                    <Plus size={18} />
                    <span>New Task</span>
                </button>

                <div className="topbar-notification-wrap" ref={notificationPanelRef}>
                    <button
                        className="topbar-icon-button topbar-notification-button"
                        aria-label={notificationData.unreadCount ? `Notifications, ${notificationData.unreadCount} unread` : 'Notifications'}
                        aria-expanded={notificationsOpen}
                        aria-controls="topbar-notification-panel"
                        title="Notifications"
                        type="button"
                        onClick={toggleNotifications}
                    >
                        <Bell size={19} />
                        {notificationData.unreadCount > 0 && <span className="notification-count">{notificationData.unreadCount > 99 ? '99+' : notificationData.unreadCount}</span>}
                    </button>
                    {notificationsOpen && <section className="topbar-notification-panel" id="topbar-notification-panel" aria-label="Notifications" aria-busy={notificationsLoading}>
                        <header className="notification-panel-header">
                            <div><strong>Notifications</strong><span>{notificationData.unreadCount ? `${notificationData.unreadCount} unread` : 'You’re all caught up'}</span></div>
                            <button type="button" className="notification-mark-all" onClick={markAllRead} disabled={!notificationData.unreadCount || Boolean(notificationAction)}>
                                <CheckCheck size={14} /> Mark all read
                            </button>
                        </header>
                        {notificationsError && <div className="notification-panel-error" role="alert"><AlertCircle size={15} /><span>{notificationsError}</span><button type="button" onClick={refreshNotifications} aria-label="Retry loading notifications"><RefreshCw size={14} /></button></div>}
                        {notificationsLoading ? <div className="notification-panel-state" role="status"><LoaderCircle size={17} className="notification-spinner" /> Loading notifications…</div>
                            : notificationData.notifications.length === 0 ? <div className="notification-panel-state">You don’t have any notifications yet.</div>
                                : <ul className="notification-list">{notificationData.notifications.map((notification) => <li key={notification.id}>
                                    <button className={`notification-item${notification.readAt ? '' : ' is-unread'}`} type="button" onClick={() => openNotification(notification)} disabled={Boolean(notificationAction)}>
                                        <span className="notification-item-marker" aria-hidden="true" />
                                        <span className="notification-item-content"><strong>{notification.title}</strong><span>{notification.message}</span><time dateTime={notification.createdAt}>{new Date(notification.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></span>
                                        {notificationAction === String(notification.id) && <LoaderCircle size={15} className="notification-spinner" />}
                                    </button>
                                </li>)}</ul>}
                    </section>}
                </div>

                <button
                    className="topbar-icon-button"
                    aria-label="Help"
                    title="Help is not available yet"
                    type="button"
                    disabled
                >
                    <CircleHelp size={19} />
                </button>

                <div className="topbar-profile-wrap">
                    <button className="topbar-profile" aria-label="Open profile menu" aria-expanded={profileOpen} type="button" onClick={() => setProfileOpen((open) => !open)} title={user?.fullName || 'Profile'}>
                        {(user?.fullName || user?.email || '?').slice(0, 1).toUpperCase()}
                    </button>
                    {profileOpen && <div className="topbar-account-menu"><strong>{user?.fullName}</strong><span>{user?.email}</span><button type="button" onClick={handleLogout}><LogOut size={15} /> Sign out</button></div>}
                </div>
            </div>
        </header>
    );
}

export default Topbar;
