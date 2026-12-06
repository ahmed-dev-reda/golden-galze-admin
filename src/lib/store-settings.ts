export type StoreSettings = {
  welcome_message: string;
  welcome_paragraph: string;
  facebook_url: string;
  tiktok_url: string;
  instagram_url: string;
  youtube_url: string;
  store_phone: string;
  whatsapp_phone: string;
  alternate_contact_phone: string;
  cash_on_delivery_enabled: boolean;
  instapay_enabled: boolean;
  instapay_account: string;
  instapay_payment_link: string;
  ordering_enabled: boolean;
  store_closed_message: string;
  delivery_fee: number;
  delivery_areas: string[];
  delivery_fees: Record<string, number>;
  working_days: string[];
  holidays: string[];
};

export const WORKING_DAY_OPTIONS = [
  "السبت",
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
] as const;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  welcome_message: "من هنا",
  welcome_paragraph: "تقدر تحجز الدونتس اللي بتحبها لبكره 😊",
  facebook_url: "",
  tiktok_url: "",
  instagram_url: "",
  youtube_url: "",
  store_phone: "",
  whatsapp_phone: "",
  alternate_contact_phone: "",
  cash_on_delivery_enabled: true,
  instapay_enabled: false,
  instapay_account: "",
  instapay_payment_link: "",
  ordering_enabled: true,
  store_closed_message: "",
  delivery_fee: 0,
  delivery_areas: [],
  delivery_fees: {},
  working_days: [],
  holidays: [],
};
