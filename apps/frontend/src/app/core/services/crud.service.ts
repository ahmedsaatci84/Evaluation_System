import { inject } from '@angular/core';
import type { Observable } from 'rxjs';
import type { ListQuery, MessageResult, MutationResult, Paginated } from '../models/common.models';
import { ApiService } from './api.service';

/** Base class for the resource services: list/get/create/update/delete against one path. */
export abstract class CrudService<T, CreateDto = Partial<T>, UpdateDto = Partial<T>> {
  protected readonly api = inject(ApiService);
  protected abstract readonly path: string;

  list(query?: ListQuery): Observable<Paginated<T>> {
    return this.api.get<Paginated<T>>(this.path, query);
  }

  get(id: number | string): Observable<T> {
    return this.api.get<T>(`${this.path}/${id}`);
  }

  create(dto: CreateDto): Observable<MutationResult<T>> {
    return this.api.post<MutationResult<T>>(this.path, dto);
  }

  update(id: number | string, dto: UpdateDto): Observable<MutationResult<T>> {
    return this.api.patch<MutationResult<T>>(`${this.path}/${id}`, dto);
  }

  remove(id: number | string): Observable<MessageResult> {
    return this.api.delete<MessageResult>(`${this.path}/${id}`);
  }
}
