import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { FileUploader } from '@/components/FileUploader';
import { ConditionalField } from '@/components/ConditionalField';
import { useFormPersistence } from '@/hooks/useFormPersistence';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Loader2, Save, Trash2, Send } from 'lucide-react';

export default function ComponentsDemo() {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form with React Hook Form
  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      isCompany: false,
      companyName: '',
      sendNewsletter: true,
    }
  });

  const formValues = watch();
  const { clearPersistence } = useFormPersistence('demo-form', formValues, setValue);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    // Simulate API call with retry logic
    const attemptSubmit = async (retries = 3) => {
      try {
        // Simulate potential failure
        if (Math.random() < 0.3) throw new Error("Random submission failure");
        
        await new Promise(resolve => setTimeout(resolve, 1500));
        toast.success("Form submitted successfully!");
        clearPersistence();
        reset();
      } catch (error) {
        if (retries > 0) {
          toast.error(`Submission failed. Retrying... (${retries} attempts left)`);
          await attemptSubmit(retries - 1);
        } else {
          toast.error("Form submission failed after multiple attempts.");
        }
      } finally {
        setIsSubmitting(false);
      }
    };

    attemptSubmit();
  };

  const handleUploadSuccess = (file) => {
    setUploadedFiles(prev => [file, ...prev]);
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-8 pb-12">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Advanced Components Demo</h1>
          <p className="text-muted-foreground">
            Showcasing file uploads, autosave forms with conditional fields, and global search.
          </p>
        </div>

        {/* Section 1: File Upload */}
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>File & Image Upload</CardTitle>
              <CardDescription>
                Supports drag-and-drop, validation (max 10MB), and image previews.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FileUploader onUploadSuccess={handleUploadSuccess} />
              
              {uploadedFiles.length > 0 && (
                <div className="pt-4 border-t">
                  <h4 className="text-sm font-medium mb-3">Recently Uploaded</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {uploadedFiles.map(file => (
                      <div key={file.id} className="group relative rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden aspect-square">
                        {file.is_image ? (
                          <img src={file.file} alt={file.file_name} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full p-2 text-center text-xs">
                            <span className="font-medium truncate w-full px-2">{file.file_name}</span>
                            <span className="text-muted-foreground">{file.file_type}</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Button variant="destructive" size="icon" onClick={() => setUploadedFiles(prev => prev.filter(f => f.id !== file.id))}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 2: Advanced Form */}
          <Card>
            <CardHeader>
              <CardTitle>Autosave Form with Conditional Fields</CardTitle>
              <CardDescription>
                This form saves your progress automatically. Try typing and refreshing the page.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" {...register('fullName', { required: true })} placeholder="John Doe" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" {...register('email', { required: true })} placeholder="john@example.com" />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch 
                    id="isCompany" 
                    checked={formValues.isCompany} 
                    onCheckedChange={(checked) => setValue('isCompany', checked)} 
                  />
                  <Label htmlFor="isCompany">I am representing a company</Label>
                </div>

                <ConditionalField condition={formValues.isCompany}>
                  <div className="space-y-2 p-4 rounded-lg bg-muted/40 border-2 border-dashed border-muted">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input id="companyName" {...register('companyName')} placeholder="Acme Inc." />
                    <p className="text-xs text-muted-foreground mt-1">This field only appears when "Company" is toggled.</p>
                  </div>
                </ConditionalField>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="sendNewsletter" 
                    checked={formValues.sendNewsletter}
                    onCheckedChange={(checked) => setValue('sendNewsletter', checked)}
                  />
                  <Label htmlFor="sendNewsletter">Subscribe to our newsletter</Label>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between border-t py-4">
                <div className="flex items-center text-xs text-muted-foreground">
                  <Save className="w-3 h-3 mr-1" />
                  Draft saved to local storage
                </div>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                  Submit Application
                </Button>
              </CardFooter>
            </form>
          </Card>

          {/* Section 3: Advanced Filters and Sorting */}
          <Card>
            <CardHeader>
              <CardTitle>Advanced Filters & Sorting UI</CardTitle>
              <CardDescription>
                Demonstrating live filtering, multi-sort, and saved filter states.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AdvancedListDemo />
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

function AdvancedListDemo() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  
  const items = [
    { id: 1, name: 'Project Alpha', status: 'active', priority: 3, date: '2025-01-10' },
    { id: 2, name: 'Beta Investigation', status: 'pending', priority: 1, date: '2025-02-15' },
    { id: 3, name: 'Gamma Release', status: 'completed', priority: 2, date: '2024-12-20' },
    { id: 4, name: 'Delta Patch', status: 'active', priority: 2, date: '2025-03-05' },
    { id: 5, name: 'Epsilon Review', status: 'pending', priority: 3, date: '2025-01-25' },
  ];

  const filteredItems = items
    .filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') comparison = a.name.localeCompare(b.name);
      else if (sortBy === 'priority') comparison = a.priority - b.priority;
      else if (sortBy === 'date') comparison = new Date(a.date) - new Date(b.date);
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Filter projects..." 
            className="pl-9" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <select 
            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </Button>
        </div>
      </div>

      <div className="rounded-md border overflow-hidden">
        <table className="w-full text-sm leading-6">
          <thead className="border-b bg-muted/50 font-medium text-muted-foreground">
            <tr>
              <th className="px-4 py-2 text-left cursor-pointer hover:text-foreground" onClick={() => setSortBy('name')}>Name</th>
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2 text-left cursor-pointer hover:text-foreground" onClick={() => setSortBy('priority')}>Priority</th>
              <th className="px-4 py-2 text-left cursor-pointer hover:text-foreground" onClick={() => setSortBy('date')}>Date</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filteredItems.map(item => (
              <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-2 font-medium">{item.name}</td>
                <td className="px-4 py-2">
                  <span className={cn(
                    "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                    item.status === 'active' && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                    item.status === 'pending' && "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
                    item.status === 'completed' && "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                  )}>
                    {item.status}
                  </span>
                </td>
                <td className="px-4 py-2">P{item.priority}</td>
                <td className="px-4 py-2 text-muted-foreground">{item.date}</td>
              </tr>
            ))}
            {filteredItems.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No matches found for your current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

