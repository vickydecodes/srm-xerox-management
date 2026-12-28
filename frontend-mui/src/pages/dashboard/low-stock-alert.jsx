import { useEffect, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardHeader,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import { useApi } from '@/core/contexts/api.context';
import { useNavigate } from 'react-router-dom';

export default function LowStockAlert({ inventoryPath }) {
  const { inventoryProducts } = useApi();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    if (!inventoryProducts?.crud?.getAll) return undefined;

    inventoryProducts.crud
      .getAll({ full: 'true' }, { __options: { skipStore: true, toast: false } })
      .then((result) => {
        if (!mounted) return;
        const inventory = Array.isArray(result) ? result : result?.data || [];
        setProducts(
          inventory.filter(
            (product) => product.active !== false && Number(product.quantity) < 100
          )
        );
      })
      .catch((requestError) => {
        if (mounted) {
          setError(requestError?.message || 'Unable to load inventory stock levels.');
        }
      });

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return (
      <Alert severity="error" variant="outlined" icon={<WarningAmberOutlinedIcon fontSize="small" />}>
        <AlertTitle>Inventory stock alert unavailable</AlertTitle>
        {error}
      </Alert>
    );
  }

  return (
    <Card component="section" aria-labelledby="low-stock-title">
      <CardHeader
        avatar={<WarningAmberOutlinedIcon color="warning" fontSize="small" />}
        title={
          <Typography id="low-stock-title" variant="subtitle2" fontWeight={600}>
            Low inventory stock
          </Typography>
        }
        subheader={
          <Typography variant="caption" color="text.secondary">
            {products.length === 0
              ? 'No product is under stock.'
              : `${products.length} ${products.length === 1 ? 'product is' : 'products are'} below 100 units.`}
          </Typography>
        }
        sx={{ borderBottom: products.length > 0 ? 1 : 0, borderColor: 'divider' }}
      />

      {products.length > 0 && (
        <TableContainer sx={{ maxHeight: 288 }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell sx={{ width: 144 }}>Stock remaining</TableCell>
                <TableCell align="right" sx={{ width: 144 }}>
                  Action
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((product) => {
                const name =
                  typeof product.product === 'object'
                    ? product.product?.name
                    : product.product;

                return (
                  <TableRow key={product._id} hover>
                    <TableCell sx={{ fontWeight: 500 }}>
                      {name || 'Inventory product'}
                    </TableCell>
                    <TableCell sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      <Chip
                        size="small"
                        color="warning"
                        variant="outlined"
                        label={product.quantity}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        type="button"
                        size="small"
                        variant="outlined"
                        onClick={() =>
                          navigate(inventoryPath, {
                            state: { editInventoryProduct: product },
                          })
                        }
                      >
                        Edit product
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Card>
  );
}
