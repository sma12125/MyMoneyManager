export interface BaseItem {
  id: string;
  title: string;
  amount: number; // For Installment/FixedCost, this is per period.
}

export enum ExpenseCategory {
    Home = 'home',
    Car = 'car',
    Travel = 'travel',
    Entertainment = 'entertainment',
    Other = 'other',
}

export const expenseCategoryLabels: { [key in ExpenseCategory]: string } = {
    [ExpenseCategory.Home]: 'خانه',
    [ExpenseCategory.Car]: 'خودرو',
    [ExpenseCategory.Travel]: 'سفر و تفریح',
    [ExpenseCategory.Entertainment]: 'سرگرمی',
    [ExpenseCategory.Other]: 'سایر',
};


export interface Installment extends BaseItem {
  totalInstallments: number;
  startDate: string; // YYYY-MM-DD
  paymentDayOfMonth: number; // 1-31
  payments: {
    installmentNumber: number; // 1-based index of the installment
    paymentDate: string; // YYYY-MM-DD of when it was paid
  }[];
  reminderDays?: number; // Days before due date to show reminder
  archived?: boolean;
}

export interface Debt extends BaseItem {
  dueDate: string; // YYYY-MM-DD
  reminderDays?: number; // Days before due date to show reminder
}

export interface FixedCost extends BaseItem {
    category: ExpenseCategory;
    date: string; // YYYY-MM-DD when it was added/starts
    payments: {
      forPeriod: string; // e.g., '2024-08'
      paymentDate: string; // YYYY-MM-DD
    }[];
}

export interface Income extends BaseItem {
    date: string;
}
export interface Investment extends BaseItem {
    date: string;
}
export interface Saving extends BaseItem {
    date: string;
}

export type AnyItem = Installment | Debt | FixedCost | Income | Investment | Saving;

export enum ItemType {
  Installment = 'installment',
  Debt = 'debt',
  FixedCost = 'fixedCost',
  Income = 'income',
  Investment = 'investment',
  Saving = 'saving',
}

// New derived type for display purposes. This will not be stored in state.
export interface DisplayPayment {
    id: string; // A unique ID for this specific payment, e.g., `${parentType}::${parentId}::${period}`
    parentId: string;
    parentType: ItemType.Installment | ItemType.FixedCost;
    title: string;
    amount: number;
    dueDate: Date;
    status: 'paid' | 'overdue' | 'due_today' | 'due_soon' | 'upcoming';
    paymentDate?: string;
    
    // Contextual info
    installmentNumber?: number; // For installments
    totalInstallments?: number; // For installments
    category?: ExpenseCategory; // For fixed costs
    forPeriod?: string; // For fixed costs, e.g., '2024-08'


    // Status display info
    statusLabel: string;
    statusColorClass: string;
}

// New type for display purposes. This will not be stored in state.
export interface Reminder {
  itemId: string;
  itemType: ItemType.Installment | ItemType.Debt;
  title: string;
  amount: number;
  dueDate: Date;
  daysUntilDue: number;
}
