'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  HardDriveDownload,
  FolderDown,
  Image as ImageIcon,
  Lock,
} from 'lucide-react';
import { Dialog } from './common/Dialog';
import { Capacitor } from '@capacitor/core';
import { Filesystem } from '@capacitor/filesystem';

interface PermissionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onGranted: () => void;
  title?: string;
  description?: string;
}

export const STORAGE_PERMISSION_KEY = 'gridsketch_storage_permission_granted';

/**
 * Checks whether storage permission has already been granted
 */
export async function checkStoragePermissionGranted(): Promise<boolean> {
  if (typeof window === 'undefined') return true;

  // Check localStorage cached consent
  const cached = localStorage.getItem(STORAGE_PERMISSION_KEY);
  if (cached === 'true') return true;

  if (Capacitor.isNativePlatform()) {
    try {
      const status = await Filesystem.checkPermissions();
      if (status.publicStorage === 'granted') {
        localStorage.setItem(STORAGE_PERMISSION_KEY, 'true');
        return true;
      }
    } catch (e) {
      console.warn('Error checking Capacitor filesystem permissions:', e);
    }
  }

  return false;
}

export function PermissionDialog({
  isOpen,
  onClose,
  onGranted,
  title = 'Storage & Media Permission',
  description = 'GridSketch needs storage access to save calibrated drawings and high-resolution blueprints directly to your device.',
}: PermissionDialogProps) {
  const [isRequesting, setIsRequesting] = useState<boolean>(false);

  const handleRequestPermission = async () => {
    setIsRequesting(true);
    try {
      if (Capacitor.isNativePlatform()) {
        try {
          const res = await Filesystem.requestPermissions();
          console.log('Filesystem permission result:', res);
        } catch (capErr) {
          console.warn('Capacitor requestPermissions error:', capErr);
        }
      }

      // Mark consent as granted locally
      localStorage.setItem(STORAGE_PERMISSION_KEY, 'true');
      setIsRequesting(false);
      onGranted();
      onClose();
    } catch (err) {
      console.error('Permission request failed:', err);
      setIsRequesting(false);
      // Still allow user to proceed
      onGranted();
      onClose();
    }
  };

  const features = [
    {
      icon: FolderDown,
      title: 'Direct Device Downloads',
      body:
        'Saves high-resolution PNG, JPG, and multi-tile PDF reference sheets directly to your device Documents & Downloads folder.',
      tone: 'accent' as const,
    },
    {
      icon: ImageIcon,
      title: 'Photo & Gallery Access',
      body:
        'Lets you load custom reference photos and portraits directly onto the calibrated drafting grid.',
      tone: 'accent' as const,
    },
    {
      icon: Lock,
      title: '100% Private & On-Device',
      body:
        'Your images never leave your phone. All grid calibration and pixel processing is performed locally on your device.',
      tone: 'success' as const,
    },
  ];

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={description}
      icon={ShieldCheck}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-xs font-semibold text-muted hover:text-strong hover:bg-raised transition-colors cursor-pointer"
          >
            Not Now
          </button>
          <button
            type="button"
            onClick={handleRequestPermission}
            disabled={isRequesting}
            className="flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-accent hover:bg-accent-lo text-oncolor transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isRequesting ? (
              <>
                <div className="w-3.5 h-3.5 rounded-full border-2 border-canvas border-t-transparent animate-spin" />
                <span>Checking…</span>
              </>
            ) : (
              <>
                <HardDriveDownload className="w-4 h-4" aria-hidden="true" />
                <span>Allow Storage Access</span>
              </>
            )}
          </button>
        </>
      }
      bodyClassName="p-4 space-y-2"
    >
      {features.map((f) => {
        const Icon = f.icon;
        return (
          <div
            key={f.title}
            className="flex items-start gap-3 p-3 rounded-lg bg-sunken border border-hairline"
          >
            <div
              className={`p-2 rounded-md shrink-0 ${
                f.tone === 'success'
                  ? 'bg-success/10 text-success'
                  : 'bg-accent/10 text-accent'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3
                className={`font-semibold text-xs ${
                  f.tone === 'success' ? 'text-success' : 'text-strong'
                }`}
              >
                {f.title}
              </h3>
              <p className="text-xs text-muted mt-0.5 leading-relaxed">{f.body}</p>
            </div>
          </div>
        );
      })}
    </Dialog>
  );
}
