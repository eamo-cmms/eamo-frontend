<script lang="ts" setup>
import { computed } from 'vue';
import { Avatar, Empty, Skeleton } from 'ant-design-vue';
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

function getInitials(name: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

const topFive = computed(() => props.topUsers.slice(0, 5));
const totalCompletedAll = computed(() =>
  props.topUsers.reduce((sum, u) => sum + (u.total_completed || 0), 0)
);
</script>

<template>
  <div class="flex flex-col h-full rounded-xl border border-border bg-card p-4 shadow-sm">
    <!-- Header -->
    <div class="flex items-center justify-between pb-2.5 border-b border-border/60">
      <h4 class="text-xs font-bold uppercase tracking-wider text-foreground m-0">
        {{ $t('page.dashboard.executive.workforcePerformance') }}
      </h4>

      <span class="text-[11px] font-semibold text-muted-foreground">
        {{ totalCompletedAll }} {{ $t('page.dashboard.executive.tasksCompleted') }}
      </span>
    </div>

    <!-- Body -->
    <Skeleton :loading="loading" :paragraph="{ rows: 4 }" active class="mt-2">
      <div v-if="topFive.length > 0" class="divide-y divide-border/40">
        <div
          v-for="(user, index) in topFive"
          :key="user.id"
          class="flex items-center justify-between py-2 px-1.5 transition-colors hover:bg-muted/20 rounded-lg"
        >
          <!-- Left: Rank + Avatar + Name -->
          <div class="flex items-center gap-2.5 min-w-0">
            <!-- Rank Pill -->
            <span
              :class="[
                'w-5 text-center font-bold text-xs',
                index === 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : index === 1
                  ? 'text-slate-500 dark:text-slate-400'
                  : index === 2
                  ? 'text-amber-700 dark:text-amber-600'
                  : 'text-muted-foreground'
              ]"
            >
              {{ String(index + 1).padStart(2, '0') }}
            </span>

            <!-- Avatar -->
            <Avatar
              :size="30"
              class="bg-muted text-foreground text-[11px] font-bold shrink-0"
            >
              {{ getInitials(user.name) }}
            </Avatar>

            <!-- Name and Email -->
            <div class="min-w-0">
              <span class="text-xs font-semibold text-foreground block truncate">
                {{ user.name }}
              </span>
              <span class="text-[10px] text-muted-foreground block truncate">
                {{ user.email }}
              </span>
            </div>
          </div>

          <!-- Right: Task stats -->
          <div class="flex items-center gap-2.5 text-right shrink-0">
            <div class="text-[10px] text-muted-foreground hidden sm:block">
              <span>{{ user.maintenance_completed }} M</span>
              •
              <span>{{ user.checklist_completed }} C</span>
            </div>

            <div class="px-2 py-0.5 rounded bg-muted/40 font-bold text-xs text-foreground min-w-[32px] text-center">
              {{ user.total_completed }}
            </div>
          </div>
        </div>
      </div>
      <div v-else class="py-10 flex justify-center">
        <Empty :description="$t('page.ops.noCompletedUsers')" />
      </div>
    </Skeleton>
  </div>
</template>
