
import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

import {
    Waves,
    Home,
    ListTodo,
    CalendarDays,
    Clock3,
    FolderKanban,
    Users,
    Target,
    ChartNoAxesCombined,
    Trophy,
    Settings,
    ChevronDown,
    Sparkles,
} from 'lucide-react';

const navigationItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'My Tasks', path: '/tasks', icon: ListTodo },
    { name: 'Timetable', path: '/timetable', icon: Clock3 },
    { name: 'Calendar', path: '/calendar', icon: CalendarDays },
    { name: 'Projects', path: '/projects', icon: FolderKanban },
    { name: 'Teams', path: '/teams', icon: Users },
    { name: 'Goals & Habits', path: '/goals', icon: Target },
    { name: 'Analytics', path: '/analytics', icon: ChartNoAxesCombined },
    { name: 'Achievements', path: '/achievements', icon: Trophy },
    { name: 'Settings', path: '/settings', icon: Settings },
];

function Sidebar({ mobileOpen = false, onNavigate }) {
    const { user } = useAuth();
    return (
        <aside className={`sidebar${mobileOpen ? ' sidebar-open' : ''}`}>
            {/* Brand */}
            <div className="sidebar-brand">
                <div className="brand-icon">
                    <Waves size={23} />
                </div>

                <div className="brand-name">
                    <h2>Task Tide</h2>
                    <span>PRO</span>
                </div>
            </div>

            {/* Workspace selector */}
            <button className="workspace-selector">
                <div className="workspace-avatar">
                    <Sparkles size={17} />
                </div>

                <div className="workspace-details">
                    <span>Workspace</span>
                    <strong>My Workspace</strong>
                </div>

                <ChevronDown size={17} />
            </button>

            {/* Navigation */}
            <div className="sidebar-navigation">
                <p className="sidebar-section-label">WORKSPACE</p>

                <nav className="sidebar-links">
                    {navigationItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === '/'}
                                className={({ isActive }) =>
                                    `sidebar-link ${isActive ? 'active' : ''}`
                                }
                                onClick={onNavigate}
                            >
                                <Icon size={19} strokeWidth={1.8} />
                                <span>{item.name}</span>
                            </NavLink>
                        );
                    })}
                </nav>
            </div>

            {/* Bottom profile area */}
            <div className="sidebar-bottom">
                <div className="sidebar-profile">
                    <div className="profile-avatar">{(user?.fullName || user?.email || '?').slice(0, 1).toUpperCase()}</div>

                    <div className="profile-details">
                        <strong>{user?.fullName || 'Your Profile'}</strong>
                        <span>{user?.email || 'Personal workspace'}</span>
                    </div>

                    <Settings size={17} />
                </div>

                <p className="sidebar-quote">Make today count.</p>
            </div>
        </aside>
    );
}

export default Sidebar;
