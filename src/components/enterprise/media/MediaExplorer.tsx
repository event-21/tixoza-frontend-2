"use client";

import React, { useState, useEffect } from "react";
import { Folder, File, Search, Plus, Trash, Grid, List, Eye, ExternalLink } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Select } from "../../ui/select";
import { FileUploader } from "../forms/FileUploader";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../../ui/dialog";
import { apiClient } from "../../../services/api-client";
import { toast } from "sonner";

interface MediaItem {
  id: string;
  name: string;
  url: string; // base64 or path
  size: string;
  type: string; // "image" | "pdf" | "doc"
  createdAt: string;
}

export const MediaExplorer: React.FC = () => {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [search, setSearch] = useState("");
  const [layoutMode, setLayoutMode] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(false);

  // Upload modal states
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadedBase64, setUploadedBase64] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("image");

  // Preview modal states
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);

  useEffect(() => {
    loadMedia();
  }, []);

  const loadMedia = async () => {
    try {
      setLoading(true);
      const res: any = await apiClient.get("/admin/media");
      setItems(res.data || []);
    } catch (err) {
      console.error("Failed to load media catalogue:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSubmit = async () => {
    if (!uploadedBase64 || !fileName) {
      toast.error("Please provide both file content and a filename.");
      return;
    }

    try {
      const payload = {
        name: fileName,
        url: uploadedBase64,
        type: fileType,
        size: `${Math.round(uploadedBase64.length / 1024)} KB`,
      };

      await apiClient.post("/admin/media", payload);
      toast.success("File uploaded successfully.");
      setUploadOpen(false);
      setUploadedBase64("");
      setFileName("");
      loadMedia();
    } catch (err) {
      console.error("Upload API error:", err);
      toast.error("Failed to upload file to media vault.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this media file?")) return;
    try {
      await apiClient.delete(`/admin/media/${id}`);
      toast.success("File deleted successfully.");
      loadMedia();
    } catch (err) {
      console.error("Delete media error:", err);
      toast.error("Failed to delete media asset.");
    }
  };

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Search & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
          <Input
            placeholder="Search filenames..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white"
          />
        </div>

        <div className="flex items-center space-x-2 justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLayoutMode("grid")}
            className={`h-9 px-3 ${layoutMode === "grid" ? "bg-neutral-100" : "bg-white"}`}
          >
            <Grid size={14} />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLayoutMode("list")}
            className={`h-9 px-3 ${layoutMode === "list" ? "bg-neutral-100" : "bg-white"}`}
          >
            <List size={14} />
          </Button>
          <Button onClick={() => setUploadOpen(true)} className="gap-1 h-9">
            <Plus size={14} />
            Add File
          </Button>
        </div>
      </div>

      {/* Explorer view */}
      {loading ? (
        <div className="text-center text-sm text-neutral-400 py-12">
          Accessing media vault files...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center text-sm text-neutral-400 py-12 border border-dashed border-neutral-200 rounded-xl bg-white">
          No files stored in media manager. Click 'Add File' to upload.
        </div>
      ) : layoutMode === "grid" ? (
        // Grid Explorer layout
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {filteredItems.map((item) => (
            <Card key={item.id} className="group overflow-hidden hover:border-brand-300 transition-colors">
              <div className="aspect-square bg-neutral-50 relative flex items-center justify-center border-b border-neutral-100 overflow-hidden">
                {item.type === "image" ? (
                  <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
                ) : (
                  <File className="h-12 w-12 text-neutral-400" />
                )}
                {/* Actions overlay */}
                <div className="absolute inset-0 bg-neutral-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center space-x-1.5 transition-opacity">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setPreviewItem(item);
                      setPreviewOpen(true);
                    }}
                    className="h-8 w-8 p-0"
                  >
                    <Eye size={12} />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(item.id)}
                    className="h-8 w-8 p-0"
                  >
                    <Trash size={12} />
                  </Button>
                </div>
              </div>
              <div className="p-3">
                <p className="text-xs font-semibold truncate text-neutral-800" title={item.name}>
                  {item.name}
                </p>
                <span className="text-[10px] text-neutral-400 block mt-0.5">{item.size}</span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        // List Explorer Layout
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-xs font-bold text-neutral-600 uppercase">
                <th className="p-3 pl-4">Filename</th>
                <th className="p-3">Size</th>
                <th className="p-3">Type</th>
                <th className="p-3">Added</th>
                <th className="p-3 text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.id} className="border-b border-neutral-100 text-sm hover:bg-neutral-50/50">
                  <td className="p-3 pl-4 flex items-center space-x-2">
                    {item.type === "image" ? (
                      <img src={item.url} className="h-6 w-6 object-cover rounded-sm" />
                    ) : (
                      <File size={16} className="text-neutral-400" />
                    )}
                    <span className="font-semibold text-neutral-700 truncate max-w-xs">{item.name}</span>
                  </td>
                  <td className="p-3 text-neutral-500 text-xs">{item.size}</td>
                  <td className="p-3 uppercase text-xxs font-bold text-neutral-400">{item.type}</td>
                  <td className="p-3 text-neutral-400 text-xs">{new Date(item.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 text-right pr-6">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setPreviewItem(item);
                        setPreviewOpen(true);
                      }}
                      className="h-8 w-8 p-0"
                    >
                      <Eye size={12} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(item.id)}
                      className="h-8 w-8 p-0 text-danger-500 hover:text-danger-700"
                    >
                      <Trash size={12} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Upload Modal Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogHeader>
          <DialogTitle>Add New File to Vault</DialogTitle>
        </DialogHeader>
        <DialogContent className="space-y-4">
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-semibold text-neutral-600">File Display Name</label>
            <Input
              placeholder="e.g. signature-seal.jpg"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
            />
          </div>
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-semibold text-neutral-600">Asset Category Type</label>
            <Select
              value={fileType}
              onChange={(e) => setFileType(e.target.value)}
              options={[
                { label: "Image (PNG, JPG, SVG)", value: "image" },
                { label: "Document (PDF, Word)", value: "document" },
              ]}
            />
          </div>
          <div className="flex flex-col space-y-1.5">
            <label className="text-xs font-semibold text-neutral-600">Upload File</label>
            <FileUploader
              value={uploadedBase64}
              onChange={(val) => {
                setUploadedBase64(val);
                // Autopopulate filename if empty
                if (!fileName) setFileName(`asset_${Date.now()}`);
              }}
              acceptType={fileType === "image" ? "image" : "all"}
            />
          </div>
        </DialogContent>
        <DialogFooter>
          <Button variant="outline" onClick={() => setUploadOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleUploadSubmit}>Upload Asset</Button>
        </DialogFooter>
      </Dialog>

      {/* Preview Modal Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogHeader>
          <DialogTitle className="truncate">{previewItem?.name}</DialogTitle>
        </DialogHeader>
        <DialogContent className="flex justify-center items-center py-6 bg-neutral-50 rounded-lg">
          {previewItem?.type === "image" ? (
            <img src={previewItem.url} alt={previewItem.name} className="max-h-[300px] max-w-full object-contain rounded-md" />
          ) : (
            <div className="flex flex-col items-center p-6 bg-white rounded-lg border border-neutral-200">
              <File size={48} className="text-neutral-300 mb-2" />
              <span className="text-xs font-semibold text-neutral-600">Document File ({previewItem?.size})</span>
              <a
                href={previewItem?.url}
                target="_blank"
                rel="noreferrer"
                className="mt-4 flex items-center space-x-1.5 text-xs text-brand-600 hover:underline"
              >
                <span>Open in new window</span>
                <ExternalLink size={12} />
              </a>
            </div>
          )}
        </DialogContent>
        <DialogFooter>
          <Button onClick={() => setPreviewOpen(false)}>Close</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
};
export default MediaExplorer;
