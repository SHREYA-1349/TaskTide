
import { useLocation, useNavigate } from 'react-router-dom';

import {
    Search,
    CalendarClock,
    Plus,
    Bell,
    CircleHelp,
    Menu,
} from 'lucide-react';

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

    const currentPage = pageNames[location.pathname] || 'Home';

    const searchTasks = (event) => {
        event.preventDefault();
        const query = new FormData(event.currentTarget).get('q').trim();
        navigate(query ? `/?q=${encodeURIComponent(query)}` : '/');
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
                <button className="topbar-button schedule-button" type="button" disabled title="Timetable generation is not available yet">
                    <CalendarClock size={17} />
                    <span>Auto Schedule</span>
                </button>

                <button className="topbar-button new-task-button" type="button" onClick={() => navigate('/#new-task')}>
                    <Plus size={18} />
                    <span>New Task</span>
                </button>

                <button
                    className="topbar-icon-button"
                    aria-label="Notifications"
                    title="Notifications are not available yet"
                    type="button"
                    disabled
                >
                    <Bell size={19} />
                </button>

                <button
                    className="topbar-icon-button"
                    aria-label="Help"
                    title="Help is not available yet"
                    type="button"
                    disabled
                >
                    <CircleHelp size={19} />
                </button>

                <button className="topbar-profile" aria-label="Open profile" type="button" disabled title="Profile settings are not available yet">
                    S
                </button>
            </div>
        </header>
    );
}

export default Topbar;
