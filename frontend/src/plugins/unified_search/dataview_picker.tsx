import React, { useCallback } from 'react';
import { EuiComboBox, EuiComboBoxOptionOption } from '@elastic/eui';
import { useQuery } from '@tanstack/react-query';
import { http } from '../../../services/http';
import type { DataViewPickerProps } from './types';

interface DataViewListItem {
  id: string;
  title: string;
}

interface DataViewsResponse {
  data_view?: DataViewListItem[];
  data_views?: DataViewListItem[];
}

async function fetchDataViews(): Promise<DataViewListItem[]> {
  const resp = await http.fetch<DataViewsResponse>('/api/data_views');
  return resp.data_views ?? resp.data_view ?? [];
}

export function DataViewPicker({ dataViewId, onChange }: DataViewPickerProps) {
  const { data: dataViews = [], isLoading } = useQuery({
    queryKey: ['data_views'],
    queryFn: fetchDataViews,
  });

  const options: EuiComboBoxOptionOption<string>[] = dataViews.map((dv) => ({
    label: dv.title,
    value: dv.id,
    key: dv.id,
  }));

  const selectedOptions: EuiComboBoxOptionOption<string>[] = dataViewId
    ? options.filter((o) => o.value === dataViewId)
    : [];

  const handleChange = useCallback(
    (selected: EuiComboBoxOptionOption<string>[]) => {
      if (selected.length > 0 && selected[0].value) {
        onChange(selected[0].value);
      }
    },
    [onChange]
  );

  return (
    <EuiComboBox
      placeholder="Select data view"
      options={options}
      selectedOptions={selectedOptions}
      onChange={handleChange}
      singleSelection={{ asPlainText: true }}
      isLoading={isLoading}
      isClearable={false}
      data-test-subj="dataViewPicker"
      aria-label="Select data view"
    />
  );
}
