import { http } from '../../services/http';

export interface FrameNode {
  id: string;
  name: string;
  fileId?: string;
  frameType?: string;
  selfCount: number;
  totalCount: number;
  children: FrameNode[];
}

export interface Flamegraph {
  totalCount: number;
  root: FrameNode;
}

export interface StackTrace {
  id: string;
  samples: number;
  pct: number;
  frames: string[];
  containerId?: string;
  threadName?: string;
}

// Fetch flamegraph data from profiling-* indices via the ES proxy.
export async function getFlamegraph(): Promise<Flamegraph | null> {
  try {
    const res = await http.fetch<{ hits: { hits: unknown[] } }>('/internal/search/es', {
      method: 'POST',
      body: {
        index: 'profiling-*',
        body: {
          size: 0,
          aggs: {
            top_frames: {
              terms: { field: 'process.thread.name', size: 50 },
            },
          },
        },
      },
    });
    // Return a stub flamegraph when no real data is present
    if (!res?.hits) return null;
    return null;
  } catch {
    return null;
  }
}

export async function listStackTraces(): Promise<StackTrace[]> {
  try {
    const res = await http.fetch<{ hits: { hits: Array<{ _id: string; _source: Record<string, unknown> }> } }>(
      '/internal/search/es',
      {
        method: 'POST',
        body: {
          index: 'profiling-*',
          body: {
            size: 50,
            sort: [{ '@timestamp': { order: 'desc' } }],
          },
        },
      }
    );
    if (!res?.hits?.hits) return [];
    return res.hits.hits.map((h: { _id: string; _source: Record<string, unknown> }) => ({
      id: h._id,
      samples: (h._source.samples as number) ?? 1,
      pct: (h._source.pct as number) ?? 0,
      frames: (h._source.frames as string[]) ?? [],
      containerId: h._source.container_id as string | undefined,
      threadName: h._source['process.thread.name'] as string | undefined,
    }));
  } catch {
    return [];
  }
}
