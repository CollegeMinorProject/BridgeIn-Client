import { useCallback, useState } from "react";
import axios from "axios";
import axiosCall from "@/lib/axiosCall";

export function useNotification() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async <T>(action: () => Promise<T>): Promise<T | null> => {
      setLoading(true);
      setError(null);
      try {
        return await action();
      } catch (err) {
        if (axios.isAxiosError(err)) {
          setError(err.response?.data?.message ?? err.message);
          console.log(err);
        } else {
          setError("An unexpected error occurred");
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const getMyNotification = (page: number, limit: number) =>
    run(async () => {
      const res = await axiosCall.get("/notifications", {
        params: { page, limit },
      });
      return res.data;
    });

  return { loading, error, getMyNotification };
}
