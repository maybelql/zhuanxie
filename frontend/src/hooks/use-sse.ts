"use client";

import { useCallback, useRef, useState } from "react";
import { generateApi, getStoredTokens } from "@/lib/api/client";

export function useSSE() {
  const [isConnected, setIsConnected] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const connect = useCallback(({
    url,
    onMessage,
    onError,
  }: {
    url: string;
    onMessage: (data: string) => void;
    onError?: (error: Error) => void;
  }) => {
    setIsConnected(true);
  }, []);

  const disconnect = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsConnected(false);
  }, []);

  return { connect, disconnect, isConnected };
}
