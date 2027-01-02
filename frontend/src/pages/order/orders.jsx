import { useSearchParams } from 'react-router-dom';
import { Box, Stack, Tab, Tabs, Typography } from '@mui/material';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import EventOrderPage from '@/pages/event-order/event-order';
import XeroxOrderPage from '@/pages/xerox-order/xerox-order';

export default function OrdersPage({
  title = 'Orders',
  description = 'View, track, and manage all Event and Xerox printing orders.',
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const currentTab = rawTab === 'xerox' ? 'xerox' : 'event';

  const handleTabChange = (_, val) => {
    setSearchParams({ tab: val });
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" component="h1" fontWeight={700}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      </Box>

      <Box>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}
        >
          <Tab
            value="event"
            icon={<EventOutlinedIcon fontSize="small" />}
            iconPosition="start"
            label="Event Orders"
          />
          <Tab
            value="xerox"
            icon={<PrintOutlinedIcon fontSize="small" />}
            iconPosition="start"
            label="Xerox Orders"
          />
        </Tabs>

        {currentTab === 'event' ? <EventOrderPage /> : <XeroxOrderPage />}
      </Box>
    </Stack>
  );
}
