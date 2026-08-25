<script lang="ts" setup>
import type { NotificationItem } from './types';

import { Bell, CircleCheckBig, EmptyIcon, MailCheck } from '@vben/icons';
import { $t } from '@vben/locales';

import {
  VbenButton,
  VbenIconButton,
  VbenPopover,
  VbenScrollbar,
} from '@vben-core/shadcn-ui';

import { useToggle } from '@vueuse/core';

defineOptions({ name: 'NotificationPopup' });

withDefaults(
  defineProps<{
    /** Show dot indicator */
    dot?: boolean;
    /** List of notifications */
    notifications?: NotificationItem[];
  }>(),
  {
    dot: false,
    notifications: () => [],
  },
);

const emit = defineEmits<{
  clear: [];
  makeAll: [];
  onClick: [NotificationItem];
  read: [NotificationItem];
  remove: [NotificationItem];
  viewAll: [];
}>();

const [open, toggle] = useToggle();

const close = () => {
  open.value = false;
};

const handleViewAll = () => {
  emit('viewAll');
  close();
};

const handleMakeAll = () => {
  emit('makeAll');
};

const handleClear = () => {
  emit('clear');
};
</script>
<template>
  <VbenPopover
    v-model:open="open"
    :content-props="{ align: 'end', sideOffset: 8 }"
    content-class="w-80 sm:w-90 p-0 shadow-lg rounded-xl border border-border bg-popover overflow-hidden"
  >
    <template #trigger>
      <div class="flex-center h-full mr-1 cursor-pointer">
        <VbenIconButton class="bell-button relative text-foreground hover:animate-[shrink_0.3s_ease-in-out]">
          <span
            v-if="dot"
            class="absolute top-1 right-1 size-2 rounded-full bg-primary ring-2 ring-background"
          ></span>
          <Bell class="size-4" />
        </VbenIconButton>
      </div>
    </template>

    <div class="relative flex flex-col">
      <!-- Dropdown Header -->
      <div class="flex items-center justify-between border-b border-border px-4 py-3 bg-muted/30">
        <div class="text-sm font-semibold text-foreground">
          {{ $t('ui.widgets.notifications') }}
        </div>
        <VbenIconButton
          :disabled="notifications.length <= 0"
          :tooltip="$t('ui.widgets.markAllAsRead')"
          variant="ghost"
          size="sm"
          class="h-7 w-7 rounded-md"
          @click="handleMakeAll"
        >
          <MailCheck class="size-4" />
        </VbenIconButton>
      </div>

      <!-- Notifications List -->
      <VbenScrollbar v-if="notifications.length > 0">
        <ul class="flex! max-h-80 w-full flex-col divide-y divide-border">
          <template v-for="item in notifications" :key="item.id ?? item.title">
            <li
              class="relative flex w-full cursor-pointer items-start justify-between gap-3 p-3.5 transition-colors hover:bg-accent/60"
              @click="emit('onClick', item)"
            >
              <slot name="content" :item="item">
                <span
                  v-if="!item.isRead"
                  class="absolute top-3.5 right-3.5 size-2 rounded-full bg-primary"
                ></span>

                <div class="flex flex-1 flex-col gap-1 pr-6 leading-normal">
                  <p class="text-xs font-semibold text-foreground line-clamp-2">
                    {{ item.title }}
                  </p>
                  <p class="line-clamp-2 text-[11px] text-muted-foreground leading-snug">
                    {{ item.message }}
                  </p>
                  <p class="text-[10px] text-muted-foreground/80 mt-0.5">
                    {{ item.date }}
                  </p>
                </div>
                <div
                  class="flex flex-shrink-0 flex-row items-center gap-1 self-center"
                >
                  <slot name="action" :item="item">
                    <slot name="action-prepend" :item="item"></slot>
                    <VbenIconButton
                      v-if="!item.isRead"
                      size="xs"
                      variant="ghost"
                      class="h-6 px-1.5 hover:bg-primary/10 hover:text-primary transition-colors"
                      :tooltip="$t('common.confirm')"
                      @click.stop="emit('read', item)"
                    >
                      <CircleCheckBig class="size-3.5" />
                    </VbenIconButton>
                    <slot name="action-append" :item="item"></slot>
                  </slot>
                </div>
              </slot>
            </li>
          </template>
        </ul>
      </VbenScrollbar>

      <!-- Empty State -->
      <template v-else>
        <div class="flex-center min-h-48 w-full flex-col gap-2.5 py-8 text-muted-foreground">
          <EmptyIcon class="size-16 opacity-80" />
          <span class="text-xs text-muted-foreground">{{ $t('common.noData') }}</span>
        </div>
      </template>

      <!-- Dropdown Footer -->
      <div
        class="flex items-center justify-between border-t border-border px-4 py-2.5 bg-muted/20"
      >
        <VbenButton
          :disabled="notifications.length <= 0"
          size="sm"
          variant="ghost"
          class="h-8 text-xs font-normal hover:bg-accent"
          @click="handleClear"
        >
          {{ $t('ui.widgets.clearNotifications') }}
        </VbenButton>
        <VbenButton
          size="sm"
          variant="default"
          class="h-8 text-xs font-medium"
          @click="handleViewAll"
        >
          {{ $t('ui.widgets.viewAll') }}
        </VbenButton>
      </div>
    </div>
  </VbenPopover>
</template>

<style scoped>
:deep(.bell-button) {
  &:hover {
    svg {
      animation: bell-ring 1s both;
    }
  }
}

@keyframes bell-ring {
  0%,
  100% {
    transform-origin: top;
  }

  15% {
    transform: rotateZ(10deg);
  }

  30% {
    transform: rotateZ(-10deg);
  }

  45% {
    transform: rotateZ(5deg);
  }

  60% {
    transform: rotateZ(-5deg);
  }

  75% {
    transform: rotateZ(2deg);
  }
}
</style>
