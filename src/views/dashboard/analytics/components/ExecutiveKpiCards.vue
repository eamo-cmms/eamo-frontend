<script lang="ts" setup>
import { computed } from 'vue';
import { Skeleton } from 'ant-design-vue';
import { $t } from '#/locales';

interface SummaryItem {
  active?: number;
  description?: string;
  icon?: string;
  inactive?: number;
  overdue?: number;
  title?: string;
  upcoming?: number;
  value: number | string;
}

interface DashboardSummary {
  active_inactive: SummaryItem;
  maintenance: SummaryItem;
  total_assets: SummaryItem;
  with_errors: SummaryItem;
}

interface MaintenanceStatsData {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  upcoming: number;
  completion_rate: number;
}

interface ChecklistStatsData {
  total: number;
  completed: number;
  failed?: number;
  pending: number;
  overdue: number;
  upcoming: number;
  completion_rate: number;
}

const props = withDefaults(
  defineProps<{
    availabilityRate?: number;
    summary?: DashboardSummary | null;
    workspaceStats?: {
      maintenance: MaintenanceStatsData;
      checklist: ChecklistStatsData;
    } | null;
    loading?: boolean;
  }>(),
  {
    availabilityRate: 0,
    summary: null,
    workspaceStats: null,
    loading: false,
  }
);

// 1. Tỷ lệ khả dụng
const availRate = computed(() => Number(props.availabilityRate?.toFixed(1)) || 0);

// 2. Thiết bị vận hành
const totalAssets = computed(() => Number(props.summary?.total_assets.value) || 0);
const activeEquipments = computed(() => Number(props.summary?.active_inactive.active) || 0);
const activeRate = computed(() => {
  if (totalAssets.value <= 0) return 0;
  return Math.min(Math.round((activeEquipments.value / totalAssets.value) * 100), 100);
});

// 3. Tuân thủ bảo trì
const maintTotal = computed(() => props.workspaceStats?.maintenance.total ?? 0);
const maintCompleted = computed(() => props.workspaceStats?.maintenance.completed ?? 0);
const maintOverdue = computed(() => props.workspaceStats?.maintenance.overdue ?? 0);
const maintRate = computed(() => {
  if (maintTotal.value <= 0) return 0;
  return Math.min(Math.round((maintCompleted.value / maintTotal.value) * 100), 100);
});

// 4. Checklist kiểm tra
const checkTotal = computed(() => props.workspaceStats?.checklist.total ?? 0);
const checkCompleted = computed(() => props.workspaceStats?.checklist.completed ?? 0);
const checkOverdue = computed(() => props.workspaceStats?.checklist.overdue ?? 0);
const checkRate = computed(() => {
  if (checkTotal.value <= 0) return 0;
  return Math.min(Math.round((checkCompleted.value / checkTotal.value) * 100), 100);
});
</script>

<template>
  <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
    <!-- Card 1: Tỷ lệ Khả dụng (OEE Availability) -->
    <div class="rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-border">
      <Skeleton :loading="loading" :paragraph="{ rows: 2 }" active>
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {{ $t('page.dashboard.executive.availability') }}
          </span>
          <span
            :class="[
              'px-1.5 py-0.5 rounded text-[10px] font-bold',
              availRate >= 85
                ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                : availRate >= 70
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'bg-red-500/10 text-red-600 dark:text-red-400'
            ]"
          >
            {{ availRate >= 85 ? '≥85%' : availRate >= 70 ? '≥70%' : '<70%' }}
          </span>
        </div>

        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-2xl font-black tracking-tight text-foreground">
            {{ availRate }}%
          </span>
        </div>

        <div class="mt-2.5">
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-blue-100 dark:bg-blue-950/30">
            <div
              class="h-full rounded-full bg-blue-500 dark:bg-blue-400 transition-all duration-300"
              :style="{ width: `${Math.min(availRate, 100)}%` }"
            />
          </div>
        </div>
      </Skeleton>
    </div>

    <!-- Card 2: Thiết bị Đang Hoạt động -->
    <div class="rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-border">
      <Skeleton :loading="loading" :paragraph="{ rows: 2 }" active>
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {{ $t('page.dashboard.executive.activeEquipment') }}
          </span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
            {{ activeRate }}%
          </span>
        </div>

        <div class="mt-2 flex items-baseline gap-1.5">
          <span class="text-2xl font-black tracking-tight text-foreground">
            {{ activeEquipments }}
          </span>
          <span class="text-xs font-medium text-muted-foreground">/ {{ totalAssets }}</span>
        </div>

        <div class="mt-2.5">
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-blue-100 dark:bg-blue-950/30">
            <div
              class="h-full rounded-full bg-blue-500 dark:bg-blue-400 transition-all duration-300"
              :style="{ width: `${activeRate}%` }"
            />
          </div>
        </div>
      </Skeleton>
    </div>

    <!-- Card 3: Kế hoạch Bảo trì -->
    <div class="rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-border">
      <Skeleton :loading="loading" :paragraph="{ rows: 2 }" active>
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {{ $t('page.dashboard.executive.maintenanceProgress') }}
          </span>
          <span
            v-if="maintOverdue > 0"
            class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-600 dark:text-red-400"
          >
            {{ $t('page.equipment.widgetOverdue') }}: {{ maintOverdue }}
          </span>
          <span
            v-else
            class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
          >
            {{ maintRate }}%
          </span>
        </div>

        <div class="mt-2 flex items-baseline gap-1.5">
          <span class="text-2xl font-black tracking-tight text-foreground">
            {{ maintCompleted }}
          </span>
          <span class="text-xs font-medium text-muted-foreground">/ {{ maintTotal }}</span>
        </div>

        <div class="mt-2.5">
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-950/30">
            <div
              class="h-full rounded-full bg-indigo-500 dark:bg-indigo-400 transition-all duration-300"
              :style="{ width: `${maintRate}%` }"
            />
          </div>
        </div>
      </Skeleton>
    </div>

    <!-- Card 4: Checklist Kiểm tra Định kỳ -->
    <div class="rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-border">
      <Skeleton :loading="loading" :paragraph="{ rows: 2 }" active>
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {{ $t('page.dashboard.executive.checklistProgress') }}
          </span>
          <span
            v-if="checkOverdue > 0"
            class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-600 dark:text-red-400"
          >
            {{ $t('page.equipment.widgetOverdue') }}: {{ checkOverdue }}
          </span>
          <span
            v-else
            class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
          >
            {{ checkRate }}%
          </span>
        </div>

        <div class="mt-2 flex items-baseline gap-1.5">
          <span class="text-2xl font-black tracking-tight text-foreground">
            {{ checkCompleted }}
          </span>
          <span class="text-xs font-medium text-muted-foreground">/ {{ checkTotal }}</span>
        </div>

        <div class="mt-2.5">
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-950/30">
            <div
              class="h-full rounded-full bg-indigo-500 dark:bg-indigo-400 transition-all duration-300"
              :style="{ width: `${checkRate}%` }"
            />
          </div>
        </div>
      </Skeleton>
    </div>
  </div>
</template>
