import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { verifyEmail } from '@/services/auth';

export function VerifyEmailPage() {
    const { token } = useParams();
    const [status, setStatus] = useState('loading'); // loading, success, error
    const [message, setMessage] = useState('');

    useEffect(() => {
        const verify = async () => {
            try {
                await verifyEmail(token);
                setStatus('success');
                toast.success('Email verified successfully!');
            } catch (err) {
                setStatus('error');
                setMessage(err.response?.data?.error || 'Verification failed');
                toast.error('Verification failed');
            }
        };
        verify();
    }, [token]);

    return (
        <div className="flex h-screen items-center justify-center bg-muted/40 px-4">
            <Card className="w-full max-w-sm text-center">
                <CardHeader>
                    <CardTitle className="text-2xl">Email Verification</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {status === 'loading' && (
                        <div className="flex flex-col items-center gap-2">
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                            <p>Verifying your email...</p>
                        </div>
                    )}
                    {status === 'success' && (
                        <div className="flex flex-col items-center gap-2 text-green-600">
                            <CheckCircle className="h-12 w-12" />
                            <p>Your email has been verified!</p>
                        </div>
                    )}
                    {status === 'error' && (
                        <div className="flex flex-col items-center gap-2 text-red-500">
                            <XCircle className="h-12 w-12" />
                            <p>{message}</p>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex justify-center">
                    <Button asChild>
                        <Link to="/login">Go to Login</Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
