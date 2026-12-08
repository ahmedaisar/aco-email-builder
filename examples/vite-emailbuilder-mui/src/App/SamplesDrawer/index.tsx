import React from 'react';

import { Box, Button, Divider, Drawer, Link, Stack, Typography } from '@mui/material';

import { resetDocument, setCurrentTemplate, useSamplesDrawerOpen } from '../../documents/editor/EditorContext';
import getConfiguration from '../../getConfiguration';

import SavedTemplates from './SavedTemplates';
import SidebarButton from './SidebarButton';
import logo from './waypoint.svg';

export const SAMPLES_DRAWER_WIDTH = 260;

export default function SamplesDrawer() {
  const samplesDrawerOpen = useSamplesDrawerOpen();

  return (
    <Drawer
      variant="persistent"
      anchor="left"
      open={samplesDrawerOpen}
      sx={{ width: samplesDrawerOpen ? SAMPLES_DRAWER_WIDTH : 0 }}
    >
      <Stack spacing={2} py={1} px={2} width={SAMPLES_DRAWER_WIDTH} justifyContent="space-between" height="100%">
        <Stack spacing={2} sx={{ '& .MuiButtonBase-root': { width: '100%', justifyContent: 'flex-start' } }}>
          <Typography variant="h6" component="h1" sx={{ p: 0.75 }}>ACO Email Builder</Typography>
          <Button size="small" onClick={() => { resetDocument(getConfiguration('#')); setCurrentTemplate(null, null); }}>+ New template</Button>
          <Stack alignItems="flex-start">
            <SidebarButton href="#sample/welcome">Welcome email</SidebarButton>
            <SidebarButton href="#sample/one-time-password">One-time passcode (OTP)</SidebarButton>
            <SidebarButton href="#sample/reset-password">Reset password</SidebarButton>
            <SidebarButton href="#sample/order-ecomerce">E-commerce receipt</SidebarButton>
            <SidebarButton href="#sample/subscription-receipt">Subscription receipt</SidebarButton>
            <SidebarButton href="#sample/reservation-reminder">Reservation reminder</SidebarButton>
            <SidebarButton href="#sample/post-metrics-report">Post metrics</SidebarButton>
            <SidebarButton href="#sample/respond-to-message">Respond to inquiry</SidebarButton>
          </Stack>
          <Divider />
          <SavedTemplates />
          <Divider />
          <Stack>
            <Button size="small" href="https://www.usewaypoint.com/open-source/emailbuilderjs" target="_blank">Learn more</Button>
            <Button size="small" href="https://github.com/usewaypoint/email-builder-js" target="_blank">View on GitHub</Button>
          </Stack>
        </Stack>
        <Stack spacing={2} px={0.75} py={2}>
          <Link href="https://usewaypoint.com?utm_source=emailbuilderjs" target="_blank" sx={{ lineHeight: 1 }}>
            <Box component="img" src={logo} width={32} />
          </Link>
          <Box>
            <Typography variant="overline" gutterBottom>Looking to send emails?</Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Waypoint is an end-to-end email API with a 'pro' version of this template builder with dynamic variables,
              loops, conditionals, drag and drop, layouts, and more.
            </Typography>
          </Box>
          <Button variant="contained" color="primary" sx={{ justifyContent: 'center' }}
            href="https://usewaypoint.com?utm_source=emailbuilderjs" target="_blank">Learn more</Button>
        </Stack>
      </Stack>
    </Drawer>
  );
}
