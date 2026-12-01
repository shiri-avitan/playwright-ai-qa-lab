export const users = {
  standard: { username: 'standard_user', password: 'secret_sauce' },
  locked: { username: 'locked_user', password: 'secret_sauce' },
} as const;

export const messages = {
  invalidCredentials: 'Username and password do not match any user in this service',
  lockedOut: 'Sorry, this user has been locked out.',
  usernameRequired: 'Username is required',
  passwordRequired: 'Password is required',
} as const;
