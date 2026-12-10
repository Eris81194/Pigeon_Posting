import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  throw new Error(
    "缺少 VITE_SUPABASE_URL 或 VITE_SUPABASE_ANON_KEY，請檢查專案根目錄的 .env 檔"
  );
}

// 整個專案只使用這一個 client，不要另外建立
export const supabase = createClient(url, anonKey);
