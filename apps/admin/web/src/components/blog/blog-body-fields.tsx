"use client";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { MarkdownEditor } from "@/components/portfolio/markdown-editor";
import { MarkdownPreview } from "@/components/portfolio/markdown-preview";
import type { BlogFormData } from "./blog-form-data";
export function BlogBodyFields({
  formData,
  setFormData,
  saving,
  preview,
  setPreview,
}: {
  formData: BlogFormData;
  setFormData: (data: BlogFormData) => void;
  saving: boolean;
  preview: boolean;
  setPreview: (preview: boolean) => void;
}) {
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-center gap-2" aria-label="Editor view">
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
            onChange={(content) => setFormData({ ...formData, content })}
            disabled={saving}
          />
        </div>
        {preview && <MarkdownPreview content={formData.content} />}
      </div>
    </div>
  );
}
