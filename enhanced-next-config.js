/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  compress: true,
  productionBrowserSourceMaps: false,
  
  // Images optimization
  images: {
    formats: ['image/avif', 'image/webp'],
    domains: [
      'localhost', 
      's3.amazonaws.com', 
      'cdn.example.com',
      'avatars.githubusercontent.com',
      'images.unsplash.com',
      'placehold.co',
      'storage.googleapis.com'
    ],
    unoptimized: false,
    minimumCacheTTL: 3600, // 1 hour
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
      },
    ],
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' cdn.segment.com cdn.rollbar.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' blob: data: https:",
              "font-src 'self' https://fonts.gstatic.com",
              "connect-src 'self' https://api.segment.io https://api.rollbar.com",
              "frame-src 'self' https://www.youtube.com https://www.google.com",
              "frame-ancestors 'self'",
            ].join('; '),
          },
        ],
      },
      // API specific headers
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.FRONTEND_URL || 'http://localhost:3000',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'X-Requested-With, Content-Type, Authorization',
          },
        ],
      },
    ];
  },

  // Redirects configuration
  async redirects() {
    return [
      // Legacy routes
      {
        source: '/login',
        destination: '/auth/login',
        permanent: true,
      },
      {
        source: '/register',
        destination: '/auth/register',
        permanent: true,
      },
      {
        source: '/profile',
        destination: '/dashboard',
        permanent: true,
      },
      // SEO friendly redirects
      {
        source: '/courses/:slug',
        destination: '/courses/:slug',
        permanent: true,
      },
      {
        source: '/teacher/:slug',
        destination: '/teachers/:slug',
        permanent: true,
      },
    ];
  },

  // Rewrites configuration
  async rewrites() {
    return {
      beforeFiles: [
        // API proxy
        {
          source: '/api/:path*',
          destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/:path*`,
        },
        // Asset optimization
        {
          source: '/_next/static/images/:path*',
          destination: `${process.env.NEXT_PUBLIC_CDN_URL || '/_next/static/images'}/:path*`,
        },
      ],
      afterFiles: [
        // Fallbacks
        {
          source: '/(.*)',
          has: [
            {
              type: 'host',
              value: 'api.edupro.com',
            },
          ],
          destination: `${process.env.BACKEND_URL || 'http://localhost:4000'}/api/:path*`,
        },
      ],
    };
  },

  // Webpack configuration
  webpack: (config, { dev, isServer, buildId, webpack }) => {
    // Add custom webpack configuration
    config.plugins.push(
      new webpack.DefinePlugin({
        'process.env.NEXT_PUBLIC_API_URL': JSON.stringify(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'),
        'process.env.NEXT_PUBLIC_WS_URL': JSON.stringify(process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000'),
        'process.env.NEXT_PUBLIC_APP_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
      })
    );

    // Watch configuration for development
    if (dev) {
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
        ignored: ['**/node_modules', '**/.next/cache/**'],
      };
    }

    // Server-specific optimizations
    if (isServer) {
      // Server-only code splitting
      config.optimization.splitChunks = {
        cacheGroups: {
          default: false,
          vendor: false,
        },
      };
    }

    // Client-specific optimizations
    if (!isServer) {
      // Client-only optimizations
      config.optimization.splitChunks = {
        ...config.optimization.splitChunks,
        chunks: 'all',
        cacheGroups: {
          ...config.optimization.splitChunks?.cacheGroups,
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
            priority: 10,
          },
          common: {
            name: 'common',
            minChunks: 2,
            chunks: 'all',
            priority: 5,
            reuseExistingChunk: true,
          },
        },
      };
    }

    return config;
  },

  // Environment variables
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
    NEXT_PUBLIC_WS_URL: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000',
    NEXT_PUBLIC_APP_ENV: process.env.NODE_ENV || 'development',
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    NEXT_PUBLIC_STRIPE_PUBLIC_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY,
  },

  // Build time options
  output: 'standalone',
  generateBuildId: async () => {
    // Use the git hash or timestamp as build ID
    try {
      const { execSync } = require('child_process');
      const hash = execSync('git rev-parse HEAD').toString().trim();
      return hash;
    } catch (e) {
      return new Date().getTime().toString();
    }
  },

  // Export configuration for static exports
  trailingSlash: false,
  experimental: {
    // Optional: allow the following api to be used in development
    serverComponentsExternalPackages: [
      // Add any external packages that need to be included
    ],
    
    // Enable new features
    typedRoutes: true,
    
    // Middleware configuration
    middlewarePrefetch: 'flexible',
    
    // New Next.js features
    optimizePackageImports: [
      'lucide-react',
      '@heroicons/react',
      'react-icons',
    ],
  },

  // Internationalization
  i18n: {
    locales: ['ru', 'en', 'es', 'fr', 'de'],
    defaultLocale: process.env.NEXT_PUBLIC_DEFAULT_LOCALE || 'ru',
    localeDetection: true,
  },

  // ESLint and TypeScript
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },

  // Compression and performance
  poweredByHeader: false,
  generateEtags: true,
  compress: true,
};

// Additional configuration for different environments
if (process.env.NODE_ENV === 'production') {
  // Production-specific config
  nextConfig.omitNextStaticImages: true;
  nextConfig.experimental = {
    ...nextConfig.experimental,
    // Additional production optimizations
    scrollRestoration: true,
    imageOptimization: true,
    optimizeImages: true,
  };
  
  // Enable SWC minification for production
  nextConfig.swcMinify = true;
  
  // Enable compression for production
  nextConfig.compression = true;
}

if (process.env.NODE_ENV === 'development') {
  // Development-specific config
  nextConfig.experimental = {
    ...nextConfig.experimental,
    // Enable Fast Refresh for development
    fastRefresh: true,
  };
}

module.exports = nextConfig;