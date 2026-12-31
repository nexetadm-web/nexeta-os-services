import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { workspaceService } from '../services/workspaceService';
import type {
  UserProfile,
  WorkspaceDocument,
  LoginParams,
  SignupParams,
  CreateWorkspaceDTO
} from '../types';

interface AuthContextType {
  user: UserProfile | null;
  workspace: WorkspaceDocument | null;
  workspaces: WorkspaceDocument[];
  loading: boolean;
  isAuthenticated: boolean;
  hasWorkspace: boolean;
  login: (params: LoginParams) => Promise<void>;
  signup: (params: SignupParams) => Promise<void>;
  logout: () => Promise<void>;
  createWorkspace: (data: CreateWorkspaceDTO) => Promise<WorkspaceDocument>;
  refreshWorkspace: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceDocument | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Initialize active session on mount
  useEffect(() => {
    let isMounted = true;
    const initAuth = async () => {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Session initialization timeout')), 8000)
      );

      try {
        const currentUser = (await Promise.race([
          authService.getCurrentUser(),
          timeoutPromise,
        ])) as UserProfile | null;

        if (currentUser && isMounted) {
          setUser(currentUser);
          await loadUserWorkspace(currentUser.$id);
        } else if (isMounted) {
          setUser(null);
          setWorkspace(null);
          setWorkspaces([]);
        }
      } catch (error) {
        console.warn('Authentication check warning:', error);
        if (isMounted) {
          setUser(null);
          setWorkspace(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const loadUserWorkspace = async (userId: string) => {
    try {
      const userWorkspaces = await workspaceService.getUserWorkspaces(userId);
      setWorkspaces(userWorkspaces);
      if (userWorkspaces.length > 0) {
        setWorkspace(userWorkspaces[0]);
      } else {
        setWorkspace(null);
      }
    } catch (error) {
      console.warn('Workspace load warning:', error);
      setWorkspace(null);
    }
  };

  const login = async (params: LoginParams) => {
    const loggedInUser = await authService.login(params);
    setUser(loggedInUser);
    await loadUserWorkspace(loggedInUser.$id);
  };

  const signup = async (params: SignupParams) => {
    const newUser = await authService.signup(params);
    setUser(newUser);
    setWorkspace(null);
    setWorkspaces([]);
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
      setUser(null);
      setWorkspace(null);
      setWorkspaces([]);
    } finally {
      setLoading(false);
    }
  };

  const createWorkspace = async (data: CreateWorkspaceDTO): Promise<WorkspaceDocument> => {
    if (!user) {
      throw new Error('User must be logged in to create a workspace.');
    }
    const newWs = await workspaceService.createWorkspace(data, user.$id);
    setWorkspace(newWs);
    setWorkspaces((prev) => [newWs, ...prev]);
    return newWs;
  };

  const refreshWorkspace = async () => {
    if (user) {
      await loadUserWorkspace(user.$id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        workspaces,
        loading,
        isAuthenticated: !!user,
        hasWorkspace: !!workspace,
        login,
        signup,
        logout,
        createWorkspace,
        refreshWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
