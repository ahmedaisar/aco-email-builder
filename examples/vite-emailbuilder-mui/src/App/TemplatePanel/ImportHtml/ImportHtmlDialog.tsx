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

import validateJsonStringValue from '../ImportJson/validateJsonStringValue';

type ImportHtmlDialogProps = {
  onClose: () => void;
};

export default function ImportHtmlDialog({ onClose }: ImportHtmlDialogProps) {
  const [value, setValue] = useState('');
  const [jsonValue, setJsonValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange: React.ChangeEventHandler<HTMLInputElement> = async (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) {
      return;
    }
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
    setJsonValue('');
    setError(null);
    event.currentTarget.value = '';
  };

  const handleConvert = () => {
    const result = convertHtmlToEmailBuilderJson(value);
    if (result.error || !result.data) {
      setError(result.error ?? 'Unable to convert this HTML.');
      return;
    }
    setJsonValue(JSON.stringify(result.data, null, 2));
    setError(null);
  };

  const handleImport = () => {
    const result = validateJsonStringValue(jsonValue);
    if (result.error || !result.data) {
      setError(result.error ?? 'The converted JSON is not a valid EmailBuilder document.');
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
            Paste the source HTML of an existing email or upload an .html file. Convert it into EmailBuilder.js
            JSON first, review or adjust the generated structure, then import the editable blocks.
          </Typography>
          <Alert severity="info">
            Common headings, text, images, links, dividers and table-based columns are converted into native
            EmailBuilder blocks. Complex email markup, external stylesheets and unsupported CSS may require
            manual adjustments after import.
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
              setJsonValue('');
              setError(null);
            }}
            multiline
            minRows={10}
            maxRows={18}
            fullWidth
            placeholder="<!doctype html>..."
            error={Boolean(error) && !jsonValue}
            helperText={!jsonValue ? error || 'The current template will be replaced after import.' : undefined}
            inputProps={{ spellCheck: false, style: { fontFamily: 'monospace', fontSize: 12 } }}
          />
          <Button variant="outlined" onClick={handleConvert} disabled={!value.trim()}>
            Convert HTML to JSON
          </Button>
          {jsonValue && (
            <>
              <Alert severity="success">
                Conversion complete. Review the generated EmailBuilder.js JSON before importing.
              </Alert>
              <TextField
                label="Generated EmailBuilder.js JSON"
                value={jsonValue}
                onChange={(event) => setJsonValue(event.target.value)}
                multiline
                minRows={10}
                maxRows={18}
                fullWidth
                error={Boolean(error)}
                helperText={error || 'You can make adjustments to the JSON before importing.'}
                inputProps={{ spellCheck: false, style: { fontFamily: 'monospace', fontSize: 12 } }}
              />
            </>
          )}
          {error && jsonValue && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleImport} disabled={!jsonValue.trim()}>
          Import editable template
        </Button>
      </DialogActions>
    </Dialog>
  );
}
