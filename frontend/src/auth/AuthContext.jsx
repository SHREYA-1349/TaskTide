
import { useEffect, useMemo, useState } from 'react';
import {
    changeCurrentUserPassword,
    getCurrentUser,
    prepareSession,
    registerAccount,
    signIn,
    signOut,
    updateCurrentUserProfile
} from '../api/auth';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        async function initializeAuth() {
            try {
                await prepareSession();

                const currentUser = await getCurrentUser();

                if (active) {
                    setUser(currentUser);
                }
            } catch {
                if (active) {
                    setUser(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        initializeAuth();

        return () => {
            active = false;
        };
    }, []);

    const value = useMemo(() => ({
        user,
        loading,

        async login(credentials) {
            const signedInUser = await signIn(credentials);
            setUser(signedInUser);
            return signedInUser;
        },

        async register(account) {
            await registerAccount(account);

            const signedInUser = await signIn({
                email: account.email,
                password: account.password
            });

            setUser(signedInUser);
            return signedInUser;
        },

        async updateProfile(profile) {
            const updatedUser = await updateCurrentUserProfile(profile);
            setUser(updatedUser);
            return updatedUser;
        },

        async changePassword(passwordChange) {
            await changeCurrentUserPassword(passwordChange);
        },

        async logout() {
            try {
                await signOut();
            } finally {
                setUser(null);
            }
        }
    }), [user, loading]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
