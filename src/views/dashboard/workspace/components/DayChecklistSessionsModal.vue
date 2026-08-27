<script setup lang="ts">
import { computed } from 'vue';
import { Modal, Table, Tag, Button, Empty } from 'ant-design-vue';
import dayjs, { type Dayjs } from 'dayjs';
import { $t } from '#/locales';
import type { ChecklistSession, ChecklistDetailItem, ChecklistLog } from '../types';

const props = defineProps<{
  open: boolean;
  date: Dayjs | null;
  sessions: ChecklistSession[];
}>();

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void;
  (e: 'selectSession', session: ChecklistSession): void;
}>();

const modalTitle = computed(() => {
  const dateStr = props.date ? props.date.format('DD/MM/YYYY') : '';
  return $t('page.ops.checklistModalTitle', { date: dateStr }) || `Danh sách phiên kiểm tra — ${dateStr}`;
});

const columns = [
  {
    title: $t('page.ops.colChecklistSession') || 'Tên phiên kiểm tra',
    key: 'session_name',
  },
  {
    title: $t('page.ops.colEquipment') || 'Thiết bị',
    key: 'equipment',
  },
  {
    title: $t('page.ops.colStatus') || 'Trạng thái',
    key: 'status',
    align: 'center' as const,
  },
  {
    title: $t('page.ops.colActions') || 'Thao tác',
    key: 'actions',
    width: 120,
    align: 'center' as const,
  },
];

function getLatestCompletedLog(detail: ChecklistDetailItem): ChecklistLog | undefined {
  return detail.logs
    ?.filter((log) => log.status === 'completed')
    .sort((left, right) => (left.checked_at ?? '').localeCompare(right.checked_at ?? ''))
    .at(-1);
}

function getSessionProgress(session: ChecklistSession): {
  total: number;
  completed: number;
  passed: number;
  failed: number;
  allPassed: boolean;
} {
  if (!session.details || session.details.length === 0) {
    return { total: 0, completed: 0, passed: 0, failed: 0, allPassed: false };
  }

  const completedLogs = session.details.map(getLatestCompletedLog);
  const passedCount = completedLogs.filter((log) => log?.status === 'completed' && log?.result === 'pass').length;
  const failedCount = completedLogs.filter((log) => log?.status === 'completed' && log?.result === 'fail').length;
  const completedCount = completedLogs.filter((log) => log !== undefined).length;
  const allPassed = passedCount === session.details.length && session.details.length > 0;

  return {
    total: session.details.length,
    completed: completedCount,
    passed: passedCount,
    failed: failedCount,
    allPassed,
  };
}

function handleClose() {
  emit('update:open', false);
}

function handleEvaluate(session: ChecklistSession) {
  emit('selectSession', session);
  handleClose();
}
</script>

<template>
  <Modal
    :open="open"
    :title="modalTitle"
    width="1000px"
    :footer="null"
    destroy-on-close
    @cancel="handleClose"
  >
    <div class="py-2">
      <Table
        v-if="sessions.length > 0"
        :columns="columns"
        :data-source="sessions"
        row-key="id"
        :pagination="{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ['5', '10', '20'] }"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'session_name'">
            <span class="font-semibold text-foreground">
              {{ (record as ChecklistSession).name || (record as ChecklistSession).equipment?.name || $t('page.ops.checklistDrawer.sessionText') }}
            </span>
          </template>

          <template v-else-if="column.key === 'equipment'">
            <div class="flex flex-col">
              <span class="font-medium text-foreground">{{ (record as ChecklistSession).equipment?.code || '—' }}</span>
              <span v-if="(record as ChecklistSession).equipment?.name" class="text-xs text-muted-foreground">
                {{ (record as ChecklistSession).equipment?.name }}
              </span>
            </div>
          </template>

          <template v-else-if="column.key === 'status'">
            <Tag
              :color="
                getSessionProgress(record as ChecklistSession).allPassed
                  ? 'success'
                  : (getSessionProgress(record as ChecklistSession).completed > 0 && getSessionProgress(record as ChecklistSession).completed < getSessionProgress(record as ChecklistSession).total) || (getSessionProgress(record as ChecklistSession).passed > 0 && getSessionProgress(record as ChecklistSession).failed > 0)
                    ? 'warning'
                    : getSessionProgress(record as ChecklistSession).failed === getSessionProgress(record as ChecklistSession).total && getSessionProgress(record as ChecklistSession).total > 0
                      ? 'error'
                      : props.date && props.date.isBefore(dayjs(), 'day')
                        ? 'error'
                        : 'processing'
              "
            >
              {{
                getSessionProgress(record as ChecklistSession).allPassed
                  ? 'Pass'
                  : (getSessionProgress(record as ChecklistSession).completed > 0 && getSessionProgress(record as ChecklistSession).completed < getSessionProgress(record as ChecklistSession).total) || (getSessionProgress(record as ChecklistSession).passed > 0 && getSessionProgress(record as ChecklistSession).failed > 0)
                    ? 'Partial'
                    : getSessionProgress(record as ChecklistSession).failed === getSessionProgress(record as ChecklistSession).total && getSessionProgress(record as ChecklistSession).total > 0
                      ? 'Fail'
                      : 'Pending'
              }}
            </Tag>
          </template>

          <template v-else-if="column.key === 'actions'">
            <Button
              type="primary"
              size="small"
              ghost
              @click="handleEvaluate(record as ChecklistSession)"
            >
              {{ $t('page.ops.judgeSession') || 'Đánh giá' }}
            </Button>
          </template>
        </template>
      </Table>
      <div v-else class="py-12 flex justify-center">
        <Empty :description="$t('page.ops.noNodesForDate') || 'Không có bản ghi nào trong ngày này'" />
      </div>
    </div>
  </Modal>
</template>
