/**
 * UI feedback toast, clipboard copy with graceful fallbacks, and JSON download helpers.
 */

export function createToaster(toastEl, durationMs = 2100) {
  let toastTimer = null;
  return function showToast(msg) {
    if (!toastEl || !msg) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, durationMs);
  };
}

export async function copyTextWithFallback(
  payload,
  { useExecCommand = true, promptMessage = '請複製以下內容：', onBeforePrompt = null } = {}
) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(payload);
      return true;
    }
  } catch {
    // Fallback below
  }

  if (useExecCommand) {
    try {
      const ta = document.createElement('textarea');
      ta.value = payload;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.pointerEvents = 'none';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, payload.length);
      const copied = document.execCommand('copy');
      document.body.removeChild(ta);
      if (copied) return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof onBeforePrompt === 'function') {
    onBeforePrompt();
  }
  window.prompt(promptMessage, payload);
  return false;
}

export function downloadJsonFile(filename, jsonStr) {
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
