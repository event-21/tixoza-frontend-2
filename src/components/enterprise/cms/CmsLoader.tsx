"use client";

import React, { useEffect, useState } from "react";
import { apiClient } from "../../../services/api-client";

interface CmsLoaderProps {
  slug: string;
  fallbackData: any;
  children: (data: any) => React.ReactNode;
}

export const CmsLoader: React.FC<CmsLoaderProps> = ({ slug, fallbackData, children }) => {
  const [content, setContent] = useState<any>(fallbackData);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCmsContent = async () => {
      try {
        setLoading(true);
        const res: any = await apiClient.get(`/admin/blogs?limit=1&slug=${slug}`);
        const data = Array.isArray(res.data) ? res.data[0] : null;

        if (data && data.body) {
          try {
            const parsed = JSON.parse(data.body);
            setContent(parsed);
          } catch {
            // If body is not valid JSON string, use it directly or fallback
            setContent({ title: data.title, body: data.body });
          }
        }
      } catch (err) {
        console.warn(`CMS loader failed for slug: ${slug}, using local fallback.`, err);
      } finally {
        setLoading(false);
      }
    };

    fetchCmsContent();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex flex-col space-y-4 py-12 animate-pulse max-w-4xl mx-auto px-4">
        <div className="h-8 w-2/3 bg-neutral-100 rounded-md" />
        <div className="h-4 w-full bg-neutral-100 rounded-md" />
        <div className="h-4 w-5/6 bg-neutral-100 rounded-md" />
        <div className="h-4 w-4/5 bg-neutral-100 rounded-md" />
      </div>
    );
  }

  return <>{children(content)}</>;
};

export default CmsLoader;
