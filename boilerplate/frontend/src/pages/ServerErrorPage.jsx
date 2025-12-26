import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home, RefreshCw } from 'lucide-react';

export function ServerErrorPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-muted/40 px-4">
            <div className="text-center space-y-6 max-w-md">
                <div className="space-y-2">
                    <h1 className="text-9xl font-bold text-destructive/20">500</h1>
                    <h2 className="text-2xl font-semibold">Server Error</h2>
                    <p className="text-muted-foreground">
                        Oops! Something went wrong on our end. 
                        Please try again later or contact support.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Button 
                        variant="outline" 
                        onClick={() => window.location.reload()}
                        className="gap-2"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Try Again
                    </Button>
                    <Button asChild>
                        <Link to="/dashboard" className="gap-2">
                            <Home className="h-4 w-4" />
                            Dashboard
                        </Link>
                    </Button>
                </div>
            </div>
        </div>
    );
}
