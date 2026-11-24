"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, X } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { ConfirmationDialog } from "@jayantgoyal/web-ui/confirmation-dialog";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { AccessibleForm } from "@/components/accessible-form";
import { createBlogData, updateBlogData } from "@/lib/blog-api";
import { BLOG_FOCUS_FIELDS, blogPostHref } from "@/lib/blog-routes";
import type { BlogPost } from "@/lib/types";
import { BlogBodyFields } from "./blog-body-fields";
import { BlogPostSettings } from "./blog-post-settings";
import { emptyBlogForm, postFormData } from "./blog-form-data";
import { useBlogNavigation } from "./use-blog-navigation";

/** Full-page editing stays inside the Admin shell and preserves failed or unsaved writes. */
export function BlogEditor({
  post,
  focusField,
}: {
  post?: BlogPost;
  focusField?: string;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState(() =>
    post ? postFormData(post) : { ...emptyBlogForm },
  );
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(formData),
  );
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const navigation = useBlogNavigation(
    JSON.stringify(formData) !== savedSnapshot,
    saving,
  );
  const cancelHref = post ? blogPostHref(post.id) : "/portfolio/blog";

  useEffect(() => {
    if (!BLOG_FOCUS_FIELDS.some((field) => field === focusField)) return;
    const field = document.getElementById(focusField!);
    const details = field?.closest("details");
    if (details) details.open = true;
    field?.focus();
  }, [focusField]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload = {
        ...formData,
        excerpt: formData.excerpt || null,
        cover_image: formData.cover_image || null,
        published_at: formData.published_at || null,
      };
      const result = post
        ? await updateBlogData("blog_posts", post.id, payload)
        : await createBlogData("blog_posts", payload);
      if (result.error || !result.data)
        throw new Error(result.error || "Unable to save this post.");
      setSavedSnapshot(JSON.stringify(formData));
      toast.success(post ? "Blog post updated" : "Blog post added");
      router.replace(blogPostHref(result.data.id));
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save this post.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="sticky -top-4 z-10 -mx-4 -mt-4 border-b bg-background px-4 py-3 sm:-top-6 sm:-mx-6 sm:-mt-6 sm:px-6">
        <CompactPageHeader
          title={post ? "Edit Post" : "New Post"}
          actions={
            <>
              <Button
                variant="outline"
                className="min-h-11 min-w-11"
                disabled={saving}
                onClick={() => navigation.leave(cancelHref)}
                aria-label="Cancel"
                title="Cancel"
              >
                <X aria-hidden="true" className="size-4" />
                <span className="sr-only sm:not-sr-only">Cancel</span>
              </Button>
              <Button
                type="submit"
                form="blog-editor"
                className="min-h-11 min-w-11"
                disabled={saving}
                aria-label={
                  saving ? "Saving post" : post ? "Save changes" : "Create post"
                }
                title={post ? "Save changes" : "Create post"}
              >
                {saving ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <Save aria-hidden="true" className="size-4" />
                )}
                <span className="sr-only sm:not-sr-only">
                  {saving ? "Saving…" : post ? "Save changes" : "Create post"}
                </span>
              </Button>
            </>
          }
        />
      </div>
      <AccessibleForm
        id="blog-editor"
        onSubmit={submit}
        onInvalid={(event) => {
          const target = event.target as HTMLElement;
          const details = target.closest("details");
          if (details) details.open = true;
          setPreview(false);
          if (target.id === "content") {
            event.preventDefault();
            requestAnimationFrame(() => target.focus());
          }
        }}
      >
        <fieldset
          disabled={saving}
          className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]"
        >
          <BlogBodyFields
            formData={formData}
            setFormData={setFormData}
            saving={saving}
            preview={preview}
            setPreview={setPreview}
          />
          <BlogPostSettings
            formData={formData}
            setFormData={setFormData}
            forceOpen={[
              "slug",
              "excerpt",
              "cover_image",
              "published_at",
            ].includes(focusField ?? "")}
          />
        </fieldset>
      </AccessibleForm>
      <ConfirmationDialog
        open={navigation.destination !== null}
        onOpenChange={(open) => {
          if (!open) navigation.setDestination(null);
        }}
        title="Discard Unsaved Changes?"
        description="Your changes will be lost if you leave this post."
        confirmLabel="Discard changes"
        destructive
        onConfirm={navigation.confirm}
      />
    </div>
  );
}
