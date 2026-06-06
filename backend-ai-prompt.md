# AI Prompt: Implement Forgot / Reset Password Backend

You are building the backend API for a DHSUD ePermits system. The backend is a Node.js/Express (or similar) server running at `zerobacklogdbserver.tail2ad1a8.ts.net:8443`. It currently has these auth endpoints:

- `POST /auth/login` — accepts `{ email, password }`, returns user data + token
- `POST /auth/register` — accepts `{ email, password, full_name }`, creates user

You need to add two new endpoints and a database table.

---

## Database Table

Create a `password_reset_tokens` table:

```sql
CREATE TABLE password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL,
  token VARCHAR(255) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_password_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_password_reset_tokens_email ON password_reset_tokens(email);
```

---

## Endpoint 1: `POST /auth/forgot-password`

### Request:
```json
{
  "email": "user@example.com",
  "redirect_url": "https://epermit.dhsud.gov.ph/reset-password"
}
```

### Logic:
1. Look up the user by email (if it exists — always return the same message either way to prevent email enumeration).
2. Generate a unique reset token (use `crypto.randomUUID()` or similar).
3. Insert into `password_reset_tokens` with `expires_at = NOW() + 1 hour`.
4. Send an HTML email via Resend (or your email provider) to the user's email containing a reset link.

### Email template (HTML):
- Subject: `"Reset your DHSUD eServices password"`
- Body should include the DHSUD branding header (dark blue bar with "DHSUD eServices Portal / ePermits"), similar to the existing registration email.
- Button: `"Reset Password"` linking to `<redirect_url>?token=<token>`
- Fallback plain text link below the button.
- Note: "This link expires in 1 hour. If you did not request this, please ignore this email."

### Success response (always return this, even if email not found):
```json
{ "success": true }
```

This prevents attackers from discovering which emails are registered.

---

## Endpoint 2: `POST /auth/reset-password`

### Request:
```json
{
  "token": "the-reset-token-from-url",
  "password": "NewSecureP@ss123"
}
```

### Logic:
1. Look up token in `password_reset_tokens` where `used = false` AND `expires_at > NOW()`.
2. If not found or expired → return error.
3. Hash the new password using bcrypt (same algorithm used in `/auth/register`).
4. Update the user's password in the `users` table.
5. Mark the token as `used = true`.
6. Optionally: invalidate existing sessions / force re-login.

### Password requirements (validate on backend too):
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number

### Success response:
```json
{ "success": true }
```

### Error response:
```json
{ "error": "Invalid or expired reset token." }
```

---

## Integration Notes

- The frontend's Next.js API routes at `/api/auth/forgot-password` and `/api/auth/reset-password` proxy directly to these backend endpoints using `https` requests with `rejectUnauthorized: false` (self-signed cert).
- The `password` field uses the same bcrypt hashing as the existing login/register flow — reuse the same hash function.
- The email should be sent using the same Resend integration as the existing registration flow. Use `from: process.env.RESEND_FROM_EMAIL || "DHSUD eServices <noreply@resend.dev>"`.
- The `redirect_url` in the email link should use the full production URL.

---

## Full User Flow

1. User clicks "Forgot password?" on login page
2. User enters email → frontend calls `POST /api/auth/forgot-password` (proxied to this backend)
3. Backend generates token, stores it, sends email with `?token=<token>`
4. User clicks link in email → lands on `https://epermit.dhsud.gov.ph/reset-password?token=<token>`
5. User enters new password → frontend calls `POST /api/auth/reset-password` (proxied to this backend)
6. Backend validates token, updates password
7. User is redirected to login page and can sign in with new password
