import React, { useState, useRef } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { Camera, Loader2, Globe } from 'lucide-react';
import { ImageCropper } from '@/components/ImageCropper';

export const ProfilePage = () => {
    const { user, fetchUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [cropping, setCropping] = useState(false);
    const [imageToCrop, setImageToCrop] = useState(null);
    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        first_name: user?.first_name || '',
        last_name: user?.last_name || '',
        email: user?.email || '',
    });

    React.useEffect(() => {
        if (user) {
            setFormData({
                first_name: user.first_name || '',
                last_name: user.last_name || '',
                email: user.email || '',
            });
        }
    }, [user]);

    const initials = (formData.first_name && formData.last_name)
        ? `${formData.first_name[0]}${formData.last_name[0]}`.toUpperCase()
        : 'U';

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = () => {
                setImageToCrop(reader.result);
                setCropping(true);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleCropComplete = async (croppedBlob) => {
        setCropping(false);
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('avatar', croppedBlob, 'avatar.jpg');
            
            await api.patch('/auth/me/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            await fetchUser();
            toast.success('Avatar updated successfully');
        } catch (error) {
            toast.error('Failed to upload avatar');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.patch('/auth/me/', {
                first_name: formData.first_name,
                last_name: formData.last_name,
            });
            
            await fetchUser();
            toast.success('Profile updated successfully');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };


    return (
        <DashboardLayout>
            <div className="p-6 max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold">Profile</h1>
                    <p className="text-muted-foreground mt-2">Manage your personal information and account settings.</p>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    {/* Sidebar / Avatar Card */}
                    <Card className="md:col-span-1">
                        <CardHeader className="flex flex-col items-center">
                            <div className="relative group">
                                <Avatar className="h-24 w-24 border-2 border-background shadow-xl">
                                    <AvatarImage src={user?.avatar_url} />
                                    <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
                                </Avatar>
                                <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Camera className="text-white w-6 h-6" />
                                </button>
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    className="hidden" 
                                    accept="image/*" 
                                    onChange={handleFileChange} 
                                />
                            </div>
                            <CardTitle className="mt-4 text-center">{formData.first_name} {formData.last_name}</CardTitle>
                            <CardDescription className="text-center">{formData.email}</CardDescription>
                            
                            <div className="flex flex-col items-center gap-1 mt-4">
                                {user?.timezone && (
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Globe className="w-3 h-3" />
                                        {user.timezone}
                                    </div>
                                )}
                                {user?.date_format && (
                                    <div className="text-[10px] font-mono bg-muted px-2 py-0.5 rounded text-muted-foreground">
                                        {user.date_format}
                                    </div>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="text-center pt-0 px-6">
                            <p className="text-xs text-muted-foreground">Click to update your picture</p>
                        </CardContent>
                    </Card>

                    {/* Edit Profile Card */}
                    <Card className="md:col-span-2 space-y-4">
                        <CardHeader>
                            <CardTitle>Edit Profile</CardTitle>
                            <CardDescription>Update your name and personal details.</CardDescription>
                        </CardHeader>
                        <form onSubmit={handleSubmit}>
                            <CardContent className="space-y-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="first_name">First Name</Label>
                                        <Input 
                                            id="first_name" 
                                            value={formData.first_name} 
                                            onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                                            required 
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="last_name">Last Name</Label>
                                        <Input 
                                            id="last_name" 
                                            value={formData.last_name} 
                                            onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                                            required 
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email Address</Label>
                                    <Input 
                                        id="email" 
                                        value={formData.email} 
                                        disabled 
                                        className="bg-muted text-muted-foreground"
                                    />
                                </div>
                            </CardContent>
                            <CardFooter className="flex justify-end border-t pt-6 bg-muted/20">
                                <Button type="submit" disabled={loading}>
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Saving...
                                        </>
                                    ) : "Save Changes"}
                                </Button>
                            </CardFooter>
                        </form>
                    </Card>
                </div>
            </div>

            {imageToCrop && (
                <ImageCropper 
                    image={imageToCrop}
                    open={cropping}
                    onCropComplete={handleCropComplete}
                    onCancel={() => {
                        setCropping(false);
                        setImageToCrop(null);
                    }}
                />
            )}
        </DashboardLayout>
    );
};


