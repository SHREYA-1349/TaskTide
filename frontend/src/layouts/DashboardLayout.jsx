
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

function DashboardLayout() {
    const location = useLocation();
    const [openNavigationPath, setOpenNavigationPath] = useState(null);
    const mobileNavigationOpen = openNavigationPath === location.pathname;

    useEffect(() => {
        if (!mobileNavigationOpen) return undefined;

        const closeOnEscape = (event) => {
            if (event.key === 'Escape') setOpenNavigationPath(null);
        };

        window.addEventListener('keydown', closeOnEscape);
        return () => window.removeEventListener('keydown', closeOnEscape);
    }, [mobileNavigationOpen]);

    return (
        <div className="dashboard-layout">
            {mobileNavigationOpen && (
                <button
                    className="navigation-backdrop"
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={() => setOpenNavigationPath(null)}
                />
            )}

            <Sidebar
                mobileOpen={mobileNavigationOpen}
                onNavigate={() => setOpenNavigationPath(null)}
            />

            <div className="dashboard-main">
                <Topbar
                    onMenuClick={() => setOpenNavigationPath(mobileNavigationOpen ? null : location.pathname)}
                    menuExpanded={mobileNavigationOpen}
                />

                <main className="page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default DashboardLayout;
