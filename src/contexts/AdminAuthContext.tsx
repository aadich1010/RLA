import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  adminLogoutApi,
  fetchAdminSession,
  type AdminUserProfile,
} from "@/lib/api/client";

interface AdminAuthContextValue {
  admin: AdminUserProfile | null;
  pendingInquiriesCount: number;
  loading: boolean;
  dataRevision: number;
  refreshAuth: () => Promise<void>;
  bumpDataRevision: () => void;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({
  admin: null,
  pendingInquiriesCount: 0,
  loading: true,
  dataRevision: 0,
  refreshAuth: async () => {},
  bumpDataRevision: () => {},
  logout: async () => {},
});

export function useAdminAuth(): AdminAuthContextValue {
  return useContext(AdminAuthContext);
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUserProfile | null>(null);
  const [pendingInquiriesCount, setPendingInquiriesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dataRevision, setDataRevision] = useState(0);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetchAdminSession();
      if (res.authenticated && res.user) {
        setAdmin(res.user);
        setPendingInquiriesCount(res.pendingInquiriesCount ?? 0);
      } else {
        setAdmin(null);
        setPendingInquiriesCount(0);
      }
    } catch {
      setAdmin(null);
      setPendingInquiriesCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const bumpDataRevision = useCallback(() => {
    setDataRevision((n) => n + 1);
    void refreshAuth();
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    await adminLogoutApi();
    setAdmin(null);
    setPendingInquiriesCount(0);
  }, []);

  const value = useMemo(
    () => ({
      admin,
      pendingInquiriesCount,
      loading,
      dataRevision,
      refreshAuth,
      bumpDataRevision,
      logout,
    }),
    [
      admin,
      pendingInquiriesCount,
      loading,
      dataRevision,
      refreshAuth,
      bumpDataRevision,
      logout,
    ]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}
