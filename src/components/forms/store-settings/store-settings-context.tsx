"use client";

import { createContext, useContext } from "react";

import type { StoreSettings } from "@/lib/store-settings";

/** Editable settings values as kept in the form before being normalized. */
export type StoreSettingsDraft = {
  welcomeMessage: string;
  welcomeParagraph: string;
  storeNote: string;
  facebookUrl: string;
  tiktokUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  storePhone: string;
  whatsappPhone: string;
  alternateContactPhone: string;
  cashEnabled: boolean;
  instapayEnabled: boolean;
  instapayAccount: string;
  instapayPaymentLink: string;
  orderingEnabled: boolean;
  storeClosedMessage: string;
  deliveryFee: string;
  deliveryAreas: string[];
  deliveryFees: Record<string, number>;
  deliveryFeeWaived: boolean;
  freeDeliveryThreshold: string;
  workingDays: string[];
  holidays: string[];
};

export type StoreSettingsFormContextValue = {
  draft: StoreSettingsDraft;
  saving: boolean;
  error: string;
  setError: (message: string) => void;
  update: <K extends keyof StoreSettingsDraft>(
    key: K,
    value: StoreSettingsDraft[K],
  ) => void;
};

export const StoreSettingsFormContext =
  createContext<StoreSettingsFormContextValue | null>(null);

export function useStoreSettingsForm() {
  const context = useContext(StoreSettingsFormContext);
  if (!context) {
    throw new Error(
      "useStoreSettingsForm must be used inside StoreSettingsForm.",
    );
  }
  return context;
}

export function toDraft(settings: StoreSettings): StoreSettingsDraft {
  return {
    welcomeMessage: settings.welcome_message,
    welcomeParagraph: settings.welcome_paragraph,
    storeNote: settings.store_note,
    facebookUrl: settings.facebook_url,
    tiktokUrl: settings.tiktok_url,
    instagramUrl: settings.instagram_url,
    youtubeUrl: settings.youtube_url,
    storePhone: settings.store_phone,
    whatsappPhone: settings.whatsapp_phone,
    alternateContactPhone: settings.alternate_contact_phone,
    cashEnabled: settings.cash_on_delivery_enabled,
    instapayEnabled: settings.instapay_enabled,
    instapayAccount: settings.instapay_account,
    instapayPaymentLink: settings.instapay_payment_link,
    orderingEnabled: settings.ordering_enabled,
    storeClosedMessage: settings.store_closed_message,
    deliveryFee: String(settings.delivery_fee),
    deliveryAreas: settings.delivery_areas,
    deliveryFees: settings.delivery_fees,
    deliveryFeeWaived: settings.delivery_fee_waived,
    freeDeliveryThreshold:
      settings.free_delivery_threshold === null
        ? ""
        : String(settings.free_delivery_threshold),
    workingDays: settings.working_days,
    holidays: settings.holidays,
  };
}

/** Normalizes the draft the same way it is saved, for dirty checks and resets. */
export function draftToSettings(draft: StoreSettingsDraft): StoreSettings {
  const areas = draft.deliveryAreas.map((area) => area.trim());

  return {
    welcome_message: draft.welcomeMessage.trim(),
    welcome_paragraph: draft.welcomeParagraph.trim(),
    store_note: draft.storeNote.trim(),
    facebook_url: draft.facebookUrl.trim(),
    tiktok_url: draft.tiktokUrl.trim(),
    instagram_url: draft.instagramUrl.trim(),
    youtube_url: draft.youtubeUrl.trim(),
    store_phone: draft.storePhone.trim(),
    whatsapp_phone: draft.whatsappPhone.trim(),
    alternate_contact_phone: draft.alternateContactPhone.trim(),
    cash_on_delivery_enabled: draft.cashEnabled,
    instapay_enabled: draft.instapayEnabled,
    instapay_account: draft.instapayAccount.trim(),
    instapay_payment_link: draft.instapayPaymentLink.trim(),
    ordering_enabled: draft.orderingEnabled,
    store_closed_message: draft.storeClosedMessage.trim(),
    delivery_fee: Number(draft.deliveryFee),
    delivery_areas: areas,
    delivery_fees: Object.fromEntries(
      areas.map((area) => [
        area,
        Number(draft.deliveryFees[area] ?? draft.deliveryFee),
      ]),
    ),
    delivery_fee_waived: draft.deliveryFeeWaived,
    free_delivery_threshold: draft.freeDeliveryThreshold.trim()
      ? Number(draft.freeDeliveryThreshold)
      : null,
    working_days: [...draft.workingDays],
    holidays: [...draft.holidays],
  };
}
