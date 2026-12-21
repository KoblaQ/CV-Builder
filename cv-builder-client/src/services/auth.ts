import type { AuthResponse, PublicUser } from '../types';
import { apiClient, setStoredToken } from './api';

const register = async (payload: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
  setStoredToken(data.token);
  return data;
};

const login = async (payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> => {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
  setStoredToken(data.token);
  return data;
};

const loginWithGoogle = async (credential: string): Promise<AuthResponse> => {
  const { data } = await apiClient.post<AuthResponse>('/auth/google', {
    credential,
  });
  setStoredToken(data.token);
  return data;
};

const me = async (): Promise<PublicUser> => {
  const { data } = await apiClient.get<{ user: PublicUser }>('/auth/me');
  return data.user;
};

const updateProfile = async (payload: {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
}): Promise<PublicUser> => {
  const { data } = await apiClient.put<{ user: PublicUser }>('/users/me', payload);
  return data.user;
};

const changePassword = async (payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> => {
  await apiClient.put('/users/me/password', payload);
};

const deleteAccount = async (): Promise<void> => {
  await apiClient.delete('/users/me');
  setStoredToken(null);
};

const logout = (): void => {
  setStoredToken(null);
};

export default {
  register,
  login,
  loginWithGoogle,
  me,
  updateProfile,
  changePassword,
  deleteAccount,
  logout,
};
