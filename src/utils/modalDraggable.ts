/**
 * Global Draggable Utility for Ant Design Vue Modals
 * Allows any Ant Design Vue Modal to be dragged smoothly around the screen by its header.
 */

export function setupGlobalModalDraggable(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let initialTranslateX = 0;
  let initialTranslateY = 0;
  let currentModal: HTMLElement | null = null;
  let currentHeader: HTMLElement | null = null;

  function parseTranslate(transformStr: string): { x: number; y: number } {
    if (!transformStr) return { x: 0, y: 0 };
    const match = transformStr.match(/translate(?:3d)?\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px/);
    if (match) {
      return {
        x: parseFloat(match[1]) || 0,
        y: parseFloat(match[2]) || 0,
      };
    }
    return { x: 0, y: 0 };
  }

  function onMouseDown(e: MouseEvent) {
    // Only respond to main/left mouse button
    if (e.button !== 0) return;

    const target = e.target as HTMLElement;
    if (!target) return;

    // Check if clicked inside .ant-modal-header
    const header = target.closest('.ant-modal-header') as HTMLElement | null;
    if (!header) return;

    // Ignore clicks on close button or interactive elements
    if (
      target.closest('.ant-modal-close') ||
      target.closest('button') ||
      target.closest('input') ||
      target.closest('textarea') ||
      target.closest('select') ||
      target.closest('a') ||
      target.closest('[role="button"]')
    ) {
      return;
    }

    // Find the actual modal container element (.ant-modal)
    const modal = header.closest('.ant-modal') as HTMLElement | null;
    if (!modal) return;

    isDragging = true;
    currentModal = modal;
    currentHeader = header;
    startX = e.clientX;
    startY = e.clientY;

    const currentTranslate = parseTranslate(modal.style.transform);
    initialTranslateX = currentTranslate.x;
    initialTranslateY = currentTranslate.y;

    e.preventDefault();
    document.body.style.userSelect = 'none';

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  function onMouseMove(e: MouseEvent) {
    if (!isDragging || !currentModal || !currentHeader) return;

    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    let newTranslateX = initialTranslateX + deltaX;
    let newTranslateY = initialTranslateY + deltaY;

    // Viewport boundary checks so user cannot drag modal off-screen
    const headerRect = currentHeader.getBoundingClientRect();
    const clientWidth = window.innerWidth || document.documentElement.clientWidth;
    const clientHeight = window.innerHeight || document.documentElement.clientHeight;

    // Relative to initial position of this drag
    const currentHeaderLeft = headerRect.left - (newTranslateX - initialTranslateX);
    const currentHeaderTop = headerRect.top - (newTranslateY - initialTranslateY);

    // Keep header accessible inside viewport
    const minX = -currentHeaderLeft + 20;
    const maxX = clientWidth - currentHeaderLeft - 100;
    const minY = -currentHeaderTop + 10;
    const maxY = clientHeight - currentHeaderTop - 50;

    newTranslateX = Math.min(Math.max(newTranslateX, minX), maxX);
    newTranslateY = Math.min(Math.max(newTranslateY, minY), maxY);

    currentModal.style.transform = `translate(${newTranslateX}px, ${newTranslateY}px)`;
  }

  function onMouseUp() {
    if (!isDragging) return;
    isDragging = false;
    currentModal = null;
    currentHeader = null;
    document.body.style.userSelect = '';
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
  }

  // Touch event support for tablets / touch screens
  function onTouchStart(e: TouchEvent) {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    const target = touch.target as HTMLElement;
    if (!target) return;

    const header = target.closest('.ant-modal-header') as HTMLElement | null;
    if (!header) return;

    if (
      target.closest('.ant-modal-close') ||
      target.closest('button') ||
      target.closest('input') ||
      target.closest('a')
    ) {
      return;
    }

    const modal = header.closest('.ant-modal') as HTMLElement | null;
    if (!modal) return;

    isDragging = true;
    currentModal = modal;
    currentHeader = header;
    startX = touch.clientX;
    startY = touch.clientY;

    const currentTranslate = parseTranslate(modal.style.transform);
    initialTranslateX = currentTranslate.x;
    initialTranslateY = currentTranslate.y;

    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);
  }

  function onTouchMove(e: TouchEvent) {
    if (!isDragging || !currentModal || !currentHeader || e.touches.length !== 1) return;
    const touch = e.touches[0];

    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;

    let newTranslateX = initialTranslateX + deltaX;
    let newTranslateY = initialTranslateY + deltaY;

    const clientWidth = window.innerWidth || document.documentElement.clientWidth;
    const clientHeight = window.innerHeight || document.documentElement.clientHeight;
    const headerRect = currentHeader.getBoundingClientRect();

    const currentHeaderLeft = headerRect.left - (newTranslateX - initialTranslateX);
    const currentHeaderTop = headerRect.top - (newTranslateY - initialTranslateY);

    const minX = -currentHeaderLeft + 20;
    const maxX = clientWidth - currentHeaderLeft - 100;
    const minY = -currentHeaderTop + 10;
    const maxY = clientHeight - currentHeaderTop - 50;

    newTranslateX = Math.min(Math.max(newTranslateX, minX), maxX);
    newTranslateY = Math.min(Math.max(newTranslateY, minY), maxY);

    currentModal.style.transform = `translate(${newTranslateX}px, ${newTranslateY}px)`;
    e.preventDefault();
  }

  function onTouchEnd() {
    isDragging = false;
    currentModal = null;
    currentHeader = null;
    document.removeEventListener('touchmove', onTouchMove);
    document.removeEventListener('touchend', onTouchEnd);
  }

  // Auto reset transform when modal is closed
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (
        mutation.type === 'attributes' &&
        mutation.attributeName === 'style' &&
        mutation.target instanceof HTMLElement
      ) {
        const wrap = mutation.target.closest('.ant-modal-wrap') as HTMLElement | null;
        if (wrap && wrap.style.display === 'none') {
          const modal = wrap.querySelector('.ant-modal') as HTMLElement | null;
          if (modal && modal.style.transform) {
            modal.style.transform = '';
          }
        }
      }
    }
  });

  observer.observe(document.body, {
    attributes: true,
    subtree: true,
    attributeFilter: ['style', 'class'],
  });

  document.addEventListener('mousedown', onMouseDown);
  document.addEventListener('touchstart', onTouchStart, { passive: true });
}
