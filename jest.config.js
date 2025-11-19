module.exports = {
  // Основная конфигурация Jest для EduPro LMS
  // Поддерживает как бэкенд, так и фронтенд тестирование
  
  // Корневая директория для поиска тестов
  rootDir: '.',
  
  // Паттерны для поиска тестовых файлов
  testMatch: [
    '<rootDir>/**/__tests__/**/*.{js,jsx,ts,tsx}',
    '<rootDir>/**/*.{spec,test}.{js,jsx,ts,tsx}',
    '<rootDir>/**/*.{spec,test}.[jt]sx?[cjsmjs]',
  ],
  
  // Паттерн для исключения файлов из тестирования
  testPathIgnorePatterns: [
    '/node_modules/',
    '/build/',
    '/dist/',
    '/out/',
    '/.next/',
    '/.nuxt/',
    '/coverage/',
    '/cypress/',
    '/e2e/',
  ],
  
  // Директории для поиска тестов
  roots: [
    '<rootDir>/src',
    '<rootDir>/tests',
    '<rootDir>/__tests__',
  ],
  
  // Модульная система для тестов
  moduleFileExtensions: [
    'js',
    'mjs',
    'cjs',
    'jsx',
    'ts',
    'tsx',
    'json',
    'node',
  ],
  
  // Пути для разрешения импортов
  moduleNameMapper: {
    // Маппинг для абсолютного импорта в Next.js
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@/components/(.*)$': '<rootDir>/src/components/$1',
    '^@/lib/(.*)$': '<rootDir>/src/lib/$1',
    '^@/hooks/(.*)$': '<rootDir>/src/hooks/$1',
    '^@/utils/(.*)$': '<rootDir>/src/utils/$1',
    '^@/types/(.*)$': '<rootDir>/src/types/$1',
    '^@/services/(.*)$': '<rootDir>/src/services/$1',
    '^@/stores/(.*)$': '<rootDir>/src/stores/$1',
    '^@/actions/(.*)$': '<rootDir>/src/actions/$1',
    '^@/providers/(.*)$': '<rootDir>/src/providers/$1',
    '^@/ui/(.*)$': '<rootDir>/src/components/ui/$1',
    
    // Маппинг для стилей
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    
    // Маппинг для изображений
    '\\.(jpg|jpeg|png|gif|webp|avif|svg)$': '<rootDir>/__mocks__/fileMock.js',
    
    // Маппинг для данных
    '\\.(json|xml)$': '<rootDir>/__mocks__/fileMock.js',
  },
  
  // Глобальные переменные для тестов
  globals: {
    'ts-jest': {
      tsconfig: 'tsconfig.json',
      isolatedModules: true,
    },
  },
  
  // Тестовый среда выполнения
  testEnvironment: 'node', // По умолчанию для бэкенда; будет переопределено для фронтенда
  
  // Установка до начала тестов
  setupFilesAfterEnv: [
    '<rootDir>/tests/setupTests.js',
  ],
  
  // Коллектор покрытия кода
  collectCoverage: true,
  
  // Пути для сбора покрытия
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/node_modules/**',
    '!src/**/dist/**',
    '!src/**/build/**',
    '!src/**/public/**',
    '!src/**/coverage/**',
    '!src/**/__tests__/**',
    '!src/**/__mocks__/**',
    '!src/**/test-utils/**',
    '!src/**/test/**',
    '!src/**/tests/**',
    '!src/**/spec/**',
    '!src/**/specs/**',
    '!src/**/stories/**',
    '!src/**/storybook/**',
    '!src/**/index.js',
    '!src/**/index.ts',
  ],
  
  // Порог покрытия кода
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 85,
      lines: 90,
      statements: 90,
    },
  },
  
  // Форматы отчета о покрытии
  coverageReporters: [
    'json',
    'text',
    'lcov',
    'clover',
    'html',
  ],
  
  // Папка для отчетов о покрытии
  coverageDirectory: 'coverage',
  
  // Типы файлов, которые будут обрабатываться
  transform: {
    '^.+\\.(js|jsx|mjs|cjs)$': '<rootDir>/node_modules/babel-jest',
    '^.+\\.(ts|tsx)$': 'ts-jest',
    '^.+\\.(css|scss|sass)$': '<rootDir>/tests/transformers/styleMock.js',
    '^.+\\.(jpg|jpeg|png|gif|webp|avif|svg)$': '<rootDir>/tests/transformers/fileMock.js',
  },
  
  // Паттерны для игнорирования трансформации
  transformIgnorePatterns: [
    '[/\\\\]node_modules[/\\\\].+\\.(js|jsx|mjs|cjs|ts|tsx)$',
    '^.+\\.module\\.(css|sass|scss)$',
  ],
  
  // Тестовый средний размер для параллельного выполнения
  testTimeout: 30000, // 30 секунд на тест
  
  // Количество слотов для параллельного выполнения
  maxWorkers: '50%', // Использовать половину доступных ядер
  
  // Опции для watch режима
  watchPathIgnorePatterns: [
    'node_modules',
    'coverage',
    'dist',
    'build',
  ],
  
  // Опции для детализации вывода
  verbose: true,
  
  // Отключение случайной сортировки тестов
  testSequencer: '<rootDir>/tests/sequencers/CustomSequencer.js',
  
  // Провайдеры для тестирования
  reporters: [
    'default',
    [
      'jest-junit',
      {
        outputDirectory: 'reports',
        outputName: 'junit.xml',
      },
    ],
    [
      'jest-html-reporters',
      {
        publicPath: './reports',
        filename: 'index.html',
        pageTitle: 'EduPro LMS - Test Report',
      },
    ],
  ],
  
  // Проверка типов TypeScript
  preset: 'ts-jest',
  
  // Включить полифиллы для Node.js
  testEnvironmentOptions: {
    url: 'http://localhost:3000',
  },
  
  // Дополнительные опции для конкретных типов тестов
  projects: [
    {
      // Конфигурация для бэкенд тестов
      displayName: 'backend',
      testEnvironment: 'node',
      testMatch: [
        '<rootDir>/backend/**/*.{spec,test}.{js,ts}',
        '<rootDir>/backend/**/__tests__/**/*.{js,ts}',
      ],
      setupFilesAfterEnv: [
        '<rootDir>/backend/tests/setupTests.js',
      ],
      testPathIgnorePatterns: [
        '/node_modules/',
        '/frontend/',
        '/coverage/',
      ],
    },
    {
      // Конфигурация для фронтенд тестов
      displayName: 'frontend',
      testEnvironment: 'jsdom',
      setupFilesAfterEnv: [
        '<rootDir>/frontend/tests/setupTests.js',
      ],
      testMatch: [
        '<rootDir>/frontend/**/*.{spec,test}.{js,jsx,ts,tsx}',
        '<rootDir>/frontend/**/__tests__/**/*.{js,jsx,ts,tsx}',
      ],
      moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/frontend/src/$1',
        '^@/components/(.*)$': '<rootDir>/frontend/src/components/$1',
        '^@/lib/(.*)$': '<rootDir>/frontend/src/lib/$1',
        '^@/hooks/(.*)$': '<rootDir>/frontend/src/hooks/$1',
        '^@/utils/(.*)$': '<rootDir>/frontend/src/utils/$1',
        '^@/types/(.*)$': '<rootDir>/frontend/src/types/$1',
        '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
        '\\.(jpg|jpeg|png|gif|webp|avif|svg)$': '<rootDir>/frontend/__mocks__/fileMock.js',
      },
      testPathIgnorePatterns: [
        '/node_modules/',
        '/backend/',
        '/coverage/',
      ],
    },
  ],
  
  // Опционально: настройки для интеграции с CI
  ci: true,
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/node_modules/**',
    '!src/**/dist/**',
    '!src/**/build/**',
    '!src/**/public/**',
    '!src/**/coverage/**',
    '!src/**/__tests__/**',
    '!src/**/__mocks__/**',
    '!src/**/test-utils/**',
    '!src/**/index.js',
    '!src/**/index.ts',
  ],
  
  // Генерация отчета о покрытии
  coverageReporters: [
    'text',
    'lcov',
    'html',
    'json',
  ],
  
  // Папка для отчетов о покрытии
  coverageDirectory: '<rootDir>/reports/coverage',
  
  // Порог покрытия для CI
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 85,
      lines: 90,
      statements: 90,
    },
  },
  
  // Управление параллельным выполнением
  maxConcurrency: 5,
  
  // Установка глобальных настроек
  globals: {
    __DEV__: true,
    'ts-jest': {
      diagnostics: false, // Отключить предупреждения о типизации для скорости
      tsconfig: '<rootDir>/tsconfig.json',
    },
  },
};