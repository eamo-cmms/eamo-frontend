<script lang="ts" setup>
import { onMounted, ref, computed, watch } from 'vue';
import axios from 'axios';
import { Select, Switch, SkeletonInput, Button } from 'ant-design-vue';
import dayjs from 'dayjs';
import { useAccessStore } from '@vben/stores';
import { API_BASE_URL } from '#/api/config';
import { $t } from '#/locales';

import ExecutiveKpiCards from './components/ExecutiveKpiCards.vue';
import ExecutiveAvailabilityChart from './components/ExecutiveAvailabilityChart.vue';
import ExecutiveOperatingComparisonChart from './components/ExecutiveOperatingComparisonChart.vue';
import ExecutiveMaintenanceDueChart from './components/ExecutiveMaintenanceDueChart.vue';
import ExecutiveLeaderboard, { type TopUserData } from './components/ExecutiveLeaderboard.vue';
import ExecutiveAssetHealthOverview from './components/ExecutiveAssetHealthOverview.vue';
import AnalyticsTrends from './analytics-trends.vue';

import type {
  EquipmentOption as OperatingEquipmentOption,
  OperatingTimeItem,
} from '#/views/ops/operating-times/types';

import {
  fetchParameterLogsApi,
  fetchEquipmentsApi,
  fetchUnitsApi,
} from '#/views/ops/parameter-log/api';
import type {
  ParameterLogItem,
  EquipmentOption as ParameterEquipmentOption,
  UnitOption,
  ParameterOption,
} from '#/views/ops/parameter-log/types';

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

// Global Loading States
const isRefreshing = ref(false);
const summaryLoading = ref(false);
const workspaceStatsLoading = ref(false);
const operatingLoading = ref(false);
const paramLogsLoading = ref(false);

// Last refreshed timestamp
const lastRefreshedTime = ref(dayjs().format('HH:mm:ss DD/MM/YYYY'));

// 1. Dashboard Summary
const summary = ref<DashboardSummary | null>(null);

// 2. Workspace Stats
const workspaceStats = ref<{
  maintenance: MaintenanceStatsData;
  checklist: ChecklistStatsData;
  top_users: TopUserData[];
} | null>(null);

// 3. Operating Times & Maintenance Status
const operatingItems = ref<OperatingTimeItem[]>([]);
const operatingEquipments = ref<OperatingEquipmentOption[]>([]);
const maintenanceStatusData = ref<{ name: string; remaining: number }[]>([]);

// 4. Parameter Logs Chart State
const paramLogs = ref<ParameterLogItem[]>([]);
const paramEquipments = ref<ParameterEquipmentOption[]>([]);
const paramUnits = ref<UnitOption[]>([]);

const selectedEquipmentId = ref<string | undefined>(undefined);
const selectedParameterId = ref<string | undefined>(undefined);
const showLimits = ref<boolean>(false);

function getAuthHeaders(): Record<string, string> {
  const accessStore = useAccessStore();
  return {
    Authorization: `Bearer ${accessStore.accessToken}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
}

// 1. Load Equipment Dashboard Summary
async function loadEquipmentSummary(): Promise<void> {
  summaryLoading.value = true;
  try {
    const res = await axios.get(`${API_BASE_URL}/v1/equipment/dashboard/summary`, {
      headers: getAuthHeaders(),
    });
    summary.value = res.data?.data ?? res.data ?? null;
  } catch (error) {
    console.error('Failed to load equipment summary', error);
  } finally {
    summaryLoading.value = false;
  }
}

// 2. Load Workspace Statistics
async function loadWorkspaceStatistics(): Promise<void> {
  workspaceStatsLoading.value = true;
  try {
    const startDate = dayjs().subtract(1, 'month').format('YYYY-MM-DD');
    const endDate = dayjs().format('YYYY-MM-DD');
    const res = await axios.get(`${API_BASE_URL}/v1/workspace/statistics`, {
      params: {
        start_date: startDate,
        end_date: endDate,
      },
      headers: getAuthHeaders(),
    });
    const data = res.data?.data ?? res.data ?? null;
    if (data) {
      workspaceStats.value = data;
    }
  } catch (error) {
    console.error('Failed to load workspace statistics', error);
  } finally {
    workspaceStatsLoading.value = false;
  }
}

// 3. Load Operating Times & Maintenance Status
async function loadOperatingTimesData(): Promise<void> {
  operatingLoading.value = true;
  try {
    const headers = getAuthHeaders();
    const [itemsRes, equipmentsRes, maintenanceRes] = await Promise.all([
      axios.get(`${API_BASE_URL}/v1/equipment/error-monitoring/operating-times`, { headers }),
      axios.get(`${API_BASE_URL}/v1/equipment?paginate=false`, { headers }),
      axios.get(`${API_BASE_URL}/v1/equipment/error-monitoring/operating-times/maintenance-status`, { headers }),
    ]);

    operatingItems.value = itemsRes.data?.data ?? itemsRes.data ?? [];
    const equipments = equipmentsRes.data?.data ?? equipmentsRes.data ?? [];
    operatingEquipments.value = equipments.map((item: any) => {
      let lm = item.last_maintenance;
      if (typeof lm === 'string') {
        try {
          lm = JSON.parse(lm);
        } catch {
          lm = null;
        }
      }
      return {
        id: item.id,
        code: item.code,
        name: item.name || item.code,
        maintenance_interval_hours: item.maintenance_interval_hours,
        last_maintenance: lm,
      };
    });
    maintenanceStatusData.value = maintenanceRes.data?.data ?? maintenanceRes.data ?? [];
  } catch (error) {
    console.error('Failed to load operating times data', error);
    operatingItems.value = [];
    operatingEquipments.value = [];
    maintenanceStatusData.value = [];
  } finally {
    operatingLoading.value = false;
  }
}

// 4. Parameter Logs
async function fetchChartLogs(equipmentId: string, parameterId: string): Promise<void> {
  paramLogsLoading.value = true;
  try {
    const startDate = dayjs().subtract(1, 'month').format('YYYY-MM-DD');
    const endDate = dayjs().format('YYYY-MM-DD');
    const logs = await fetchParameterLogsApi({
      equipment_id: equipmentId,
      equipment_parameter_id: parameterId,
      start_date: startDate,
      end_date: endDate,
    });
    paramLogs.value = logs;
  } catch (error) {
    console.error('Failed to fetch chart parameter logs', error);
    paramLogs.value = [];
  } finally {
    paramLogsLoading.value = false;
  }
}

async function loadParameterLogsData(): Promise<void> {
  paramLogsLoading.value = true;
  try {
    const [equipRes, unitRes] = await Promise.all([
      fetchEquipmentsApi(),
      fetchUnitsApi(),
    ]);

    paramEquipments.value = equipRes.map((item) => ({
      id: item.id,
      code: item.code,
      name: item.name || item.code,
      equipment_parameters: item.equipment_parameters || [],
    }));
    paramUnits.value = unitRes;

    if (paramEquipments.value.length > 0) {
      const firstEquip = paramEquipments.value[0];
      selectedEquipmentId.value = firstEquip?.id;
      if (firstEquip?.equipment_parameters && firstEquip.equipment_parameters.length > 0) {
        selectedParameterId.value = firstEquip.equipment_parameters[0]?.id;
      } else {
        paramLogsLoading.value = false;
      }
    } else {
      paramLogsLoading.value = false;
    }
  } catch (error) {
    console.error('Failed to load equipment and unit data', error);
    paramLogsLoading.value = false;
  }
}

watch(selectedEquipmentId, (newEquipId) => {
  if (!newEquipId) return;
  const equip = paramEquipments.value.find((e) => e.id === newEquipId);
  const params = equip?.equipment_parameters ?? [];
  const exists = params.some((p) => p.id === selectedParameterId.value);
  if (!exists) {
    selectedParameterId.value = params.length > 0 ? params[0]?.id : undefined;
  }
});

watch([selectedEquipmentId, selectedParameterId], ([equipId, paramId]) => {
  if (equipId && paramId) {
    fetchChartLogs(equipId, paramId);
  } else {
    paramLogs.value = [];
  }
});

function getEquipmentCode(id: string) {
  const equip = operatingEquipments.value.find((e) => e.id === id);
  return equip ? equip.code : id;
}

function calculateRowAvailabilityFactor(record: OperatingTimeItem) {
  const workingTime = Number(record.working_time) || 0;
  const plannedStop = Number(record.planned_stop_time) || 0;
  const unplannedStop = Number(record.unplanned_stop_time) || 0;

  const plannedOp = Math.max(0, workingTime - plannedStop);
  const actualOp = Math.max(0, plannedOp - unplannedStop);

  if (plannedOp <= 0) return 0;
  return Number(((actualOp / plannedOp) * 100).toFixed(2));
}

// Calculations
const avgAvailabilityValue = computed(() => {
  const list = operatingItems.value;
  const totalRecords = list.length;
  const overallAvg =
    totalRecords > 0
      ? list.reduce((sum, item) => sum + calculateRowAvailabilityFactor(item), 0) / totalRecords
      : 0;
  return Number(overallAvg.toFixed(1));
});

const totalWorkingHours = computed(() =>
  operatingItems.value.reduce((sum, item) => sum + (Number(item.working_time) || 0), 0)
);
const totalPlannedStopHours = computed(() =>
  operatingItems.value.reduce((sum, item) => sum + (Number(item.planned_stop_time) || 0), 0)
);
const totalUnplannedStopHours = computed(() =>
  operatingItems.value.reduce((sum, item) => sum + (Number(item.unplanned_stop_time) || 0), 0)
);

const operatingComparisonData = computed(() => {
  const list = operatingItems.value;
  const eqMap: Record<
    string,
    { actualOp: number; factors: number[]; id: string; name: string; unplannedStop: number }
  > = {};

  list.forEach((item) => {
    const eqId = item.equipment_id;
    const eqCode = getEquipmentCode(eqId);

    const eq = operatingEquipments.value.find((e) => String(e.id) === String(eqId));
    let lastMaintenanceDate: string | null = null;
    if (eq?.last_maintenance) {
      if (typeof eq.last_maintenance === 'string') {
        try {
          const parsed = JSON.parse(eq.last_maintenance);
          lastMaintenanceDate = parsed?.datetime || null;
        } catch {
          lastMaintenanceDate = null;
        }
      } else {
        lastMaintenanceDate = eq.last_maintenance.datetime || null;
      }
    }

    if (lastMaintenanceDate && item.start_time) {
      if (dayjs(item.start_time).isBefore(dayjs(lastMaintenanceDate))) {
        return;
      }
    }

    if (!eqMap[eqId]) {
      eqMap[eqId] = {
        actualOp: 0,
        factors: [],
        id: eqId,
        name: eqCode,
        unplannedStop: 0,
      };
    }

    const workingTime = Number(item.working_time) || 0;
    const plannedStop = Number(item.planned_stop_time) || 0;
    const unplannedStop = Number(item.unplanned_stop_time) || 0;

    const plannedOp = Math.max(0, workingTime - plannedStop);
    const actualOp = Math.max(0, plannedOp - unplannedStop);
    const factor = plannedOp > 0 ? (actualOp / plannedOp) * 100 : 0;

    eqMap[eqId]!.actualOp += actualOp;
    eqMap[eqId]!.unplannedStop += unplannedStop;
    eqMap[eqId]!.factors.push(factor);
  });

  const sortedData = Object.values(eqMap).sort((a, b) => b.actualOp - a.actualOp);
  return sortedData.slice(0, 5).reverse();
});

const finalMaintenanceDueData = computed(() => {
  const topData = [...maintenanceStatusData.value]
    .sort((a, b) => a.remaining - b.remaining)
    .slice(0, 5);
  return topData.reverse();
});

const equipmentSelectOptions = computed(() => {
  return paramEquipments.value.map((e) => ({
    value: e.id,
    label: e.code || e.name || e.id,
  }));
});

const parameterSelectOptions = computed(() => {
  if (!selectedEquipmentId.value) return [];
  const equip = paramEquipments.value.find((e) => e.id === selectedEquipmentId.value);
  return (equip?.equipment_parameters ?? []).map((p) => ({
    value: p.id,
    label: p.name || p.code || p.id,
  }));
});

const selectedParameterDetails = computed<ParameterOption | null>(() => {
  if (!selectedEquipmentId.value || !selectedParameterId.value) return null;
  const equip = paramEquipments.value.find((e) => e.id === selectedEquipmentId.value);
  return equip?.equipment_parameters?.find((p) => p.id === selectedParameterId.value) ?? null;
});

const selectedUnitName = computed<string>(() => {
  const p = selectedParameterDetails.value;
  if (!p || !p.unit_id) return '';
  const unit = paramUnits.value.find((u) => u.id === p.unit_id);
  return unit ? unit.name : '';
});

const chartFilteredLogs = computed(() => {
  if (!selectedEquipmentId.value || !selectedParameterId.value) return [];
  return [...paramLogs.value].sort((a, b) => {
    const timeA = dayjs(a.recorded_at || a.created_at).valueOf();
    const timeB = dayjs(b.recorded_at || b.created_at).valueOf();
    return timeA - timeB;
  });
});

function filterSelectOption(input: string, option?: Record<string, unknown>) {
  if (!option?.label) return false;
  return String(option.label).toLowerCase().includes(input.toLowerCase());
}

async function refreshAllDashboardData() {
  isRefreshing.value = true;
  try {
    await Promise.all([
      loadEquipmentSummary(),
      loadWorkspaceStatistics(),
      loadOperatingTimesData(),
      loadParameterLogsData(),
    ]);
    lastRefreshedTime.value = dayjs().format('HH:mm:ss DD/MM/YYYY');
  } finally {
    isRefreshing.value = false;
  }
}

onMounted(() => {
  refreshAllDashboardData();
});
</script>

<template>
  <div class="p-3.5 md:p-4 space-y-4 w-full">
    
    <!-- 1. KPI Cards (4 Tiles) -->
    <ExecutiveKpiCards
      :availability-rate="avgAvailabilityValue"
      :summary="summary"
      :workspace-stats="workspaceStats"
      :loading="summaryLoading || workspaceStatsLoading || operatingLoading"
    />

    <!-- 2. Charts Row 1: Availability Donut (4/12) + Parameter Trends (8/12) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      <div class="lg:col-span-4 flex flex-col">
        <ExecutiveAvailabilityChart
          :avg-value="avgAvailabilityValue"
          :working-hours="totalWorkingHours"
          :planned-stop-hours="totalPlannedStopHours"
          :unplanned-stop-hours="totalUnplannedStopHours"
          :loading="operatingLoading"
        />
      </div>

      <!-- Parameter Trends Card -->
      <div class="lg:col-span-8 flex flex-col">
        <div class="flex flex-col h-full rounded-xl border border-border bg-card p-4 shadow-sm">
          <!-- Header -->
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border/60">
            <h4 class="text-xs font-bold uppercase tracking-wider text-foreground m-0">
              {{ $t('page.dashboard.executive.parameterTrends') }}
            </h4>

            <div class="flex items-center gap-1.5">
              <span class="text-[11px] text-muted-foreground">
                {{ $t('page.ops.showLimits') }}:
              </span>
              <Switch v-model:checked="showLimits" size="small" />
            </div>
          </div>

          <!-- Selectors Toolbar -->
          <div class="flex flex-wrap items-center gap-3.5 py-2.5">
            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-muted-foreground whitespace-nowrap">
                {{ $t('page.ops.equipmentLabel') }}:
              </span>
              <SkeletonInput
                v-if="paramLogsLoading && paramEquipments.length === 0"
                active
                style="width: 150px;"
              />
              <Select
                v-else
                v-model:value="selectedEquipmentId"
                :placeholder="$t('page.ops.selectEquipment')"
                class="min-w-[150px]"
                show-search
                :options="equipmentSelectOptions"
                :filter-option="filterSelectOption"
              />
            </div>

            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold text-muted-foreground whitespace-nowrap">
                {{ $t('page.ops.parameterLabel') }}:
              </span>
              <SkeletonInput
                v-if="paramLogsLoading && paramEquipments.length === 0"
                active
                style="width: 200px;"
              />
              <Select
                v-else
                v-model:value="selectedParameterId"
                :placeholder="$t('page.ops.selectParameter')"
                class="min-w-[200px]"
                show-search
                :options="parameterSelectOptions"
                :filter-option="filterSelectOption"
              />
            </div>
          </div>

          <!-- Line Chart -->
          <div class="flex-1 min-h-[220px]">
            <AnalyticsTrends
              :items="chartFilteredLogs"
              :parameter-info="selectedParameterDetails"
              :unit-name="selectedUnitName"
              :loading="paramLogsLoading"
              :show-limits="showLimits"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 3. Charts Row 2: Maintenance Due (6/12) + Operating Comparison (6/12) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      <div class="lg:col-span-6 flex flex-col">
        <ExecutiveMaintenanceDueChart
          :data="finalMaintenanceDueData"
          :loading="operatingLoading"
        />
      </div>

      <div class="lg:col-span-6 flex flex-col">
        <ExecutiveOperatingComparisonChart
          :data="operatingComparisonData"
          :loading="operatingLoading"
        />
      </div>
    </div>

    <!-- 4. Row 3: Workforce Leaderboard (6/12) + Asset Breakdown (6/12) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      <div class="lg:col-span-6 flex flex-col">
        <ExecutiveLeaderboard
          :top-users="workspaceStats?.top_users"
          :loading="workspaceStatsLoading"
        />
      </div>

      <div class="lg:col-span-6 flex flex-col">
        <ExecutiveAssetHealthOverview
          :summary="summary"
          :loading="summaryLoading"
        />
      </div>
    </div>
  </div>
</template>
