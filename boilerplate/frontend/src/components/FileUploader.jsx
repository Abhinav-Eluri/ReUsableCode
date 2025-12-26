import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, File, Image as ImageIcon, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { fileService } from '@/services/files';

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = {
  'image/*': ['.jpeg', '.jpg', '.png', '.gif'],
  'application/pdf': ['.pdf'],
  'text/plain': ['.txt'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
};

export function FileUploader({ onUploadSuccess, className }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState(null);

  const onDrop = useCallback(async (acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(({ file, errors }) => {
        errors.forEach(err => {
          if (err.code === 'file-too-large') {
            toast.error(`${file.name} is too large. Max size is 10MB.`);
          } else if (err.code === 'file-invalid-type') {
            toast.error(`${file.name} type is not supported.`);
          } else {
            toast.error(err.message);
          }
        });
      });
      return;
    }

    const file = acceptedFiles[0];
    if (!file) return;

    // Show preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }

    setUploading(true);
    setProgress(10);

    try {
      // Simulate progress since axios might not give clean progress for small files
      const interval = setInterval(() => {
        setProgress(prev => (prev < 90 ? prev + 10 : prev));
      }, 200);

      const response = await fileService.upload(file);
      clearInterval(interval);
      setProgress(100);
      
      toast.success('File uploaded successfully!');
      if (onUploadSuccess) onUploadSuccess(response.data);
      
      // Reset after a delay
      setTimeout(() => {
        setUploading(false);
        setPreview(null);
        setProgress(0);
      }, 1500);

    } catch (error) {
      setUploading(false);
      setProgress(0);
      toast.error(error.response?.data?.file?.[0] || 'Failed to upload file');
    }
  }, [onUploadSuccess]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: MAX_SIZE,
    accept: ALLOWED_TYPES,
    multiple: false
  });

  return (
    <div className={cn("w-full max-w-xl mx-auto", className)}>
      <Card
        {...getRootProps()}
        className={cn(
          "relative flex flex-col items-center justify-center p-8 border-2 border-dashed transition-all cursor-pointer overflow-hidden",
          isDragActive ? "border-primary bg-primary/5 scale-[1.02]" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
          uploading && "pointer-events-none"
        )}
      >
        <input {...getInputProps()} />

        {uploading ? (
          <div className="flex flex-col items-center space-y-4 w-full py-4">
            {preview ? (
              <div className="relative w-24 h-24 rounded-lg overflow-hidden border">
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="p-4 rounded-full bg-primary/10">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
            )}
            <div className="w-full max-w-xs space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span>{progress === 100 ? 'Complete' : 'Uploading...'}</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
            {progress === 100 && (
              <div className="flex items-center text-green-500 font-medium animate-in zoom-in duration-300">
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Done!
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className={cn(
              "p-4 rounded-full bg-muted transition-colors",
              isDragActive && "bg-primary/20"
            )}>
              <Upload className={cn(
                "w-8 h-8 text-muted-foreground transition-colors",
                isDragActive && "text-primary"
              )} />
            </div>
            <div className="space-y-1">
              <p className="text-lg font-semibold">
                {isDragActive ? "Drop it here!" : "Click or drag to upload"}
              </p>
              <p className="text-sm text-muted-foreground px-4">
                Support images (JPEG, PNG, GIF), PDF, Word, and text files. Max 10MB.
              </p>
            </div>
            <Button variant="outline" className="mt-2">
              Select File
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
