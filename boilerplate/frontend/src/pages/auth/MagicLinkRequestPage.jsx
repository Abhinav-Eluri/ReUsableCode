import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';

export function MagicLinkRequestPage() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        try {
            const response = await fetch('http://127.0.0.1:8000/api/auth/magic-link/send/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await response.json();
            setMessage(data.message);
            setSent(true);
        } catch (err) {
            setMessage('An error occurred. Please try again.');
        }
        setLoading(false);
    };

    if (sent) {
        return (
            <div className="flex h-screen items-center justify-center bg-muted/40 px-4">
                <Card className="w-full max-w-sm text-center">
                    <CardHeader>
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                            <Mail className="h-8 w-8 text-primary" />
                        </div>
                        <CardTitle className="text-2xl">Check your email</CardTitle>
                        <CardDescription>
                            We've sent a magic link to <strong>{email}</strong>
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            Click the link in the email to sign in. The link expires in 15 minutes.
                        </p>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-2">
                        <Button variant="outline" className="w-full" onClick={() => setSent(false)}>
                            Try a different email
                        </Button>
                        <Link to="/login" className="text-sm underline">
                            Back to login
                        </Link>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex h-screen items-center justify-center bg-muted/40 px-4">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="text-2xl">Login with Magic Link</CardTitle>
                    <CardDescription>
                        Enter your email and we'll send you a link to sign in.
                    </CardDescription>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                    <CardContent className="grid gap-4">
                        {message && <div className="text-sm p-2 bg-muted rounded">{message}</div>}
                        <div className="grid gap-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="m@example.com"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-2">
                        <Button className="w-full" type="submit" disabled={loading}>
                            {loading ? 'Sending...' : 'Send Magic Link'}
                        </Button>
                        <div className="text-sm text-center flex items-center justify-center gap-1">
                            <ArrowLeft className="h-3 w-3" />
                            <Link to="/login" className="underline">Back to login</Link>
                        </div>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}
