import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { defaultAdminData, type AdminData } from "@/lib/admin-storage";

export function useSimpleAdminData() {
  const [adminData, setAdminData] = useState<AdminData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        console.log("Simple hook: Starting data load...");
        setIsLoading(true);
        setError(null);

        // Test Supabase connection first
        console.log("Simple hook: Testing Supabase connection...");
        const { data: testData, error: testError } = await supabase
          .from("admin_content")
          .select("count")
          .limit(1);

        if (testError) {
          console.error("Simple hook: Supabase connection failed:", testError);
          throw new Error(`Supabase connection failed: ${testError.message}`);
        }

        console.log("Simple hook: Supabase connection successful");

        // Fetch all admin data
        console.log("Simple hook: Fetching admin data...");
        const { data, error } = await supabase
          .from("admin_content")
          .select("*")
          .order("section");

        if (error) {
          console.error("Simple hook: Error fetching admin data:", error);
          throw new Error(`Failed to fetch admin data: ${error.message}`);
        }

        if (!data || data.length === 0) {
          console.log("Simple hook: No data found, using defaults");
          if (mounted) {
            setAdminData(defaultAdminData);
            setIsLoading(false);
          }
          return;
        }

        console.log("Simple hook: Data fetched successfully, reconstructing...");
        
        // Reconstruct AdminData object from database rows
        const adminDataPartial: Partial<AdminData> = {};

        data.forEach((row) => {
          try {
            adminDataPartial[row.section as keyof AdminData] = row.data;
          } catch (parseError) {
            console.error(`Simple hook: Error parsing data for section ${row.section}:`, parseError);
          }
        });

        // Merge with defaults
        const finalData: AdminData = {
          ...defaultAdminData,
          ...adminDataPartial,
        };

        console.log("Simple hook: Data reconstruction complete");

        if (mounted) {
          setAdminData(finalData);
          setError(null);
        }
      } catch (err) {
        console.error("Simple hook: Error in loadData:", err);
        if (mounted) {
          setError(err instanceof Error ? err.message : "Failed to load data");
          // Fallback to default data
          setAdminData(defaultAdminData);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  return {
    adminData,
    isLoading,
    error,
  };
}
