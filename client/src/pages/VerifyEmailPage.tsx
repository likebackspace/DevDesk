import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthShell } from './AuthPages';
import { api } from '@/services/api';

type VerificationStatus = 'loading' | 'success' | 'error';
const verificationRequests = new Map<string, Promise<boolean>>();

export function VerifyEmailPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');

    const [status, setStatus] = useState<VerificationStatus>('loading');
    const [message, setMessage] = useState('Please wait while we verify your email.');


    useEffect(() => {
        let active = true;

        if (!token) {
            setStatus('error');
            setMessage('Your verification link is missing its token.');
            return;
        }

        let verification = verificationRequests.get(token);

        if (!verification) {
            verification = api<{ verified: boolean }>(
                '/api/auth/verify-email',
                {
                    method: 'POST',
                    json: { token },
                },
            ).then((response) => {
                if (!response.data.verified) {
                    throw new Error('Email verification could not be completed.');
                }

                return true;
            });

            verificationRequests.set(token, verification);
        }

        verification
            .then(() => {
                if (!active) return;

                setStatus('success');
                setMessage('Your DevDesk account is now verified. You can log in.');
            })
            .catch((error) => {
                if (!active) return;

                setStatus('error');
                setMessage(
                    error instanceof Error
                        ? error.message
                        : 'Unable to verify your email. Please try again.',
                );
            });

        return () => {
            active = false;
        };
    }, [token]);

    return (
        <AuthShell
            title={
                status === 'loading'
                    ? 'Verifying your email'
                    : status === 'success'
                        ? 'Email verified!'
                        : 'Verification failed'
            }
            subtitle={message}
        >
            <div className="space-y-4">
                {status === 'loading' && (
                    <p className="text-center text-sm text-(--text-muted)]">
                        Please keep this page open for a moment.
                    </p>
                )}

                {status === 'success' && (
                    <Link
                        to="/login"
                        className="block w-full rounded-xl bg-(--accent)] px-4 py-3 text-center font-medium text-white"
                    >
                        Continue to login
                    </Link>
                )}

                {status === 'error' && (
                    <div className="space-y-3">
                        <Link
                            to="/login"
                            className="block w-full rounded-xl bg-(--accent)] px-4 py-3 text-center font-medium text-white"
                        >
                            Go to login
                        </Link>

                        <p className="text-center text-sm text-(--text-muted)]">
                            If your verification link has expired, you can request a new one.
                        </p>
                    </div>
                )}
            </div>
        </AuthShell>
    );
}