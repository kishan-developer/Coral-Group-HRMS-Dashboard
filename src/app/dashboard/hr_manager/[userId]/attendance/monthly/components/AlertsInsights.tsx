'use client';

import Card from '@/components/ui/Card/Card';
import { AlertTriangle, TrendingDown, Calendar, Clock } from 'lucide-react';

export interface MonthlyInsight {
  type: 'warning' | 'info' | 'alert';
  title: string;
  description: string;
  count?: number;
}

export default function AlertsInsights({ insights = [] }: { insights?: MonthlyInsight[] }) {
  const getTypeStyles = (type: MonthlyInsight['type']) => {
    switch (type) {
      case 'warning':
        return 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800';
      case 'alert':
        return 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800';
      case 'info':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800';
    }
  };

  const getIcon = (type: MonthlyInsight['type']) => {
    if (type === 'warning') return <Clock className="h-5 w-5" />;
    if (type === 'alert') return <TrendingDown className="h-5 w-5" />;
    return <Calendar className="h-5 w-5" />;
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Alerts & Insights
        </h3>
      </div>

      {insights.length === 0 ? (
        <p className="text-sm text-zinc-400 text-center py-6">No attendance alerts for this period.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((insight, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg border ${getTypeStyles(insight.type)}`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">{getIcon(insight.type)}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold">{insight.title}</h4>
                    {insight.count !== undefined && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/50 dark:bg-black/20">
                        {insight.count}
                      </span>
                    )}
                  </div>
                  <p className="text-xs mt-1 opacity-80">{insight.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
