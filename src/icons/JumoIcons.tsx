import React from 'react';

export interface JumoIconProps {
  className?: string;
  size?: number;
  label?: string;
  active?: boolean;
  disabled?: boolean;
}

const baseProps = (props: JumoIconProps, defaultLabel: string) => ({
  width: props.size ?? 22,
  height: props.size ?? 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: props.active ? 2 : 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className: `${props.disabled ? 'opacity-40' : ''} ${props.className ?? ''}`.trim(),
  role: props.label ? 'img' : undefined,
  'aria-label': props.label ?? undefined,
  'aria-hidden': props.label ? undefined : true,
  'data-icon': defaultLabel,
});

export const HomeIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'home')}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
    <path d="M9.5 21v-6h5v6" />
  </svg>
);

export const ShopIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'shop')}>
    <path d="M4 9.5 5.5 4h13L20 9.5" />
    <path d="M4 9.5a2.6 2.6 0 0 0 5.3 0 2.6 2.6 0 0 0 5.4 0 2.6 2.6 0 0 0 5.3 0" />
    <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
    <path d="M10 21v-5h4v5" />
  </svg>
);

export const SearchIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'search')}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.8-3.8" />
  </svg>
);

export const ShoppingBagIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'shopping-bag')}>
    <path d="M5 8h14l-1.1 12.2a1 1 0 0 1-1 .9H7.1a1 1 0 0 1-1-.9L5 8Z" />
    <path d="M8.5 8V6.5a3.5 3.5 0 1 1 7 0V8" />
  </svg>
);

export const CartIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'cart')}>
    <circle cx="9.5" cy="19.5" r="1.5" />
    <circle cx="17.5" cy="19.5" r="1.5" />
    <path d="M3 4h2.2l2.1 10.6a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L20.5 7H6.1" />
  </svg>
);

export const UserIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'user')}>
    <circle cx="12" cy="8.2" r="3.7" />
    <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
  </svg>
);

export const HeartIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'heart')} fill={p.active ? 'currentColor' : 'none'}>
    <path d="M12 20s-7-4.5-8.5-8.8A4.8 4.8 0 0 1 12 6.8a4.8 4.8 0 0 1 8.5 4.4C19 15.5 12 20 12 20Z" />
  </svg>
);

export const FilterIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'filter')}>
    <path d="M4 6h16" />
    <path d="M7 12h10" />
    <path d="M10 18h4" />
  </svg>
);

export const SortIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'sort')}>
    <path d="m7 4-3 3h6L7 4Z" />
    <path d="M7 7v13" />
    <path d="m17 20 3-3h-6l3 3Z" />
    <path d="M17 17V4" />
  </svg>
);

export const ChevronIcon = (p: JumoIconProps & { direction?: 'up' | 'down' | 'left' | 'right' }) => {
  const rot =
    p.direction === 'up' ? 'rotate(180deg)' : p.direction === 'left' ? 'rotate(90deg)' : p.direction === 'right' ? 'rotate(-90deg)' : undefined;
  return (
    <svg {...baseProps(p, 'chevron')} style={rot ? { transform: rot } : undefined}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
};

export const ArrowIcon = (p: JumoIconProps & { direction?: 'left' | 'right' | 'up' | 'down' }) => {
  const rot =
    p.direction === 'left' ? 'rotate(180deg)' : p.direction === 'up' ? 'rotate(-90deg)' : p.direction === 'down' ? 'rotate(90deg)' : undefined;
  return (
    <svg {...baseProps(p, 'arrow')} style={rot ? { transform: rot } : undefined}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
};

export const PlusIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'plus')}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

export const MinusIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'minus')}>
    <path d="M5 12h14" />
  </svg>
);

export const CloseIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'close')}>
    <path d="M6 6 18 18" />
    <path d="M18 6 6 18" />
  </svg>
);

export const MenuIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'menu')}>
    <path d="M4 7h16" />
    <path d="M4 12h16" />
    <path d="M4 17h16" />
  </svg>
);

export const PackageIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'package')}>
    <path d="m12 3 8 4.4v9.2L12 21l-8-4.4V7.4L12 3Z" />
    <path d="M12 12 20 7.4" />
    <path d="M12 12v9" />
    <path d="M12 12 4 7.4" />
    <path d="m8 5.2 8 4.4" />
  </svg>
);

export const TruckIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'truck')}>
    <path d="M3 6h11v10H3Z" />
    <path d="M14 9h4l3 3.5V16h-7V9Z" />
    <circle cx="7.5" cy="17.5" r="2" />
    <circle cx="17.5" cy="17.5" r="2" />
  </svg>
);

export const CreditCardIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'credit-card')}>
    <rect x="3" y="5.5" width="18" height="13" rx="2" />
    <path d="M3 10h18" />
    <path d="M7 14.5h4" />
  </svg>
);

export const SettingsIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'settings')}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" />
  </svg>
);

export const AnalyticsIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'analytics')}>
    <path d="M4 20h16" />
    <path d="M7 16v-5" />
    <path d="M12 16V7" />
    <path d="M17 16v-3" />
  </svg>
);

export const InventoryIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'inventory')}>
    <rect x="3.5" y="4" width="17" height="4.5" rx="1" />
    <path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5" />
    <path d="M9.5 13h5" />
  </svg>
);

export const CustomersIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'customers')}>
    <circle cx="9.2" cy="8.5" r="3.2" />
    <path d="M3.5 19.5a5.7 5.7 0 0 1 11.4 0" />
    <path d="M15.8 6.5a3 3 0 0 1 0 5.6" />
    <path d="M17.5 14.5a5 5 0 0 1 3 5" />
  </svg>
);

export const OrdersIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'orders')}>
    <path d="M6 3.5h12a1 1 0 0 1 1 1v15.8l-2.5-1.5-2.3 1.5-2.2-1.5-2.2 1.5-2.3-1.5L5 20.3V4.5a1 1 0 0 1 1-1Z" />
    <path d="M8.5 8.5h7" />
    <path d="M8.5 12.5h5" />
  </svg>
);

export const ImageUploadIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'image-upload')}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <circle cx="9" cy="9.5" r="1.5" />
    <path d="m20.5 15-4.5-4.5L7 19.5" />
  </svg>
);

export const VideoUploadIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'video-upload')}>
    <rect x="3" y="6" width="13" height="12" rx="2" />
    <path d="m16 10 5-3v10l-5-3" />
  </svg>
);

export const EditIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'edit')}>
    <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
    <path d="m13.5 6.5 4 4" />
  </svg>
);

export const DeleteIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'delete')}>
    <path d="M4.5 7h15" />
    <path d="M9.5 4h5" />
    <path d="M6.5 7 7.4 19a1.2 1.2 0 0 0 1.2 1h6.8a1.2 1.2 0 0 0 1.2-1L17.5 7" />
    <path d="M10 11v5" />
    <path d="M14 11v5" />
  </svg>
);

export const DownloadIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'download')}>
    <path d="M12 4v11" />
    <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
    <path d="M4.5 19.5h15" />
  </svg>
);

export const CalendarIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'calendar')}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 9.5h17" />
    <path d="M8 3.5V6.5" />
    <path d="M16 3.5V6.5" />
  </svg>
);

export const NotificationIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'notification')}>
    <path d="M6.5 10a5.5 5.5 0 0 1 11 0v4.2l1.8 2.3H4.7l1.8-2.3V10Z" />
    <path d="M10 18.8a2.2 2.2 0 0 0 4 0" />
  </svg>
);

export const CheckIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'check')}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const StarIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'star')} fill={p.active ? 'currentColor' : 'none'}>
    <path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8L12 3.5Z" />
  </svg>
);

export const ScaleIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'compare')}>
    <path d="M12 4v16" />
    <path d="M5 7h14" />
    <path d="m5 7-2.5 6h5L5 7Z" />
    <path d="m19 7-2.5 6h5L19 7Z" />
  </svg>
);

export const LogOutIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'logout')}>
    <path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
    <path d="M15 8l4 4-4 4" />
    <path d="M9 12h10" />
  </svg>
);

export const TagIcon = (p: JumoIconProps) => (
  <svg {...baseProps(p, 'tag')}>
    <path d="M4 11V5a1 1 0 0 1 1-1h6l9 9-7 7-9-9Z" />
    <circle cx="8.5" cy="8.5" r="1.2" />
  </svg>
);
