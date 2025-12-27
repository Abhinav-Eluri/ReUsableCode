import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { verifyMagicLink } from '@/services/auth';
import { useAuth } from '@/context/AuthContext';

export function MagicLinkVerifyPage() {
    const { token } = useParams();
    const navigate = useNavigate();
    const { fetchUser } = useAuth();
    const [status, setStatus] = useState('loading'); // loading, success, error
    const [message, setMessage] = useState('');

    const hasVerified = React.useRef(false);

    useEffect(() => {
        // Guard against React StrictMode double-mounting
        if (hasVerified.current) return;
        hasVerified.current = true;

        const verify = async () => {
            try {
                const data = await verifyMagicLink(token);
                
                if (data.requires_2fa) {
                    // Handle 2FA flow
                    setMessage('2FA verification required');
                    toast.info('2FA verification required');
                    setTimeout(() => navigate('/login'), 2000);
                    return;
                }
                
                // Store tokens
                localStorage.setItem('accessToken', data.access);
                localStorage.setItem('refreshToken', data.refresh);
                
                // Fetch user to update AuthContext
                await fetchUser();
                
                setStatus('success');
                toast.success('Logged in successfully!');
                
                // Redirect based on onboarding status
                if (data.needs_password_setup) {
                    setTimeout(() => navigate('/onboarding'), 1500);
                } else {
                    setTimeout(() => navigate('/dashboard'), 1500);
                }
            } catch (err) {
                setStatus('error');
                setMessage(err.response?.data?.error || 'Verification failed');
                toast.error('Magic link verification failed');
            }
        };
        verify();
    }, [token, navigate]);

    return (
        <div className="flex h-screen items-center justify-center bg-muted/40 px-4">
            <Card className="w-full max-w-sm text-center">
                <CardHeader>
                    <CardTitle className="text-2xl">Magic Link Login</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {status === 'loading' && (
                        <div className="flex flex-col items-center gap-2">
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                            <p>Verifying your magic link...</p>
                        </div>
                    )}
                    {status === 'success' && (
                        <div className="flex flex-col items-center gap-2 text-green-600">
                            <CheckCircle className="h-12 w-12" />
                            <p>Success! Redirecting...</p>
                        </div>
                    )}
                    {status === 'error' && (
                        <div className="flex flex-col items-center gap-2 text-red-500">
                            <XCircle className="h-12 w-12" />
                            <p>{message}</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
