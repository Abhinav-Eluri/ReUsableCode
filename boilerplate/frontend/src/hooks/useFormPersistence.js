import { useEffect } from 'react';
import { useDebounce } from './use-debounce';

export function useFormPersistence(key, values, setValue, options = {}) {
  const { enabled = true, debounceDelay = 1000 } = options;
  const debouncedValues = useDebounce(values, debounceDelay);

  // Load from storage on mount
  useEffect(() => {
    if (!enabled || !key) return;

    const saved = localStorage.getItem(`form-draft-${key}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        Object.keys(parsed).forEach(formKey => {
          if (setValue) {
            setValue(formKey, parsed[formKey], { shouldDirty: true });
          }
        });
      } catch (e) {
        console.error('Failed to parse saved form data', e);
      }
    }
  }, [key, enabled, setValue]);

  // Save to storage on change
  useEffect(() => {
    if (!enabled || !key || !debouncedValues) return;
    
    // Only save if values are not empty
    if (Object.keys(debouncedValues).length > 0) {
      localStorage.setItem(`form-draft-${key}`, JSON.stringify(debouncedValues));
    }
  }, [debouncedValues, key, enabled]);

  const clearPersistence = () => {
    localStorage.removeItem(`form-draft-${key}`);
  };

  return { clearPersistence };
}
