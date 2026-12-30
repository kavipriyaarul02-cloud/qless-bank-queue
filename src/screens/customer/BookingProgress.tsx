import React from 'react';
import { Check } from 'lucide-react';

const STEPS = [
  { key: 1, label: 'Area' },
  { key: 2, label: 'Bank' },
  { key: 3, label: 'Branch' },
  { key: 4, label: 'Service' },
  { key: 5, label: 'Wait' },
  { key: 6, label: 'Confirm' },
];

export const BookingProgress: React.FC<{ step: number }> = ({ step }) => (
  <div className="mb-5" aria-label={`Booking step ${step} of 6`}>
    <div className="flex items-center justify-between gap-1">
      {STEPS.map((s, idx) => {
        const done = s.key < step;
        const current = s.key === step;
        return (
          <React.Fragment key={s.key}>
            <div className="flex flex-col items-center gap-1 min-w-0">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-colors ${
                  done
                    ? 'bg-success text-white border-success'
                    : current
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-muted border-borderc'
                }`}
              >
                {done ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : s.key}
              </div>
              <span
                className={`text-[10px] sm:text-xs font-semibold truncate ${
                  current ? 'text-primary' : done ? 'text-navy' : 'text-muted'
                }`}
              >
                {s.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`flex-1 h-0.5 mb-4 rounded-full ${
                  s.key < step ? 'bg-success' : 'bg-borderc'
                }`}
                aria-hidden="true"
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  </div>
);
