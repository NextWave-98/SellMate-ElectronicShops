import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface ImportCsvModalProps<T> {
  title: string;
  description: string;
  instructions: string[];
  template: string;
  filename: string;
  submitLabel: string;
  submit: (csv: string) => Promise<{
    success?: boolean;
    message?: string;
    errors?: { message: string }[];
    data?: T;
  } | null>;
  onClose: () => void;
  onSuccess: (data: T | undefined) => void;
}

export default function ImportCsvModal<T>({
  title, description, instructions, template, filename, submitLabel, submit, onClose, onSuccess,
}: ImportCsvModalProps<T>) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || isImporting) return;
    if (!file.name.toLowerCase().endsWith('.csv') || file.size > 512 * 1024) {
      setError('Choose a .csv file up to 512 KB.');
      return;
    }

    setError('');
    setIsImporting(true);
    try {
      const response = await submit(await file.text());
      if (response?.success) {
        onSuccess(response.data);
        onClose();
        return;
      }
      setError(response?.errors?.[0]?.message || response?.message || 'Import failed. Check the CSV and try again.');
    } catch {
      setError('Could not read the CSV file. Choose the file again.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Dialog open onOpenChange={open => { if (!open && !isImporting) onClose(); }}>
      <DialogContent showCloseButton={!isImporting} className="gap-4 sm:max-w-xl md:min-w-0">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          {description}
        </DialogDescription>
        <form onSubmit={handleSubmit} className="space-y-4">
          <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
            {instructions.map(instruction => <li key={instruction}>{instruction}</li>)}
          </ul>
          <Button type="button" asChild variant="outline">
            <a download={filename} href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`}>
              Download CSV Template
            </a>
          </Button>
          <div className="space-y-1">
            <label htmlFor="import-csv-file" className="text-sm font-medium">CSV file</label>
            <Input
              id="import-csv-file"
              type="file"
              accept=".csv,text/csv"
              disabled={isImporting}
              onChange={event => {
                setFile(event.target.files?.[0] ?? null);
                setError('');
              }}
            />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isImporting}>Cancel</Button>
            <Button type="submit" disabled={!file || isImporting}>{isImporting ? 'Importing…' : submitLabel}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
