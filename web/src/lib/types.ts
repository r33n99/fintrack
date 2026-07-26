export type TxKind = "income" | "expense";

export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Account {
  id: number;
  name: string;
  currency: string;
  initialBalance: string;
  balance: string;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  kind: TxKind;
  color: string;
}

export interface Transaction {
  id: number;
  kind: TxKind;
  amount: string;
  note: string | null;
  date: string;
  accountId: number;
  accountName: string;
  categoryId: number | null;
  categoryName: string | null;
  categoryColor: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface MonthSummary {
  month: string;
  income: number;
  expense: number;
  net: number;
  byCategory: {
    categoryId: number | null;
    name: string;
    color: string;
    kind: TxKind;
    total: number;
  }[];
  byDay: { date: string; kind: TxKind; total: number }[];
}
