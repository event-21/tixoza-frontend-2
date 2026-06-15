"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../../components/ui/card";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/badge";
import { Search, HeartPulse } from "lucide-react";
import { Input } from "../../../components/ui/input";
import { apiClient } from "../../../services/api-client";

interface Doctor {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  specialization: string;
  rating: number;
  bio?: string;
  avatar?: string;
}

export default function PublicDoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoading(true);
        const res: any = await apiClient.get("/admin/doctors?limit=20");
        setDoctors(res.data || []);
      } catch (err) {
        console.error("Failed to load public doctors list:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctors();
  }, []);

  const filtered = doctors.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 flex items-center gap-2">
            <HeartPulse className="text-brand-500" />
            <span>Consult Our Medical Specialists</span>
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Book virtual or physical consultations with certified healthcare practitioners.
          </p>
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
          <Input
            placeholder="Search by name or specialty..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center text-sm text-neutral-400 py-12">
          Searching for available doctors...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center text-sm text-neutral-400 py-12 bg-white border border-dashed rounded-xl">
          No practitioners matched your search parameters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filtered.map((doc) => (
            <Card key={doc.id} className="hover:border-brand-300 transition-colors bg-white">
              <CardHeader className="pb-2 flex flex-row items-start space-x-4">
                <div className="h-12 w-12 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold uppercase shrink-0">
                  {doc.name.replace("Dr. ", "").substring(0, 2)}
                </div>
                <div className="space-y-1 overflow-hidden">
                  <CardTitle className="text-base font-bold text-neutral-800 truncate">{doc.name}</CardTitle>
                  <div className="flex items-center space-x-2">
                    <Badge variant="success">{doc.department}</Badge>
                    <span className="text-[10px] text-neutral-400">• Rating {doc.rating.toFixed(1)} ★</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-2">
                <p className="text-xs text-neutral-500 font-normal leading-relaxed min-h-[40px]">
                  {doc.bio || `${doc.name} specializes in ${doc.specialization} clinical interventions.`}
                </p>
                <div className="flex items-center justify-between border-t border-neutral-100 pt-3 text-xxs text-neutral-400">
                  <span>Tel: {doc.phone}</span>
                  <Button size="sm">Book Appointment</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
