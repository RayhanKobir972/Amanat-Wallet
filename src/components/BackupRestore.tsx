import React, { useRef, useState } from 'react';
import { Transaction, CategoryBudget, Language, Person } from '../types';
import { TRANSLATIONS } from '../constants';
import LucideIcon from './LucideIcon';

interface BackupRestoreProps {
  transactions: Transaction[];
  overallBudgetLimit: number;
  categoryBudgets: CategoryBudget[];
  persons: Person[];
  lang: Language;
  onImportSuccess: (data: {
    transactions: Transaction[];
    overallBudgetLimit: number;
    categoryBudgets: CategoryBudget[];
    persons: Person[];
  }) => void;
}

export const BackupRestore: React.FC<BackupRestoreProps> = ({
  transactions,
  overallBudgetLimit,
  categoryBudgets,
  persons,
  lang,
  onImportSuccess,
}) => {
  const t = TRANSLATIONS[lang];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  // Export current data as a JSON file
  const handleExport = () => {
    try {
      const dataStr = JSON.stringify(
        {
          version: '1.1',
          exportedAt: new Date().toISOString(),
          transactions,
          overallBudgetLimit,
          categoryBudgets,
          persons,
        },
        null,
        2
      );

      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const fileName = `wallet_backup_${new Date().toISOString().split('T')[0]}.json`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setMessage({
        text: lang === 'bn' ? 'ফাইলটি সফলভাবে ডাউনলোড করা হয়েছে!' : 'Backup exported successfully!',
        isError: false,
      });
    } catch (err) {
      setMessage({
        text: lang === 'bn' ? 'এক্সপোর্ট করতে ত্রুটি হয়েছে।' : 'Error exporting backup file.',
        isError: true,
      });
    }
  };

  // Import JSON backup data
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        
        // Validation checks
        if (!parsed.transactions || !Array.isArray(parsed.transactions)) {
          throw new Error('Invalid format');
        }

        onImportSuccess({
          transactions: parsed.transactions,
          overallBudgetLimit: parsed.overallBudgetLimit || 0,
          categoryBudgets: parsed.categoryBudgets || [],
          persons: parsed.persons || [],
        });

        setMessage({
          text: t.importSuccess,
          isError: false,
        });

        // Clear the file input
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        setMessage({
          text: t.importError,
          isError: true,
        });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm max-w-xl mx-auto space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <LucideIcon name="ShieldCheck" className="text-blue-600" />
          {t.importExport}
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {lang === 'bn'
            ? 'আপনার বাজেট ও খরচের সকল ডাটা সুরক্ষিত রাখতে ডাউনলোড বা রিস্টোর করুন।'
            : 'Download your financial datasets or restore from an existing JSON backup.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Export Card */}
        <div className="p-5 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-4 hover:border-blue-300 dark:hover:border-blue-900 transition duration-150">
          <div className="mx-auto w-12 h-12 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center">
            <LucideIcon name="Download" size={22} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">{t.exportData}</h4>
            <p className="text-[10px] text-slate-400 mt-1">
              {lang === 'bn' 
                ? 'একটি JSON ফাইল ব্যাকআপ ডাউনলোড করুন যা পরবর্তীতে ব্যবহারের উপযোগী।'
                : 'Download a JSON formatted backup representing your active database.'}
            </p>
          </div>
          <button
            id="btn-export-backup"
            onClick={handleExport}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            {t.exportData}
          </button>
        </div>

        {/* Import Card */}
        <div className="p-5 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-4 hover:border-blue-300 dark:hover:border-blue-900 transition duration-150">
          <div className="mx-auto w-12 h-12 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center">
            <LucideIcon name="Upload" size={22} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">{t.importData}</h4>
            <p className="text-[10px] text-slate-400 mt-1">
              {lang === 'bn' 
                ? 'পূর্বে এক্সপোর্ট করা ব্যাকআপ ফাইল থেকে ডাটা পুনরায় লোড করুন।'
                : 'Upload your saved JSON wallet backup to load all information instantly.'}
            </p>
          </div>
          <input
            id="input-import-backup-file"
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".json"
            className="hidden"
          />
          <button
            id="btn-import-backup-trigger"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            {t.importData}
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`text-xs p-3 rounded-xl flex items-center gap-2.5 ${
            message.isError
              ? 'bg-rose-50 dark:bg-rose-950/20 border border-rose-200 text-rose-800 dark:text-rose-300'
              : 'bg-blue-50 dark:bg-blue-950/20 border border-blue-200 text-blue-800 dark:text-blue-300'
          }`}
        >
          <LucideIcon name={message.isError ? 'AlertTriangle' : 'CheckCircle2'} size={16} />
          <span>{message.text}</span>
        </div>
      )}
    </div>
  );
};

export default BackupRestore;
