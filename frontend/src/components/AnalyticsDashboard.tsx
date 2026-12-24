"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface AnalyticsData {
  totalUploads: number;
  totalPlays: number;
  averageRating: number;
  topTracks: Array<{
    id: string;
    title: string;
    plays: number;
  }>;
}

export function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading analytics data
    const timer = setTimeout(() => {
      setData({
        totalUploads: 0,
        totalPlays: 0,
        averageRating: 0,
        topTracks: []
      });
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Loading analytics...</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card className="p-6">
        <h3 className="text-lg font-medium text-gray-900">Total Uploads</h3>
        <p className="text-3xl font-bold text-blue-600">{data?.totalUploads || 0}</p>
      </Card>
      
      <Card className="p-6">
        <h3 className="text-lg font-medium text-gray-900">Total Plays</h3>
        <p className="text-3xl font-bold text-green-600">{data?.totalPlays || 0}</p>
      </Card>
      
      <Card className="p-6">
        <h3 className="text-lg font-medium text-gray-900">Average Rating</h3>
        <p className="text-3xl font-bold text-purple-600">{data?.averageRating || 0}</p>
      </Card>
      
      <Card className="p-6">
        <h3 className="text-lg font-medium text-gray-900">Top Tracks</h3>
        <p className="text-sm text-gray-500">Coming soon...</p>
      </Card>
    </div>
  );
}