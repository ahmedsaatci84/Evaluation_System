export type Language = 'en' | 'ar';
export type Theme = 'light' | 'dark';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface MutationResult<T> {
  item: T;
  message: string;
}

export interface MessageResult {
  message: string;
}

export interface ListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  [key: string]: string | number | boolean | undefined;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  errorCode?: string;
  closureEndDate?: string | null;
}
