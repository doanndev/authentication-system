import { User, UserProvider } from './types';

export function createInMemoryUserProvider(users: User[]): UserProvider {
  const mapById = new Map(users.map(u => [u.id, u]));
  const mapByIdentifier = new Map(users.map(u => [u.identifier, u]));

  return {
    async findById(id: string) {
      return mapById.get(id) ?? null;
    },
    async findByIdentifier(identifier: string) {
      return mapByIdentifier.get(identifier) ?? null;
    }
  };
}
