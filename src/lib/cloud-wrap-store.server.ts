import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { wrapSchema } from "./wrap-schema";
import type { WrapStore } from "./wrap-store";

export function createCloudWrapStore(): WrapStore {
  return {
    async create(record) {
      const { error } = await supabaseAdmin.from("wraps").insert({
        slug: record.slug,
        manage_token_hash: record.manageTokenHash,
        title: record.content.title,
        content: JSON.parse(JSON.stringify(record.content)) as Exclude<Json, null>,
        disabled: record.disabled,
        created_at: record.createdAt,
      });
      if (error?.code === "23505") return false;
      if (error) throw new Error("Wrap storage write failed.");
      return true;
    },
    async read(slug) {
      const { data, error } = await supabaseAdmin
        .from("wraps")
        .select("slug, manage_token_hash, content, disabled, created_at")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw new Error("Wrap storage read failed.");
      if (!data) return null;
      return {
        slug: data.slug,
        manageTokenHash: data.manage_token_hash,
        content: wrapSchema.parse(data.content),
        disabled: data.disabled,
        createdAt: data.created_at,
      };
    },
    async setDisabled(slug, tokenHash, disabled) {
      const { data, error } = await supabaseAdmin
        .from("wraps")
        .update({ disabled })
        .eq("slug", slug)
        .eq("manage_token_hash", tokenHash)
        .select("slug");
      if (error) throw new Error("Wrap storage update failed.");
      return Boolean(data?.length);
    },
  };
}
