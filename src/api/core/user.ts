import type { UserInfo } from '@vben/types';
import axios from 'axios';
import { useAccessStore } from '@vben/stores';
import { API_BASE_URL } from '#/api/config';

/**
 * 获取用户信息
 */
export async function getUserInfoApi() {
  const accessStore = useAccessStore();
  const token = accessStore.accessToken;

  try {
    const response = await axios.get(`${API_BASE_URL}/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });

    const rawUser = response.data.data;
    const mappedUser: UserInfo = {
      userId: rawUser.id,
      username: rawUser.email,
      realName: rawUser.name,
      avatar: rawUser.avatar || '/avatar.png',
      desc: 'Administrator',
      homePath: rawUser.home_path || rawUser.homePath || '/dashboard/workspace',
      roles: Array.isArray(rawUser.roles) && rawUser.roles.length > 0
        ? rawUser.roles
        : rawUser.role
          ? [rawUser.role]
          : [],
      token: token || '',
    };
    return mappedUser;
  } catch (error: any) {
    // Token is invalid or expired — clear it and send the user back through PKCE
    if (error?.response?.status === 401) {
      accessStore.setAccessToken(null);
      const { redirectToLogin } = await import('#/api/core/pkce');
      const hashPath = typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') : '';
      await redirectToLogin(hashPath);
    }
    throw error;
  }
}

/**
 * Update authenticated user info
 */
export async function updateUserInfoApi(data: any) {
  const accessStore = useAccessStore();
  const token = accessStore.accessToken;

  const response = await axios.put(`${API_BASE_URL}/user`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    }
  });

  const rawUser = response.data.data;
  const mappedUser: UserInfo = {
    userId: rawUser.id,
    username: rawUser.email,
    realName: rawUser.name,
    avatar: rawUser.avatar || '/avatar.png',
    desc: 'Administrator',
    homePath: rawUser.home_path || rawUser.homePath || '/dashboard/workspace',
    roles: rawUser.roles || [],
    token: token || '',
  };
  return mappedUser;
}
