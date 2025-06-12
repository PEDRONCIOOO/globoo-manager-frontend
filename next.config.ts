import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Configurações para Heroku
  output: 'standalone',
  
  // Variáveis de ambiente
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },

  // Configuração para Server Actions
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb' 
    }
  },

  // ADICIONAR ESTA PARTE - Proxy para evitar CORS em desenvolvimento
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'https://globoo-manager-backend-0bb233b58216.herokuapp.com/api/:path*'
      }
    ]
  },

  // Headers de segurança
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
    ];
  },
};

export default nextConfig;