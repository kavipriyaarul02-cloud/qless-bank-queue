import React from 'react';
import {
  Banknote,
  BookOpen,
  Landmark,
  QrCode,
  ShieldCheck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import type { BankingService } from '../data/types';

interface ServiceIconProps {
  icon: BankingService['icon'];
  className?: string;
}

export const ServiceIcon: React.FC<ServiceIconProps> = ({ icon, className = 'w-5 h-5' }) => {
  switch (icon) {
    case 'person_add':
      return <UserPlus className={className} aria-hidden="true" />;
    case 'payments':
      return <Banknote className={className} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={className} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'qr':
      return <QrCode className={className} aria-hidden="true" />;
    case 'loan':
      return <Landmark className={className} aria-hidden="true" />;
  }
};
