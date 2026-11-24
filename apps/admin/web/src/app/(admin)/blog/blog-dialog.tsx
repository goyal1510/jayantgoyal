"use client";

import { useSidebar } from "@jayantgoyal/web-ui/sidebar";
import { useIsMobile } from "@jayantgoyal/web-ui/hooks/use-mobile";
import { MarkdownEditor } from "@/components/portfolio/markdown-editor";
import { DateField } from "@jayantgoyal/web-ui/date-field";
import { useState, type CSSProperties } from "react";
import { Loader2, X, Wand2 } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { IconAction } from "@jayantgoyal/web-ui/icon-action";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@jayantgoyal/web-ui/dialog";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { Switch } from "@jayantgoyal/web-ui/switch";
import { Badge } from "@jayantgoyal/web-ui/badge";
import type { BlogPost } from "@/lib/types";
import { PortfolioAssetUpload } from "@/components/portfolio/asset-upload";
import { MarkdownPreview } from "@/components/portfolio/markdown-preview";
import { PublishChecks } from "@/components/quick-tools/publish-checks";
import { AccessibleForm } from "@/components/accessible-form";

export type BlogFormData = Omit<BlogPost, "id" | "created_at" | "updated_at">;

export const emptyBlogForm: BlogFormData = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_image: "",
  tags: [],
  is_published: false,
  published_at: "",
  is_visible: true,
};

interface BlogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: BlogPost | null;
  formData: BlogFormData;
  setFormData: (data: BlogFormData) => void;
  onSubmit: (e: React.FormEvent) => void;
  saving: boolean;
  focusField?: string;
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  try {
    const date = new Date(iso);
    // Format as YYYY-MM-DDTHH:MM for datetime-local input
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  } catch {
    return "";
  }
}

export function BlogDialog({
  open,
  onOpenChange,
  editing,
  formData,
  setFormData,
  onSubmit,
  saving,
  focusField,
}: BlogDialogProps) {
  const { state: sidebarState, sidebarWidth } = useSidebar();
  const isMobile = useIsMobile();
  const [tagInput, setTagInput] = useState("");
  const [preview, setPreview] = useState(false);

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tagInput.trim()],
      });
      setTagInput("");
    }
  };

  const removeTag = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((t) => t !== tag),
    });
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag();
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (saving) return;
        onOpenChange(o);
        if (!o) {
          setTagInput("");
          setPreview(false);
        }
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        overlayClassName="lg:bg-transparent"
        style={
          {
            "--editor-sidebar-width":
              sidebarState === "collapsed" ? "3rem" : `${sidebarWidth}px`,
          } as CSSProperties
        }
        className="flex h-dvh w-full max-w-none flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none lg:left-[var(--editor-sidebar-width)] lg:top-[var(--application-header-height)] lg:h-[calc(100dvh_-_var(--application-header-height))] lg:w-[calc(100vw_-_var(--editor-sidebar-width))] lg:translate-x-0 lg:translate-y-0 lg:border-0"
        onOpenAutoFocus={(event) => {
          if (
            !focusField ||
            ![
              "title",
              "slug",
              "excerpt",
              "content",
              "cover_image",
              "published_at",
            ].includes(focusField)
          )
            return;
          const field = document.getElementById(focusField);
          const details = field?.closest("details");
          if (details) details.open = true;
          if (field) {
            event.preventDefault();
            field.focus();
          }
        }}
      >
        <DialogHeader className="h-[var(--application-header-height)] shrink-0 justify-center border-b px-5 pr-12 text-left lg:h-20 lg:border-b-0 lg:px-8">
          <DialogTitle className="lg:text-2xl">
            {editing ? "Edit Post" : "New Post"}
          </DialogTitle>
        </DialogHeader>
        <AccessibleForm
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col"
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
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-5 lg:px-8 lg:pb-6 lg:pt-0">
            <div className="mx-auto grid max-w-6xl min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
              <div className="min-w-0 space-y-4">
                <div
                  className="flex items-center gap-2"
                  aria-label="Editor view"
                >
                  <Button
                    type="button"
                    size="sm"
                    className="min-h-11"
                    variant={preview ? "ghost" : "secondary"}
                    aria-pressed={!preview}
                    onClick={() => setPreview(false)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="min-h-11"
                    variant={preview ? "secondary" : "ghost"}
                    aria-pressed={preview}
                    onClick={() => setPreview(true)}
                  >
                    Preview
                  </Button>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formData.is_published ? "Published" : "Unpublished"}
                    {!formData.is_visible ? " · Hidden" : ""}
                  </span>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(event) =>
                      setFormData({ ...formData, title: event.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="content">Content</Label>
                  <div hidden={preview}>
                    <MarkdownEditor
                      value={formData.content}
                      onChange={(content) =>
                        setFormData({ ...formData, content })
                      }
                      disabled={saving}
                    />
                  </div>
                  {preview && <MarkdownPreview content={formData.content} />}
                </div>
              </div>
              <details
                open={!isMobile}
                id="blog-post-settings"
                className="min-w-0 border-t pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0"
              >
                <summary className="min-h-11 cursor-pointer rounded-lg border px-3 py-2 font-medium">
                  Post Settings
                </summary>
                <div className="min-w-0 space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="slug">Slug</Label>
                    <div className="flex gap-2">
                      <Input
                        id="slug"
                        value={formData.slug}
                        onChange={(e) =>
                          setFormData({ ...formData, slug: e.target.value })
                        }
                        placeholder="my-blog-post-title"
                        required
                        className="font-mono"
                      />
                      <IconAction
                        onClick={() =>
                          setFormData({
                            ...formData,
                            slug: generateSlug(formData.title),
                          })
                        }
                        icon={Wand2}
                        label="Generate slug from title"
                        variant="outline"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="excerpt">Excerpt</Label>
                    <Textarea
                      id="excerpt"
                      value={formData.excerpt ?? ""}
                      onChange={(e) =>
                        setFormData({ ...formData, excerpt: e.target.value })
                      }
                      placeholder="A brief summary of the post..."
                      rows={2}
                    />
                  </div>

                  <PortfolioAssetUpload
                    id="cover_image"
                    label="Cover Image"
                    kind="blog-cover"
                    value={formData.cover_image ?? ""}
                    onChange={(cover_image) =>
                      setFormData({ ...formData, cover_image })
                    }
                  />

                  <div className="space-y-2">
                    <Label htmlFor="blog-tag-input">Tags</Label>
                    <div className="flex gap-2">
                      <Input
                        id="blog-tag-input"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleTagKeyDown}
                        placeholder="Type a tag and press Enter"
                      />
                      <Button type="button" variant="outline" onClick={addTag}>
                        Add
                      </Button>
                    </div>
                    {formData.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {formData.tags.map((tag) => (
                          <Badge key={tag} variant="secondary">
                            {tag}
                            <button
                              type="button"
                              onClick={() => removeTag(tag)}
                              aria-label={`Remove tag ${tag}`}
                              className="ml-1 cursor-pointer rounded-sm p-0.5 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="published_at">Published At</Label>
                    <DateField
                      id="published_at"
                      type="datetime-local"
                      value={toDatetimeLocalValue(formData.published_at)}
                      required={formData.is_published}
                      onValueChange={(value) =>
                        setFormData({
                          ...formData,
                          published_at: value
                            ? new Date(value).toISOString()
                            : "",
                        })
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      Choose this date manually. Published posts are never
                      assigned today&apos;s date automatically.
                    </p>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="is_published"
                        checked={formData.is_published}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, is_published: checked })
                        }
                      />
                      <Label htmlFor="is_published">Published</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="is_visible"
                        checked={formData.is_visible}
                        onCheckedChange={(checked) =>
                          setFormData({ ...formData, is_visible: checked })
                        }
                      />
                      <Label htmlFor="is_visible">Visible</Label>
                    </div>
                  </div>
                </div>
                <PublishChecks post={formData} collapsible />
              </details>
            </div>
          </div>
          <DialogFooter className="shrink-0 flex-row justify-end border-t bg-background p-4">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="min-h-11">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? "Save changes" : "Create post"}
            </Button>
          </DialogFooter>
        </AccessibleForm>
      </DialogContent>
    </Dialog>
  );
}
