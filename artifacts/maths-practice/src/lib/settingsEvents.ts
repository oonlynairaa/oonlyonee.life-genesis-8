// Simple pub/sub to let any module request settings open/close
let cb: (() => void) | null = null;

export function onRequestOpenSettings(handler: () => void) {
  cb = handler;
  return () => { cb = null; };
}

export function requestOpenSettings() {
  cb?.();
}
