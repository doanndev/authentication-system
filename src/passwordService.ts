import bcrypt from 'bcryptjs';
import { PasswordService } from './types';

export function createBcryptPasswordService(saltRounds = 10): PasswordService {
  return {
    async hash(password: string) {
      return bcrypt.hash(password, saltRounds);
    },
    async compare(password: string, hash: string) {
      return bcrypt.compare(password, hash);
    }
  };
}
