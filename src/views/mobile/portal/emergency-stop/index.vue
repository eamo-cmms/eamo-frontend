<script lang="ts" setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Input, Spin, Empty, message } from 'ant-design-vue';
import { useI18n } from '@vben/locales';
import axios from 'axios';
import { useAccessStore, useUserStore } from '@vben/stores';
import { getVNNowString } from '#/utils/date';
import { API_BASE_URL } from '#/api/config';
import QrCameraScanner, { type EquipmentItem as QrEquipmentItem } from '../components/QrCameraScanner.vue';

defineOptions({ name: 'MobilePortalEmergencyStop' });

const router = useRouter();
const { t } = useI18n();
const accessStore = useAccessStore();
const userStore = useUserStore();

const EMERGENCY_STOP_ERROR_ID = 'emergency_stop';

// ─── Step: 1 = big red button, 2 = Select / QR scan ───
const step = ref<1 | 2>(1);
const activeTabKey = ref('qrcode');
const loading = ref(false);
const submitting = ref(false);
const searchVal = ref('');
const equipments = ref<QrEquipmentItem[]>([]);
const qrScannerRef = ref<InstanceType<typeof QrCameraScanner> | null>(null);

function getAuthHeaders() {
  return {
    Authorization: `Bearer ${accessStore.accessToken}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
}

async function loadEquipments() {
  loading.value = true;
  try {
    const res = await axios.get(`${API_BASE_URL}/v1/equipment`, {
      headers: getAuthHeaders(),
      params: { per_page: 1000 },
    });
    const raw = res.data?.data ?? res.data ?? [];
    const list = Array.isArray(raw) ? raw : [];
    equipments.value = list.map((item: { id: string; code: string; name?: string | null }) => ({
      id: item.id,
      code: item.code,
      name: item.name || item.code,
    }));
  } catch (err) {
    console.error('Failed to load equipments for emergency stop:', err);
    message.error(t('page.portal.msgLoadFailed') || 'Không thể tải danh sách thiết bị');
  } finally {
    loading.value = false;
  }
}

// ─── Filtered List ───
const filteredEquipments = computed(() => {
  if (!searchVal.value) return equipments.value;
  const q = searchVal.value.toLowerCase();
  return equipments.value.filter(
    (e) =>
      e.code.toLowerCase().includes(q) ||
      (e.name && e.name.toLowerCase().includes(q)) ||
      e.id.toLowerCase().includes(q)
  );
});

function handleBack() {
  if (step.value === 2) {
    qrScannerRef.value?.stopCamera();
    step.value = 1;
  } else {
    qrScannerRef.value?.stopCamera();
    router.push('/portal');
  }
}

// ─── Step 1 → Step 2: activate QR / selection ───
function handleEmergencyTrigger() {
  step.value = 2;
}

// ─── Submit emergency_stop log for selected equipment ───
async function triggerEmergencyStop(equipmentId: string, equipmentName: string) {
  try {
    submitting.value = true;
    qrScannerRef.value?.stopCamera();
    const currentUserId = userStore.userInfo?.userId || userStore.userInfo?.id;

    const postPayload: Record<string, unknown> = {
      equipment_id: equipmentId,
      equipment_error_id: EMERGENCY_STOP_ERROR_ID,
      occurred_at: getVNNowString(),
      is_handled: false,
      notes: t('page.portal.emergencyStopNotes', { name: equipmentName }) || `Emergency stop triggered for: ${equipmentName}`,
    };
    if (currentUserId) {
      postPayload.handler_ids = [currentUserId];
    }

    await axios.post(
      `${API_BASE_URL}/v1/equipment/error-monitoring/equipment-error-logs`,
      postPayload,
      { headers: getAuthHeaders() }
    );

    message.success(t('page.portal.emergencyStopSuccess', { name: equipmentName }) || `Đã kích hoạt dừng khẩn cấp cho thiết bị: ${equipmentName}`);
    router.push('/portal');
  } catch (err: any) {
    console.error('Failed to submit emergency stop log:', err);
    message.error(
      err?.response?.data?.message || t('page.portal.msgSubmitFailed') || 'Thao tác thất bại, vui lòng thử lại!'
    );
    // stay on step so user can retry
  } finally {
    submitting.value = false;
  }
}

// ─── After QR scanned ───
async function handleQrScanned(payload: { rawText: string; matchedEquipment?: QrEquipmentItem }) {
  const { rawText, matchedEquipment } = payload;
  const equipmentId = matchedEquipment?.id ?? rawText;
  const equipmentName = matchedEquipment?.name || matchedEquipment?.code || rawText;
  await triggerEmergencyStop(equipmentId, equipmentName);
}

function selectEquipment(eq: QrEquipmentItem) {
  triggerEmergencyStop(eq.id, eq.name || eq.code);
}

// Stop camera if user switches away from QR tab
watch(activeTabKey, (newVal) => {
  if (newVal !== 'qrcode') {
    qrScannerRef.value?.stopCamera();
  }
});

onMounted(() => {
  loadEquipments();
});
</script>

<template>
  <div class="min-h-[85vh] bg-slate-50 dark:bg-zinc-950/40 flex flex-col pb-6">
    <!-- ─── HEADER ─── -->
    <div class="bg-white dark:bg-zinc-900 border-b border-slate-200/70 dark:border-zinc-800 px-4" :class="step === 2 ? 'pt-4 pb-0' : 'pt-4 pb-3'">
      <div class="flex items-center gap-3" :class="step === 2 ? 'mb-3' : ''">
        <button
          type="button"
          class="h-8 w-8 shrink-0 flex items-center justify-center rounded-xl bg-slate-100/80 dark:bg-zinc-800/80 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 transition-colors border-0 cursor-pointer outline-none"
          @click="handleBack"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <h1 class="text-sm font-bold text-slate-800 dark:text-zinc-200 m-0 flex-1 truncate">
          {{ step === 1 ? (t('page.portal.emergencyStopTitle') || 'Dừng Khẩn Cấp') : (t('page.portal.emergencyStopSelectEquip') || 'Chọn thiết bị cần dừng') }}
        </h1>
        <!-- Step badge -->
        <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 shrink-0">
          {{ t('page.portal.stepBadge', { step }) || `Bước ${step}/2` }}
        </span>
      </div>

      <!-- Underline tab bar for Step 2 -->
      <div v-if="step === 2" class="flex">
        <button
          type="button"
          @click="activeTabKey = 'qrcode'"
          :class="[
            'flex-1 flex items-center justify-center gap-2 pb-3 text-xs font-bold border-0 bg-transparent cursor-pointer outline-none transition-all duration-200',
            activeTabKey === 'qrcode'
              ? 'text-red-600 dark:text-red-400 border-b-2 border-red-600 dark:border-red-400 -mb-px'
              : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300'
          ]"
        >
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75Z" />
          </svg>
          {{ t('page.portal.qrCodeTab') }}
        </button>

        <button
          type="button"
          @click="activeTabKey = 'list'"
          :class="[
            'flex-1 flex items-center justify-center gap-2 pb-3 text-xs font-bold border-0 bg-transparent cursor-pointer outline-none transition-all duration-200',
            activeTabKey === 'list'
              ? 'text-red-600 dark:text-red-400 border-b-2 border-red-600 dark:border-red-400 -mb-px'
              : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300'
          ]"
        >
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
          </svg>
          {{ t('page.portal.listTab') }}
          <span :class="[
            'text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-[20px] text-center tabular-nums',
            activeTabKey === 'list'
              ? 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400'
              : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500'
          ]">{{ equipments.length }}</span>
        </button>
      </div>
    </div>

    <!-- ─── STEP 1: Big Red Emergency Button ─── -->
    <div v-if="step === 1" class="flex-1 flex flex-col items-center justify-center">
      <div class="text-center mb-6">
        <p class="text-xs text-red-500 font-bold uppercase tracking-widest">{{ t('page.portal.emergencySystem') }}</p>
        <p class="text-[11px] text-slate-400 dark:text-zinc-500 mt-1 max-w-[240px]">{{ t('page.portal.emergencyInstruction') }}</p>
      </div>

      <button
        type="button"
        @click="handleEmergencyTrigger"
        class="emergency-btn w-40 h-40 rounded-full bg-red-600 active:scale-95 text-white font-extrabold uppercase text-sm tracking-wider flex items-center justify-center flex-col gap-1 shadow-[0_0_30px_rgba(239,68,68,0.4)] hover:shadow-[0_0_40px_rgba(239,68,68,0.6)] transition-all duration-300 border-[10px] border-amber-500/80 cursor-pointer outline-none relative"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-octagon-alert mb-1 animate-pulse"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
        <span>{{ t('page.portal.emergencyBtnLabel') }}</span>
        <span>{{ t('page.portal.emergencyBtnSub') }}</span>
      </button>

      <p class="text-[11px] text-slate-400 dark:text-zinc-500 mt-8 text-center max-w-[240px]">
        {{ t('page.portal.emergencyTapToScan') }}
      </p>
    </div>

    <!-- ─── STEP 2: QR Camera Scan OR List Selection ─── -->
    <div v-if="step === 2" class="flex-1 flex flex-col pt-4 px-4 pb-6">
      <!-- Alert banner -->
      <div class="w-full mb-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-2xl px-4 py-3 flex items-start gap-3">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
        <div>
          <p class="text-xs font-bold text-red-600 dark:text-red-400 m-0 leading-tight">
            {{ t('page.portal.emergencyStopAlertTitle') || 'Cảnh Báo Dừng Khẩn Cấp' }}
          </p>
          <p class="text-[11px] text-red-500/80 dark:text-red-400/70 m-0 mt-0.5">
            {{ activeTabKey === 'qrcode' ? (t('page.portal.emergencyScanInstruction') || 'Quét mã QR trên thiết bị để kích hoạt dừng tức thì') : (t('page.portal.emergencyListInstruction') || 'Chọn thiết bị trong danh sách bên dưới để kích hoạt dừng khẩn cấp') }}
          </p>
        </div>
      </div>

      <!-- Submitting overlay feedback -->
      <div v-if="submitting" class="flex flex-col items-center justify-center gap-3 py-12">
        <svg class="animate-spin w-8 h-8 text-red-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
        </svg>
        <p class="text-sm font-semibold text-red-600">{{ t('page.portal.emergencySubmitting') || 'Đang ghi nhận dừng khẩn cấp...' }}</p>
      </div>

      <!-- Content when NOT submitting -->
      <template v-else>
        <!-- Tab 1: QR Camera Scanner -->
        <div v-show="activeTabKey === 'qrcode'" class="flex flex-col items-center">
          <QrCameraScanner
            ref="qrScannerRef"
            :equipments="equipments"
            viewport-id="qr-emergency-viewport"
            @scanned="handleQrScanned"
          />
        </div>

        <!-- Tab 2: Equipment List Selection -->
        <div v-show="activeTabKey === 'list'" class="space-y-4">
          <Input
            v-model:value="searchVal"
            :placeholder="t('page.portal.searchPlaceholder')"
            class="rounded-xl border-slate-200/80 dark:border-zinc-800"
            size="large"
            allow-clear
          />

          <div v-if="loading" class="flex justify-center py-10">
            <Spin />
          </div>

          <div v-else-if="filteredEquipments.length > 0" class="space-y-2.5 max-h-[48vh] overflow-y-auto pr-1 scrollbar-thin">
            <div
              v-for="eq in filteredEquipments"
              :key="eq.id"
              class="group flex items-center justify-between p-3.5 bg-white dark:bg-zinc-900 hover:bg-red-50/50 dark:hover:bg-red-950/30 border border-slate-200/80 dark:border-zinc-800 rounded-2xl cursor-pointer hover:border-red-300 dark:hover:border-red-800 shadow-3xs active:scale-[0.99] transition-all duration-150"
              @click="selectEquipment(eq)"
            >
              <div class="flex-1 min-w-0 pr-3">
                <span class="text-xs font-bold text-slate-800 dark:text-zinc-200 block truncate">{{ eq.name || '—' }}</span>
                <span class="text-[10px] font-mono text-slate-400 dark:text-zinc-500 block mt-0.5">{{ eq.code }}</span>
              </div>
              <div class="shrink-0 flex items-center gap-1 text-red-500 font-bold text-[11px]">
                <span>{{ t('page.portal.emergencyStopAction') || 'Dừng' }}</span>
                <svg class="w-3.5 h-3.5 text-red-500 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m9 18 6-6-6-6" />
                </svg>
              </div>
            </div>
          </div>

          <div v-else class="py-10 flex justify-center">
            <Empty :description="t('page.portal.noEquipmentFound')" />
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.emergency-btn::before {
  content: '';
  position: absolute;
  inset: -12px;
  border-radius: 50%;
  border: 2px dashed rgba(239, 68, 68, 0.4);
  animation: rotate-dashed 20s linear infinite;
}

@keyframes rotate-dashed {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

:deep(#qr-emergency-viewport video) {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
}
</style>
