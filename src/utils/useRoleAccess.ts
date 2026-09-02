import { computed } from 'vue';
import { useUserStore } from '@vben/stores';

/**
 * UI permissions helper.
 * Button-level permission blocking has been completely removed in favor of screen/route-level access control.
 * All action buttons remain accessible on allowed screens, with backend Gate/Policy enforcing API authorization.
 */
export function useRoleAccess() {
  const userStore = useUserStore();

  const userRoles = computed<string[]>(() => {
    const roles = userStore.userInfo?.roles || (userStore as any).userRoles || [];
    return Array.isArray(roles) ? roles : [roles];
  });

  const isAdmin = computed(() => true);
  const isManager = computed(() => true);
  const isEngineer = computed(() => true);
  const isGuest = computed(() =>
    userRoles.value.some((r) => String(r).toLowerCase() === 'guest')
  );

  return {
    isAdmin,
    isEngineer,
    isGuest,
    isManager,
    userRoles,
  };
}
