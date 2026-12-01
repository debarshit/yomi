import { FaDiscord, FaInstagram } from 'react-icons/fa';
import { BRAND_NAME } from '@/services/branding';
import { useTranslation } from '@/hooks/useTranslation';
import { useResponsiveSize } from '@/hooks/useResponsiveSize';
import Link from './Link';
import { setFeedbackDialogVisible } from './feedback/FeedbackDialog';
import { openExternalUrl } from '@/utils/open';

const SupportLinks = () => {
  const _ = useTranslation();
  const iconSize = useResponsiveSize(24);

  return (
    <div className='my-2 flex flex-col items-center gap-2'>
      <p className='text-neutral-content text-sm'>
        {_('Get Help from the {{brand}} Community', { brand: BRAND_NAME })}
      </p>
      <div className='flex gap-4'>
        <Link
          href='https://www.instagram.com/__biblophile__/'
          className='flex items-center gap-2 rounded-full bg-gray-800 p-1.5 text-white transition-colors hover:bg-gray-700'
          title='Instagram'
          aria-label='Instagram'
        >
          <FaInstagram size={iconSize} />
        </Link>
        <Link
          href='https://discord.gg/tyg7WVeTmQ'
          className='flex items-center gap-2 rounded-full bg-indigo-600 p-1.5 text-white transition-colors hover:bg-indigo-500'
          title='Discord'
          aria-label='Discord'
        >
          <FaDiscord size={iconSize} />
        </Link>
      </div>

      <div className='flex items-center gap-3 mt-1'>
        <button
          type='button'
          onClick={() => setFeedbackDialogVisible(true)}
          className='text-xs text-primary hover:underline font-medium'
        >
          {_('Report an Issue')}
        </button>
        <span className='text-base-content/30 text-xs'>•</span>
        <button
          type='button'
          onClick={() => openExternalUrl('https://biblophile.com/roadmap?product=yomi')}
          className='text-xs text-primary hover:underline font-medium'
        >
          {_('Feature Roadmap')}
        </button>
      </div>
    </div>
  );
};

export default SupportLinks;
