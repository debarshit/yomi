'use client';

import React, { useEffect, useState } from 'react';
import { MdClose } from 'react-icons/md';
import { useTranslation } from '@/hooks/useTranslation';
import { DOWNLOAD_YOMI_URL } from '@/services/constants';
import { isWebAppPlatform } from '@/services/environment';
import { captureEvent } from '@/utils/telemetry';

const DISMISSED_AT_KEY = 'yomi_mobile_app_banner_dismissed_at';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const MobileAppBanner: React.FC = () => {
  const _ = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isWebAppPlatform()) return;
    try {
      const dismissedAt = parseInt(localStorage.getItem(DISMISSED_AT_KEY) || '0', 10);
      if (dismissedAt && Date.now() - dismissedAt < SEVEN_DAYS_MS) return;
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    setVisible(true);
  }, []);

  if (!visible) return null;

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISSED_AT_KEY, Date.now().toString());
    } catch {
      // Ignore storage access errors
    }
  };

  const handleDownloadClick = () => {
    captureEvent('yomi_download_clicked', {
      platform: 'all',
      channel: 'direct',
      source: 'mobile_web_banner',
      target_url: DOWNLOAD_YOMI_URL,
    });
  };

  return (
    <div
      role='region'
      aria-label={_('Download Yomi App')}
      className='eink-bordered bg-base-200/80 border-base-300 mx-4 mb-2 flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs sm:hidden'
    >
      <span className='text-base-content/80 truncate'>
        {_('Get the Yomi app for offline reading')}
      </span>
      <div className='flex shrink-0 items-center gap-1'>
        <a
          href={DOWNLOAD_YOMI_URL}
          target='_blank'
          rel='noopener noreferrer'
          onClick={handleDownloadClick}
          className='btn btn-primary btn-xs rounded-md font-medium'
        >
          {_('Get App')}
        </a>
        <button
          type='button'
          aria-label={_('Dismiss')}
          onClick={handleDismiss}
          className='btn btn-ghost btn-xs btn-circle text-base-content/60'
        >
          <MdClose size={14} />
        </button>
      </div>
    </div>
  );
};
