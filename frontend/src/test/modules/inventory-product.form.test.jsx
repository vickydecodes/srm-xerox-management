import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useForm, FormProvider } from 'react-hook-form';
import { InventoryProductForm } from '@/modules/inventory-product/inventory-product.form';

function Wrapper() {
  const form = useForm({
    defaultValues: {
      product: '',
      variant: {},
      quantity: 0,
      price: 0,
      active: true,
    },
  });

  return (
    <FormProvider {...form}>
      <InventoryProductForm
        form={form}
        products={[{ _id: 'p1', name: 'A4 Paper', attributes: {} }]}
      />
    </FormProvider>
  );
}

describe('InventoryProductForm', () => {
  it('renders product field', () => {
    render(<Wrapper />);

    expect(screen.getByLabelText('Product')).toBeInTheDocument();
    expect(screen.getByLabelText('Quantity')).toBeInTheDocument();
    expect(screen.getByLabelText('Price')).toBeInTheDocument();
  });
});
