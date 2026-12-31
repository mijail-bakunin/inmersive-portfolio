import bundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: false,
})

const nextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  agentRules: false,
  devIndicators: false,
  poweredByHeader: false,
  experimental: { cpus: 2, agentUpgrade: false },
}

export default withBundleAnalyzer(nextConfig)
