import { test, expect } from '../../src/fixtures';
import { ProductListSchema, ProductSchema, ValidationErrorSchema } from '../../src/api/schemas';
import { newProduct } from '../../src/data/factories';

test.describe('Products API — read', () => {
  test('lists products matching the schema @smoke', async ({ api }) => {
    const response = await api.listProducts();
    expect(response).toBeOK();
    const products = ProductListSchema.parse(await response.json());
    expect(products.length).toBeGreaterThanOrEqual(6);
  });

  test('gets a single product by id', async ({ api }) => {
    const response = await api.getProduct(1);
    expect(response).toBeOK();
    expect(ProductSchema.parse(await response.json())).toMatchObject({ id: 1, name: 'Trail Running Shoes' });
  });

  test('filters by search text and category', async ({ api }) => {
    const byText = ProductListSchema.parse(await (await api.listProducts({ q: 'hiking' })).json());
    expect(byText.length).toBeGreaterThan(0);
    for (const p of byText) expect(`${p.name} ${p.description}`.toLowerCase()).toContain('hiking');

    const byCategory = ProductListSchema.parse(await (await api.listProducts({ category: 'footwear' })).json());
    expect(byCategory.map((p) => p.category)).toEqual(byCategory.map(() => 'footwear'));
  });

  for (const [id, status] of [[99999, 404], ['abc', 400]] as const) {
    test(`GET /api/products/${id} returns ${status}`, async ({ api }) => {
      expect((await api.getProduct(id)).status()).toBe(status);
    });
  }
});

test.describe('Products API — write', () => {
  test('full CRUD lifecycle', async ({ authedApi }) => {
    const input = newProduct();

    const created = await test.step('create', async () => {
      const response = await authedApi.createProduct(input);
      expect(response.status()).toBe(201);
      const product = ProductSchema.parse(await response.json());
      expect(product).toMatchObject(input);
      return product;
    });

    await test.step('read back', async () => {
      expect(await (await authedApi.getProduct(created.id)).json()).toEqual(created);
    });

    await test.step('update', async () => {
      const response = await authedApi.updateProduct(created.id, { price: 9.99 });
      expect(response).toBeOK();
      expect(await response.json()).toEqual({ ...created, price: 9.99 });
    });

    await test.step('delete', async () => {
      expect((await authedApi.deleteProduct(created.id)).status()).toBe(204);
      expect((await authedApi.getProduct(created.id)).status()).toBe(404);
    });
  });

  test('id in an update body is ignored', async ({ authedApi }) => {
    const created = await (await authedApi.createProduct(newProduct())).json();
    const updated = await (await authedApi.updateProduct(created.id, { id: 1, name: 'Renamed' })).json();
    expect(updated).toMatchObject({ id: created.id, name: 'Renamed' });
    await authedApi.deleteProduct(created.id);
  });

  const invalidBodies = [
    { title: 'missing name', body: { price: 10 }, error: 'name is required' },
    { title: 'blank name', body: { name: '   ', price: 10 }, error: 'name is required' },
    { title: 'name over 80 chars', body: { name: 'x'.repeat(81), price: 10 }, error: 'name must be at most 80 characters' },
    { title: 'missing price', body: { name: 'Hat' }, error: 'price must be a positive number' },
    { title: 'negative price', body: { name: 'Hat', price: -5 }, error: 'price must be a positive number' },
    { title: 'zero price', body: { name: 'Hat', price: 0 }, error: 'price must be a positive number' },
    { title: 'price as string', body: { name: 'Hat', price: '10' }, error: 'price must be a positive number' },
  ];

  for (const { title, body, error } of invalidBodies) {
    test(`rejects create with ${title}`, async ({ authedApi }) => {
      const response = await authedApi.createProduct(body);
      expect(response.status()).toBe(400);
      expect(ValidationErrorSchema.parse(await response.json()).errors).toContain(error);
    });
  }

  test('boundary: name of exactly 80 chars is accepted', async ({ authedApi }) => {
    const response = await authedApi.createProduct(newProduct({ name: 'x'.repeat(80) }));
    expect(response.status()).toBe(201);
    await authedApi.deleteProduct((await response.json()).id);
  });

  test('write operations require authentication', async ({ api, authedApi }) => {
    const existing = await (await authedApi.createProduct(newProduct())).json();

    expect((await api.createProduct(newProduct())).status()).toBe(401);
    expect((await api.updateProduct(existing.id, { price: 1 })).status()).toBe(401);
    expect((await api.deleteProduct(existing.id)).status()).toBe(401);

    // Nothing changed.
    expect(await (await api.getProduct(existing.id)).json()).toEqual(existing);
    await authedApi.deleteProduct(existing.id);
  });

  test('update and delete of a missing product return 404', async ({ authedApi }) => {
    expect((await authedApi.updateProduct(99999, { price: 1 })).status()).toBe(404);
    expect((await authedApi.deleteProduct(99999)).status()).toBe(404);
  });
});
