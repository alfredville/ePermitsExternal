# Backend Changes Required: Forgot / Reset Password

The frontend now sends requests to two new proxy endpoints. The backend needs to implement the corresponding routes on `zerobacklogdbserver.tail2ad1a8.ts.net:8443`.

---

## 1. `POST /auth/forgot-password`

The frontend proxy (`/api/auth/forgot-password`) forwards this JSON body:

```json
{
  "email": "user@example.com",
  "redirect_url": "https://epermit.dhsud.gov.ph/reset-password"
}
```

### Backend must:

1. Look up the user by email.
2. Generate a **unique, time-limited reset token** (e.g., UUID / crypto-random string, expires in 1 hour).
3. Store the token in a `password_reset_tokens` table (or similar) with:
   - `email` (or `user_id`)
   - `token` (hashed or plain with short expiry)
   - `expires_at` (timestamp)
   - `used` (boolean, default false)
4. Send an email to the user with a reset link:

```
https://epermit.dhsud.gov.ph/reset-password?token=<generated_token>
```

### Email template (use Resend or similar):

```
Subject: Reset your DHSUD eServices password

Body:
You requested a password reset for your DHSUD eServices account.

Click the link below to reset your password:
[Reset Password](<redirect_url>?token=<token>)

This link expires in 1 hour.

If you did not request this, please ignore this email.
```

### Response on success:

```json
{ "success": true }
```

### Response on error (e.g., email not found):

```json
{ "error": "If that email is registered, a reset link has been sent." }
```

> **Security note:** Always return the same message whether email exists or not, to prevent email enumeration.

---

## 2. `POST /auth/reset-password`

The frontend proxy (`/api/auth/reset-password`) forwards this JSON body:

```json
{
  "token": "the-reset-token-from-url",
  "password": "NewSecureP@ss123"
}
```

### Backend must:

1. Look up the token in the `password_reset_tokens` table.
2. Validate:
   - Token exists and is not `used = true`
   - Token has not expired (`expires_at > now()`)
3. Hash the new password and update the user's record.
4. Mark the token as `used = true` (or delete it).
5. Optionally: invalidate all other sessions for that user.

### Password requirements (frontend validates these too):

- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number

### Response on success:

```json
{ "success": true }
```

### Response on error:

```json
{ "error": "Invalid or expired reset token." }
```

---

## Database Table Suggestion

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

## Frontend Flow Summary

1. User clicks **"Forgot password?"** on login form
2. User enters email in the forgot-password panel
3. Frontend calls `POST /api/auth/forgot-password` → proxies to `POST /auth/forgot-password`
4. Backend generates token, stores it, sends email with `?token=<token>`
5. User clicks link → lands on `/reset-password?token=<token>`
6. User enters new password → frontend calls `POST /api/auth/reset-password` → proxies to `POST /auth/reset-password`
7. Backend validates token, updates password
8. User is redirected to `/login` with success message
