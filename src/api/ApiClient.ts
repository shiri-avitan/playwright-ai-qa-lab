import { APIRequestContext, APIResponse, expect } from '@playwright/test';
import { NewProduct } from '../data/factories';
import { users } from '../data/users';
import { LoginResponseSchema } from './schemas';

/** Thin wrapper over Playwright's request context for the shop API. */
export class ApiClient {
  private token?: string;

  constructor(private readonly request: APIRequestContext) {}

  async login(username: string = users.standard.username, password: string = users.standard.password) {
    const response = await this.request.post('/api/auth/login', { data: { username, password } });
    expect(response, await response.text()).toBeOK();
    this.token = LoginResponseSchema.parse(await response.json()).token;
    return this;
  }

  private get headers(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  listProducts(params?: { q?: string; category?: string }): Promise<APIResponse> {
    return this.request.get('/api/products', { params });
  }

  getProduct(id: number | string) {
    return this.request.get(`/api/products/${id}`);
  }

  createProduct(product: Partial<NewProduct> | Record<string, unknown>) {
    return this.request.post('/api/products', { data: product, headers: this.headers });
  }

  updateProduct(id: number, changes: Record<string, unknown>) {
    return this.request.put(`/api/products/${id}`, { data: changes, headers: this.headers });
  }

  deleteProduct(id: number) {
    return this.request.delete(`/api/products/${id}`, { headers: this.headers });
  }

  ask(message: unknown) {
    return this.request.post('/api/assistant', { data: { message } });
  }
}
