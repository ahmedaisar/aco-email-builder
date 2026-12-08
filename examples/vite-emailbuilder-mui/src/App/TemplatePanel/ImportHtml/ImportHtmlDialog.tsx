import React, { useRef, useState } from 'react';

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import { resetDocument } from '../../../documents/editor/EditorContext';

import convertHtmlToEmailBuilderJson from './convertHtmlToEmailBuilderJson';

type ImportHtmlDialogProps = {
  onClose: () => void;
};

export default function ImportHtmlDialog({ onClose }: ImportHtmlDialogProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validation = convertHtmlToEmailBuilderJson(value);
  const canImport = Boolean(value.trim()) && !validation.error;

  const handleFileChange: React.ChangeEventHandler<HTMLInputElement> = async (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (!/\.html?$/i.test(file.name) && file.type !== 'text/html') {
      setError('Choose an .html or .htm file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('HTML files must be smaller than 2 MB.');
      return;
    }
    setFileName(file.name);
    setValue(await file.text());
    setError(null);
    event.currentTarget.value = '';
  };

  const handleImport = () => {
    const result = convertHtmlToEmailBuilderJson(value);
    if (result.error || !result.data) {
      setError(result.error ?? 'Unable to import this HTML.');
      return;
    }
    resetDocument(result.data);
    onClose();
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Import HTML design</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography color="text.secondary">
            Paste the source HTML of an existing email or upload an .html file. The HTML is wrapped in an
            EmailBuilder.js Html block and remains available in the HTML preview.
          </Typography>
          <Alert severity="info">
            This first version preserves the original markup as one HTML block. It does not automatically
            convert every table, image, and text element into individually editable EmailBuilder blocks.
            Inline styles are retained; external stylesheets and remote assets may need adjustments.
          </Alert>
          <Stack direction="row" alignItems="center" spacing={2}>
            <Button variant="outlined" onClick={() => fileInputRef.current?.click()}>
              Choose HTML file
            </Button>
            <input
              ref={fileInputRef}
              hidden
              type="file"
              accept=".html,.htm,text/html"
              onChange={handleFileChange}
            />
            <Typography variant="caption" color="text.secondary">
              {fileName || 'HTML or HTM · max 2 MB'}
            </Typography>
          </Stack>
          <TextField
            label="Email HTML"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setFileName('');
              setError(null);
            }}
            multiline
            minRows={14}
            maxRows={24}
            fullWidth
            placeholder="<!doctype html>..."
            error={Boolean(error)}
            helperText={error || 'The current template will be replaced after import.'}
            inputProps={{ spellCheck: false, style: { fontFamily: 'monospace', fontSize: 12 } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleImport} disabled={!canImport}>
          Convert & import
        </Button>
      </DialogActions>
    </Dialog>
  );
}
