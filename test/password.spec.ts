import { describe, it, expect } from 'vitest';
import { createBcryptPasswordService } from '../src/passwordService';

describe('PasswordService (bcrypt)', () => {
  it('hashes and compares correctly', async () => {
    const svc = createBcryptPasswordService(4);
    const hash = await svc.hash('secret123');
    expect(typeof hash).toBe('string');
    const ok = await svc.compare('secret123', hash);
    expect(ok).toBe(true);
    const no = await svc.compare('wrong', hash);
    expect(no).toBe(false);
  });
});
