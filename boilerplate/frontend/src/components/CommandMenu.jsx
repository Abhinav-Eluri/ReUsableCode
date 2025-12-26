import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { File, User, Search, Loader2 } from 'lucide-react';
import { fileService } from '@/services/files';
import { useDebounce } from '@/hooks/use-debounce';

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const navigate = useNavigate();
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const saved = localStorage.getItem('recent-searches');
    if (saved) setRecentSearches(JSON.parse(saved));
    
    const down = (e) => {
      if (e.key === 'j' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const fetchResults = useCallback(async (q) => {
    if (!q) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const response = await fileService.search(q);
      setResults(response.data.results);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResults(debouncedQuery);
  }, [debouncedQuery, fetchResults]);

  const onSelect = (item) => {
    setOpen(false);
    
    // Save to recent
    const newRecent = [item, ...recentSearches.filter(r => r.id !== item.id)].slice(0, 5);
    setRecentSearches(newRecent);
    localStorage.setItem('recent-searches', JSON.stringify(newRecent));

    if (item.type === 'file') {
      window.open(item.url, '_blank');
    } else if (item.type === 'user') {
      navigate(item.url);
    }
  };

  const highlightText = (text, highlight) => {
    if (!highlight.trim()) return <span>{text}</span>;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) => (
          part.toLowerCase() === highlight.toLowerCase() ? (
            <span key={i} className="bg-primary/20 text-primary font-semibold rounded-sm px-0.5">{part}</span>
          ) : (
            <span key={i}>{part}</span>
          )
        ))}
      </span>
    );
  };

  return (
    <>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Type to search..."
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          {loading && (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          )}
          
          {!loading && results.length === 0 && query && (
            <CommandEmpty>No results found for "{query}".</CommandEmpty>
          )}

          {!query && recentSearches.length > 0 && (
            <CommandGroup heading="Recent Searches">
              {recentSearches.map((item) => (
                <CommandItem key={`${item.type}-${item.id}`} onSelect={() => onSelect(item)}>
                  {item.type === 'file' ? <File className="mr-2 h-4 w-4" /> : <User className="mr-2 h-4 w-4" />}
                  <span>{item.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          
          {!loading && results.length > 0 && (
            <>
              {results.filter(r => r.type === 'file').length > 0 && (
                <CommandGroup heading="Files">
                  {results.filter(r => r.type === 'file').map((item) => (
                    <CommandItem key={item.id} onSelect={() => onSelect(item)}>
                      <File className="mr-2 h-4 w-4" />
                      <div>
                        <div>{highlightText(item.title, query)}</div>
                        <div className="text-xs text-muted-foreground">{item.subtitle}</div>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              
              {results.filter(r => r.type === 'user').length > 0 && (
                <CommandGroup heading="Users">
                  {results.filter(r => r.type === 'user').map((item) => (
                    <CommandItem key={item.id} onSelect={() => onSelect(item)}>
                      <User className="mr-2 h-4 w-4" />
                      <div>
                        <div>{highlightText(item.title, query)}</div>
                        <div className="text-xs text-muted-foreground">{item.subtitle}</div>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </>
          )}
          
          <CommandGroup heading="Quick Links">
             <CommandItem onSelect={() => { navigate('/dashboard'); setOpen(false); }}>
              <span>Dashboard</span>
            </CommandItem>
            <CommandItem onSelect={() => { navigate('/profile'); setOpen(false); }}>
              <span>Profile Settings</span>
            </CommandItem>
            <CommandItem onSelect={() => { navigate('/demo'); setOpen(false); }}>
              <span>Components Demo</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}


