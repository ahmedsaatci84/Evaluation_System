import { Brackets, type ObjectLiteral, type SelectQueryBuilder } from 'typeorm';
import type { Paginated, PaginationQueryDto } from '../dto/pagination-query.dto.js';

/**
 * Port of the Django list-view search: split on whitespace, every term must match
 * (case-insensitively) at least one of the given SQL expressions.
 */
export function applySearch<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  search: string | undefined,
  expressions: string[],
): SelectQueryBuilder<T> {
  const terms = (search ?? '')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  terms.forEach((term, index) => {
    const param = `search_${index}`;
    qb.andWhere(
      new Brackets((inner) => {
        expressions.forEach((expr, exprIndex) => {
          // The connection collation (utf8mb4_unicode_ci) makes LIKE case-insensitive.
          const clause = `CAST(${expr} AS CHAR) LIKE :${param}`;
          if (exprIndex === 0) inner.where(clause);
          else inner.orWhere(clause);
        });
      }),
      { [param]: `%${term}%` },
    );
  });
  return qb;
}

/** SQL condition for "active" rows: `is_active` is TRUE or was never set (NULL). */
export function activeCondition(alias: string): string {
  return `(${alias}.is_active = TRUE OR ${alias}.is_active IS NULL)`;
}

/** Optional `isActive` list filter: true = active (or unset), false = explicitly inactive. */
export function applyActiveFilter<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  alias: string,
  isActive: boolean | undefined,
): SelectQueryBuilder<T> {
  if (isActive === true) qb.andWhere(activeCondition(alias));
  else if (isActive === false) qb.andWhere(`${alias}.is_active = FALSE`);
  return qb;
}

export interface SortSpec {
  key: string;
  order: 'ASC' | 'DESC';
}

/** Applies a whitelisted sort key (with a default and an optional tie-breaker), then pages the query. */
export async function paginate<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  query: PaginationQueryDto,
  sortable: Record<string, string>,
  defaultSort: SortSpec,
  thenBy?: { expression: string; order: 'ASC' | 'DESC' },
): Promise<Paginated<T>> {
  const requested = query.sort && sortable[query.sort] ? query.sort : undefined;
  const sortExpr = requested ? sortable[requested] : sortable[defaultSort.key];
  const direction = requested ? query.direction : defaultSort.order;
  // MySQL has no NULLS LAST: NULLs sort first ascending and last descending.
  qb.orderBy(sortExpr, direction);
  if (thenBy && thenBy.expression !== sortExpr) {
    qb.addOrderBy(thenBy.expression, thenBy.order);
  }

  const [items, total] = await qb.skip(query.skip).take(query.limit).getManyAndCount();
  return {
    items,
    total,
    page: query.page,
    limit: query.limit,
    pages: Math.max(1, Math.ceil(total / query.limit)),
  };
}
