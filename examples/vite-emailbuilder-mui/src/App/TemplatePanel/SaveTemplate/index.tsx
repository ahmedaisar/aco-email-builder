import React, { useState } from 'react';

import { SaveOutlined } from '@mui/icons-material';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, TextField, Tooltip } from '@mui/material';

import { useCurrentTemplateId, useCurrentTemplateName, useDocument, setCurrentTemplate } from '../../../documents/editor/EditorContext';
import { saveTemplate } from '../../../documents/templates/templateStorage';

export default function SaveTemplate() {
  const document = useDocument();
  const currentTemplateId = useCurrentTemplateId();
  const currentTemplateName = useCurrentTemplateName();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleOpen = () => {
    setName(currentTemplateName ?? '');
    setError('');
    setOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Enter a template name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const saved = await saveTemplate(name, document, currentTemplateId);
      setCurrentTemplate(saved.id, saved.name);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save this template.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Tooltip title={currentTemplate.id ? 'Save changes to template' : 'Save template'}>
        <IconButton onClick={handleOpen} color={currentTemplate.id ? 'primary' : 'default'}>
          <SaveOutlined fontSize="small" />
        </IconButton>
      </Tooltip>
      <Dialog open={open} onClose={() => !saving && setOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={handleSave}>
          <DialogTitle>{currentTemplate.id ? 'Update saved template' : 'Save new template'}</DialogTitle>
          <DialogContent>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <TextField
              autoFocus
              fullWidth
              label="Template name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              inputProps={{ maxLength: 100 }}
              sx={{ mt: 1 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving || !name.trim()}>
              {saving ? 'Saving…' : currentTemplate.id ? 'Update template' : 'Save template'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
