import type { NextConfig } from "next"
import { withDialKit } from "dialkit/next"

const nextConfig: NextConfig = {
  /* config options here */
  // Next.js configuration
}

// withDialKit adds the DialKit panel's "Save changes" (writes tuned values to
// source). Active only under `next dev`; adds nothing to production builds.
export default withDialKit(nextConfig)
