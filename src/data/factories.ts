import { randomUUID } from 'node:crypto';

/** Unique test data so parallel tests never collide. */
export function newProduct(overrides: Partial<NewProduct> = {}): NewProduct {
  const id = randomUUID().slice(0, 8);
  return {
    name: `Test Product ${id}`,
    price: Number((Math.random() * 100 + 1).toFixed(2)),
    category: 'test',
    description: `Created by an automated test (${id})`,
    ...overrides,
  };
}

export type NewProduct = {
  name: string;
  price: number;
  category?: string;
  description?: string;
};

export const customer = {
  firstName: 'Dana',
  lastName: 'Levi',
  postalCode: '6100001',
};
