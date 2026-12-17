/**
 * @format
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
  multiRemove: jest.fn(async () => {}),
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }) => ReactLib.createElement(View, null, children),
    SafeAreaView: ({ children, ...rest }) => ReactLib.createElement(View, rest, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('../src/services/api', () => {
  const mockApi = {
    get: jest.fn(async (url) => {
      if (url.startsWith('/rooms/')) {
        return {
          data: {
            room: { roomId: 'CC-ROOM01', name: 'Test Room', language: 'javascript', code: 'console.log(1);' },
            members: [],
          },
        };
      }
      if (url.startsWith('/messages/')) {
        return { data: { messages: [] } };
      }
      if (url.startsWith('/projects/')) {
        return {
          data: {
            project: { _id: 'proj1', name: 'Test Proj', description: '', language: 'javascript', code: 'console.log(2);' },
          },
        };
      }
      return { data: {} };
    }),
    post: jest.fn(async () => ({ data: {} })),
    put: jest.fn(async () => ({ data: {} })),
  };
  return {
    __esModule: true,
    default: mockApi,
    TOKEN_KEY: 'cc_auth_token',
    USER_KEY: 'cc_auth_user',
    onUnauthorized: () => () => {},
    checkBackendHealth: jest.fn(async () => ({ status: 'ok' })),
    classifyApiError: (e, fallback) => ({ isNetworkError: false, message: e?.message || fallback }),
  };
});

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { _id: 'u1', name: 'Tester', username: 'tester', email: 't@test.com' },
    token: 'tok',
    isAuthenticated: true,
    bootstrapping: false,
    backendStatus: 'online',
    login: jest.fn(),
    logout: jest.fn(),
    refreshUser: jest.fn(),
    verifyHealth: jest.fn(),
  }),
  AuthProvider: ({ children }) => children,
}));

jest.mock('../src/context/SocketContext', () => ({
  useSocket: () => ({
    socket: {
      connected: true,
      on: jest.fn(),
      off: jest.fn(),
      emit: jest.fn(),
    },
    connected: true,
    unreadCount: 0,
    setUnreadCount: jest.fn(),
    showBanner: jest.fn(),
    reconnectSocket: jest.fn(),
  }),
  SocketProvider: ({ children }) => children,
}));

import LoginScreen from '../src/screens/LoginScreen';
import RoomWorkspaceScreen from '../src/screens/RoomWorkspaceScreen';
import ProjectEditorScreen from '../src/screens/ProjectEditorScreen';

describe('CodeConnect Native Mobile Screens', () => {
  it('renders LoginScreen without exposing Server Online or Render backend captions', () => {
    const tree = renderer.create(
      <LoginScreen navigation={{ navigate: jest.fn() }} />
    );
    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Welcome back');
    expect(json).not.toContain('Server Online');
    expect(json).not.toContain('pdd-app-testing.onrender.com');
  });

  it('transitions RoomWorkspaceScreen from loading to workspace cleanly with persistent SafeAreaView', async () => {
    let tree;
    await act(async () => {
      tree = renderer.create(
        <RoomWorkspaceScreen
          route={{ params: { roomId: 'CC-ROOM01', roomName: 'Test Room' } }}
          navigation={{ goBack: jest.fn() }}
        />
      );
    });
    const rootJson = tree.toJSON();
    expect(rootJson).toBeTruthy();
    expect(JSON.stringify(rootJson)).toContain('CC-ROOM01');
    expect(JSON.stringify(rootJson)).toContain('Save Code');
    await act(async () => {
      tree.unmount();
    });
  });

  it('transitions ProjectEditorScreen cleanly and unmounts without throwing', async () => {
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ProjectEditorScreen
          route={{ params: { projectId: 'proj1' } }}
          navigation={{ goBack: jest.fn() }}
        />
      );
    });
    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Test Proj');
    expect(json).toContain('Run Code');
    await act(async () => {
      tree.unmount();
    });
  });
});
