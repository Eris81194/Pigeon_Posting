import { supabase } from "./supabaseClient";

// 前台用到的圖片都放在 Supabase 的 site-images bucket（由後台 Site images 分頁上傳）
export const SITE_BUCKET = "site-images";

export const img = (name: string) =>
  supabase.storage.from(SITE_BUCKET).getPublicUrl(name).data.publicUrl;
