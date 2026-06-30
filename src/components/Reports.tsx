import React, { useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { Transaction, CategoryBudget, Language } from '../types';
import { CATEGORIES, TRANSLATIONS } from '../constants';
import LucideIcon from './LucideIcon';

interface ReportsProps {
  transactions: Transaction[];
  categoryBudgets: CategoryBudget[];
  overallBudgetLimit: number;
  lang: Language;
}

export const Reports: React.FC<ReportsProps> = ({
  transactions,
  categoryBudgets,
  overallBudgetLimit,
  lang,
}) => {
  const t = TRANSLATIONS[lang];

  // Dynamically compile a list of months that have transaction history
  const getTransactionMonths = () => {
    const monthsSet = new Set<string>();
    // Add current month by default
    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    monthsSet.add(currentMonthStr);

    transactions.forEach((tx) => {
      if (tx.date && tx.date.length >= 7) {
        monthsSet.add(tx.date.substring(0, 7));
      }
    });

    return Array.from(monthsSet).sort().reverse(); // Sort descending (newest first)
  };

  const availableMonths = getTransactionMonths();
  const [selectedMonth, setSelectedMonth] = useState<string>(availableMonths[0] || '');

  // Filter transactions for the chosen month
  const monthTransactions = transactions.filter((tx) => tx.date.startsWith(selectedMonth));

  const monthExpenses = monthTransactions.filter((tx) => tx.type === 'expense');
  const monthIncomes = monthTransactions.filter((tx) => tx.type === 'income');

  const totalExpenseAmount = monthExpenses.reduce((sum, tx) => sum + tx.amount, 0);
  const totalIncomeAmount = monthIncomes.reduce((sum, tx) => sum + tx.amount, 0);

  // 1. Data for Category Breakdown (Pie/Donut Chart)
  const categoryChartData = CATEGORIES.reduce((acc, cat) => {
    const total = monthExpenses
      .filter((tx) => tx.category === cat.id)
      .reduce((sum, tx) => sum + tx.amount, 0);

    if (total > 0) {
      acc.push({
        name: lang === 'bn' ? cat.nameBn : cat.nameEn,
        value: total,
        color: cat.color,
      });
    }
    return acc;
  }, [] as { name: string; value: number; color: string }[]);

  // 2. Data for Budget vs Actual (Bar Chart)
  // We compare limits set for specific categories vs actual spending in those categories
  const budgetVsActualData = categoryBudgets
    .map((cb) => {
      const categoryObj = CATEGORIES.find((cat) => cat.id === cb.category);
      const actualSpend = monthExpenses
        .filter((tx) => tx.category === cb.category)
        .reduce((sum, tx) => sum + tx.amount, 0);

      return {
        name: categoryObj ? (lang === 'bn' ? categoryObj.nameBn : categoryObj.nameEn) : cb.category,
        budget: cb.limit,
        actual: actualSpend,
        color: categoryObj?.color || '#cbd5e1',
      };
    })
    .filter((data) => data.budget > 0 || data.actual > 0);

  // Formatting helper for BDT amounts in charts
  const formatYAxis = (value: number) => {
    if (value >= 1000) {
      return `${t.bdtSymbol}${(value / 1000).toFixed(0)}k`;
    }
    return `${t.bdtSymbol}${value}`;
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 text-xs font-mono shadow-md">
          <p className="font-semibold mb-1 text-slate-300">{payload[0].name}</p>
          {payload.map((item: any, idx: number) => (
            <p key={idx} style={{ color: item.color || '#10b981' }} className="font-bold">
              {item.dataKey === 'actual' || !item.dataKey
                ? `${lang === 'bn' ? 'প্রকৃত খরচ' : 'Actual'}: ${t.bdtSymbol}${item.value.toLocaleString()}`
                : `${lang === 'bn' ? 'বাজেট' : 'Budget'}: ${t.bdtSymbol}${item.value.toLocaleString()}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const renderMonthLabel = (mStr: string) => {
    if (!mStr) return '';
    const [year, month] = mStr.split('-');
    const dateObj = new Date(parseInt(year), parseInt(month) - 1, 1);
    return dateObj.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Report Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <LucideIcon name="BarChart" className="text-blue-600" />
            {t.reports}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'bn' ? 'আপনার আয়ের সাথে মিলিয়ে ব্যয়ের চমৎকার গ্রাফিকাল চার্ট' : 'Graphical and detailed breakdown of your expenses vs monthly budgets'}
          </p>
        </div>

        {/* Month Selector dropdown */}
        <div className="relative self-start sm:self-auto min-w-[200px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <LucideIcon name="Calendar" size={16} />
          </span>
          <select
            id="select-report-month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm font-semibold text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition duration-150 appearance-none"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m} className="dark:bg-slate-900">
                {renderMonthLabel(m)}
              </option>
            ))}
          </select>
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            <LucideIcon name="ChevronRight" size={14} className="rotate-90" />
          </span>
        </div>
      </div>

      {/* Summary Row for Selected Month */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">{lang === 'bn' ? 'নির্বাচিত মাস' : 'Selected Month'}</span>
          <span className="text-sm font-bold text-slate-800 dark:text-white mt-1 block">
            {renderMonthLabel(selectedMonth)}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">{t.income}</span>
          <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
            {t.bdtSymbol} {totalIncomeAmount.toLocaleString()}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">{t.expense}</span>
          <span className="text-lg font-bold text-rose-500 font-mono mt-1 block">
            {t.bdtSymbol} {totalExpenseAmount.toLocaleString()}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-semibold">
            {lang === 'bn' ? 'চলতি সাশ্রয়' : 'Savings Rate'}
          </span>
          <span className="text-lg font-bold text-blue-600 dark:text-blue-400 font-mono mt-1 block">
            {totalIncomeAmount > 0 
              ? `${(((totalIncomeAmount - totalExpenseAmount) / totalIncomeAmount) * 100).toFixed(0)}%`
              : '0%'}
          </span>
        </div>
      </div>

      {/* Main Charts Row */}
      {monthTransactions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-16 rounded-2xl text-center text-slate-400">
          <LucideIcon name="CircleEllipsis" className="mx-auto mb-2 opacity-30" size={40} />
          <p className="text-sm">{t.chartNoData}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pie Chart: Spend Breakdown */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm flex flex-col justify-between">
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
              {t.categoryBreakdown}
            </h4>
            
            {categoryChartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-slate-400 text-xs">
                {t.chartNoData}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-4 justify-around py-2">
                <div className="w-full sm:w-[50%] h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Custom list legends */}
                <div className="w-full sm:w-[45%] max-h-[220px] overflow-y-auto space-y-1.5 pr-1">
                  {categoryChartData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }}></span>
                        <span className="text-slate-600 dark:text-slate-400 font-medium truncate">{item.name}</span>
                      </div>
                      <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                        {t.bdtSymbol}{item.value.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bar Chart: Budget vs Actual */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm">
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              {t.budgetVsActual}
            </h4>

            {budgetVsActualData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-slate-400 text-xs text-center px-4">
                {lang === 'bn'
                  ? 'বাজেট বনাম প্রকৃত খরচ চার্ট দেখানোর জন্য কোনো বাজেট নির্ধারণ বা খরচ করা হয়নি।'
                  : 'No budgets have been set or expenses recorded to show budget vs actual comparison.'}
              </div>
            ) : (
              <div className="w-full h-64 text-xs font-semibold">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={budgetVsActualData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#94a3b8" tickLine={false} />
                    <YAxis stroke="#94a3b8" tickLine={false} tickFormatter={formatYAxis} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px' }} />
                    <Bar
                      name={lang === 'bn' ? 'বাজেট সীমা' : 'Budget Limit'}
                      dataKey="budget"
                      fill="#94a3b8"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      name={lang === 'bn' ? 'প্রকৃত খরচ' : 'Actual Spend'}
                      dataKey="actual"
                      fill="#ef4444"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Income vs Expense overall comparison bar chart if transactions span multiple months */}
      {transactions.length > 0 && availableMonths.length > 1 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm">
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-1.5">
            <LucideIcon name="TrendingUp" className="text-blue-500" size={16} />
            {t.incomeVsExpense} ({lang === 'bn' ? 'মাস ভিত্তিক' : 'Monthly Trend'})
          </h4>

          <div className="w-full h-64 text-xs font-semibold">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={availableMonths.slice(0, 6).reverse().map((m) => {
                  const mTransactions = transactions.filter((tx) => tx.date.startsWith(m));
                  return {
                    month: renderMonthLabel(m),
                    [lang === 'bn' ? 'আয়' : 'Income']: mTransactions
                      .filter((tx) => tx.type === 'income')
                      .reduce((sum, tx) => sum + tx.amount, 0),
                    [lang === 'bn' ? 'ব্যয়' : 'Expense']: mTransactions
                      .filter((tx) => tx.type === 'expense')
                      .reduce((sum, tx) => sum + tx.amount, 0),
                  };
                })}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#94a3b8" tickLine={false} />
                <YAxis stroke="#94a3b8" tickLine={false} tickFormatter={formatYAxis} />
                <Tooltip />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px' }} />
                <Bar name={lang === 'bn' ? 'মোট আয়' : 'Income'} dataKey={lang === 'bn' ? 'আয়' : 'Income'} fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar name={lang === 'bn' ? 'মোট ব্যয়' : 'Expense'} dataKey={lang === 'bn' ? 'ব্যয়' : 'Expense'} fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
