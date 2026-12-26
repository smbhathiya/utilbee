import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // The BMI calculator shows the same healthy weight range.
      {
        source: "/ideal-weight",
        destination: "/bmi-calculator",
        permanent: true,
      },
    ]
  },
}

export default nextConfig
