export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  type: 'income' | 'expense';
}

export interface CategoryBudget {
  category: string;
  limit: number;
}

export interface MonthlyBudget {
  overallLimit: number;
  categoryBudgets: CategoryBudget[];
}

export interface Category {
  id: string;
  nameEn: string;
  nameBn: string;
  icon: string;
  color: string;
  textColor: string;
  bgColor: string;
}

export interface DebtEntry {
  id: string;
  amount: number;
  type: 'gave' | 'took' | 'received' | 'paid_back'; // gave = lent, took = borrowed, received = they paid me back, paid_back = I paid them back
  date: string;
  description: string;
}

export interface Person {
  id: string;
  name: string;
  entries: DebtEntry[];
}

export type Language = 'bn' | 'en';
