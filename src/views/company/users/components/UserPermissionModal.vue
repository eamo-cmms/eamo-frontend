<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  Modal,
  Spin,
  Button,
  Tag,
  Alert,
  message,
  Checkbox,
  Input,
  Tabs,
  TabPane,
} from 'ant-design-vue';
import {
  getPermissionsApi,
  getUserPermissionsApi,
  syncUserPermissionsApi,
  type GroupedPermissions,
  type PermissionItem,
} from '#/api/core/permissions';
import type { UserItem } from '#/api/core/users';
import { $t } from '#/locales';
import { useUserStore } from '@vben/stores';

const userStore = useUserStore();
const isCurrentUserAdmin = computed(() => (userStore.userInfo?.roles || []).includes('admin'));

const props = defineProps<{
  open: boolean;
  user: UserItem | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void;
  (e: 'success'): void;
}>();

const visible = computed({
  get: () => props.open,
  set: (val) => emit('update:open', val),
});

const loading = ref(false);
const saving = ref(false);
const searchQuery = ref('');
const activeCategoryTab = ref('all');
const groupedPermissions = ref<GroupedPermissions>({});
const selectedPermissions = ref<string[]>([]);

const userRole = computed(() => {
  if (!props.user?.roles || props.user.roles.length === 0) return 'user';
  return props.user.roles[0]?.toLowerCase() || 'user';
});

const isTargetAdmin = computed(() => userRole.value === 'admin');
const isTargetEngineer = computed(() => userRole.value === 'engineer');
const isTargetGuest = computed(() => userRole.value === 'guest');

// Filter groups based on role boundary (e.g. Engineer cannot have organization group)
const availableGroupKeys = computed(() => {
  const allKeys = Object.keys(groupedPermissions.value);
  if (isTargetEngineer.value) {
    return allKeys.filter((k) => k !== 'organization');
  }
  return allKeys;
});

// Filtered groups to render based on active tab and search query
const displayedGroups = computed(() => {
  const result: Record<string, PermissionItem[]> = {};
  const query = searchQuery.value.trim().toLowerCase();

  const keysToProcess =
    activeCategoryTab.value === 'all'
      ? availableGroupKeys.value
      : availableGroupKeys.value.filter((k) => k === activeCategoryTab.value);

  for (const key of keysToProcess) {
    const perms = groupedPermissions.value[key] || [];
    if (!query) {
      result[key] = perms;
    } else {
      const filtered = perms.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.id.toLowerCase().includes(query) ||
          (p.description && p.description.toLowerCase().includes(query)),
      );
      if (filtered.length > 0) {
        result[key] = filtered;
      }
    }
  }

  return result;
});

const totalAvailableCount = computed(() => {
  let count = 0;
  for (const key of availableGroupKeys.value) {
    count += (groupedPermissions.value[key] || []).length;
  }
  return count;
});

const selectedCount = computed(() => {
  const validSet = new Set<string>();
  for (const key of availableGroupKeys.value) {
    for (const p of groupedPermissions.value[key] || []) {
      validSet.add(p.id);
    }
  }
  return selectedPermissions.value.filter((id) => validSet.has(id)).length;
});

async function fetchData() {
  if (!props.user) return;
  loading.value = true;
  try {
    const [allPerms, userPerms] = await Promise.all([
      getPermissionsApi(userRole.value),
      getUserPermissionsApi(props.user.id),
    ]);

    groupedPermissions.value = allPerms;
    selectedPermissions.value = [...(userPerms.permissions || [])];
  } catch (error: any) {
    message.error(error?.response?.data?.message || $t('page.permissions.loadError') || 'Lỗi tải phân quyền.');
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.open,
  (newVal) => {
    if (newVal && props.user) {
      searchQuery.value = '';
      activeCategoryTab.value = 'all';
      fetchData();
    } else {
      groupedPermissions.value = {};
      selectedPermissions.value = [];
    }
  },
);

function isGroupAllSelected(groupKey: string): boolean {
  const perms = groupedPermissions.value[groupKey] || [];
  if (perms.length === 0) return false;
  return perms.every((p) => selectedPermissions.value.includes(p.id));
}

function isGroupIndeterminate(groupKey: string): boolean {
  const perms = groupedPermissions.value[groupKey] || [];
  if (perms.length === 0) return false;
  const count = perms.filter((p) => selectedPermissions.value.includes(p.id)).length;
  return count > 0 && count < perms.length;
}

function toggleSelectGroup(groupKey: string) {
  const perms = groupedPermissions.value[groupKey] || [];
  const ids = perms.map((p) => p.id);
  const allSelected = isGroupAllSelected(groupKey);

  if (allSelected) {
    selectedPermissions.value = selectedPermissions.value.filter((id) => !ids.includes(id));
  } else {
    const current = new Set(selectedPermissions.value);
    ids.forEach((id) => current.add(id));
    selectedPermissions.value = Array.from(current);
  }
}

function toggleSelectAll() {
  const allIds: string[] = [];
  for (const key of availableGroupKeys.value) {
    for (const p of groupedPermissions.value[key] || []) {
      allIds.push(p.id);
    }
  }

  if (selectedCount.value === allIds.length) {
    selectedPermissions.value = [];
  } else {
    selectedPermissions.value = allIds;
  }
}

async function handleSave() {
  if (!isCurrentUserAdmin.value || !props.user) return;
  saving.value = true;
  try {
    let permsToSync = selectedPermissions.value;
    if (isTargetEngineer.value) {
      permsToSync = permsToSync.filter(
        (id) => !id.startsWith('company.') && !id.startsWith('department.') && !id.startsWith('user.')
      );
    }

    const res = await syncUserPermissionsApi(props.user.id, permsToSync);
    message.success(res.message || $t('page.permissions.saveSuccess') || 'Cập nhật phân quyền thành công.');
    emit('success');
    visible.value = false;
  } catch (error: any) {
    message.error(error?.response?.data?.message || $t('page.permissions.saveError') || 'Lỗi khi cập nhật phân quyền.');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Modal
    v-model:open="visible"
    :title="$t('page.permissions.modalTitle') || 'Phân Quyền Động Người Dùng'"
    width="1200px"
    :destroy-on-close="true"
    :mask-closable="false"
    class="vben-permission-modal"
  >
    <template #footer>
      <div class="flex items-center justify-between px-2 py-1">
        <div class="text-sm text-muted-foreground">
          <span>{{ $t('page.permissions.selectedCount', { selected: selectedCount, total: totalAvailableCount }) }}</span>
        </div>
        <div class="flex items-center gap-2">
          <Button @click="visible = false">
            {{ $t('page.permissions.btnClose') || $t('page.company.btnCancel') || 'Đóng' }}
          </Button>
          <Button
            type="primary"
            :loading="saving"
            :disabled="!isCurrentUserAdmin || isTargetAdmin || isTargetGuest"
            class="bg-[#5c3e35] hover:bg-[#4b332b] border-[#5c3e35] text-white font-medium px-5"
            @click="handleSave"
          >
            {{ $t('page.permissions.btnSave') || 'Lưu Phân Quyền' }}
          </Button>
        </div>
      </div>
    </template>

    <Spin :spinning="loading">
      <div v-if="user" class="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
        <!-- User Info Header Card -->
        <div class="p-4 rounded-xl border border-border flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3.5">
            <div>
              <div class="font-bold text-base text-foreground leading-tight">{{ user.name }}</div>
              <div class="text-xs text-muted-foreground mt-0.5">
                {{ user.email }} • {{ user.department_name || user.company_name || 'Hệ thống' }}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <Tag :color="userRole === 'admin' ? 'red' : userRole === 'manager' ? 'purple' : userRole === 'engineer' ? 'blue' : 'default'" class="uppercase font-semibold px-3 py-1 text-xs rounded-md shadow-xs">
              ROLE: {{ userRole }}
            </Tag>
          </div>
        </div>

        <!-- Filter & Search Toolbar -->
        <div v-if="!isTargetAdmin && !isTargetGuest" class="space-y-3 pt-1 pb-1">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex-1 min-w-[260px] max-w-[420px]">
              <Input.Search
                v-model:value="searchQuery"
                :placeholder="$t('page.permissions.searchPlaceholder') || 'Tìm kiếm quyền...'"
                allow-clear
                size="middle"
                class="rounded-lg"
              />
            </div>
            <div class="flex items-center gap-2">
              <Button size="middle" class="rounded-lg text-xs font-medium" @click="toggleSelectAll">
                {{ selectedCount === totalAvailableCount ? ($t('page.permissions.btnDeselectAll') || 'Bỏ chọn tất cả') : ($t('page.permissions.btnSelectAll') || 'Chọn tất cả quyền') }}
              </Button>
            </div>
          </div>

          <!-- Minimalist Ant Design / Vben Tabs -->
          <Tabs
            v-model:activeKey="activeCategoryTab"
            class="vben-permission-tabs"
            size="middle"
          >
            <TabPane key="all" :tab="$t('page.permissions.allCategories') || 'Tất cả danh mục'" />
            <TabPane
              v-for="key in availableGroupKeys"
              :key="key"
              :tab="$t(`page.permissions.groups.${key}.title`) || key"
            />
          </Tabs>
        </div>

        <!-- Groups Grid Layout (3 columns on large desktop) -->
        <!-- Groups Grid Layout -->
        <div v-if="!isTargetAdmin && !isTargetGuest" class="space-y-6">
          <div
            v-for="(perms, groupKey) in displayedGroups"
            :key="groupKey"
            class="space-y-2.5"
          >
            <!-- Group Header -->
            <div class="flex items-center justify-between pb-1.5 border-b border-border/80">
              <div class="font-bold text-sm text-foreground">
                {{ $t(`page.permissions.groups.${groupKey}.title`) || groupKey }}
              </div>
              <div class="shrink-0">
                <Button
                  size="small"
                  type="link"
                  class="text-xs font-medium p-0"
                  @click="toggleSelectGroup(groupKey)"
                >
                  <Checkbox
                    :checked="isGroupAllSelected(groupKey)"
                    :indeterminate="isGroupIndeterminate(groupKey)"
                    @click.stop
                    @change="toggleSelectGroup(groupKey)"
                  >
                    {{ isGroupAllSelected(groupKey) ? ($t('page.permissions.btnDeselectGroup') || 'Bỏ chọn nhóm') : ($t('page.permissions.btnSelectGroup') || 'Chọn cả nhóm') }}
                  </Checkbox>
                </Button>
              </div>
            </div>

            <!-- Permission Items Grid (3 columns on desktop, 2 on tablet, 1 on mobile) -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <div
                v-for="perm in perms"
                :key="perm.id"
                class="p-2.5 rounded-lg border border-border/70 hover:border-primary/50 transition-all flex items-start gap-2.5 cursor-pointer select-none"
                :class="selectedPermissions.includes(perm.id) ? 'bg-primary/5 border-primary/40' : 'bg-card'"
                @click="() => {
                  const idx = selectedPermissions.indexOf(perm.id);
                  if (idx >= 0) selectedPermissions.splice(idx, 1);
                  else selectedPermissions.push(perm.id);
                }"
              >
                <Checkbox
                  :checked="selectedPermissions.includes(perm.id)"
                  class="mt-0.5 pointer-events-none"
                />
                <div class="flex-1 min-w-0">
                  <div class="text-xs font-semibold text-foreground leading-tight">
                    {{ perm.name }}
                  </div>
                  <div v-if="perm.description" class="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-snug">
                    {{ perm.description }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Spin>
  </Modal>
</template>
