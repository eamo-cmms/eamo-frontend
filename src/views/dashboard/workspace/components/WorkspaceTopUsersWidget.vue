<script lang="ts" setup>
import { computed } from 'vue';
import { Skeleton, Avatar, Empty } from 'ant-design-vue';
import { $t } from '#/locales';

export interface TopUserData {
  id: string;
  name: string;
  email: string;
  maintenance_completed: number;
  checklist_completed: number;
  total_completed: number;
}

const props = withDefaults(
  defineProps<{
    topUsers?: TopUserData[];
    loading?: boolean;
  }>(),
  {
    topUsers: () => [],
    loading: false,
  }
);

const topPerformer = computed(() => props.topUsers?.[0] || null);

function getInitials(name: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}
</script>

<template>
  <div class="bg-card border border-border rounded-xl shadow-sm p-5 flex flex-col gap-3 transition-all duration-300">
    <Skeleton :loading="loading" :paragraph="{ rows: 2 }" active>
      <!-- Title -->
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
          {{ $t('page.ops.topPerformersTitle') || 'Top kỹ thuật viên' }}
        </span>
      </div>

      <!-- Top Performer Main Number / Highlight -->
      <div v-if="topPerformer" class="flex items-end justify-between">
        <div class="flex items-end gap-2">
          <span class="text-[2rem] font-bold leading-none text-amber-500">
            🥇 {{ topPerformer.total_completed }}
          </span>
          <span class="pb-1.5 text-sm text-muted-foreground">
            {{ $t('page.ops.tasksCompleted') || 'nhiệm vụ' }}
          </span>
        </div>
        <div class="pb-1 text-right">
          <span class="text-xs font-bold text-foreground block truncate max-w-[140px]">
            {{ topPerformer.name }}
          </span>
          <span class="text-[11px] text-muted-foreground block truncate max-w-[140px]">
            {{ topPerformer.email }}
          </span>
        </div>
      </div>
      <div v-else class="py-2 text-sm text-muted-foreground">
        {{ $t('page.ops.noCompletedUsers') || 'Chưa có dữ liệu hoàn thành' }}
      </div>

      <!-- User List Progress / Sub-items matching EquipmentSummaryWidgets layout -->
      <div class="pt-1 border-t border-border">
        <div v-if="topUsers && topUsers.length > 0" class="divide-y divide-border/50 max-h-[75px] overflow-y-auto pr-1 scrollbar-thin">
          <div
            v-for="(user, index) in topUsers.slice(0, 3)"
            :key="user.id"
            class="flex items-center justify-between py-1 first:pt-0 last:pb-0 gap-2"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-xs font-bold text-muted-foreground w-4 text-center">
                {{ index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉' }}
              </span>
              <Avatar size="small" class="bg-primary/10 text-primary text-[10px] font-bold size-5 shrink-0">
                {{ getInitials(user.name) }}
              </Avatar>
              <span class="text-xs font-medium text-foreground truncate max-w-[120px]">
                {{ user.name }}
              </span>
            </div>

            <div class="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
              <span>{{ user.maintenance_completed }}M / {{ user.checklist_completed }}C</span>
              <strong class="text-amber-500 font-bold">{{ user.total_completed }}</strong>
            </div>
          </div>
        </div>

        <div v-else class="py-1 text-xs text-muted-foreground">
          {{ $t('page.ops.noCompletedUsers') || 'Chưa có dữ liệu' }}
        </div>
      </div>
    </Skeleton>
  </div>
</template>
