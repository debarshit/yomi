import React, { useEffect, useState } from 'react';
import { PiHeartFill, PiStarFill, PiSmiley, PiChatCircleDots } from 'react-icons/pi';
import Dialog from '@/components/Dialog';
import { useTranslation } from '@/hooks/useTranslation';
import { useEnv } from '@/context/EnvContext';
import { isWebAppPlatform } from '@/services/environment';
import { openExternalUrl } from '@/utils/open';
import { setFeedbackDialogVisible } from './FeedbackDialog';

const RATING_PROMPT_KEY = 'yomi_rating_status'; // 'reviewed' | 'feedback_sent' | 'dismissed'

export const setRatingPromptVisible = (visible: boolean) => {
  const dialog = document.getElementById('rating_prompt_window');
  if (dialog) {
    const event = new CustomEvent('setRatingPromptVisibility', {
      detail: { visible },
    });
    dialog.dispatchEvent(event);
  }
};

/**
 * Checks milestone conditions and triggers the rating prompt if eligible.
 * Safe to call at book finish or reading session milestones.
 */
export const checkAndTriggerReviewPrompt = (_reason: 'book_finished' | 'chapter_milestone') => {
  if (typeof window === 'undefined' || isWebAppPlatform()) return;

  const currentStatus = localStorage.getItem(RATING_PROMPT_KEY);
  if (currentStatus === 'reviewed' || currentStatus === 'feedback_sent') {
    // Already reviewed or provided feedback
    return;
  }

  // Check last prompted time (avoid prompting more than once per 7 days if dismissed)
  const lastPromptedTime = parseInt(localStorage.getItem('yomi_last_prompted_time') || '0', 10);
  const now = Date.now();
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  if (now - lastPromptedTime < SEVEN_DAYS_MS) {
    return;
  }

  // Trigger prompt
  localStorage.setItem('yomi_last_prompted_time', now.toString());
  setRatingPromptVisible(true);
};

export const RatingPromptDialog: React.FC = () => {
  const _ = useTranslation();
  const { appService } = useEnv();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleCustomEvent = (event: CustomEvent) => {
      setIsOpen(event.detail.visible);
    };

    const el = document.getElementById('rating_prompt_window');
    if (el) {
      el.addEventListener('setRatingPromptVisibility', handleCustomEvent as EventListener);
    }

    return () => {
      if (el) {
        el.removeEventListener('setRatingPromptVisibility', handleCustomEvent as EventListener);
      }
    };
  }, []);

  const handlePositiveReview = () => {
    localStorage.setItem(RATING_PROMPT_KEY, 'reviewed');
    setIsOpen(false);

    // Platform-aware store review link
    if (appService?.isIOSApp || appService?.isMacOSApp) {
      openExternalUrl(
        'https://apps.apple.com/be/app/yomi-by-biblophile/id6808108479?action=write-review',
      );
    } else if (appService?.isAndroidApp) {
      openExternalUrl('https://play.google.com/store/apps/details?id=com.biblophile.yomi');
    } else {
      openExternalUrl('https://biblophile.com/roadmap?product=yomi');
    }
  };

  const handleNegativeFeedback = () => {
    localStorage.setItem(RATING_PROMPT_KEY, 'feedback_sent');
    setIsOpen(false);

    // Gracefully route to internal feedback modal
    setTimeout(() => {
      setFeedbackDialogVisible(true, 'improvement');
    }, 200);
  };

  const handleDismiss = () => {
    setIsOpen(false);
  };

  return (
    <Dialog
      id='rating_prompt_window'
      isOpen={isOpen}
      onClose={handleDismiss}
      title={_('Enjoying Yomi?')}
      boxClassName='max-w-sm w-full'
    >
      <div className='p-6 text-center text-base-content flex flex-col items-center'>
        <div className='relative mb-4'>
          <div className='w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500'>
            <PiStarFill size={32} />
          </div>
          <div className='absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-white text-xs shadow-sm'>
            <PiHeartFill size={14} />
          </div>
        </div>

        <h3 className='text-lg font-bold mb-1.5'>{_('How is your reading going?')}</h3>
        <p className='text-xs text-base-content/70 max-w-xs mb-6 leading-relaxed'>
          {_(
            'We built Yomi to make reading distraction-free and delightful. Your feedback shapes the future of the reader!',
          )}
        </p>

        <div className='w-full space-y-2.5'>
          <button
            type='button'
            onClick={handlePositiveReview}
            className='btn btn-primary w-full rounded-xl flex items-center justify-center gap-2 font-semibold shadow'
          >
            <PiSmiley size={18} />
            <span>{_('Loving it! Leave a Review')}</span>
          </button>

          <button
            type='button'
            onClick={handleNegativeFeedback}
            className='btn btn-ghost border border-base-200 hover:bg-base-200/50 w-full rounded-xl flex items-center justify-center gap-2 text-xs text-base-content/80'
          >
            <PiChatCircleDots size={16} />
            <span>{_('Could be better (Send Feedback)')}</span>
          </button>
        </div>

        <button
          type='button'
          onClick={handleDismiss}
          className='mt-4 text-[11px] text-base-content/40 hover:text-base-content/70 transition'
        >
          {_('Maybe later')}
        </button>
      </div>
    </Dialog>
  );
};

export default RatingPromptDialog;
