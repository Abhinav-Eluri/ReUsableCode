import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import { ShieldCheck, ShieldOff } from 'lucide-react';

export function SettingsPage() {
    const { user } = useAuth();
    const isEnabled = user?.is_2fa_enabled || false;

    return (
     <DashboardLayout>
        <div className="container mx-auto py-10 max-w-2xl">
            <h1 className="text-3xl font-bold mb-6">Settings</h1>
            <Card>
                <CardHeader>
                    <CardTitle>Security</CardTitle>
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
        </div>
     </DashboardLayout>
    );
}
