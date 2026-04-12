export type ImageSizing = 'contain' | 'cover' | 'stretch';

export interface ImageEmbeddableState {
  imageUrl: string;
  sizing: ImageSizing;
  altText?: string;
  title?: string;
}
