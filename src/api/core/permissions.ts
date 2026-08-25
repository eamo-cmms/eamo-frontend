import axios from 'axios';
import { useAccessStore } from '@vben/stores';
import { API_BASE_URL } from '#/api/config';

const BASE_URL = API_BASE_URL;

function getAuthHeaders() {
  const accessStore = useAccessStore();
  return {
    Authorization: `Bearer ${accessStore.accessToken}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
}

export interface PermissionItem {
  id: string;
  name: string;
  group_name: string;
  allowed_roles: string[];
  description?: string;
}

export interface GroupedPermissions {
  [groupName: string]: PermissionItem[];
}

export interface UserPermissionsResponse {
  user_id: string;
  user_name: string;
  role: string;
  permissions: string[];
}

/**
 * Get all available permissions grouped by category (optionally filtered by role).
 */
export async function getPermissionsApi(role?: string): Promise<GroupedPermissions> {
  const response = await axios.get(`${BASE_URL}/permissions`, {
    headers: getAuthHeaders(),
    params: role ? { role } : undefined,
  });
  return response.data?.data ?? response.data ?? {};
}

/**
 * Get the currently assigned permissions for a specific user.
 */
export async function getUserPermissionsApi(userId: string): Promise<UserPermissionsResponse> {
  const response = await axios.get(`${BASE_URL}/users/${userId}/permissions`, {
    headers: getAuthHeaders(),
  });
  return response.data;
}

/**
 * Sync / update the assigned permissions for a specific user.
 */
export async function syncUserPermissionsApi(
  userId: string,
  permissions: string[],
): Promise<{ message: string; user_id: string; permissions: string[] }> {
  const response = await axios.put(
    `${BASE_URL}/users/${userId}/permissions`,
    { permissions },
    { headers: getAuthHeaders() },
  );
  return response.data;
}
