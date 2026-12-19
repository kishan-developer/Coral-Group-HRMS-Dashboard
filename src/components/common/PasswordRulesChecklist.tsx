'use client';

import { CheckCircle2, Circle } from 'lucide-react';
import { PASSWORD_RULES, validatePassword } from '@/lib/passwordRules';

interface PasswordRulesChecklistProps {
  password: string;
  confirmPassword?: string;
  showStrengthBar?: boolean;
  compact?: boolean;
}

export default function PasswordRulesChecklist({
  password,
  confirmPassword,
  showStrengthBar = true,
  compact = false,
}: PasswordRulesChecklistProps) {
  const result = validatePassword(password, confirmPassword);

  const barColor =
    result.score <= 2
      ? 'bg-red-500'
      : result.score === 3
      ? 'bg-amber-500'
      : result.score === 4
      ? 'bg-blue-500'
      : 'bg-[#94cb3d]';

  const labelColor =
    !password
      ? 'text-zinc-400'
      : result.score <= 2
      ? 'text-red-500'
      : result.score === 3
      ? 'text-amber-500'
      : result.score === 4
      ? 'text-blue-500'
      : 'text-[#94cb3d]';

  return (
    <div
      className={`rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      {showStrengthBar && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500 dark:text-zinc-400">Password Strength</span>
            <span className={`font-semibold ${labelColor}`}>{result.strengthLabel}</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {[1, 2, 3, 4, 5].map((lvl) => (
              <div
                key={lvl}
                className={`h-1.5 rounded-full transition-colors ${
                  password && result.score >= lvl
                    ? barColor
                    : 'bg-zinc-200 dark:bg-zinc-800'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      <ul className="space-y-1">
        {PASSWORD_RULES.map((rule) => {
          const passed = result.checks[rule.id];
          return (
            <li key={rule.id} className="flex items-center gap-1.5 text-[11px]">
              {passed ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#94cb3d] shrink-0" />
              ) : (
                <Circle className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
              )}
              <span
                className={
                  passed
                    ? 'text-zinc-800 dark:text-zinc-200'
                    : 'text-zinc-500 dark:text-zinc-400'
                }
              >
                {rule.label}
              </span>
            </li>
          );
        })}

        {confirmPassword !== undefined && (
          <li className="flex items-center gap-1.5 text-[11px]">
            {result.passwordsMatch ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#94cb3d] shrink-0" />
            ) : (
              <Circle className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            )}
            <span
              className={
                result.passwordsMatch
                  ? 'text-zinc-800 dark:text-zinc-200'
                  : 'text-zinc-500 dark:text-zinc-400'
              }
            >
              Passwords match
            </span>
          </li>
        )}
      </ul>
    </div>
  );
}
