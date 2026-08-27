<script lang="ts" setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { Skeleton, Button } from 'ant-design-vue';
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

const props = withDefaults(
  defineProps<{
    summary?: DashboardSummary | null;
    loading?: boolean;
  }>(),
  {
    summary: null,
    loading: false,
  }
);

const router = useRouter();

const total = computed(() => Number(props.summary?.total_assets.value) || 0);
const active = computed(() => Number(props.summary?.active_inactive.active) || 0);
const inactive = computed(() => Number(props.summary?.active_inactive.inactive) || 0);
const errors = computed(() => Number(props.summary?.with_errors.value) || 0);
const overdue = computed(() => Number(props.summary?.maintenance.overdue) || 0);
const upcoming = computed(() => Number(props.summary?.maintenance.upcoming) || 0);

function percentage(val: number, base: number): number {
  if (base <= 0) return 0;
  return Math.min(Math.round((val / base) * 100), 100);
}

const activePercent = computed(() => percentage(active.value, total.value));
const inactivePercent = computed(() => percentage(inactive.value, total.value));
const errorsPercent = computed(() => percentage(errors.value, total.value));

function goToEquipmentList() {
  router.push('/equipment');
}

function goToErrorsList() {
  router.push('/equipment/errors');
}
</script>

<template>
  <div class="flex flex-col h-full rounded-xl border border-border bg-card p-4 shadow-sm">
    <!-- Header -->
    <div class="flex items-center justify-between pb-2.5 border-b border-border/60">
      <h4 class="text-xs font-bold uppercase tracking-wider text-foreground m-0">
        {{ $t('page.dashboard.executive.assetHealthSummary') }}
      </h4>
    </div>

    <!-- Body -->
    <Skeleton :loading="loading" :paragraph="{ rows: 4 }" active class="mt-2">
      <div class="space-y-3 pt-0.5">
        <!-- Slim Multi-Segment Capacity Bar -->
        <div>
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="text-muted-foreground">{{ $t('page.dashboard.executive.totalAssets') }}</span>
            <span class="font-bold text-foreground">{{ total }}</span>
          </div>
          <div class="flex h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/40">
            <div
              class="h-full bg-blue-500 dark:bg-blue-400 transition-all rounded-l-full"
              :style="{ width: `${activePercent}%` }"
            />
            <div
              class="h-full bg-slate-400 dark:bg-slate-500 transition-all"
              :style="{ width: `${inactivePercent}%` }"
            />
            <div
              class="h-full bg-red-500 dark:bg-red-400 transition-all rounded-r-full"
              :style="{ width: `${errorsPercent}%` }"
            />
          </div>
        </div>

        <!-- 4 Clean Metric Tiles -->
        <div class="grid grid-cols-2 gap-2.5 pt-0.5">
          <!-- Tile 1: Running -->
          <div class="p-2.5 rounded-lg border border-border bg-muted/20 flex flex-col justify-between">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold text-muted-foreground">{{ $t('page.dashboard.executive.running') }}</span>
              <span class="size-1.5 rounded-full bg-blue-500" />
            </div>
            <div class="mt-1 flex items-baseline gap-1.5">
              <span class="text-xl font-extrabold text-foreground">{{ active }}</span>
              <span class="text-[10px] text-muted-foreground">({{ activePercent }}%)</span>
            </div>
          </div>

          <!-- Tile 2: Idle -->
          <div class="p-2.5 rounded-lg border border-border bg-muted/20 flex flex-col justify-between">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold text-muted-foreground">{{ $t('page.dashboard.executive.idle') }}</span>
              <span class="size-1.5 rounded-full bg-slate-400" />
            </div>
            <div class="mt-1 flex items-baseline gap-1.5">
              <span class="text-xl font-extrabold text-foreground">{{ inactive }}</span>
              <span class="text-[10px] text-muted-foreground">({{ inactivePercent }}%)</span>
            </div>
          </div>

          <!-- Tile 3: Maintenance Due -->
          <div class="p-2.5 rounded-lg border border-border bg-muted/20 flex flex-col justify-between">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold text-muted-foreground">{{ $t('page.dashboard.executive.maintenanceDue') }}</span>
              <span class="size-1.5 rounded-full bg-amber-500" />
            </div>
            <div class="mt-1 flex items-baseline gap-1.5">
              <span class="text-xl font-extrabold text-foreground">{{ overdue + upcoming }}</span>
              <span class="text-[10px] text-red-500 dark:text-red-400 font-semibold" v-if="overdue > 0">{{ overdue }} overdue</span>
            </div>
          </div>

          <!-- Tile 4: Fault -->
          <div
            class="p-2.5 rounded-lg border border-border bg-muted/20 flex flex-col justify-between cursor-pointer transition-colors hover:bg-red-500/5 hover:border-red-500/30"
            @click="goToErrorsList"
          >
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold text-muted-foreground">{{ $t('page.dashboard.executive.fault') }}</span>
              <span class="size-1.5 rounded-full bg-red-500" />
            </div>
            <div class="mt-1 flex items-baseline gap-1.5">
              <span :class="['text-xl font-extrabold', errors > 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground']">
                {{ errors }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Skeleton>
  </div>
</template>
