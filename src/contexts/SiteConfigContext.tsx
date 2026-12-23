import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_FIRM_CONFIG, mergeFirmConfig } from "@/config/site";
import { fetchPublicBootstrap } from "@/lib/api/client";
import type {
  LegalVideoRow,
  ResolvedFirmConfig,
  SiteContentOverrideRow,
} from "@/types";

interface SiteConfigContextValue {
  firmConfig: ResolvedFirmConfig;
  overrides: SiteContentOverrideRow[];
  latestVideos: LegalVideoRow[];
  loaded: boolean;
  refreshSiteData: (bustCache?: boolean) => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  firmConfig: DEFAULT_FIRM_CONFIG,
  overrides: [],
  latestVideos: [],
  loaded: false,
  refreshSiteData: async () => {},
});

export function useSiteConfig(): SiteConfigContextValue {
  return useContext(SiteConfigContext);
}

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [firmConfig, setFirmConfig] = useState<ResolvedFirmConfig>(() =>
    mergeFirmConfig(null)
  );
  const [overrides, setOverrides] = useState<SiteContentOverrideRow[]>([]);
  const [latestVideos, setLatestVideos] = useState<LegalVideoRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refreshSiteData = useCallback(async (bustCache = false) => {
    try {
      const data = await fetchPublicBootstrap(bustCache);
      setFirmConfig(mergeFirmConfig(data.settings));
      setOverrides(Array.isArray(data.overrides) ? data.overrides : []);
      setLatestVideos(Array.isArray(data.latestVideos) ? data.latestVideos : []);
    } catch {
      // Gracefully render defaults if backend DB is not yet configured
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshSiteData();
  }, [refreshSiteData]);

  const value = useMemo(
    () => ({
      firmConfig,
      overrides,
      latestVideos,
      loaded,
      refreshSiteData,
    }),
    [firmConfig, overrides, latestVideos, loaded, refreshSiteData]
  );

  return (
    <SiteConfigContext.Provider value={value}>
      {children}
    </SiteConfigContext.Provider>
  );
}
