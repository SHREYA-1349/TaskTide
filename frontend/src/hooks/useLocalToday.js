import { useEffect, useState } from 'react';

function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export default function useLocalToday() {
    const [today, setToday] = useState(startOfToday);

    useEffect(() => {
        const refresh = () => {
            const current = startOfToday();
            setToday((previous) => previous.getTime() === current.getTime() ? previous : current);
        };
        const timer = window.setInterval(refresh, 60_000);
        window.addEventListener('focus', refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('focus', refresh);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, []);

    return today;
}
