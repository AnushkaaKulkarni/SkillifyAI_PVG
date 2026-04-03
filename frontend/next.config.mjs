/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
    tsconfigPath: './tsconfig.json',
  },
  turbopack: {},
  webpack: (config, { isServer }) => {
    // Completely ignore face-api.js TypeScript files
    config.module.rules.push({
      test: /\.ts$/,
      include: /node_modules\/face-api\.js/,
      use: 'null-loader',
    });
    
    // Also ignore any TypeScript files in face-api.js
    config.module.rules.push({
      test: /\.js$/,
      include: /node_modules\/face-api\.js/,
      resolve: {
        fullySpecified: false,
      },
    });
    
    return config;
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
