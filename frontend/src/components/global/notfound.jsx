import { Box, Button, Card, CardContent, Chip, Divider, Stack, Typography } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { Link } from 'react-router-dom';
import unserviceableImg from '/final_logo.svg';

export default function PublicNotFound() {
  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        px: 2,
      }}
    >
      <Card elevation={3} sx={{ width: '100%', maxWidth: 960, textAlign: 'center' }}>
        <CardContent sx={{ py: 6, px: { xs: 3, sm: 6 } }}>
          <Stack spacing={3} alignItems="center">
            <Chip
              icon={<ErrorOutlineIcon fontSize="small" />}
              label="Page unavailable"
              color="error"
              variant="outlined"
              size="small"
            />

            <Box
              component="img"
              src={unserviceableImg}
              alt="Page unserviceable"
              sx={{ width: 240, maxWidth: '100%', height: 'auto' }}
            />

            <Typography variant="h1" sx={{ fontSize: '3rem', fontWeight: 700 }}>
              404
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520 }}>
              This page is currently unavailable.
              <br />
              It may have been moved, renamed, or is temporarily down.
            </Typography>

            <Divider sx={{ width: 96 }} />

            <Typography variant="caption" color="text.secondary">
              You can safely return and continue from there.
            </Typography>

            <Button
              component={Link}
              to="/"
              variant="contained"
              size="large"
              sx={{ width: '100%', maxWidth: 420, mt: 1 }}
            >
              Back to Login
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
