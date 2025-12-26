import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import { ShieldCheck, ShieldOff, Loader2, Key, Settings as SettingsIcon } from 'lucide-react';
import api from '@/services/api';
import { toast } from 'sonner';

const TIMEZONES = [
  "UTC", "America/New_York", "America/Los_Angeles", "Europe/London", 
  "Europe/Paris", "Asia/Tokyo", "Asia/Kolkata", "Australia/Sydney"
];

const DATE_FORMATS = [
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD (e.g. 2024-12-31)" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY (e.g. 31/12/2024)" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY (e.g. 12/31/2024)" },
  { value: "MMM D, YYYY", label: "MMM D, YYYY (e.g. Dec 31, 2024)" },
];

export function SettingsPage() {
    const { user, fetchUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const isEnabled = user?.is_2fa_enabled || false;

    const [prefData, setPrefData] = useState({
        timezone: user?.timezone || 'UTC',
        date_format: user?.date_format || 'YYYY-MM-DD',
    });

    const [passwordData, setPasswordData] = useState({
        old_password: '',
        new_password: '',
        confirm_password: '',
    });

    useEffect(() => {
        if (user) {
            setPrefData({
                timezone: user.timezone || 'UTC',
                date_format: user.date_format || 'YYYY-MM-DD',
            });
        }
    }, [user]);

    const handlePrefSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.patch('/auth/me/', {
                timezone: prefData.timezone,
                date_format: prefData.date_format,
            });
            await fetchUser();
            toast.success('Preferences updated');
        } catch (error) {
            toast.error('Failed to update preferences');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        if (passwordData.new_password !== passwordData.confirm_password) {
            toast.error('Passwords do not match');
            return;
        }
        setPasswordLoading(true);
        try {
            await api.post('/auth/change-password/', {
                old_password: passwordData.old_password,
                new_password: passwordData.new_password,
            });
            setPasswordData({ old_password: '', new_password: '', confirm_password: '' });
            toast.success('Password changed successfully');
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to change password');
        } finally {
            setPasswordLoading(false);
        }
    };

    return (
     <DashboardLayout>
        <div className="container mx-auto py-10 max-w-3xl space-y-8">
            <div>
                <h1 className="text-3xl font-bold">Settings</h1>
                <p className="text-muted-foreground mt-2">Manage your account preferences and security.</p>
            </div>

            <div className="grid gap-8">
                {/* Preferences Card */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <SettingsIcon className="w-5 h-5" />
                            <CardTitle>Preferences</CardTitle>
                        </div>
                        <CardDescription>Customize your application experience.</CardDescription>
                    </CardHeader>
                    <form onSubmit={handlePrefSubmit}>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="timezone">Timezone</Label>
                                    <div className="relative">
                                        <select 
                                            id="timezone"
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 appearance-none"
                                            value={prefData.timezone}
                                            onChange={(e) => setPrefData({...prefData, timezone: e.target.value})}
                                        >
                                            {TIMEZONES.map(tz => (
                                                <option key={tz} value={tz}>{tz}</option>
                                            ))}
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground">
                                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="date_format">Date Format</Label>
                                    <div className="relative">
                                        <select 
                                            id="date_format"
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 appearance-none"
                                            value={prefData.date_format}
                                            onChange={(e) => setPrefData({...prefData, date_format: e.target.value})}
                                        >
                                            {DATE_FORMATS.map(df => (
                                                <option key={df.value} value={df.value}>{df.label}</option>
                                            ))}
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground">
                                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="justify-end border-t pt-6 bg-muted/20">
                            <Button type="submit" disabled={loading}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Update Preferences
                            </Button>
                        </CardFooter>
                    </form>
                </Card>

                {/* Security Card */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5 text-green-500" />
                            <CardTitle>Security</CardTitle>
                        </div>
                        <CardDescription>Manage your account security settings.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between rounded-lg border p-4">
                            <div className="flex items-center gap-3">
                                {isEnabled ? (
                                    <ShieldCheck className="h-5 w-5 text-green-500" />
                                ) : (
                                    <ShieldOff className="h-5 w-5 text-muted-foreground" />
                                )}
                                <div className="space-y-0.5">
                                    <Label className="text-base">Two-factor Authentication</Label>
                                    <div className="text-sm text-muted-foreground">
                                        {isEnabled 
                                            ? 'Your account is protected with 2FA.'
                                            : 'Add an extra layer of security.'}
                                    </div>
                                </div>
                            </div>
                            <Button asChild variant={isEnabled ? "outline" : "default"}>
                                <Link to="/two-factor-setup">
                                    {isEnabled ? "Manage" : "Enable"}
                                </Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Password Change Card */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Key className="w-5 h-5" />
                            <CardTitle>Change Password</CardTitle>
                        </div>
                        <CardDescription>Ensure your account is using a long, random password to stay secure.</CardDescription>
                    </CardHeader>
                    <form onSubmit={handlePasswordSubmit}>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="old_password">Current Password</Label>
                                <Input 
                                    id="old_password" 
                                    type="password" 
                                    value={passwordData.old_password}
                                    onChange={(e) => setPasswordData({...passwordData, old_password: e.target.value})}
                                    required 
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="new_password">New Password</Label>
                                    <Input 
                                        id="new_password" 
                                        type="password" 
                                        value={passwordData.new_password}
                                        onChange={(e) => setPasswordData({...passwordData, new_password: e.target.value})}
                                        required 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirm_password">Confirm New Password</Label>
                                    <Input 
                                        id="confirm_password" 
                                        type="password" 
                                        value={passwordData.confirm_password}
                                        onChange={(e) => setPasswordData({...passwordData, confirm_password: e.target.value})}
                                        required 
                                    />
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="justify-end border-t pt-6 bg-muted/20">
                            <Button type="submit" variant="destructive" disabled={passwordLoading}>
                                {passwordLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Update Password
                            </Button>
                        </CardFooter>
                    </form>
                </Card>
            </div>
        </div>
     </DashboardLayout>
    );
}
