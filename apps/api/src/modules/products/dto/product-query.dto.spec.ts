import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ProductQueryDto } from './product-query.dto';

// The shop's filter parameters as the API's own validation pipe reads them (the same settings as main.ts).
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: { enableImplicitConversion: true },
});
const read = (query: Record<string, unknown>) =>
  pipe.transform(query, { type: 'query', metatype: ProductQueryDto }) as Promise<ProductQueryDto>;

describe('ProductQueryDto filters', () => {
  it('reads a single value as a list of one (what the web store sends)', async () => {
    const q = await read({ fabric: 'Pure Silk', weaveMethod: 'Bomkai', color: 'Maroon' });
    expect(q.fabric).toEqual(['Pure Silk']);
    expect(q.weaveMethod).toEqual(['Bomkai']);
    expect(q.color).toEqual(['Maroon']);
  });

  it('reads a repeated parameter as a list', async () => {
    const q = await read({ fabric: ['Cotton', 'Pure Silk'], color: ['Red', 'Maroon'] });
    expect(q.fabric).toEqual(['Cotton', 'Pure Silk']);
    expect(q.color).toEqual(['Red', 'Maroon']);
  });

  it('treats an empty value as no filter', async () => {
    const q = await read({ fabric: '', color: ['', ''] });
    expect(q.fabric).toBeUndefined();
    expect(q.color).toBeUndefined();
  });

  it('reads inStock from "true" and "1" only (the pipe would turn "false" into true on its own)', async () => {
    expect((await read({ inStock: 'true' })).inStock).toBe(true);
    expect((await read({ inStock: '1' })).inStock).toBe(true);
    expect((await read({ inStock: 'false' })).inStock).toBe(false);
    expect((await read({})).inStock).toBeUndefined();
  });

  it('refuses a list that is too long or a value that is too long', async () => {
    await expect(read({ fabric: Array.from({ length: 26 }, (_, i) => `F${i}`) })).rejects.toThrow();
    await expect(read({ color: 'x'.repeat(101) })).rejects.toThrow();
  });
});
