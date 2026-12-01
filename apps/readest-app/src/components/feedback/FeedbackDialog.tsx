import clsx from 'clsx';
import React, { useEffect, useState } from 'react';
import { PiBug, PiLightbulb, PiQuestion, PiCheckCircle, PiPaperPlaneRight } from 'react-icons/pi';
import Dialog from '@/components/Dialog';
import { useEnv } from '@/context/EnvContext';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';
import { getAPIBaseUrl } from '@/services/environment';
import { getAppVersion } from '@/utils/version';
import { parseWebViewInfo } from '@/utils/ua';
import { openExternalUrl } from '@/utils/open';
import { fetchWithAuth } from '@/utils/fetch';

export type FeedbackType = 'bug' | 'improvement' | 'support';

export const setFeedbackDialogVisible = (visible: boolean, defaultType?: FeedbackType) => {
  const dialog = document.getElementById('feedback_window');
  if (dialog) {
    const event = new CustomEvent('setFeedbackDialogVisibility', {
      detail: { visible, defaultType },
    });
    dialog.dispatchEvent(event);
  }
};

export const FeedbackDialog: React.FC<{ bookKey?: string }> = ({ bookKey }) => {
  const _ = useTranslation();
  const { appService } = useEnv();
  const { user } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('bug');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user?.email) {
      setUserEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    const handleCustomEvent = (event: CustomEvent) => {
      setIsOpen(event.detail.visible);
      if (event.detail.defaultType) {
        setFeedbackType(event.detail.defaultType);
      }
      if (event.detail.visible) {
        setIsSubmitted(false);
        setErrorMessage(null);
      }
    };

    const el = document.getElementById('feedback_window');
    if (el) {
      el.addEventListener('setFeedbackDialogVisibility', handleCustomEvent as EventListener);
    }

    return () => {
      if (el) {
        el.removeEventListener('setFeedbackDialogVisibility', handleCustomEvent as EventListener);
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const deviceInfo = {
      appVersion: getAppVersion(),
      platform:
        appService?.osPlatform ||
        (typeof navigator !== 'undefined' ? navigator.platform : 'unknown'),
      engine: parseWebViewInfo(appService),
      screen:
        typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : undefined,
    };

    const readerState = bookKey ? { bookKey } : undefined;

    const payload = {
      product: 'yomi',
      type: feedbackType,
      title: title.trim() || undefined,
      description: description.trim(),
      userEmail: userEmail.trim() || undefined,
      deviceInfo,
      readerState,
    };

    try {
      const url = `${getAPIBaseUrl()}/feedback`;
      const response = await fetchWithAuth(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(async () => {
        // Fallback to unauthenticated fetch if token refresh or auth fails
        return await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || 'Failed to submit feedback.');
      }

      setIsSubmitted(true);
      setTitle('');
      setDescription('');
    } catch (err: any) {
      setErrorMessage(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenRoadmap = () => {
    setIsOpen(false);
    openExternalUrl('https://biblophile.com/roadmap?product=yomi');
  };

  const typeTabs: { type: FeedbackType; label: string; icon: React.ElementType }[] = [
    { type: 'bug', label: _('Bug / Issue'), icon: PiBug },
    { type: 'improvement', label: _('Idea / Request'), icon: PiLightbulb },
    { type: 'support', label: _('Support'), icon: PiQuestion },
  ];

  return (
    <Dialog
      id='feedback_window'
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      title={_('Help & Feedback')}
      aboveKeyboard
      boxClassName='max-w-md w-full'
    >
      <div className='p-4 text-base-content'>
        {isSubmitted ? (
          <div className='flex flex-col items-center justify-center py-8 text-center space-y-4'>
            <div className='rounded-full bg-emerald-500/20 p-4 text-emerald-500'>
              <PiCheckCircle size={44} />
            </div>
            <h3 className='text-lg font-semibold'>{_('Thank you for your feedback!')}</h3>
            <p className='text-sm text-base-content/70 max-w-xs'>
              {_('We have received your report and our engineering team is reviewing it.')}
            </p>
            <button
              type='button'
              onClick={() => setIsOpen(false)}
              className='btn btn-primary btn-sm mt-4 px-6 rounded-lg'
            >
              {_('Close')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className='space-y-4'>
            {/* Feedback Type Tabs */}
            <div className='grid grid-cols-3 gap-2 bg-base-200 p-1 rounded-xl'>
              {typeTabs.map(({ type, label, icon: Icon }) => (
                <button
                  key={type}
                  type='button'
                  onClick={() => setFeedbackType(type)}
                  className={clsx(
                    'flex items-center justify-center gap-1.5 py-2 px-1 text-xs font-medium rounded-lg transition-all',
                    feedbackType === type
                      ? 'bg-base-100 text-primary shadow-sm font-semibold'
                      : 'text-base-content/60 hover:text-base-content',
                  )}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {errorMessage && (
              <div className='p-3 text-xs bg-red-900/20 border border-red-500/40 text-red-300 rounded-lg'>
                {errorMessage}
              </div>
            )}

            {/* Optional Title */}
            <div>
              <label className='block text-xs font-medium text-base-content/70 mb-1'>
                {_('Title (optional)')}
              </label>
              <input
                type='text'
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  feedbackType === 'bug'
                    ? _('e.g., EPUB text overlap on page 42')
                    : _('e.g., Option to customize line spacing')
                }
                className='input input-bordered input-sm w-full rounded-lg bg-base-200/50'
              />
            </div>

            {/* Description */}
            <div>
              <label className='block text-xs font-medium text-base-content/70 mb-1'>
                {feedbackType === 'bug' ? _('What went wrong?') : _('Details & Context')} *
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  feedbackType === 'bug'
                    ? _(
                        'Please describe what happened, steps to reproduce, or any relevant details...',
                      )
                    : _('Tell us your suggestion and how it would improve your reading...')
                }
                className='textarea textarea-bordered w-full rounded-lg bg-base-200/50 text-sm leading-relaxed'
              />
            </div>

            {/* Contact Email */}
            <div>
              <label className='block text-xs font-medium text-base-content/70 mb-1'>
                {_('Email (for follow-up)')}
              </label>
              <input
                type='email'
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder='you@example.com'
                className='input input-bordered input-sm w-full rounded-lg bg-base-200/50 text-xs'
              />
              <p className='text-[10px] text-base-content/50 mt-1'>
                {_(
                  'Diagnostic details (OS, version, engine) will be attached automatically to help diagnose issues.',
                )}
              </p>
            </div>

            {/* Action buttons */}
            <div className='flex items-center justify-between pt-2 border-t border-base-200'>
              <button
                type='button'
                onClick={handleOpenRoadmap}
                className='text-xs text-primary hover:underline flex items-center gap-1 font-medium'
              >
                <span>{_('View Public Roadmap')}</span>
                <span>→</span>
              </button>

              <div className='flex gap-2'>
                <button
                  type='button'
                  onClick={() => setIsOpen(false)}
                  className='btn btn-ghost btn-sm rounded-lg text-xs'
                >
                  {_('Cancel')}
                </button>
                <button
                  type='submit'
                  disabled={isSubmitting || !description.trim()}
                  className='btn btn-primary btn-sm rounded-lg text-xs flex items-center gap-1.5'
                >
                  {isSubmitting ? (
                    <span className='loading loading-spinner loading-xs' />
                  ) : (
                    <PiPaperPlaneRight size={14} />
                  )}
                  <span>{_('Send')}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </Dialog>
  );
};

export default FeedbackDialog;
