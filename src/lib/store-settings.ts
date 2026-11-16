export type StoreSettings = {
  facebook_url: string;
  tiktok_url: string;
  instagram_url: string;
  youtube_url: string;
  delivery_fee: number;
  delivery_areas: string[];
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  facebook_url: "",
  tiktok_url: "",
  instagram_url: "",
  youtube_url: "",
  delivery_fee: 0,
  delivery_areas: [],
};
