import { Box, Card, CardContent, CardHeader, Grid, Skeleton, Stack } from '@mui/material';

export const TextSkeleton = ({ width = '100%', height = 16 }) => (
  <Skeleton variant="text" width={width} height={height} />
);

export const FieldSkeleton = ({ width = 180, height = 40 }) => (
  <Skeleton variant="rounded" width={width} height={height} />
);

export const CardSkeleton = () => (
  <Stack spacing={2} sx={{ p: 2 }}>
    <Skeleton variant="text" width="33%" height={24} />
    <Skeleton variant="text" width="100%" height={16} />
    <Skeleton variant="text" width="83%" height={16} />
  </Stack>
);

export const LoadingSkeleton = () => (
  <Stack spacing={2}>
    <Grid container spacing={2}>
      {[...Array(5)].map((_, i) => (
        <Grid key={i} size={{ xs: 6, md: 4, lg: 2.4 }}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Skeleton variant="text" width={80} height={16} sx={{ mb: 1 }} />
              <Skeleton variant="text" width={96} height={32} />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
    {[1, 2, 3].map((i) => (
      <Card key={i}>
        <CardHeader title={<Skeleton variant="text" width={192} height={24} />} />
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
  <Stack spacing={4}>
    <Stack direction="row" justifyContent="space-between" alignItems="center">
      <Skeleton variant="rounded" width={288} height={32} />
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
      <Box sx={{ display: 'flex', gap: 1 }}>
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} variant="rounded" height={24} sx={{ flex: 1 }} />
        ))}
      </Box>
      <GridSkeleton rows={8} cols={4} />
    </Stack>
  </Stack>
);
