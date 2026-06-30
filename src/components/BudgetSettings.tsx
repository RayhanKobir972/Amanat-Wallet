import React, { useState, useEffect } from 'react';
import { CategoryBudget, Language } from '../types';
import { CATEGORIES, TRANSLATIONS } from '../constants';
import LucideIcon from './LucideIcon';

interface BudgetSettingsProps {
  overallLimit: number;
  categoryBudgets: CategoryBudget[];
  lang: Language;
  onSave: (overallLimit: number, categoryBudgets: CategoryBudget[]) => void;
  onCancel: () => void;
}

export const BudgetSettings: React.FC<BudgetSettingsProps> = ({
  overallLimit,
  categoryBudgets,
  lang,
  onSave,
  onCancel,
}) => {
  const t = TRANSLATIONS[lang];

  const [inputOverall, setInputOverall] = useState<string>('');
  const [localCategoryBudgets, setLocalCategoryBudgets] = useState<{ [key: string]: string }>({});

  // Sync state with incoming props
  useEffect(() => {
    setInputOverall(overallLimit > 0 ? overallLimit.toString() : '');
    
    const initialLocalCats: { [key: string]: string } = {};
    CATEGORIES.forEach((cat) => {
      // Ignore pure income categories for expense budgets
      if (!['salary', 'business'].includes(cat.id)) {
        const found = categoryBudgets.find((cb) => cb.category === cat.id);
        initialLocalCats[cat.id] = found && found.limit > 0 ? found.limit.toString() : '';
      }
    });
    setLocalCategoryBudgets(initialLocalCats);
  }, [overallLimit, categoryBudgets]);

  const handleCategoryLimitChange = (catId: string, val: string) => {
    setLocalCategoryBudgets((prev) => ({
      ...prev,
      [catId]: val,
    }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const overall = parseFloat(inputOverall) || 0;
    
    const processedCatBudgets: CategoryBudget[] = Object.entries(localCategoryBudgets)
      .map(([catId, limitStr]) => ({
        category: catId,
        limit: parseFloat(limitStr as string) || 0,
      }))
      .filter((cb) => cb.limit > 0);

    onSave(overall, processedCatBudgets);
  };

  // Filter to expense-only categories for budget configuration
  const expenseCategories = CATEGORIES.filter((cat) => !['salary', 'business'].includes(cat.id));

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm max-w-2xl mx-auto">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/60 mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <LucideIcon name="SlidersHorizontal" className="text-blue-600" />
            {t.budgetSettings}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {lang === 'bn' 
              ? 'আপনার মাসিক খরচের সীমা নির্ধারণ করে ওভারস্পেন্ডিং প্রতিরোধ করুন' 
              : 'Configure your monthly spending thresholds to prevent overspending'}
          </p>
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-6">
        {/* Overall Limit Section */}
        <div className="bg-blue-50/50 dark:bg-blue-950/10 p-4 rounded-xl border border-blue-100/60 dark:border-blue-900/20">
          <label className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2">
            <LucideIcon name="Wallet" className="text-blue-600" size={16} />
            {t.overallBudget}
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold font-mono">
              {t.bdtSymbol}
            </span>
            <input
              id="input-overall-budget"
              type="number"
              placeholder={lang === 'bn' ? 'যেমন: ২০০০০' : 'e.g. 20000'}
              value={inputOverall}
              onChange={(e) => setInputOverall(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-base transition duration-150"
            />
          </div>
          <span className="text-[10px] text-slate-400 mt-1.5 block">
            {lang === 'bn' 
              ? 'এটি আপনার পুরো মাসের সব খাতের মোট খরচের সীমানা নির্ধারণ করবে।' 
              : 'This serves as the master limit for your entire monthly budget across all categories.'}
          </span>
        </div>

        {/* Category Budget Section */}
        <div>
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
            <LucideIcon name="ReceiptText" className="text-blue-600" size={16} />
            {t.categoryBudget}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[350px] overflow-y-auto pr-1">
            {expenseCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between p-3 border border-slate-100 dark:border-slate-800/80 rounded-xl hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition"
              >
                <div className="flex items-center gap-2.5 max-w-[55%]">
                  <span className={`p-1.5 rounded-lg ${cat.bgColor} ${cat.textColor}`}>
                    <LucideIcon name={cat.icon} size={14} />
                  </span>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                    {lang === 'bn' ? cat.nameBn : cat.nameEn}
                  </span>
                </div>
                <div className="relative max-w-[40%]">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold font-mono">
                    {t.bdtSymbol}
                  </span>
                  <input
                    id={`input-cat-budget-${cat.id}`}
                    type="number"
                    placeholder={t.setLimit}
                    value={localCategoryBudgets[cat.id] || ''}
                    onChange={(e) => handleCategoryLimitChange(cat.id, e.target.value)}
                    className="w-full pl-6 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-700 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500/30 focus:border-blue-500 font-mono transition"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t border-slate-50 dark:border-slate-800/80">
          <button
            id="btn-cancel-budget-settings"
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-sm font-medium transition duration-150 cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            id="btn-save-budget-settings"
            type="submit"
            className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition duration-150 shadow-sm cursor-pointer"
          >
            {t.save}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BudgetSettings;
