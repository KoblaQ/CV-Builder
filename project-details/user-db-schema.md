# User Database Schema

Defined in `cv-builder-server/src/models/user.ts`.

## `User` Collection (`users`)

```ts
{
  id: string,                        // Transformed from _id in toJSON
  firstName: string,                 // Required
  lastName: string,                  // Required
  email: string,                     // Required, unique, normalized lowercase
  phone: string,                     // Optional, defaults to ""
  googleId?: string,                 // Sparse unique index for Google OAuth accounts
  authProvider: 'local' | 'google',  // Defaults to 'local'
  passwordHash?: string              // bcrypt hash (optional for Google-only accounts; stripped in toJSON)
}
```

## Key Design Notes

- **Sensitive Field Protection**: `userSchema.set('toJSON', ...)` always removes `passwordHash`, `_id`, and `__v` before serialization.
- **Email Normalization**: All registration, login, Google Sign-In, and profile update flows normalize emails via `email.trim().toLowerCase()` to prevent case-sensitivity duplicates.
- **Google Account Linking**: If a user first registers with email/password and later signs in with Google using the same verified Gmail address, `googleId` is linked to the existing user record rather than creating a duplicate account.
- **Cascading Account Deletion**: `DELETE /api/users/me` removes all documents in `CV` and `SkillsCategory` where `user === req.userId` before deleting the `User` document.
