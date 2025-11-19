// Установка тестового окружения для EduPro LMS
// Этот файл будет выполнен перед каждым тестом

// Глобальные моки для Node.js среды
global.fetch = require('jest-fetch-mock');

// Мок для localStorage и sessionStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  key: jest.fn(),
  length: 0,
};

const sessionStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  key: jest.fn(),
  length: 0,
};

global.localStorage = localStorageMock;
global.sessionStorage = sessionStorageMock;

// Мок для window.location
delete global.window.location;
global.window = Object.create(window);
global.window.location = {
  assign: jest.fn(),
  replace: jest.fn(),
  reload: jest.fn(),
};

// Мок для Math.random для воспроизводимости тестов
global.Math.random = () => 0.123456789;

// Мок для Date.now для тестирования
global.Date.now = jest.fn(() => new Date('2025-01-01').getTime());

// Мок для console.error чтобы избежать шума в выводе тестов
global.console.error = jest.fn();

// Мок для WebSocket
global.WebSocket = jest.fn().mockImplementation(() => {
  return {
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    close: jest.fn(),
    send: jest.fn(),
    readyState: WebSocket.OPEN,
  };
});

// Мок для Notification API
global.Notification = {
  permission: 'granted',
  requestPermission: jest.fn(() => Promise.resolve('granted')),
};

// Мок для Intersection Observer (часто используется в React)
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Мок для ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Мок для crypto.getRandomValues (для Next.js App Router)
global.crypto = {
  ...global.crypto,
  getRandomValues: jest.fn().mockImplementation((arr) => {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
    return arr;
  }),
};

// Глобальные переменные для тестирования
global.TEST_CONSTANTS = {
  API_BASE_URL: 'http://localhost:4000',
  MOCK_USER: {
    id: 'test-user-id',
    email: 'test@example.com',
    fullName: 'Test User',
    role: 'student',
  },
  MOCK_COURSE: {
    id: 'test-course-id',
    title: 'Test Course',
    description: 'This is a test course',
  },
};

// Вспомогательные функции для тестирования
global.createMockStore = () => {
  return {
    getState: jest.fn(),
    subscribe: jest.fn(),
    dispatch: jest.fn(),
  };
};

global.createMockRouter = (router = {}) => {
  return {
    push: jest.fn(),
    replace: jest.fn(),
    reload: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    prefetch: jest.fn().mockResolvedValue(undefined),
    ...router,
  };
};

// Мок для Next.js router
jest.mock('next/router', () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(() => new URLSearchParams()),
  usePathname: jest.fn(() => '/'),
  useParams: jest.fn(() => ({})),
}));

// Мок для next-auth
jest.mock('next-auth/react', () => {
  return {
    useSession: jest.fn(() => ({
      data: { user: { name: 'Test User', email: 'test@example.com' } },
      status: 'authenticated',
    })),
    signIn: jest.fn(),
    signOut: jest.fn(),
  };
});

// Мок для react-query
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQuery: jest.fn(),
  useMutation: jest.fn(() => ({
    mutate: jest.fn(),
    isLoading: false,
    isError: false,
    error: null,
  })),
}));

// Мок для API клиента
global.mockAxios = {
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  interceptors: {
    response: { use: jest.fn() },
    request: { use: jest.fn() },
  },
};

// Мок для Socket.IO клиента
jest.mock('socket.io-client', () => {
  return jest.fn(() => ({
    on: jest.fn(),
    off: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
    connect: jest.fn(),
  }));
});

// Мок для Stripe
jest.mock('@stripe/stripe-js', () => ({
  loadStripe: jest.fn(() => Promise.resolve({
    redirectToCheckout: jest.fn(),
    confirmCardPayment: jest.fn(),
  })),
}));

// Мок для Firebase
jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(),
  getApps: jest.fn(() => []),
}));

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(),
  signInWithPopup: jest.fn(),
}));

// Мок для Google Analytics
global.gtag = jest.fn();

// Мок для Sentry
jest.mock('@sentry/nextjs', () => ({
  captureException: jest.fn(),
  withScope: jest.fn(),
}));

// Мок для UploadThing
jest.mock('uploadthing/client', () => ({
  generateClientDropzoneAccept: jest.fn(),
}));

// Дополнительные настройки для тестирования веб-компонентов
require('@testing-library/jest-dom');

// Добавление пользовательских матчеров
expect.extend({
  toBeValidUUID(received) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const pass = uuidRegex.test(received);
    
    return {
      message: () => 
        `expected ${received} ${pass ? 'not ' : ''}to be a valid UUID`,
      pass,
    };
  },
  
  toBeInRange(received, floor, ceiling) {
    const pass = received >= floor && received <= ceiling;
    
    return {
      message: () => 
        `expected ${received} ${pass ? 'not ' : ''}to be between ${floor} and ${ceiling}`,
      pass,
    };
  }
});

// Утилиты для тестирования
global.testUtils = {
  // Симуляция задержки
  sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
  
  // Создание поддельного JWT токена
  createFakeJWT: (payload = {}) => {
    const header = { alg: 'HS256', typ: 'JWT' };
    const fakePayload = { 
      exp: Math.floor(Date.now() / 1000) + 60 * 60, // 1 час
      ...payload 
    };
    const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64');
    const encodedPayload = Buffer.from(JSON.stringify(fakePayload)).toString('base64');
    return `${encodedHeader}.${encodedPayload}.signature`;
  },
  
  // Мок для API ответа
  createMockApiResponse: (data, status = 200) => {
    return {
      status,
      ok: status >= 200 && status < 300,
      json: () => Promise.resolve(data),
      text: () => Promise.resolve(JSON.stringify(data)),
    };
  },
  
  // Мок для ошибки API
  createMockApiError: (message = 'Mock error', status = 500) => {
    return {
      status,
      ok: false,
      json: () => Promise.reject(new Error(message)),
      text: () => Promise.resolve(JSON.stringify({ error: message })),
    };
  },
};

// Очистка моков после каждого теста
afterEach(() => {
  jest.clearAllMocks();
  jest.resetAllMocks();
  jest.restoreAllMocks();
  
  // Очистка localStorage
  localStorage.clear();
  sessionStorage.clear();
  
  // Сброс вызовы консоли
  console.error.mockClear();
});