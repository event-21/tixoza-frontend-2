"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { Textarea } from "../../../components/ui/textarea";
import { Button } from "../../../components/ui/button";
import { Mail, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Thank you! Your message has been received.");
    (e.target as HTMLFormElement).reset();
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* Contact information details */}
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900">Get in Touch</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Reach out to our clinical administration or medical help desks.
          </p>
        </div>

        <div className="space-y-4 text-sm text-neutral-600">
          <div className="flex items-center space-x-3">
            <Phone size={16} className="text-brand-500" />
            <span>+1 (555) 019-9000 (Administrative support)</span>
          </div>
          <div className="flex items-center space-x-3">
            <Mail size={16} className="text-brand-500" />
            <span>support@enterprise.com</span>
          </div>
          <div className="flex items-center space-x-3">
            <MapPin size={16} className="text-brand-500" />
            <span>100 Healthcare Parkway, Medical Plaza, New York, NY</span>
          </div>
        </div>
      </div>

      {/* Interactive Contact Form Card */}
      <Card className="bg-white border-neutral-200">
        <CardHeader>
          <CardTitle className="text-base font-bold text-neutral-800">Send an Inquiry</CardTitle>
          <CardDescription className="text-xs">
            We will get back to you within 24 business hours.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-semibold text-neutral-600">Your Full Name</label>
              <Input placeholder="e.g. Alice Smith" required />
            </div>
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-semibold text-neutral-600">Email Address</label>
              <Input type="email" placeholder="e.g. alice@example.com" required />
            </div>
            <div className="flex flex-col space-y-1.5">
              <label className="text-xs font-semibold text-neutral-600">Your Message</label>
              <Textarea placeholder="Explain your inquiry here..." required />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full">
              Submit Message
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
