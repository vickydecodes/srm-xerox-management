import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';

export const TextSkeleton = ({ width = '100%', height = 20 }) => (
  <Skeleton variant="text" width={width} height={height} />
);

export const FieldSkeleton = ({ width = 180, height = 40 }) => (
  <Skeleton variant="rounded" width={width} height={height} />
);

export const CardSkeleton = () => (
  <Stack spacing={1.5} sx={{ p: 2 }}>
    <Skeleton variant="text" width="33%" height={28} />
    <Skeleton variant="text" width="100%" height={18} />
    <Skeleton variant="text" width="83%" height={18} />
  </Stack>
);

export const LoadingSkeleton = () => (
  <Stack spacing={2}>
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(2, 1fr)',
          md: 'repeat(3, 1fr)',
          lg: 'repeat(5, 1fr)',
        },
        gap: 2,
      }}
    >
      {[...Array(5)].map((_, i) => (
        <Card key={i} variant="outlined">
          <CardContent sx={{ p: 2.5 }}>
            <Skeleton variant="text" width={80} height={18} sx={{ mb: 1 }} />
            <Skeleton variant="text" width={96} height={36} />
          </CardContent>
        </Card>
      ))}
    </Box>

    {[1, 2, 3].map((i) => (
      <Card key={i} variant="outlined">
        <CardHeader title={<Skeleton variant="text" width={200} height={28} />} />
        <CardContent>
          <Skeleton variant="rounded" width="100%" height={128} />
        </CardContent>
      </Card>
    ))}
  </Stack>
);

export const GridSkeleton = ({ rows = 6, cols = 5 }) => (
  <Stack spacing={1}>
    {[...Array(rows)].map((_, i) => (
      <Stack key={i} direction="row" spacing={1}>
        {[...Array(cols)].map((_, j) => (
          <Skeleton key={j} variant="rounded" height={40} sx={{ flex: 1 }} />
        ))}
      </Stack>
    ))}
  </Stack>
);

export const DatatableLoader = () => (
  <Stack spacing={3}>
    <Stack direction="row" justifyContent="space-between" alignItems="center">
      <TextSkeleton width={280} height={32} />
      <Stack direction="row" spacing={1.5}>
        <FieldSkeleton width={96} />
        <FieldSkeleton width={96} />
        <FieldSkeleton width={96} />
        <FieldSkeleton width={128} />
      </Stack>
    </Stack>

    <Stack direction="row" spacing={2}>
      <FieldSkeleton width={160} />
      <FieldSkeleton width={160} />
      <FieldSkeleton width={160} />
    </Stack>

    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1}>
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} variant="text" height={24} sx={{ flex: 1 }} />
        ))}
      </Stack>
      <GridSkeleton rows={8} cols={4} />
    </Stack>
  </Stack>
);
