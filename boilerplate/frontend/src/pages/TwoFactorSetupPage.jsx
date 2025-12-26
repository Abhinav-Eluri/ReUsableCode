import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { Loader2, ShieldCheck, ShieldOff } from 'lucide-react';
import { toast } from 'sonner';
import { enable2FA, verify2FA, disable2FA } from '@/services/auth';

export function TwoFactorSetupPage() {
    const { user, fetchUser } = useAuth();
    const [qrCode, setQrCode] = useState('');
    const [secret, setSecret] = useState('');
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState('idle'); // idle, setup, verify

    const handleEnable = async () => {
        setLoading(true);
        try {
            const data = await enable2FA();
            setQrCode(data.qr_code);
            setSecret(data.secret);
            setStep('verify');
            toast.info('Scan the QR code with your authenticator app');
        } catch (err) {
            toast.error('Failed to enable 2FA');
        }
        setLoading(false);
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const data = await verify2FA(user.id, otp);
            localStorage.setItem('accessToken', data.access);
            localStorage.setItem('refreshToken', data.refresh);
            toast.success('2FA enabled successfully!');
            await fetchUser();
            setStep('idle');
            setOtp('');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Invalid OTP');
        }
        setLoading(false);
    };

    const handleDisable = async () => {
        setLoading(true);
        try {
            await disable2FA();
            toast.success('2FA disabled');
            await fetchUser();
        } catch (err) {
            toast.error('Failed to disable 2FA');
        }
        setLoading(false);
    };

    const isEnabled = user?.is_2fa_enabled;

    return (
        <DashboardLayout>
            <div className="container mx-auto py-10 max-w-2xl">
                <h1 className="text-3xl font-bold mb-6">Two-Factor Authentication</h1>
                
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            {isEnabled ? (
                                <ShieldCheck className="h-6 w-6 text-green-500" />
                            ) : (
                                <ShieldOff className="h-6 w-6 text-muted-foreground" />
                            )}
                            <div>
                                <CardTitle>
                                    {isEnabled ? '2FA is enabled' : '2FA is disabled'}
                                </CardTitle>
                                <CardDescription>
                                    {isEnabled 
                                        ? 'Your account is protected with two-factor authentication.'
                                        : 'Add an extra layer of security to your account.'}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    
                    <CardContent>
                        {step === 'verify' && (
                            <div className="space-y-4">
                                <div className="flex justify-center">
                                    <img src={qrCode} alt="QR Code" className="rounded-lg border" />
                                </div>
                                <p className="text-sm text-muted-foreground text-center">
                                    Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
                                </p>
                                <div className="text-center">
                                    <p className="text-xs text-muted-foreground mb-1">Or enter this code manually:</p>
                                    <code className="text-sm bg-muted px-2 py-1 rounded">{secret}</code>
                                </div>
                                <form onSubmit={handleVerify} className="space-y-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="otp">Enter the 6-digit code</Label>
                                        <Input
                                            id="otp"
                                            type="text"
                                            placeholder="123456"
                                            maxLength={6}
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value)}
                                            className="text-center text-lg tracking-widest"
                                        />
                                    </div>
                                    <Button type="submit" className="w-full" disabled={loading || otp.length !== 6}>
                                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify & Enable'}
                                    </Button>
                                </form>
                            </div>
                        )}
                    </CardContent>
                    
                    {step === 'idle' && (
                        <CardFooter>
                            {isEnabled ? (
                                <Button 
                                    variant="destructive" 
                                    className="w-full" 
                                    onClick={handleDisable}
                                    disabled={loading}
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Disable 2FA'}
                                </Button>
                            ) : (
                                <Button 
                                    className="w-full" 
                                    onClick={handleEnable}
                                    disabled={loading}
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enable 2FA'}
                                </Button>
                            )}
                        </CardFooter>
                    )}
                </Card>
            </div>
        </DashboardLayout>
    );
}
