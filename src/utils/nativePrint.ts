import {Capacitor, registerPlugin} from '@capacitor/core';

interface NativePrintPlugin {
  print(options: {jobName?: string}): Promise<void>;
}

const NativePrint = registerPlugin<NativePrintPlugin>('NativePrint');

/**
 * Triggers Android's native Print / Save as PDF sheet in Capacitor WebView,
 * or falls back to window.print() in desktop/mobile browsers.
 */
export async function printDocument(jobName: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await NativePrint.print({jobName});
    return;
  }
  window.print();
}
