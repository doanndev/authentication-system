# auth-core

Minimal TypeScript auth core library based on the provided SPEC.

Features
- JWT access + refresh tokens
- Refresh-token rotation with basic reuse detection
- Role & permission bitmask support
- Interfaces for `UserProvider`, `TokenStore`, `PasswordService` so adapters can plug into DB/Redis
- In-memory implementations for local testing

Quick example

```ts
import { createAuthCore } from 'auth-core';
import { createBcryptPasswordService } from './src/passwordService';
import { createInMemoryTokenStore } from './src/inMemoryTokenStore';
import { createInMemoryUserProvider } from './src/inMemoryUserProvider';

// ... create config and users then call createAuthCore
```

See `src` for implementation and `test` for usage examples.
