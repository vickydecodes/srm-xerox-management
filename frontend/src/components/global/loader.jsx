import { Box } from '@mui/material';

export default function AppLoader({ size = 500 }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        width: '100vw',
      }}
    >
      <Box
        component="img"
        src="/final_logo.svg"
        alt="Loading"
        sx={{
          width: size,
          maxWidth: '80vw',
          height: 'auto',
          objectFit: 'contain',
          animation:
            'logoRotate 2.2s linear infinite, logoPulse 1.6s ease-in-out infinite',
        }}
      />
    </Box>
  );
}
