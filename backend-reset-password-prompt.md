# AI Prompt: Implement Reset Password Backend Endpoint

The frontend is a Next.js app deployed at `https://epermit-external.vercel.app`. It has two proxy API routes that forward requests to the backend server.

## Backend Server

- **Host:** `zerobacklogdbserver.tail2ad1a8.ts.net:8443`
- **Protocol:** HTTPS (self-signed cert)
- **Existing endpoints:** `POST /auth/login`, `POST /auth/register`
- **Password storage:** bcrypt hashed
- **Email provider:** Resend (same as the existing registration flow)

## Endpoints to Implement

### 1. `POST /auth/forgot-password`

**Request:**
```json
{
  "email": "user@example.com",
  "redirect_url": "https://epermit-external.vercel.app/reset-password"
}
```

**Logic:**
- Look up user by email (always return success regardless, to prevent email enumeration)
- Generate a unique reset token (`crypto.randomUUID()`)
- Store in a `password_reset_tokens` table:
  ```sql
  CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    token VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );
  ```
- Set `expires_at = NOW() + 1 hour`
- Send HTML email via Resend with a "Reset Password" button linking to `<redirect_url>?token=<token>`
- Use the same DHSUD branding style as the existing registration email

**Response (always):** `{ "success": true }`

### 2. `POST /auth/reset-password`

**Request:**
```json
{
  "token": "uuid-from-email-link",
  "password": "NewSecureP@ss123"
}
```

**Logic:**
1. Find token in `password_reset_tokens` where `used = false` AND `expires_at > NOW()`
2. If not found or expired → return error `{ "error": "Invalid or expired reset token." }`
3. Hash the password using **the same bcrypt algorithm** used in `/auth/register`
4. Update the user's password in the `users` table
5. Mark token as `used = true`
6. Return success

**Password validation (same as register):**
- Min 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number

**Success response:** `{ "success": true }`

**Error response:** `{ "error": "Invalid or expired reset token." }`

## Important Notes

- The frontend validates passwords before sending, so the backend only needs to validate existence
- Use `{ "error": "..." }` format for error responses — the frontend reads `json.error`
- The frontend proxy (`/api/auth/forgot-password` and `/api/auth/reset-password`) forwards requests exactly as described above
- Use `rejectUnauthorized: false` is already set on the frontend proxy side for the self-signed cert
