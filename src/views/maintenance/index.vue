<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import {
  Button,
  Table,
  Input,
  Select,
  DatePicker,
  Tag,
  Spin,
  Tooltip,
  message,
} from 'ant-design-vue';
import type { TableColumnsType } from 'ant-design-vue';
import { createIconifyIcon } from '@vben/icons';
import dayjs, { type Dayjs } from 'dayjs';
import axios from 'axios';
import { API_BASE_URL } from '#/api/config';
import { useAccessStore } from '@vben/stores';
import { $t } from '#/locales';

import TopMaintainedEquipmentChart from './components/TopMaintainedEquipmentChart.vue';
import MaintenanceWarningStatusChart from './components/MaintenanceWarningStatusChart.vue';
import MaintenanceTypeRatioChart from './components/MaintenanceTypeRatioChart.vue';

const RangePicker = DatePicker.RangePicker;
const ReloadOutlined = createIconifyIcon('ant-design:reload-outlined');

interface EquipmentOption {
  id: string;
  code: string;
  name?: string | null;
}

interface EquipmentData {
  id: string;
  code: string;
  name?: string | null;
  equipment_category?: { id: string; name: string; code: string } | null;
  is_active?: boolean;
}

interface MaintenanceScheduleData {
  id: string;
  date?: string | null;
  maintenance_plan?: {
    id: string;
    plan_code: string;
    maintenance_type?: string | null;
  } | null;
}

interface UserData {
  id: string;
  name: string;
  email?: string | null;
}

export interface MaintenanceLogItem {
  id: string;
  equipment_id?: string | null;
  maintenance_schedule_id?: string | null;
  user_id?: string | null;
  log_date: string;
  result: string;
  note?: string | null;
  type?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  equipment?: EquipmentData | null;
  user?: UserData | null;
  maintenance_schedule?: MaintenanceScheduleData | null;
}

const loading = ref(false);
const logs = ref<MaintenanceLogItem[]>([]);
const total = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);

// Filter states
const searchVal = ref('');
const activeSearch = ref('');
const filterEquipmentId = ref<string | undefined>(undefined);
const filterDateRange = ref<[Dayjs, Dayjs] | null>(null);

const equipments = ref<EquipmentOption[]>([]);

// Statistics Charts State
const statsLoading = ref(false);
const statsData = ref<{
  top_maintained: Array<{ equipment_id: string; name: string; code: string; count: number }>;
  warning_status: Array<{ key: string; name: string; value: number; color?: string }>;
  type_distribution: Array<{ type: string; name: string; value: number }>;
}>({
  top_maintained: [],
  warning_status: [],
  type_distribution: [],
});

function getAuthHeaders() {
  const accessStore = useAccessStore();
  return {
    Authorization: `Bearer ${accessStore.accessToken}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
}

async function loadEquipments() {
  try {
    const res = await axios.get(`${API_BASE_URL}/v1/equipment`, {
      headers: getAuthHeaders(),
      params: { per_page: 1000, paginate: 'false' },
    });
    const raw = res.data?.data ?? res.data ?? [];
    equipments.value = Array.isArray(raw) ? raw : [];
  } catch {
    // silently fail
  }
}

async function loadStats() {
  statsLoading.value = true;
  try {
    const res = await axios.get(`${API_BASE_URL}/v1/maintenance-logs/stats`, {
      headers: getAuthHeaders(),
    });
    if (res.data?.data) {
      statsData.value = res.data.data;
    }
  } catch {
    // silently fail
  } finally {
    statsLoading.value = false;
  }
}

async function loadLogs(page = currentPage.value, size = pageSize.value) {
  loading.value = true;
  try {
    const params: Record<string, any> = {
      page,
      per_page: size,
    };

    if (activeSearch.value) {
      params.search = activeSearch.value;
    }
    if (filterEquipmentId.value) {
      params.equipment_id = filterEquipmentId.value;
    }
    if (filterDateRange.value && filterDateRange.value[0] && filterDateRange.value[1]) {
      params.date_from = filterDateRange.value[0].format('YYYY-MM-DD');
      params.date_to = filterDateRange.value[1].format('YYYY-MM-DD');
    }

    const res = await axios.get(`${API_BASE_URL}/v1/maintenance-logs`, {
      headers: getAuthHeaders(),
      params,
    });

    if (res.data?.data && Array.isArray(res.data.data)) {
      logs.value = res.data.data;
      total.value = res.data.total ?? res.data.data.length;
      currentPage.value = res.data.current_page ?? page;
    } else if (Array.isArray(res.data)) {
      logs.value = res.data;
      total.value = res.data.length;
      currentPage.value = 1;
    } else {
      logs.value = [];
      total.value = 0;
    }
  } catch (err: any) {
    message.error(err?.response?.data?.message || $t('page.ops.msgLoadLogsError') || 'Không thể tải danh sách lịch sử bảo trì');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  activeSearch.value = searchVal.value.trim();
  currentPage.value = 1;
  loadLogs(1);
}

function handleReset() {
  searchVal.value = '';
  activeSearch.value = '';
  filterEquipmentId.value = undefined;
  filterDateRange.value = null;
  currentPage.value = 1;
  loadLogs(1);
}

function handleTableChange(pagination: any) {
  currentPage.value = pagination.current;
  pageSize.value = pagination.pageSize;
  loadLogs(pagination.current, pagination.pageSize);
}

async function handleReload() {
  await Promise.all([loadLogs(currentPage.value), loadStats()]);
}

function getTypeText(type?: string | null): string {
  if (!type) return '—';
  const t = type.toLowerCase();
  if (t === 'corrective') return $t('page.ops.typeCorrective') || 'Sửa chữa đột xuất';
  if (t === 'periodic') return $t('page.ops.typePeriodic') || 'Bảo trì định kỳ';
  if (t === 'preventive') return $t('page.ops.typePreventive') || 'Bảo trì phòng ngừa';
  if (t === 'inspection') return $t('page.ops.typeInspection') || 'Kiểm tra kỹ thuật';
  return type;
}

const columns: TableColumnsType<MaintenanceLogItem> = [
  {
    title: $t('page.equipment.colCode') || 'Mã thiết bị',
    key: 'code',
    sorter: (a, b) => (a.equipment?.code || '').localeCompare(b.equipment?.code || ''),
  },
  {
    title: $t('page.equipment.colName') || 'Tên thiết bị',
    key: 'name',
    sorter: (a, b) => (a.equipment?.name || '').localeCompare(b.equipment?.name || ''),
  },
  {
    title: $t('page.ops.colLogDate') || 'Ngày bảo trì',
    dataIndex: 'log_date',
    key: 'log_date',
    sorter: (a, b) => dayjs(a.log_date).unix() - dayjs(b.log_date).unix(),
  },
  {
    title: $t('page.ops.colSource') || 'Nguồn phát sinh',
    key: 'source',
  },
  {
    title: $t('page.ops.colMaintenanceType') || 'Loại bảo trì',
    key: 'type',
  },
  {
    title: $t('page.ops.colPerformedBy') || 'Người thực hiện',
    key: 'user',
  },
  {
    title: $t('page.ops.judgeNotes') || 'Ghi chú',
    dataIndex: 'note',
    key: 'note',
    ellipsis: true,
  },
];

onMounted(() => {
  loadEquipments();
  loadLogs(1);
  loadStats();
});
</script>

<template>
  <div class="p-6 space-y-4">
    <!-- 3 Widget Charts Grid -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <TopMaintainedEquipmentChart
        :data="statsData.top_maintained"
        :loading="statsLoading"
      />
      <MaintenanceWarningStatusChart
        :data="statsData.warning_status"
        :loading="statsLoading"
      />
      <MaintenanceTypeRatioChart
        :data="statsData.type_distribution"
        :loading="statsLoading"
      />
    </div>

    <!-- Action Bar -->
    <div
      class="action-bar bg-card border border-border rounded-xl p-4 shadow-sm flex flex-nowrap items-center gap-3 overflow-x-auto w-full"
    >
      <!-- Ô tìm kiếm từ khóa -->
      <Input
        v-model:value="searchVal"
        :placeholder="$t('page.ops.placeholderSearchLogs') || 'Tìm mã máy, tên máy, ghi chú...'"
        class="max-w-[260px]"
        allow-clear
        @press-enter="handleSearch"
      />

      <!-- Lọc theo thiết bị -->
      <Select
        v-model:value="filterEquipmentId"
        show-search
        option-filter-prop="label"
        :placeholder="$t('page.ops.filterEquipmentPlaceholder') || 'Chọn thiết bị'"
        allow-clear
        class="min-w-[180px] max-w-[220px]"
        @change="() => { currentPage = 1; loadLogs(1); }"
      >
        <Select.Option
          v-for="eq in equipments"
          :key="eq.id"
          :value="eq.id"
          :label="`${eq.code} ${eq.name || ''}`"
        >
          <span class="font-semibold">{{ eq.code }}</span>
          <span v-if="eq.name" class="text-xs text-muted-foreground ml-1.5">— {{ eq.name }}</span>
        </Select.Option>
      </Select>

      <!-- Lọc theo khoảng thời gian -->
      <RangePicker
        v-model:value="filterDateRange"
        format="YYYY-MM-DD"
        class="min-w-[230px] max-w-[260px]"
        @change="() => { currentPage = 1; loadLogs(1); }"
      />

      <Button type="default" @click="handleSearch">
        {{ $t("page.company.btnFilter") || 'Lọc' }}
      </Button>
      <Button type="default" @click="handleReset">
        {{ $t("page.company.btnReset") || 'Đặt lại' }}
      </Button>

      <!-- Right-side actions -->
      <div class="ml-auto flex items-center gap-2">
        <Button
          type="default"
          class="rounded-md"
          :loading="loading || statsLoading"
          @click="handleReload"
        >
          <ReloadOutlined />
          {{ $t("page.equipment.btnReload") || 'Làm mới' }}
        </Button>
      </div>
    </div>

    <!-- Table Container -->
    <div class="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
      <Spin :spinning="loading">
        <Table
          :columns="columns"
          :data-source="logs"
          :row-key="(record) => record.id"
          :pagination="{
            current: currentPage,
            pageSize: pageSize,
            total: total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '15', '30', '50'],
            showTotal: (tot: number) => `Tổng ${tot} bản ghi`,
          }"
          :scroll="{ x: 'max-content' }"
          class="w-full"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <!-- Cột Mã thiết bị -->
            <template v-if="column.key === 'code'">
              <span class="font-semibold text-foreground">{{ record.equipment?.code || '—' }}</span>
            </template>

            <!-- Cột Tên thiết bị -->
            <template v-else-if="column.key === 'name'">
              <span>{{ record.equipment?.name || '—' }}</span>
            </template>

            <!-- Cột Ngày bảo trì -->
            <template v-else-if="column.key === 'log_date'">
              <span>{{ record.log_date ? dayjs(record.log_date).format('YYYY-MM-DD') : '—' }}</span>
            </template>

            <!-- Cột Nguồn phát sinh -->
            <template v-else-if="column.key === 'source'">
              <span v-if="record.maintenance_schedule_id" class="text-foreground">
                {{ $t('page.ops.sourceScheduled') || 'Theo kế hoạch' }}
                <span v-if="record.maintenance_schedule?.maintenance_plan?.plan_code" class="text-xs text-muted-foreground">
                  ({{ record.maintenance_schedule.maintenance_plan.plan_code }})
                </span>
              </span>
              <span v-else class="text-muted-foreground">
                {{ $t('page.ops.sourceDirect') || 'Đột xuất / Trực tiếp' }}
              </span>
            </template>

            <!-- Cột Loại bảo trì -->
            <template v-else-if="column.key === 'type'">
              <span>{{ getTypeText(record.type) }}</span>
            </template>

            <!-- Cột Người thực hiện -->
            <template v-else-if="column.key === 'user'">
              <span>{{ record.user?.name || record.user?.email || '—' }}</span>
            </template>

            <!-- Cột Ghi chú -->
            <template v-else-if="column.key === 'note'">
              <Tooltip v-if="record.note" :title="record.note">
                <span class="truncate block max-w-xs text-foreground">
                  {{ record.note }}
                </span>
              </Tooltip>
              <span v-else class="text-muted-foreground">—</span>
            </template>
          </template>
        </Table>
      </Spin>
    </div>
  </div>
</template>

