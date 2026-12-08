import React, { useCallback, useEffect, useState } from 'react';

import { DeleteOutline, DraftsOutlined } from '@mui/icons-material';
import { IconButton, List, ListItem, ListItemButton, ListItemText, Stack, Tooltip, Typography } from '@mui/material';

import { resetDocument, setCurrentTemplate } from '../../documents/editor/EditorContext';
import { deleteTemplate, listTemplates, SavedTemplate } from '../../documents/templates/templateStorage';

export default function SavedTemplates() {
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setTemplates(await listTemplates());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load saved templates.');
    }
  }, []);

  useEffect(() => {
    void refresh();
    window.addEventListener('saved-templates-updated', refresh);
    return () => window.removeEventListener('saved-templates-updated', refresh);
  }, [refresh]);

  const handleDelete = async (event: React.MouseEvent, template: SavedTemplate) => {
    event.stopPropagation();
    if (!window.confirm(`Delete "${template.name}"? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteTemplate(template.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete template.');
    }
  };

  return (
    <Stack spacing={1}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="overline" color="text.secondary">Saved templates</Typography>
        <Tooltip title="Refresh saved templates">
          <IconButton size="small" onClick={() => void refresh()}><DraftsOutlined fontSize="small" /></IconButton>
        </Tooltip>
      </Stack>
      {error && <Typography variant="caption" color="error">{error}</Typography>}
      {templates.length === 0 && !error && (
        <Typography variant="caption" color="text.secondary">Your saved templates will appear here.</Typography>
      )}
      <List dense disablePadding>
        {templates.map((template) => (
          <ListItem key={template.id} disablePadding secondaryAction={
            <Tooltip title="Delete template">
              <IconButton edge="end" size="small" onClick={(event) => void handleDelete(event, template)}>
                <DeleteOutline fontSize="small" />
              </IconButton>
            </Tooltip>
          }>
            <ListItemButton
              onClick={() => {
                resetDocument(template.document);
                setCurrentTemplate(template.id, template.name);
              }}
              sx={{ borderRadius: 1, pr: 5 }}
            >
              <ListItemText
                primary={template.name}
                secondary={new Date(template.updatedAt).toLocaleDateString()}
                primaryTypographyProps={{ variant: 'body2', noWrap: true }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Stack>
  );
}
