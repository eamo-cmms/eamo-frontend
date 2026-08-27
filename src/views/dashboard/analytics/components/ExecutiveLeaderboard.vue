<script lang="ts" setup>
import { computed } from 'vue';
import { Empty, Skeleton } from 'ant-design-vue';
import { VbenAvatar } from '@vben/common-ui';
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

const topFive = computed(() => props.topUsers.slice(0, 5));
</script>

<template>
  <div class="flex flex-col h-full rounded-xl border border-border bg-card p-4 shadow-sm">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border/60">
      <div class="flex items-center gap-2">
        <h4 class="text-xs font-bold uppercase tracking-wider text-foreground m-0">
          {{ $t('page.dashboard.executive.workforcePerformance') }}
        </h4>
      </div>
    </div>

    <!-- Body -->
    <Skeleton :loading="loading" :paragraph="{ rows: 4 }" active class="mt-3">
      <div v-if="topFive.length > 0" class="flex flex-col flex-1 pt-1">
        <!-- Table Column Headers -->
        <div class="grid grid-cols-12 items-center px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/40 mb-1">
          <div class="col-span-6 sm:col-span-5">
            {{ $t('page.dashboard.executive.technicianCol') }}
          </div>
          <div class="col-span-4 sm:col-span-5 text-left">
            {{ $t('page.dashboard.executive.tasksCol') }}
          </div>
          <div class="col-span-2 text-right">
            {{ $t('page.dashboard.executive.totalOutputCol') }}
          </div>
        </div>

        <!-- User Rows -->
        <div class="divide-y divide-border/30">
          <div
            v-for="(user, index) in topFive"
            :key="user.id"
            class="grid grid-cols-12 items-center py-2 px-2 transition-colors hover:bg-muted/30 rounded-lg"
          >
            <!-- Col 1: Rank + VbenAvatar + Name & Email -->
            <div class="col-span-6 sm:col-span-5 flex items-center gap-2.5 min-w-0 pr-2">
              <!-- Rank Badge -->
              <span
                :class="[
                  'size-5 rounded-full flex items-center justify-center font-black text-[10px] shrink-0',
                  index === 0
                    ? 'bg-amber-500 text-white shadow-xs'
                    : index === 1
                    ? 'bg-slate-400 text-white shadow-xs'
                    : index === 2
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'bg-muted text-muted-foreground font-bold'
                ]"
              >
                {{ index + 1 }}
              </span>

              <!-- VbenAvatar Component -->
              <VbenAvatar
                :alt="user.name"
                src="/avatar.png"
                class="size-8 rounded-full shrink-0"
              />

              <!-- Name & Email -->
              <div class="min-w-0 flex-1">
                <span class="text-xs font-bold text-foreground block truncate leading-tight">
                  {{ user.name }}
                </span>
                <span class="text-[10px] text-muted-foreground block truncate leading-tight mt-0.5">
                  {{ user.email }}
                </span>
              </div>
            </div>

            <!-- Col 2: Task Breakdown -->
            <div class="col-span-4 sm:col-span-5 flex flex-wrap items-center gap-1.5 text-left">
              <span
                v-if="user.maintenance_completed > 0"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 whitespace-nowrap"
              >
                <span>{{ user.maintenance_completed }}</span>
                <span>{{ $t('page.dashboard.executive.maintenanceUnit') }}</span>
              </span>

              <span
                v-if="user.checklist_completed > 0"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 whitespace-nowrap"
              >
                <span>{{ user.checklist_completed }}</span>
                <span>{{ $t('page.dashboard.executive.checklistUnit') }}</span>
              </span>

              <span
                v-if="user.maintenance_completed === 0 && user.checklist_completed === 0"
                class="text-[10px] text-muted-foreground"
              >
                -
              </span>
            </div>

            <!-- Col 3: Total Completed Output -->
            <div class="col-span-2 flex items-center justify-end text-right">
              <span class="px-2.5 py-0.5 rounded bg-muted/80 font-black text-xs text-foreground min-w-[28px] text-center border border-border/50">
                {{ user.total_completed }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="py-10 flex flex-col items-center justify-center">
        <Empty :description="$t('page.dashboard.executive.noWorkforceData')" />
      </div>
    </Skeleton>
  </div>
</template>
