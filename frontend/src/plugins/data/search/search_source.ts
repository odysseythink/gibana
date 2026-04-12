import type { Query, Filter, SearchSourceFields } from '../types';
import { queryToEsClause, filterToEsClause } from '../query/filter_utils';
import { AggConfigs } from './agg_configs';

export class SearchSource {
  private fields: SearchSourceFields = {};
  private parent: SearchSource | null = null;

  setField<K extends keyof SearchSourceFields>(key: K, value: SearchSourceFields[K]): this {
    this.fields[key] = value;
    return this;
  }

  getField<K extends keyof SearchSourceFields>(key: K): SearchSourceFields[K] {
    return this.fields[key];
  }

  setParent(parent: SearchSource | null): this {
    this.parent = parent;
    return this;
  }

  /**
   * Flattens parent chain, builds ES query from query+filters, adds sort/size/fields/aggs.
   */
  getSearchRequest(): { index: string; body: Record<string, any> } {
    const flat = this.flatten();
    const index = flat.index ?? '';

    const filterClauses: unknown[] = [];
    if (flat.filter) {
      for (const f of flat.filter) {
        const clause = filterToEsClause(f);
        if (clause !== null) {
          filterClauses.push(clause);
        }
      }
    }

    const boolQuery: Record<string, unknown> = {};

    if (flat.query) {
      const mustClause = queryToEsClause(flat.query);
      // Only add must if it's not a match_all (to keep things tidy), but spec says include it
      boolQuery.must = [mustClause];
    }

    if (filterClauses.length > 0) {
      boolQuery.filter = filterClauses;
    }

    const body: Record<string, any> = {
      query: { bool: boolQuery },
    };

    if (flat.sort !== undefined) {
      body.sort = flat.sort;
    }
    if (flat.from !== undefined) {
      body.from = flat.from;
    }
    if (flat.size !== undefined) {
      body.size = flat.size;
    }
    if (flat.fields !== undefined) {
      body.fields = flat.fields;
    }
    if (flat._source !== undefined) {
      body._source = flat._source;
    }
    if (flat.highlight !== undefined) {
      body.highlight = flat.highlight;
    }
    if (flat.aggs !== undefined && flat.aggs.length > 0) {
      const aggConfigs = new AggConfigs(flat.aggs);
      body.aggs = aggConfigs.toDsl();
    }

    return { index, body };
  }

  serialize(): SearchSourceFields {
    return { ...this.fields };
  }

  static fromFields(fields: SearchSourceFields): SearchSource {
    const source = new SearchSource();
    for (const key of Object.keys(fields) as Array<keyof SearchSourceFields>) {
      source.setField(key, fields[key] as any);
    }
    return source;
  }

  /**
   * Merges parent fields with own: child overrides parent except filters (concatenated).
   */
  private flatten(): SearchSourceFields {
    if (!this.parent) {
      return { ...this.fields };
    }

    const parentFlat = this.parent.flatten();
    const result: SearchSourceFields = { ...parentFlat, ...this.fields };

    // Filters are concatenated (parent + child)
    const parentFilters = parentFlat.filter ?? [];
    const childFilters = this.fields.filter ?? [];
    if (parentFilters.length > 0 || childFilters.length > 0) {
      result.filter = [...parentFilters, ...childFilters];
    }

    return result;
  }
}
