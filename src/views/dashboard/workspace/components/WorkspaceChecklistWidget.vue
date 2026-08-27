<script lang="ts" setup>
import { computed } from 'vue';
import { Skeleton, Statistic } from 'ant-design-vue';
import { $t } from '#/locales';

export interface ChecklistStatsData {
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
    stats?: ChecklistStatsData | null;
    loading?: boolean;
  }>(),
  {
    stats: null,
    loading: false,
  }
);

const total = computed(() => props.stats?.total ?? 0);
const completed = computed(() => props.stats?.completed ?? 0);
const overdue = computed(() => props.stats?.overdue ?? 0);
const upcoming = computed(() => props.stats?.upcoming ?? 0);

function percentage(value: number, base: number): number {
  if (base <= 0) return 0;
  return Math.min(Math.round((value / base) * 100), 100);
}

const completedRate = computed(() => percentage(completed.value, total.value));
const overdueRate = computed(() => percentage(overdue.value, total.value));
const upcomingRate = computed(() => percentage(upcoming.value, total.value));
</script>

<template>
  <div class="bg-card border border-border rounded-xl shadow-sm p-5 flex flex-col gap-3 transition-all duration-300">
    <Skeleton :loading="loading" :paragraph="{ rows: 2 }" active>
      <!-- Title -->
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
          {{ $t('page.ops.checklistCalendarTitle') || 'Checklist kiểm tra' }}
        </span>
      </div>

      <!-- Main Statistic Number -->
      <div class="flex items-end gap-2">
        <Statistic
          :value="completed"
          :value-style="{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2, color: 'currentColor' }"
        />
        <span class="pb-1.5 text-sm text-muted-foreground">/ {{ total }}</span>
      </div>

      <!-- Multi-segment Progress Bar & Legend matching EquipmentSummaryWidgets pattern -->
      <div class="pt-1 border-t border-border">
        <div class="flex h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/40">
          <div
            class="h-full bg-emerald-500 dark:bg-emerald-400 transition-all rounded-l-full"
            :style="{ width: `${completedRate}%` }"
          />
          <div
            class="h-full bg-red-400 dark:bg-red-500 transition-all"
            :style="{ width: `${overdueRate}%` }"
          />
          <div
            class="h-full bg-indigo-300 dark:bg-indigo-500 transition-all rounded-r-full"
            :style="{ width: `${upcomingRate}%` }"
          />
        </div>

        <div class="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
          <div class="flex items-center gap-1.5">
            <span class="size-2 rounded-full bg-emerald-500 dark:bg-emerald-400 inline-block" />
            <span>
              {{ $t('page.ops.statusPassed') || 'Đạt' }}:
              <strong class="text-emerald-500 dark:text-emerald-400">{{ completed }}</strong>
            </span>
          </div>

          <div class="flex items-center gap-1.5">
            <span class="size-2 rounded-full bg-red-400 dark:bg-red-500 inline-block" />
            <span>
              {{ $t('page.ops.widgetOverdue') || 'Quá hạn' }}:
              <strong class="text-red-500 dark:text-red-400">{{ overdue }}</strong>
            </span>
          </div>

          <div class="flex items-center gap-1.5">
            <span class="size-2 rounded-full bg-indigo-300 dark:bg-indigo-500 inline-block" />
            <span>
              {{ $t('page.ops.widgetUpcoming') || 'Chờ' }}:
              <strong class="text-indigo-500 dark:text-indigo-400">{{ upcoming }}</strong>
            </span>
          </div>
        </div>
      </div>
    </Skeleton>
  </div>
</template>
