### 📘 API AUTHENTICATION & AUTHORIZATION SYSTEM

Technical Specification

### 1️⃣ Mục tiêu hệ thống (Goals)

Hệ thống cung cấp:

Authentication an toàn (JWT + Refresh Token)

Authorization linh hoạt (RBAC + Permission)

Có thể tái sử dụng cho nhiều dự án

Không phụ thuộc framework / database

Dễ mở rộng (Web, Mobile, Microservice)

### 2️⃣ Phạm vi (Scope)
Bao gồm

Đăng nhập / đăng xuất

Refresh token rotation

Verify access token

Role-based & Permission-based access control

API Key (service-to-service – optional)

Không bao gồm

UI

Đăng ký user

Quản lý user profile

OAuth (Google, GitHub) – có thể mở rộng sau

### 3️⃣ Kiến trúc tổng thể

```text
Client
  ↓
API Layer (Express / NestJS)
  ↓
Auth Adapter
  ↓
Auth-Core (Library)
  ├── Token Service (JWT)
  ├── Password Service (bcrypt)
  ├── Permission Checker
  └── Refresh Token Logic
```

### 4️⃣ Các khái niệm chính
## 4.1 Token
| Token         | Mục đích             | Thời hạn  |
| ------------- | -------------------- | --------- |
| Access Token  | Xác thực request     | 5–30 phút |
| Refresh Token | Cấp lại access token | 7–30 ngày |


## 4.2 Role & Permission
Role: admin, user
Permission dạng bitwise:

Permission Definition
```ts
export enum Permission {
  USER_READ    = 1 << 0, // 0001
  USER_CREATE  = 1 << 1, // 0010
  USER_UPDATE  = 1 << 2, // 0100
  USER_DELETE  = 1 << 3, // 1000

  ORDER_APPROVE = 1 << 4,
  ORDER_CANCEL  = 1 << 5,
}
```


Combine Permission

```ts
const adminPermission =
  Permission.USER_READ |
  Permission.USER_CREATE |
  Permission.USER_UPDATE |
  Permission.USER_DELETE |
  Permission.ORDER_APPROVE;
```
👉 User có thể có nhiều role, role có nhiều permission
Lưu DB dưới dạng INTEGER / BIGINT

Role Model
```ts
interface Role {
  id: string;
  name: string;
  permissions: number; // bitmask
}
```

Permission cuối = OR tất cả role

```ts
effectivePermission = role1 | role2 | role3;
```

Auth Payload (JWT)
```ts
interface AuthPayload {
  userId: string;
  permissions: number; // bitmask
  roles: string[];
}
```
👉 Không lưu permission string trong token



### 5️⃣ Auth-Core Interface (TRỌNG TÂM)
## 5.1 AuthCore Interface

```ts
interface AuthCore {
  login(credentials): Promise<AuthResult>;
  verifyAccessToken(token: string): Promise<AuthPayload>;
  refresh(refreshToken: string): Promise<AuthResult>;
  logout(refreshToken: string): Promise<void>;

  hasPermission(
    userPermission: number,
    requiredPermission: number
  ): boolean;
}

```
## 5.2 UserProvider Interface
```ts
interface UserProvider {
  findById(id: string): Promise<User | null>;
  findByIdentifier(identifier: string): Promise<User | null>;
}
```
identifier có thể là email / username / phone


## 5.3 TokenStore Interface
```ts
interface TokenStore {
  saveRefreshToken(data): Promise<void>;
  revokeRefreshToken(tokenId: string): Promise<void>;
  isRefreshTokenRevoked(tokenId: string): Promise<boolean>;
}
```


## 5.4 PasswordService Interface

```ts
interface PasswordService {
  hash(password: string): Promise<string>;
  compare(password: string, hash: string): Promise<boolean>;
}
```
### 6️⃣ API ENDPOINT SPEC (Adapter Layer)
## 🔐 6.1 Login

POST /auth/login

Request

```json
{
  "identifier": "user@email.com",
  "password": "secret123"
}
```
Response
```json
{
  "accessToken": "jwt",
  "refreshToken": "jwt",
  "expiresIn": 900,
  "user": {
    "id": "u1",
    "roles": ["admin"],
    "permissions": ["user:create"]
  }
}
```
## 🔁 6.2 Refresh Token
POST /auth/refresh

Request

```json
{
  "refreshToken": "jwt"
}
```

Behavior

Rotate refresh token

Revoke token cũ

Response

```json
{
  "accessToken": "new_jwt",
  "refreshToken": "new_refresh_jwt"
}
```
## 🚪 6.3 Logout

POST /auth/logout

Request

```json
{
  "refreshToken": "jwt"
}
```
Behavior

Revoke refresh token

## ✅ 6.4 Verify Access Token (Internal)

GET /auth/verify
Thường dùng middleware, không public


### 7️⃣ Authorization Spec

## 7.1 Auth Guard

Kiểm tra access token

Attach user payload vào request

## 7.2 Permission Guard

```ts
@RequirePermission("order:approve")
```

### 8️⃣ Refresh Token Rotation Flow

User login → nhận access + refresh token

Access token hết hạn

Client gọi /refresh

Server:

Check token chưa bị revoke

Generate token mới

Revoke token cũ

Trả token mới

👉 Nếu refresh token cũ bị reuse → revoke toàn bộ session

### 9️⃣ Security Considerations

Hash password bằng bcrypt

JWT secret tách access / refresh

Refresh token lưu DB / Redis

Detect refresh token reuse

Rate limit login endpoint

Không lưu password trong JWT

### 🔟 Error Handling
| Code | Message              |
| ---- | -------------------- |
| 401  | Invalid credentials  |
| 401  | Token expired        |
| 403  | Permission denied    |
| 409  | Token reuse detected |


### 1️⃣1️⃣ Config Specification
```ts
createAuthCore({
  jwt: {
    accessSecret: string,
    refreshSecret: string,
    accessExpiresIn: string,
    refreshExpiresIn: string
  },
  password: {
    saltRounds: number
  }
})
```
### 12️⃣ Testing Strategy

Unit test:

Token service

Password service

Integration test:

Login → refresh → logout

Security test:

Token reuse

Expired token

### 13️⃣ Khả năng mở rộng (Future)

OAuth2 (Google, GitHub)

Multi-tenant auth

Session-based auth

API Key + Scope

Device-based session

### 14️⃣ Giá trị portfolio

✔ Thể hiện tư duy system design
✔ Hiểu security fundamentals
✔ Tách core logic – adapter
✔ Code có thể dùng lại thật