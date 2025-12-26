import api from './api';

// Login with email and password
export const login = async (email, password) => {
  const response = await api.post('/auth/login/', { email, password });
  return response.data;
};

// Register new user
export const register = async (data) => {
  const response = await api.post('/auth/register/', data);
  return response.data;
};

// Get current user
export const getCurrentUser = async () => {
  const response = await api.get('/auth/me/');
  return response.data;
};

// Refresh token
export const refreshToken = async (refresh) => {
  const response = await api.post('/auth/refresh/', { refresh });
  return response.data;
};

// --- 2FA ---
export const enable2FA = async () => {
  const response = await api.post('/auth/2fa/enable/');
  return response.data;
};

export const verify2FA = async (userId, otp) => {
  const response = await api.post('/auth/2fa/verify/', { user_id: userId, otp });
  return response.data;
};

export const disable2FA = async () => {
  const response = await api.post('/auth/2fa/disable/');
  return response.data;
};

// --- Email Verification ---
export const sendVerificationEmail = async () => {
  const response = await api.post('/auth/email/send-verification/');
  return response.data;
};

export const verifyEmail = async (token) => {
  const response = await api.get(`/auth/email/verify/${token}/`);
  return response.data;
};

// --- Password Reset ---
export const requestPasswordReset = async (email) => {
  const response = await api.post('/auth/password/request-reset/', { email });
  return response.data;
};

export const resetPassword = async (token, password) => {
  const response = await api.post(`/auth/password/reset/${token}/`, { password });
  return response.data;
};

// --- Magic Link ---
export const sendMagicLink = async (email) => {
  const response = await api.post('/auth/magic-link/send/', { email });
  return response.data;
};

export const verifyMagicLink = async (token) => {
  const response = await api.get(`/auth/magic-link/verify/${token}/`);
  return response.data;
};

// --- Onboarding ---
export const setPassword = async (data) => {
  const response = await api.post('/auth/onboarding/set-password/', data);
  return response.data;
};
