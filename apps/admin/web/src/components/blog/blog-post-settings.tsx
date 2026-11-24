"use client";
import { useState } from "react";
import { X, Wand2 } from "lucide-react";
import { useIsMobile } from "@jayantgoyal/web-ui/hooks/use-mobile";
import { DateField } from "@jayantgoyal/web-ui/date-field";
import { Button } from "@jayantgoyal/web-ui/button";
import { IconAction } from "@jayantgoyal/web-ui/icon-action";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { Switch } from "@jayantgoyal/web-ui/switch";
import { Badge } from "@jayantgoyal/web-ui/badge";
import { PortfolioAssetUpload } from "@/components/portfolio/asset-upload";
import { PublishChecks } from "@/components/quick-tools/publish-checks";
import type { BlogFormData } from "./blog-form-data";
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

export function BlogPostSettings({
  formData,
  setFormData,
  forceOpen = false,
}: {
  formData: BlogFormData;
  setFormData: (data: BlogFormData) => void;
  forceOpen?: boolean;
}) {
  const isMobile = useIsMobile();
  const [tagInput, setTagInput] = useState("");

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
    <details
      open={!isMobile || forceOpen}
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
          onChange={(cover_image) => setFormData({ ...formData, cover_image })}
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
                published_at: value ? new Date(value).toISOString() : "",
              })
            }
          />
          <p className="text-xs text-muted-foreground">
            Choose this date manually. Published posts are never assigned
            today&apos;s date automatically.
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
  );
}
