import type { HttpClient } from '../../../services/http';
import type { SearchResponse, FieldInfo } from '../types';
import { SearchSource } from './search_source';

export class SearchService {
  constructor(private http: HttpClient) {}

  async search(index: string, body: Record<string, unknown>): Promise<SearchResponse> {
    return this.http.fetch<SearchResponse>('/internal/search/es', {
      method: 'POST',
      body: { index, body },
    });
  }

  async fieldCaps(index: string): Promise<Record<string, any>> {
    return this.http.fetch<Record<string, any>>('/internal/search/es/field_caps', {
      method: 'POST',
      body: { index },
    });
  }

  extractFields(capsResponse: Record<string, any>): FieldInfo[] {
    const fields: FieldInfo[] = [];
    const capsFields: Record<string, any> = capsResponse.fields ?? {};

    for (const [name, typesMap] of Object.entries(capsFields)) {
      // Skip meta fields with underscore prefix
      if (name.startsWith('_')) {
        continue;
      }

      // typesMap is { esType: { type, searchable, aggregatable, ... }, ... }
      for (const [esType, capInfo] of Object.entries(typesMap as Record<string, any>)) {
        fields.push({
          name,
          type: this.mapEsType(esType),
          searchable: capInfo.searchable ?? false,
          aggregatable: capInfo.aggregatable ?? false,
          esType,
        });
        // Only take the first type entry per field
        break;
      }
    }

    return fields;
  }

  createSearchSource(): SearchSource {
    return new SearchSource();
  }

  private mapEsType(esType: string): string {
    switch (esType) {
      case 'text':
      case 'keyword':
      case 'constant_keyword':
      case 'wildcard':
        return 'string';
      case 'long':
      case 'integer':
      case 'short':
      case 'byte':
      case 'double':
      case 'float':
      case 'half_float':
      case 'scaled_float':
      case 'unsigned_long':
        return 'number';
      case 'date':
      case 'date_nanos':
        return 'date';
      case 'boolean':
        return 'boolean';
      case 'geo_point':
      case 'geo_shape':
        return 'geo';
      case 'ip':
        return 'ip';
      case 'nested':
        return 'nested';
      case 'object':
        return 'object';
      default:
        return 'unknown';
    }
  }
}
